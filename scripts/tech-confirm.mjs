// Serve the Pages bundle. Usage: node scripts/tech-confirm.mjs [directory] [390] [--light]
// Verify TECH.7 one-shot animations, audio muting, reduced motion, mastery,
// interactive next-tech chips, and silence on rejected purchases / reopens / reloads.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const [out = "test-results/tech-confirm", size = "390"] = process.argv.slice(2).filter(s => !s.startsWith("--"));
const width = Number(size), height = { 320: 680, 390: 844, 667: 375, 1366: 768 }[width];
assert.ok(height, "Choose width 320, 390, 667 or 1366");
const mobile = width < 1100, light = process.argv.includes("--light");
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";

const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");

function unlockFixture(opts = {}) {
  let { game } = setupPilot(model.newGame("Aurora", "sintesi", 2));
  game.guideHidden = true;
  game.lastEventWeek = game.week;
  game.science = opts.science ?? 80;
  game.stats.batches = opts.batches ?? 4;
  if (typeof opts.cash === "number") game.cash = opts.cash;
  return game;
}

function masteryFixture() {
  let { game } = setupPilot(model.newGame("Aurora", "sintesi", 2));
  game.guideHidden = true;
  game.lastEventWeek = game.week;
  game.cash = 10_000_000;
  game.science = 300;
  game.stats.batches = 20;
  // Unlock gmp and satisfy its usage gate (gown room + armadietti).
  game = model.buyTech(game, "gmp");
  assert.equal(typeof game, "object");
  const gown = model.placeRoom(game, "gown", 0, 5);
  if (typeof gown === "object") {
    game = gown;
    const room = game.rooms.find(r => r.type === "gown");
    const inst = model.installGear(game, room.id, 0, "armadietti");
    if (typeof inst === "object") game = inst;
  }
  assert.equal(model.masteryGate(game, "gmp"), null, "fixture must make gmp mastery ready");
  return game;
}

const audioInstrument = () => {
  window.__techOsc = [];
  const Orig = window.AudioContext || window.webkitAudioContext;
  if (!Orig) return;
  const origCreate = Orig.prototype.createOscillator;
  Orig.prototype.createOscillator = function (...args) {
    const osc = origCreate.apply(this, args);
    const entry = { t: performance.now(), freq: null };
    window.__techOsc.push(entry);
    const origSet = osc.frequency.setValueAtTime.bind(osc.frequency);
    osc.frequency.setValueAtTime = (v, t) => {
      if (entry.freq === null) entry.freq = v;
      return origSet(v, t);
    };
    return osc;
  };
};

await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    "--autoplay-policy=no-user-gesture-required",
    ...(light ? ["--disable-webgl", "--disable-gpu"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
  ],
});

const prefix = `${out}/${width}${light ? "-light-" : "-"}`;
const report = { width, height, light, checks: {}, errors: [] };

async function newInstrumentedPage(game, audioSettings, reducedMotion = "no-preference") {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion });
  page.setDefaultTimeout(55000);
  page.on("pageerror", e => report.errors.push(String(e)));
  await page.route("https://fonts.**/*", r => r.abort());
  await page.addInitScript(audioInstrument);
  await page.addInitScript(({ game, audioSettings }) => {
    if (!sessionStorage.started) {
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
      localStorage.setItem("aurelia-audio-v1", JSON.stringify(audioSettings));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }
  }, { game, audioSettings });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  return page;
}

const press = (el) => (mobile ? el.tap() : el.click());

