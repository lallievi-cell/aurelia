// Serve a Pages bundle, then run: node scripts/tech-perf.mjs [outDir] [--before] [--ci]
// Measures cold/warm entry, pan + 2-finger pinch RAF times, CDP layout/style deltas,
// post-GC JS heap across tab cycles, interruption recovery, legacy saves, and ?prestazioni=1.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const args = process.argv.slice(2);
const before = args.includes("--before");
const ci = args.includes("--ci");
const out = args.find(a => !a.startsWith("--")) ?? "test-results/tech-perf";
const baseUrl = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";

const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");

function makeFixture() {
  const { game } = setupPilot(model.newGame("Aurora", "sintesi", 2));
  game.guideHidden = true;
  game.lastEventWeek = game.week;
  game.science = 90;
  game.stats.batches = 6;
  return game;
}

function makeLegacyFixture() {
  const raw = JSON.parse(JSON.stringify(makeFixture()));
  delete raw.mastered;
  delete raw.products;
  delete raw.navigationVersion;
  delete raw.scenarioId;
  delete raw.activeScenario;
  delete raw.policies;
  delete raw.freeConnectionTiles;
  return raw;
}

const summaryStats = (values) => {
  if (!values.length) return { n: 0, median: 0, p95: 0, fps: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1)];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    n: sorted.length,
    median: Number(median.toFixed(2)),
    p95: Number(p95.toFixed(2)),
    fps: sum > 0 ? Number(((1000 * sorted.length) / sum).toFixed(1)) : 0,
  };
};

const getMetricMap = async (cdp) => {
  const { metrics } = await cdp.send("Performance.getMetrics");
  return Object.fromEntries(metrics.map(m => [m.name, m.value]));
};

const collectHeap = async (cdp) => {
  await cdp.send("HeapProfiler.collectGarbage");
  const { usedSize } = await cdp.send("Runtime.getHeapUsage");
  return Number((usedSize / (1024 * 1024)).toFixed(2));
};

const profiles = ci
  ? [
      { key: "390-webgl", width: 390, height: 844, light: false, mobile: true },
      { key: "320-light", width: 320, height: 680, light: true, mobile: true },
      { key: "667-light", width: 667, height: 375, light: true, mobile: true },
      { key: "1366-light", width: 1366, height: 768, light: true, mobile: false },
    ]
  : [
      { key: "390-webgl", width: 390, height: 844, light: false, mobile: true },
      { key: "320-light", width: 320, height: 680, light: true, mobile: true },
      { key: "390-light", width: 390, height: 844, light: true, mobile: true },
      { key: "667-light", width: 667, height: 375, light: true, mobile: true },
      { key: "1366-light", width: 1366, height: 768, light: true, mobile: false },
    ];

const tabCycles = ci ? 4 : 6;
await mkdir(out, { recursive: true });

const results = { before, ci, url: baseUrl, profiles: {} };

