import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts"),
  sim = load("src/tycoon/engine/simulator.ts");
const [out = "test-results/lab-journey", size = "320", scenario = "queue"] = process.argv.slice(2);
const width = Number(size),
  height = { 320: 680, 390: 844, 667: 375, 1366: 768 }[width],
  mobile = width < 1100;
let { game: g } = sim.setupPilot(m.newGame("Aurora", "sintesi", 2));
g.guideHidden = true;
g.lastEventWeek = g.week;
const offer = g.offers.find((o) => o.intro);
if (scenario !== "empty") {
  g = m.acceptOffer(g, offer.id);
  for (let i = 0; i < 8 && !g.stats.batches; i++) g = m.tick(g);
  if (scenario !== "tech") {
    g = m.buyTech(g, "scoperta");
    g = m.buyTech(g, "utilities");
    g = m.placeRoom(g, "discovery", 0, 5);
    const lab = g.rooms.find((r) => r.type === "discovery");
    g = m.installGear(g, lab.id, 0, "banco");
    g = m.assign(g, g.staff.find((s) => s.role === "scientist").id, lab.id);
    g = m.startProgram(g, "Infezioni", "chimica");
    assert.equal(typeof g, "object", String(g));
    g.science = 60;
    g.tech.push("piattaforma");
    g = m.startProgram(g, "Oncologia", "biologico");
    assert.equal(typeof g, "object", String(g));
    if (scenario === "events" || scenario === "dossier") {
      Object.assign(g.pipeline[0], { stage: "review", patented: true, reviewLeft: 1, authority: "EMA" });
      g.pipeline[1].stage = "failed";
      g.pipeline.push({ ...g.pipeline[1], id: "third", code: "AUR-142", stage: "licensed" });
    }
    if (scenario === "trial" || scenario === "agency") {
      Object.assign(g.pipeline[0], { stage: scenario === "trial" ? "phase3" : "dossier", waiting: true, patented: true });
      g.tech.push("licenze", "affari");
      g.mastered = ["affari"];
      if (scenario === "agency") {
        g = m.placeCorridors(g, [
          { c: 3, r: 6 },
          { c: 3, r: 7 },
        ]);
        g = m.placeRoom(g, "regulatory", 1, 7);
        g = m.installGear(g, g.rooms.at(-1).id, 0, "dossier");
        g.rooms.at(-1).slots[0].item.level = 2;
        assert.equal(m.reviewDuration(g, 10), 7);
      }
    }
    if (scenario === "parallel") {
      g = m.placeCorridors(g, [
        { c: 3, r: 6 },
        { c: 3, r: 7 },
      ]);
      g = m.placeRoom(g, "discovery", 0, 7);
      const second = g.rooms.at(-1);
      g = m.installGear(g, second.id, 0, "banco");
      g.staff.push({
        ...g.staff.find((s) => s.role === "scientist"),
        id: "extra",
        name: "Mia Sole",
        skill: 6,
        roomId: second.id,
      });
      assert.equal(m.researchPlan(g).labs.length, 2);
    }
    if (scenario === "staff") g = m.assign(g, g.staff.find((s) => s.role === "scientist").id, null);
  }
}
g.guideHidden = true;
g.lastEventWeek = g.week;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
page.setDefaultTimeout(55000);

