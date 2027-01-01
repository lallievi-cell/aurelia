// WORLD.0 — inspect two points of a single earned career, in isolated browser contexts.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { player } from "./ux85-paired.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const out = process.argv[2] || "test-results/world0";
await mkdir(out, { recursive: true });

function snapshots() {
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", "sintesi", 2));
  assert.deepEqual(errors, []);
  const saves = new Map();
  function onWeek(_, g) {
    if (!g.stats.batches || g.pendingDecision || g.pipeline.some((p) => p.waiting)) return;
    const phase = g.products.length ? "vendita" : "avvio";
    if (!saves.has(phase)) saves.set(phase, structuredClone(g));
  }
  const patent = player(game, { onWeek }).earn();
  const result = player(m.normalize(JSON.parse(JSON.stringify(patent))), { onWeek }).fork(false);
  assert.equal(result.stage, "launched");
  assert.deepEqual([...saves.keys()], ["avvio", "vendita"]);
  return saves;
}
const saves = withoutFloating(snapshots);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function visit(phase, game, width, height) {
  const mobile = width === 390;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  const id = (name) => page.getByTestId(name);
  const button = (parent, name) => parent.getByRole("button", { name, exact: true });
  const dock = id("campus-command-dock");
  const prefix = out + "/" + phase + "-" + width;
  const radio = phase === "avvio" ? "on" : "off";
  const report = { phase, width, week: game.week, radio };
  let actions = 0;
  async function press(el) {
    await (mobile ? el.tap() : el.click());
    actions++;
  }
  async function snap(name, view) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: prefix + "-" + name + ".png", animations: "disabled" });
    const dimensions = await view.evaluate((el) => {
      const root = document.documentElement;
      return {
        page: root.scrollWidth - root.clientWidth,
        section: el.scrollWidth - el.clientWidth,
        overflow: [...el.querySelectorAll(".dispatch-client,.book-round,.rd-market")]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className),
      };
    });
    report[name] = { actions, ...dimensions };
    assert.ok(dimensions.page <= 1 && dimensions.section <= 1, JSON.stringify(report));
    assert.deepEqual(dimensions.overflow, []);
    actions = 0;
  }
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.addInitScript(
      ({ game, radio }) => {
        localStorage.setItem("aurelia-cdmo-v1", JSON.stringify({ ...game, guideHidden: true }));
        localStorage.setItem("pharma-campus-radio-popups", radio);
        sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      },
      { game, radio },
    );
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await dock.waitFor();
    await press(button(dock, "Contratti"));
    await press(button(id("contracts-console"), "Gestione"));
    await press(
      page
        .getByRole("navigation", { name: "Sezioni contratti" })
        .getByRole("button", { name: /^Clienti/ }),
    );
    const customers = id("contract-clients");
    await customers.waitFor();
    const rows = customers.locator(".dispatch-client");
    assert.equal(await rows.count(), game.clients.length);
    for (const client of game.clients) {
      const row = rows.filter({ hasText: client.name });
      assert.equal(await row.count(), 1);
      assert.ok((await row.innerText()).includes(Math.round(client.trust) + "%"));
    }
    const list = await customers.innerText();
    report.clients = game.clients.length;
    report.clientNotes = game.clients.filter((c) => list.includes(c.note)).length;
    report.clientActions = await customers.locator('a,button,[role="button"]').count();
    await snap("clienti", customers);
    await press(button(dock, "Bilancio"));
    const finance = id("finance-console");
    await finance.waitFor();
    const market = button(finance, "Mercato");
    report.directMarket = await market.isVisible();
    if (!report.directMarket) await press(button(finance, "Mostra finanza avanzata"));
    await press(market);
    const mna = id("finance-mna");
    await mna.waitFor();
    const text = await mna.innerText();
    for (const rival of game.rivals) {
      assert.ok(text.includes(rival.name) && text.includes(rival.note), rival.id);
    }
    if (game.products.length) await id("product-supply-card-" + game.products[0].id).waitFor();
    report.rivals = game.rivals.length;
    await snap("mercato", mna);
    const loaded = await page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    for (const key of ["week", "cash", "rngState", "clients", "rivals"])
      assert.deepEqual(loaded[key], game[key], key);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify(report));
  } finally {
    await page.close();
  }
}
try {
  for (const [phase, game] of saves)
    for (const [width, height] of [
      [390, 844],
      [1280, 800],
    ])
      await visit(phase, game, width, height);
} finally {
  await browser.close();
}