async function openAtlas(page) {
  await press(page.getByTestId("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }));
  await page.getByTestId("technology-map-scroll").waitFor({ state: "visible" });
  if (!light) await page.getByTestId("technology-map-scroll").locator('[data-portrait-state="ready"]').first().waitFor();
}

async function checkLayout(page, label) {
  const overflow = await page.evaluate(() => {
    const selectors = ["body", ".aurelia-technology-workbench", ".aurelia-atlas-stage", "[data-testid=technology-celebration]"];
    return selectors.flatMap(sel => [...document.querySelectorAll(sel)])
      .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map(el => ({ cls: el.dataset.testid || el.className, sw: el.scrollWidth, cw: el.clientWidth }));
  });
  assert.deepEqual(overflow, [], `overflow in ${label}: ${JSON.stringify(overflow)}`);
  const smallBtns = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="technology-celebration"] button')]
      .map(b => ({ label: b.getAttribute("aria-label") || b.textContent, r: b.getBoundingClientRect() }))
      .filter(b => b.r.width < 43.5 || b.r.height < 43.5)
  );
  assert.deepEqual(smallBtns, [], `small touch targets in ${label}: ${JSON.stringify(smallBtns)}`);
}

try {
  // 1. Valid unlock with audio ON and motion ON: one-shot burst, revealed edges, next chip, settle, no replay on zoom.
  {
    const g = unlockFixture();
    const page = await newInstrumentedPage(g, { muted: false, volume: 0.7, ambient: false, music: false }, "no-preference");
    await openAtlas(page);
    await press(page.getByTestId("tech-node-gmp"));
    await press(page.getByTestId("tech-map-open-detail"));
    const oscBefore = await page.evaluate(() => window.__techOsc.length);
    await press(page.getByTestId("tech-gmp").getByRole("button", { name: /^Sblocca ·/ }));
    const banner = page.getByTestId("technology-celebration");
    await banner.waitFor({ state: "visible" });
    assert.equal(await banner.getAttribute("data-kind"), "unlock");
    assert.equal(await banner.getAttribute("data-motion"), "active");
    await page.waitForTimeout(260);
    const activeState = await page.evaluate(() => {
      const gmpRect = document.querySelector('[data-testid="tech-node-gmp"]')?.getBoundingClientRect();
      const banRect = document.querySelector('[data-testid="technology-celebration"]')?.getBoundingClientRect();
      return {
        nodeCel: document.querySelector('[data-testid="tech-node-gmp"]')?.getAttribute("data-celebration"),
        nodeMotion: document.querySelector('[data-testid="tech-node-gmp"]')?.getAttribute("data-celebration-motion"),
        sparks: document.querySelectorAll('[data-testid="tech-node-gmp"] .aurelia-atlas-sparks > i').length,
        revealedNodes: document.querySelectorAll('[data-celebration="revealed"]').length,
        revealedEdges: document.querySelectorAll('path[data-reveal="true"]').length,
        pulseEdges: document.querySelectorAll('path.reveal-pulse').length,
        oscCount: window.__techOsc.length,
        gmpTop: gmpRect ? Math.round(gmpRect.top) : null,
        gmpRight: gmpRect ? Math.round(gmpRect.right) : null,
        banBottom: banRect ? Math.round(banRect.bottom) : null,
        banLeft: banRect ? Math.round(banRect.left) : null,
        banHeight: banRect ? Math.round(banRect.height) : null,
      };
    });
    await checkLayout(page, "unlock-active");
    await page.screenshot({ path: `${prefix}unlock.png`, timeout: 60000 });
    assert.equal(activeState.nodeCel, "unlock");
    assert.equal(activeState.nodeMotion, "active");
    assert.ok(activeState.sparks >= 8, "expected unclipped radial sparks");
    assert.ok(activeState.revealedEdges >= 1, "expected revealed outgoing edge");
    assert.equal(activeState.pulseEdges, activeState.revealedEdges);
    assert.ok(activeState.oscCount > oscBefore, "expected audio cue oscillators when unmuted");
    if (width >= 390) {
      const clearAbove = activeState.banBottom <= activeState.gmpTop + 20;
      const clearRight = activeState.banLeft >= activeState.gmpRight - 20;
      assert.ok(clearAbove || clearRight, `confirmation banner overlaps tech-node-gmp: ${JSON.stringify(activeState)}`);
    }

    // Settle & guarantee one-shot: wait >1650ms, zoom in/out, assert zero running celebration animations.
    await page.waitForFunction(() => document.querySelector('[data-testid="technology-celebration"]')?.getAttribute("data-motion") === "done");
    const zoomControls = page.getByTestId("technology-map").getByRole("group", { name: "Navigazione albero" });
    await press(zoomControls.getByRole("button", { name: "Aumenta zoom" }));
    await press(zoomControls.getByRole("button", { name: "Ripristina zoom" }));
    const settledState = await page.evaluate(() => ({
      sparks: document.querySelectorAll(".aurelia-atlas-sparks").length,
      pulses: document.querySelectorAll("path.reveal-pulse").length,
      runningAnims: document.querySelectorAll('[data-testid="technology-celebration"],[data-celebration],path[data-reveal="true"]')
        .values().toArray().flatMap(el => el.getAnimations().filter(a => a.playState === "running")).length,
    }));
    assert.equal(settledState.sparks, 0);
    assert.equal(settledState.pulses, 0);
    assert.equal(settledState.runningAnims, 0, "zoom must not replay celebration animations");

    // Interactive next-tech chip dismisses banner and focuses successor.
    const nextChip = banner.locator('[data-testid^="celebration-next-"]').first();
    assert.ok(await nextChip.count() >= 1, "expected interactive next-tech chip for gmp unlock");
    const jumpedTo = (await nextChip.getAttribute("data-testid")).replace("celebration-next-", "");
    await press(nextChip);
    await banner.waitFor({ state: "hidden" });
    assert.equal(await page.getByTestId("tech-node-" + jumpedTo).getAttribute("aria-pressed"), "true");

    // Reopen card, switch Albero <-> Catalogo, reload: zero replay.
    await press(page.getByTestId("tech-node-gmp"));
    await press(page.getByTestId("tech-map-open-detail"));
    await page.waitForTimeout(150);
    assert.equal(await page.getByTestId("technology-celebration").count(), 0);
    await press(page.getByRole("button", { name: "Chiudi scheda tecnologia" }));
    await press(page.getByRole("group", { name: "Vista tecnologie" }).getByRole("button", { name: "Catalogo", exact: true }));
    await press(page.getByRole("group", { name: "Vista tecnologie" }).getByRole("button", { name: "Albero", exact: true }));
    assert.equal(await page.getByTestId("technology-celebration").count(), 0);
    await page.reload({ waitUntil: "domcontentloaded" });
    await openAtlas(page);
    assert.equal(await page.getByTestId("technology-celebration").count(), 0);
    assert.equal(await page.locator("[data-celebration]").count(), 0);

    report.checks.unlock = { activeState, settledState, jumpedTo };
    await page.close();
  }

  // 2. Audio muted (muted: true) and zero volume (volume: 0): visual confirms, zero cue oscillators.
  for (const [label, audioSettings] of [
    ["muted", { muted: true, volume: 0.7, ambient: false, music: false }],
    ["volumeZero", { muted: false, volume: 0, ambient: false, music: false }],
  ]) {
    const page = await newInstrumentedPage(unlockFixture(), audioSettings, "no-preference");
    await openAtlas(page);
    await press(page.getByTestId("tech-node-gmp"));
    await press(page.getByTestId("tech-map-open-detail"));
    const oscBefore = await page.evaluate(() => window.__techOsc.length);
    await press(page.getByTestId("tech-gmp").getByRole("button", { name: /^Sblocca ·/ }));
    await page.getByTestId("technology-celebration").waitFor({ state: "visible" });
    await page.waitForTimeout(150);
    const oscDelta = (await page.evaluate(() => window.__techOsc.length)) - oscBefore;
    assert.equal(oscDelta, 0, `${label} must emit zero oscillators on unlock`);
    report.checks[label] = { oscDelta };
    await page.close();
  }

  // 3. Reduced motion (startup + live switch): confirmation visible, zero animations, zero sparks/pulses.
  {
    const page = await newInstrumentedPage(unlockFixture(), { muted: false, volume: 0.7, ambient: false, music: false }, "reduce");
    await openAtlas(page);
    await press(page.getByTestId("tech-node-gmp"));
    await press(page.getByTestId("tech-map-open-detail"));
    await press(page.getByTestId("tech-gmp").getByRole("button", { name: /^Sblocca ·/ }));
    const banner = page.getByTestId("technology-celebration");
    await banner.waitFor({ state: "visible" });
    assert.equal(await banner.getAttribute("data-motion"), "reduced");
    const reducedStats = await page.evaluate(() => ({
      sparks: document.querySelectorAll(".aurelia-atlas-sparks").length,
      pulses: document.querySelectorAll("path.reveal-pulse").length,
      runningAnims: [...document.querySelectorAll('[data-testid="technology-celebration"],[data-celebration],path[data-reveal="true"]')]
        .flatMap(el => el.getAnimations().filter(a => a.playState === "running")).length,
    }));
    assert.equal(reducedStats.sparks, 0);
    assert.equal(reducedStats.pulses, 0);
    assert.equal(reducedStats.runningAnims, 0);
    await checkLayout(page, "reduced");
    await page.screenshot({ path: `${prefix}reduced.png`, animations: "disabled", timeout: 60000 });
    await page.keyboard.press("Escape");
    await banner.waitFor({ state: "hidden" });
    report.checks.reduced = reducedStats;
    await page.close();
  }

  // 4. Mastery confirmation: violet-gold mastery banner + audio + no revealed edges.
  {
    const page = await newInstrumentedPage(masteryFixture(), { muted: false, volume: 0.7, ambient: false, music: false }, "no-preference");
    await openAtlas(page);
    await press(page.getByTestId("tech-node-gmp"));
    await press(page.getByTestId("tech-map-open-detail"));
    const masteryDisclosure = page.getByTestId("tech-gmp").locator(".aurelia-inspector-disclosure").last();
    await press(masteryDisclosure.locator("summary"));
    const oscBefore = await page.evaluate(() => window.__techOsc.length);
    await press(masteryDisclosure.getByRole("button", { name: /^Approfondisci ·/ }));
    const banner = page.getByTestId("technology-celebration");
    await banner.waitFor({ state: "visible" });
    assert.equal(await banner.getAttribute("data-kind"), "mastery");
    await page.waitForTimeout(240);
    const masteryStats = await page.evaluate(() => ({
      pulses: document.querySelectorAll("path.reveal-pulse").length,
      nodeCel: document.querySelector('[data-testid="tech-node-gmp"]')?.getAttribute("data-celebration"),
      oscDelta: window.__techOsc.length,
    }));
    assert.equal(masteryStats.pulses, 0);
    assert.equal(masteryStats.nodeCel, "mastery");
    assert.ok(masteryStats.oscDelta > oscBefore);
    await checkLayout(page, "mastery");
    await page.screenshot({ path: `${prefix}mastery.png`, timeout: 60000 });
    await press(banner.getByRole("button", { name: "Chiudi conferma tecnologia" }));
    await banner.waitFor({ state: "hidden" });
    report.checks.mastery = masteryStats;
    await page.close();
  }

  // 5. Blocked purchase stays silent (no unlock button, zero celebration).
  {
    const page = await newInstrumentedPage(unlockFixture({ cash: 100 }), { muted: false, volume: 0.7, ambient: false, music: false }, "no-preference");
    await openAtlas(page);
    await press(page.getByTestId("tech-node-gmp"));
    await press(page.getByTestId("tech-map-open-detail"));
    assert.equal(await page.getByTestId("tech-gmp").getByRole("button", { name: /^Sblocca ·/ }).count(), 0);
    assert.equal(await page.getByTestId("technology-celebration").count(), 0);
    report.checks.blockedSilent = true;
    await page.close();
  }

  assert.deepEqual(report.errors, []);
  await writeFile(`${prefix}confirm.json`, JSON.stringify(report, null, 2));
  console.log(width, light ? "light" : "webgl", "TECH.7 confirm ok");
} finally {
  await browser.close();
}