await page.emulateMedia({ reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
await page.route("https://fonts.**/*", (route) => route.abort());
const id = (x) => page.getByTestId(x);
const press = (el) => (mobile ? el.tap() : el.click());
const tap = (x) => press(id(x));
const button = (name) => press(page.getByRole("button", { name, exact: true }));
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
const snap = async (name) => {
  await page.waitForTimeout(300);
  const issues = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "body,.aurelia-research-workbench,.aurelia-research-drawer,.rd-retail,.rd-prices,.rd-outlay,.rd-next,.rd-authorities,.rd-orders,.rd-route,.rd-market,.lab-command,.lab-shell,.lab-choice button,.lab-meta,.aurelia-program,.aurelia-atlas-command,.aurelia-atlas-selection,.aurelia-atlas-inspector",
      ),
    ]
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
  );
  await page.screenshot({ path: out + "/" + width + "-" + name + ".png", animations: "disabled", timeout: 60000 });
  console.log(width, name);
  assert.deepEqual(issues, []);
  assert.deepEqual(errors, []);
};
await page.addInitScript((game) => {
  if (!sessionStorage.started) {
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    sessionStorage.started = "yes";
  }
}, g);
try {
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", { waitUntil: "domcontentloaded" });
  const tab = (name) => press(id("campus-command-dock").getByRole("button", { name, exact: true }));
  const tool = (name) =>
    press(page.getByRole("group", { name: "Azioni ricerca" }).getByRole("button", { name: new RegExp("^" + name) }));
  const toLabs = async () => {
    await tab("Ricerca");
    await tool("Laboratori");
    await id("research-visual-labs").waitFor();
  };
  const close = () => button("Chiudi pannello ricerca");
  const [a, b] = g.pipeline;
  const drawer = id("research-map-drawer");
  const selected = async (p) => assert.equal(await id("study-order-" + p.id).getAttribute("data-active"), "true");
  const step = () => button("Avanza di una settimana");
  if (scenario === "filters") {
    await tab("Ricerca");
    await button("Gestione");
    await button("Fasi");
    const lifecycle = id("research-lifecycle"),
      stage = id("pipeline-stage-phase1");
    assert.equal(await lifecycle.locator("[data-testid^=pipeline-stage-]").count(), 11);
    await tap("pipeline-stage-phase1");
    assert.equal(await stage.getAttribute("aria-pressed"), "true");
    assert.ok((await stage.boundingBox()).height >= 44);
    await snap("stages");
    await button("Tutte le fasi");
    await press(lifecycle.locator("summary"));
    assert.equal(await stage.isVisible(), false);
    await press(id("research-strategy").locator("summary"));
    await snap("strategy");
  } else if (scenario === "trial") {
    await tab("Ricerca");
    await button("Gestione");
    await id("rd-jump-" + a.id).waitFor();
    await snap("planning");
    await tap("rd-jump-" + a.id);
    const report = id("research-status-" + a.id);
    await report.getByTestId("rd-advance").waitFor();
    await snap("trial");
    await report.locator(".rd-license summary").click();
    assert.equal((await read()).cash, g.cash);
    await report.getByTestId("rd-advance").click();
    const after = await read();
    assert.ok(["dossier", "failed"].includes(after.pipeline[0].stage));
    assert.equal(after.pipeline[1].stage, "discovery");
  } else if (scenario === "agency") {
    await tab("Ricerca");
    await tap("research-token-" + a.id);
    assert.ok(await id("rd-agency-fda").isDisabled());
    await tap("rd-agency-ema");
    assert.equal((await read()).cash, g.cash);
    await snap("agency");
    const duration = m.reviewDuration(g, 10);
    assert.ok((await id("rd-agency-ema").innerText()).includes(duration + " sett."));
    await tap("rd-advance");
    const after = await read();
    assert.equal(after.pipeline[0].authority, "EMA");
    assert.equal(after.pipeline[0].reviewLeft, duration);
    assert.equal(await drawer.evaluate((el) => el.scrollTop), 0);
    await snap("review");
  } else if (scenario === "parallel") {
    await toLabs();
    await selected(a);
    await selected(b);
    await button("Fai scorrere le settimane");
    await tap("research-priority-knowledge");
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).science > 60);
    await button("Metti in pausa");
    const paused = await read();
    assert.equal(paused.researchPriority, "knowledge");
    await snap("parallel");
    await close();
    await snap("pair");
    for (const p of [a, b]) {
      const token = id("research-token-" + p.id);
      if (width === 1366)
        assert.ok(
          await token.evaluate((el) => el.parentElement.scrollHeight <= el.parentElement.clientHeight + 1),
          "second study requires a nested scroll",
        );
      assert.ok(
        await token.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const label = el.querySelector("strong").getBoundingClientRect();
          return label.top >= box.top && label.bottom <= box.bottom && box.height >= 44;
        }),
        "project label escaped its button",
      );
    }
    await tool("Laboratori");
    await tap("research-priority-projects");
    await step();
    await page.waitForFunction((old) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week > old, paused.week);
    const next = await read();
    const deltas = next.pipeline.map((p, i) => p.progress - paused.pipeline[i].progress);
    assert.ok(deltas[0] > 0 && deltas[1] > deltas[0]);
  } else if (scenario === "tech") {
    await tab("Tecnologie");
    await press(
      id("technology-console")
        .getByRole("group", { name: "Vista tecnologie" })
        .getByRole("button", { name: "Catalogo", exact: true }),
    );
    await tap("unlock-research");
    assert.ok((await read()).tech.includes("scoperta"));
    await tap("research-priority-knowledge");
    assert.equal((await read()).researchPriority, "knowledge");
    await snap("tech");
  } else if (scenario === "dossier") {
    await tab("Ricerca");
    await tap("research-token-" + a.id);
    await id("research-program").waitFor();
    await step();
    await id("lab-result-notice").waitFor();
    assert.equal(await id("research-program").getAttribute("data-program-id"), a.id);
    await snap("live");
    await tap("lab-result-notice");
    await button("Torna a Dossier del programma");
    assert.equal(await id("research-program").getAttribute("data-program-id"), a.id);
    await button("Metti in commercio");
    await id("research-archived-dossier").waitFor();
    const product = (await read()).products.find((p) => p.code === a.code);
    assert.ok(product && product.patentLeft > 0);
    await close();
    await tool("Archivio");
    await button("In commercio");
    await button("Dossier " + a.code);
    const supply = id("product-supply-card-" + product.id);
    await supply.waitFor();
    assert.match(await supply.innerText(), /Prezzo/);
    await snap("launch");
    await tap("product-mode-outsource-" + product.id);
    assert.equal((await read()).products.find((p) => p.id === product.id).productionMode, "outsource");
    await button("Torna a Archivio");
    assert.equal(await page.getByRole("button", { name: "In commercio", exact: true }).getAttribute("aria-pressed"), "true");
    await button("Dossier " + a.code);
    await tap("visit-market-" + product.id);
    await id("raise-" + product.id).waitFor();
    await snap("market");
    await tap("raise-" + product.id);
    assert.equal((await read()).products.find((p) => p.id === product.id).price, 105);
    await tap("back-to-study-" + product.id);
    await id("research-archived-dossier").waitFor();
    assert.match(await supply.innerText(), /105/);
    await page.reload({ waitUntil: "domcontentloaded" });
    await tab("Ricerca");
    await tool("Archivio");
    await button("Dossier " + a.code);
    assert.match(await supply.innerText(), /105/);
    await snap("restored");
  } else {
    await toLabs();
    if (scenario === "queue") {
      await selected(a);
      await snap("labs");
      await tap("prefer-" + b.id);
      await selected(b);
      await snap("queue");
      await tap("research-priority-knowledge");
      assert.ok((await drawer.innerText()).includes("riparte " + b.code));
      await tap("research-priority-projects");
      await selected(b);
      await drawer.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await page.waitForTimeout(500);
      await snap("bench");
      await id("study-order-" + a.id).scrollIntoViewIfNeeded();
      const top = await drawer.evaluate((el) => el.scrollTop);
      await button("Dossier " + a.code);
      await id("research-program").waitFor();
      await button("Torna a Laboratori");
      assert.ok(Math.abs((await drawer.evaluate((el) => el.scrollTop)) - top) < 4, "drawer lost position");
      await selected(b);
      assert.equal((await read()).preferredStudyId, b.id);
      await page.reload({ waitUntil: "domcontentloaded" });
      await toLabs();
      await selected(b);
      await step();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).pipeline[1].progress > 0);
      assert.equal((await read()).pipeline[0].progress, 0);
      await tap("study-auto");
      await selected(a);
      await close();
      await button("Gestione");
      await id("research-lab-board").locator("summary").click();
      assert.equal(await id("research-lab-allocation").locator(":scope > div").count(), 3);
      await tap("prefer-" + b.id);
      await selected(b);
      await button("Dossier " + b.code);
      await page.waitForTimeout(300);
      assert.ok(
        await page
          .locator('[data-program-id="' + b.id + '"]')
          .first()
          .evaluate((e) => e.getBoundingClientRect().top < innerHeight),
      );
    } else if (scenario === "events" || scenario === "dossier") {
      await step();
      await id("lab-result-notice").waitFor();
      assert.ok(await id("research-visual-labs").isVisible());
      await snap("notice");
      await tap("lab-result-notice");
      await id("research-outcomes").waitFor();
      await snap("outcomes");
      await button("Dossier " + a.code);
      await id("research-program").waitFor();
      await button("Torna a Esiti scientifici");
      await button("Apri archivio");
      await button("Fermato");
      await snap("archive");
      await button("Dossier " + b.code);
      await id("research-archived-dossier").waitFor();
      await page.keyboard.press("Escape");
      assert.equal(await page.getByRole("button", { name: "Fermato", exact: true }).getAttribute("aria-pressed"), "true");
      await close();
      await tab("Campus");
      await tab("Ricerca");
      await id("research-map-scroll").waitFor();
      assert.equal(await id("research-outcome-alert").count(), 0);
    } else if (scenario === "staff") {
      const scientist = g.staff.find((s) => s.role === "scientist");
      await id("lab-assign-" + scientist.id).scrollIntoViewIfNeeded();
      await snap("missing");
      await tap("lab-assign-" + scientist.id);
      await selected(a);
      await drawer.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await page.waitForTimeout(700);
      await snap("team");
      await button("Vai al laboratorio nel campus");
      await id("room-management").waitFor();
      await snap("campus");
    } else {
      assert.ok(await id("unlock-research").isDisabled());
      await snap("empty");
      await tap("research-priority-knowledge");
      await close();
      await tool("Archivio");
      await snap("noarchive");
    }
  }
  assert.deepEqual(errors, []);
  console.log(width, scenario, "ok");
} catch (err) {
  console.log(errors, (await page.locator("body").innerText()).slice(-660));
  await page.screenshot({ path: out + "/" + width + "-failure.png" });
  throw err;
} finally {
  await browser.close();
}