for (const profile of profiles) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--disable-dev-shm-usage",
      ...(profile.light
        ? ["--disable-webgl", "--disable-gpu"]
        : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    ],
  });

  const report = { ...profile, errors: [], checks: {} };
  const press = (loc) => (profile.mobile ? loc.tap() : loc.click());

  try {
    const context = await browser.newContext({
      viewport: { width: profile.width, height: profile.height },
      hasTouch: profile.mobile,
      isMobile: profile.mobile,
      deviceScaleFactor: 1,
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(75000);
    page.on("pageerror", e => report.errors.push(String(e)));
    await page.route("https://**", r => r.abort());
    await page.addInitScript((g) => {
      if (!sessionStorage.started) {
        localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(g));
        sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
        sessionStorage.started = "yes";
      }
    }, makeFixture());

    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");

    await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
    await page.getByTestId("campus-command-dock").waitFor({ state: "visible" });
    if (profile.key === "390-webgl" && !before) {
      assert.equal(await page.getByTestId("atlas-meter").count(), 0, "meter must stay hidden without ?prestazioni=1");
    }

    // 1. Cold entry into Tecnologie.
    const coldT0 = await page.evaluate(() => performance.now());
    await press(page.getByTestId("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }));
    const scroll = page.getByTestId("technology-map-scroll");
    await scroll.waitFor({ state: "visible" });
    if (!profile.light) {
      await scroll.locator('[data-portrait-state="ready"] img').first().waitFor({ timeout: 90000 });
    }
    const coldStats = await page.evaluate(async (t0) => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return {
        coldEntryMs: Math.round(performance.now() - t0),
        domNodes: document.querySelectorAll("*").length,
        techNodes: document.querySelectorAll(".aurelia-tech-map-node").length,
        edges: document.querySelectorAll(".aurelia-tech-map-edges > path[data-edge]").length,
      };
    }, coldT0);
    assert.equal(coldStats.techNodes, model.TECH.length);
    assert.equal(coldStats.edges, model.TECH.reduce((sum,t)=>sum+t.need.length,0));
    report.checks.cold = coldStats;
    await page.screenshot({ path: `${out}/${profile.key}-entry.png`, animations: "disabled" });

    // 2. Warm entry (switch Campus -> Tecnologie).
    await press(page.getByTestId("campus-command-dock").getByRole("button", { name: "Campus", exact: true }));
    await page.waitForTimeout(150);
    const warmT0 = await page.evaluate(() => performance.now());
    await press(page.getByTestId("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }));
    await scroll.waitFor({ state: "visible" });
    const warmEntryMs = await page.evaluate(async (t0) => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return Math.round(performance.now() - t0);
    }, warmT0);
    report.checks.warmEntryMs = warmEntryMs;

    // 3. Pan & 2-finger pinch benchmark with CDP layout/style counters and RAF sampler.
    const box = await scroll.boundingBox();
    const cx = Math.round(box.x + box.width * 0.5);
    const cy = Math.round(box.y + box.height * 0.48);

    await page.evaluate(() => {
      window.__techPerfFrames = [];
      window.__techPerfLast = undefined;
      window.__techPerfRunning = true;
      const tick = (now) => {
        if (!window.__techPerfRunning) return;
        if (window.__techPerfLast !== undefined) window.__techPerfFrames.push(now - window.__techPerfLast);
        window.__techPerfLast = now;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const mBefore = await getMetricMap(cdp);

    if (profile.mobile) {
      const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      // 14-step pan
      await touch("touchStart", [{ id: 1, x: cx, y: cy }]);
      for (let i = 1; i <= 14; i++) {
        await touch("touchMove", [{ id: 1, x: cx - i * 5, y: cy - (i % 3) * 3 }]);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd", []);
      // 16-step 2-finger pinch across overview -> route -> detail -> route
      const halfSpan = Math.min(80, Math.max(40, Math.round(box.width * 0.24)));
      await touch("touchStart", [{ id: 1, x: cx - halfSpan, y: cy }, { id: 2, x: cx + halfSpan, y: cy }]);
      for (const factor of [0.85, 0.72, 0.60, 0.52, 0.58, 0.72, 0.88, 1.0, 1.12, 1.24, 1.32, 1.20, 1.08, 0.96, 0.92, 1.0]) {
        const d = Math.max(12, Math.round(halfSpan * factor));
        await touch("touchMove", [{ id: 1, x: cx - d, y: cy }, { id: 2, x: cx + d, y: cy }]);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd", []);
    } else {
      // Desktop drag + ctrl-wheel zoom sequence
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      for (let i = 1; i <= 14; i++) {
        await page.mouse.move(cx - i * 8, cy - (i % 3) * 4);
        await page.waitForTimeout(16);
      }
      await page.mouse.up();
      await page.keyboard.down("Control");
      for (const deltaY of [180, 180, 180, -180, -180, -180, -180, 180]) {
        await page.mouse.wheel(0, deltaY);
        await page.waitForTimeout(20);
      }
      await page.keyboard.up("Control");
    }

    await page.waitForTimeout(120);
    const mAfter = await getMetricMap(cdp);
    const frameIntervals = await page.evaluate(() => {
      window.__techPerfRunning = false;
      return window.__techPerfFrames;
    });
    const gesture = {
      ...summaryStats(frameIntervals),
      layoutDelta: Math.round((mAfter.LayoutCount ?? 0) - (mBefore.LayoutCount ?? 0)),
      recalcDelta: Math.round((mAfter.RecalcStyleCount ?? 0) - (mBefore.RecalcStyleCount ?? 0)),
    };
    const overflow = await page.evaluate(() => {
      const els = ["body", ".aurelia-technology-workbench", ".aurelia-atlas-stage"];
      return els.flatMap(sel => [...document.querySelectorAll(sel)])
        .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map(el => ({ cls: el.className, sw: el.scrollWidth, cw: el.clientWidth }));
    });
    assert.deepEqual(overflow, [], `overflow in ${profile.key}: ${JSON.stringify(overflow)}`);
    report.checks.gesture = gesture;

    // 4. Memory stability across repeated tab switches.
    const heapCheckpoints = [{ cycle: 0, heapMiB: await collectHeap(cdp), domNodes: await page.evaluate(() => document.querySelectorAll("*").length) }];
    for (let i = 1; i <= tabCycles; i++) {
      for (const tabName of ["Ricerca", "Bilancio", "Campus", "Tecnologie"]) {
        await press(page.getByTestId("campus-command-dock").getByRole("button", { name: tabName, exact: true }));
        await page.waitForTimeout(60);
      }
      await scroll.waitFor({ state: "visible" });
      if (i % 2 === 0 || i === tabCycles) {
        heapCheckpoints.push({
          cycle: i,
          heapMiB: await collectHeap(cdp),
          domNodes: await page.evaluate(() => document.querySelectorAll("*").length),
        });
      }
    }
    const heapDeltaMiB = Number((heapCheckpoints.at(-1).heapMiB - heapCheckpoints[0].heapMiB).toFixed(2));
    assert.ok(heapDeltaMiB < 15, `excessive heap growth on ${profile.key}: ${heapDeltaMiB} MiB`);
    report.checks.memory = { checkpoints: heapCheckpoints, heapDeltaMiB };

    // 5. Interruption & recovery (390 WebGL and 667 light).
    if (profile.key === "390-webgl" || profile.key === "667-light") {
      const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      const b = await scroll.boundingBox();
      const tx = Math.round(b.x + b.width * 0.5);
      const ty = Math.round(b.y + b.height * 0.45);
      // Mid-pinch touchCancel must not leave pointer map or gesturing flag stuck.
      await touch("touchStart", [{ id: 1, x: tx - 40, y: ty }, { id: 2, x: tx + 40, y: ty }]);
      await touch("touchMove", [{ id: 1, x: tx - 56, y: ty }, { id: 2, x: tx + 56, y: ty }]);
      await touch("touchCancel", []);
      const stuckAfterCancel = await scroll.evaluate(el => el.dataset.gesturing ?? null);
      if (!before) assert.equal(stuckAfterCancel, null, "gesturing flag must clear after touchCancel");

      // Simulated visibilitychange during hidden app switch.
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
        document.dispatchEvent(new Event("visibilitychange"));
        Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
        document.dispatchEvent(new Event("visibilitychange"));
      });

      // Recovery: select scaleup, rotate viewport 390x844 -> 844x390 -> 390x844, preserve selection.
      const scaleup = page.getByTestId("tech-node-scaleup");
      await scaleup.evaluate(n => n.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
      await press(scaleup);
      assert.equal(await scaleup.getAttribute("aria-pressed"), "true");

      if (profile.key === "390-webgl") {
        await page.screenshot({ path: `${out}/390-recovery-selected.png`, animations: "disabled" });
        await page.setViewportSize({ width: 844, height: 390 });
        await page.waitForTimeout(220);
        assert.equal(await page.getByTestId("tech-node-scaleup").getAttribute("aria-pressed"), "true");
        await page.screenshot({ path: `${out}/390-recovery-rotated.png`, animations: "disabled" });
        const rotOverflow = await page.evaluate(() => document.body.scrollWidth > document.body.clientWidth + 1);
        assert.equal(rotOverflow, false, "rotation overflow");
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(220);
        assert.equal(await page.getByTestId("tech-node-scaleup").getAttribute("aria-pressed"), "true");
        await page.screenshot({ path: `${out}/390-recovery-restored.png`, animations: "disabled" });
      }
      report.checks.recovery = { cancelCleared: stuckAfterCancel === null, selectionPreserved: true };
    }

    await context.close();

    // 6. Legacy save boot + real unlock + reload persistence (on 390-light or 320-light in CI).
    if (profile.key === (ci ? "320-light" : "390-light")) {
      const legacyCtx = await browser.newContext({ viewport: { width: profile.width, height: profile.height }, hasTouch: true, isMobile: true });
      const lp = await legacyCtx.newPage();
      lp.setDefaultTimeout(60000);
      lp.on("pageerror", e => report.errors.push("legacy: " + String(e)));
      await lp.route("https://**", r => r.abort());
      await lp.addInitScript((g) => {
        if (!sessionStorage.started) {
          localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(g));
          sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
          sessionStorage.started = "yes";
        }
      }, makeLegacyFixture());
      await lp.goto(baseUrl, { waitUntil: "domcontentloaded" });
      await lp.getByTestId("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }).tap();
      await lp.getByTestId("technology-map-scroll").waitFor({ state: "visible" });
      assert.equal(await lp.locator(".aurelia-tech-map-node").count(), model.TECH.length);
      await lp.getByTestId("tech-node-gmp").tap();
      await lp.getByTestId("tech-map-open-detail").tap();
      await lp.getByTestId("tech-gmp").getByRole("button", { name: /^Sblocca ·/ }).tap();
      await lp.getByTestId("technology-celebration").waitFor({ state: "visible" });
      await lp.reload({ waitUntil: "domcontentloaded" });
      await lp.getByTestId("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }).tap();
      await lp.getByTestId("technology-map-scroll").waitFor({ state: "visible" });
      assert.equal(await lp.getByTestId("tech-node-gmp").getAttribute("data-state"), "owned");
      assert.equal(await lp.getByTestId("technology-celebration").count(), 0);
      report.checks.legacySave = { migrated: true, unlockedAndPersisted: true, noReplayOnReload: true };
      await legacyCtx.close();
    }

    // 7. Opt-in ?prestazioni=1 atlas meter check (TECH.8 only, on 390-webgl).
    if (profile.key === "390-webgl" && !before) {
      const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
      const mp = await mCtx.newPage();
      mp.setDefaultTimeout(75000);
      mp.on("pageerror", e => report.errors.push("meter: " + String(e)));
      await mp.route("https://**", r => r.abort());
      await mp.addInitScript((g) => {
        if (!sessionStorage.started) {
          localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(g));
          sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
          sessionStorage.started = "yes";
        }
      }, makeFixture());
      const meterUrl = baseUrl + (baseUrl.includes("?") ? "&" : "?") + "prestazioni=1";
      await mp.goto(meterUrl, { waitUntil: "domcontentloaded" });
      await mp.getByTestId("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }).tap();
      await mp.getByTestId("technology-map-scroll").locator('[data-portrait-state="ready"] img').first().waitFor({ timeout: 90000 });
      const meter = mp.getByTestId("atlas-meter");
      await meter.waitFor({ state: "visible" });
      await meter.locator("#start").tap();
      await mp.waitForTimeout(350);
      await mp.getByTestId("technology-map").getByRole("button", { name: "Inquadra tutto" }).tap();
      await mp.waitForTimeout(250);
      await mp.getByTestId("technology-map").getByRole("button", { name: "Aumenta zoom" }).tap();
      await mp.waitForTimeout(250);
      await meter.locator("#start").tap();
      const text = await meter.locator("output").textContent();
      for (const expected of ["FPS", "Mediana", "p95", "Ingresso", "Nodi " + model.TECH.length]) {
        assert.ok(text?.includes(expected), `atlas meter missing '${expected}': ${text}`);
      }
      await mp.screenshot({ path: `${out}/390-meter.png`, animations: "disabled" });
      await meter.locator("#close").tap();
      await meter.locator("section").waitFor({ state: "hidden" });
      report.checks.atlasMeter = { output: text.trim() };
      await mCtx.close();
    }

    assert.deepEqual(report.errors, [], `errors in ${profile.key}: ${report.errors.join("; ")}`);
    results.profiles[profile.key] = report;
    await writeFile(`${out}/${profile.key}.json`, JSON.stringify(report, null, 2));
    console.log(profile.key, "cold=" + coldStats.coldEntryMs + "ms", "warm=" + warmEntryMs + "ms",
      "layoutDelta=" + gesture.layoutDelta, "recalcDelta=" + gesture.recalcDelta,
      "median=" + gesture.median + "ms", "p95=" + gesture.p95 + "ms", "heapDelta=" + heapDeltaMiB + "MiB");
  } finally {
    await browser.close();
  }
}

await writeFile(`${out}/summary.json`, JSON.stringify(results, null, 2));
console.log("TECH.8 perf ok:", out);
