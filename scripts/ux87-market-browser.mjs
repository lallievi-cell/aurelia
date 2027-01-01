// Inputs are the same earned saves as ux85-browser.mjs. Raise the price and
// play until the audience actually runs out, then recover in the browser.
import { readFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const out = process.argv[2] || "test-results/ux87-market";
const source = process.argv[3] || "test-results/ux85/saves";
const width = Number(process.argv[4] || 390);
const older = process.argv.includes("--before");
const start = m.normalize(JSON.parse(await readFile(source + "/stock.json", "utf8")));
const product = start.products[0];
function unattended(g) {
  if (g.pendingDecision) g = m.resolveDecision(g, g.pendingDecision.choices[0].id);
  return m.tick(g);
}
const g = withoutFloating(() => {
  let game = m.setPrice(start, product.id, 160);
  for (let turn = 0; turn < 40 && game.playerShare > 0; turn++) game = unattended(game);
  assert.equal(game.playerShare, 0);
  assert.ok(game.products[0].stock > 5);
  return game;
});
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 680 : 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const id = (name) => page.getByTestId(name);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const step = async () => {
    await button("Avanza di una settimana").tap();
    return data();
  };
  const card = id("product-supply-card-" + product.id);
  const snap = async (label) => {
    await card.evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: out + "/" + width + "-" + label + ".png",
      animations: "disabled",
    });
    assert.ok(
      await card.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          el.getBoundingClientRect().right <= innerWidth + 1,
      ),
    );
  };
  await page.addInitScript((seed) => {
    if (sessionStorage.seeded) return;
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    sessionStorage.seeded = "yes";
  }, g);
  await page.route("https://fonts.**/*", (route) => route.abort());
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", {
    waitUntil: "domcontentloaded",
  });
  await button("Apri bilancio").tap();
  await page
    .getByRole("group", { name: "Sezioni bilancio" })
    .getByRole("button", { name: "Mercato" })
    .tap();
  await card.waitFor();
  const zero = await step();
  await snap("zero");
  console.log(
    "S",
    zero.week,
    "stock",
    g.products[0].stock,
    zero.products[0].stock,
    "sold",
    zero.products[0].lastSold,
    "revenue",
    zero.lastWeekSummary.revenue.commerce,
  );
  if (older) {
    assert.ok(zero.products[0].lastSold > 0 && zero.lastWeekSummary.revenue.commerce === 0);
  } else {
    assert.equal(zero.products[0].lastSold, 0);
    assert.equal(zero.products[0].stock, g.products[0].stock);
    await id("recover-price-" + product.id).tap();
    const discounted = await data();
    assert.equal(discounted.cash, zero.cash);
    assert.equal(discounted.week, zero.week);
    assert.equal(discounted.products[0].price, 85);
    assert.equal(discounted.products[0].stock, zero.products[0].stock);
    await snap("discount");
    const next = await step();
    assert.equal(next.playerShare, 0.15);
    assert.equal(next.products[0].lastSold, 0);
    // The earned save reaches the end of the patent during the price recovery.
    // Close the real decision through the UI and prove it did not award any sales.
    if (next.pendingDecision) {
      assert.equal(next.pendingDecision.id, "patent_countdown");
      const modal = id("campus-event");
      await modal.locator('[data-choice-id="archive_patent"]').tap();
      await id("confirm-event").tap();
      await modal.waitFor({ state: "detached" });
      const settled = await data();
      assert.equal(settled.pendingDecision, null);
      for (const key of ["week", "cash", "products", "playerShare"])
        assert.deepEqual(settled[key], next[key]);
      assert.equal(settled.science, next.science + 3);
    }
    const sold = await step();
    assert.equal(sold.products[0].lastSold, 2);
    assert.equal(sold.products[0].stock, zero.products[0].stock - 2);
    assert.ok(sold.lastWeekSummary.revenue.commerce > 0);
    await snap("sold");
    console.log(
      "S",
      sold.week,
      "stock",
      sold.products[0].stock,
      "sold",
      sold.products[0].lastSold,
      "revenue",
      sold.lastWeekSummary.revenue.commerce,
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
