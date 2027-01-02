// First run scripts/world3a-fixture.mjs with the same directory.
// AURELIA_TEST_URL=http://127.0.0.1:4800/aurelia/ node scripts/world3a-browser.mjs [directory] [width] [research|stock|approved]
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const out = process.argv[2] || "test-results/world3a";
const widths = process.argv[3] ? [Number(process.argv[3])] : [390, 1280];
const routes = ["research", "stock", "approved"].filter(
  (key) => !process.argv[4] || process.argv[4] === key,
);
assert.ok(routes.length);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  // Layout-only is optional for an extra narrow viewport on a CPU renderer.
  args:
    process.env.AURELIA_LAYOUT_ONLY === "1"
      ? ["--disable-gpu", "--disable-webgl"]
      : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function test(width, key) {
  const seed = JSON.parse(await readFile(out + "/" + key + ".json", "utf8"));
  const mobile = width < 768;
  const page = await browser.newPage({
    viewport: { width, height: width <= 320 ? 680 : mobile ? 844 : 800 },
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const id = (name) => page.getByTestId(name);
  const button = (name, parent = page) => parent.getByRole("button", { name, exact: true });
  const press = (el) => (mobile ? el.tap() : el.click());
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const shot = async (name, el, block = "center") => {
    await id("campus-feedback").waitFor({ state: "hidden" });
    await page.evaluate(() => document.fonts.ready);
    await el.evaluate((n, block) => n.scrollIntoView({ block, behavior: "instant" }), block);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    const overflow = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          'body,[data-testid="area-pulse"],[data-testid="area-pulse"] *,[data-testid^="area-pick-"],[data-testid="research-new"],[data-testid^="product-supply-card-"],.rd-prices',
        ),
      )
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => [n.tagName, n.dataset.testid, n.className, n.clientWidth, n.scrollWidth]),
    );
    await page.screenshot({
      path: out + "/" + width + "-" + name + ".png",
      animations: "disabled",
    });
    assert.deepEqual(overflow, [], name);
    console.log(width, key, name);
  };
  const pulse = async (parent, state, area) => {
    const expected = m.marketPulse(state, area);
    const el = parent.getByTestId("area-pulse");
    await el.waitFor();
    assert.equal(await el.getAttribute("data-area"), area);
    assert.equal(await el.getAttribute("data-week"), String(state.week + 1));
    assert.equal(await el.getAttribute("data-index"), String(expected.index));
    assert.equal(await el.getAttribute("data-direction"), expected.direction);
    const text = await el.innerText();
    assert.ok(text.includes(expected.cause));
    assert.ok(text.includes("S" + expected.until));
    return el;
  };
  try {
    await page.route("https://fonts.**/*", (r) => r.abort());
    await page.addInitScript((seed) => {
      if (sessionStorage.started) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }, seed);
    assert.ok((await page.goto(url, { waitUntil: "domcontentloaded" }))?.ok());
    await id("campus-command-dock").waitFor();
    const before = await read();
    assert.equal(before.week, seed.week);
    assert.equal(before.demandVersion, 1);
    if (key === "research") {
      await press(button("Ricerca", id("campus-command-dock")));
      await press(button("Nuovo progetto", page.getByRole("group", { name: "Azioni ricerca" })));
      const form = id("research-new");
      await form.waitFor();
      const choices = form.locator('[data-testid^="area-pick-"]');
      assert.equal(await choices.count(), 8);
      for (const size of await choices.evaluateAll((nodes) =>
        nodes.map((n) => n.getBoundingClientRect().height),
      ))
        assert.ok(size >= 44);
      const areas = m.INDICATIONS.map((name, i) => ({
        name,
        i,
        score: m.marketPulse(before, name).index,
        trend: m.marketPulse(before, name).direction,
      })).sort((a, b) => b.score - a.score);
      assert.ok(areas[0].score > areas.at(-1).score);
      for (const [name, item] of [
        ["crescita", areas.find((a) => a.trend === "up") ?? areas[0]],
        ["calo", areas.filter((a) => a.trend === "down").at(-1) ?? areas.at(-1)],
      ]) {
        await press(id("area-pick-" + item.i));
        assert.equal(await id("area-pick-" + item.i).getAttribute("aria-pressed"), "true");
        const detail = await pulse(form, before, item.name);
        await shot(name, detail);
        console.log(item.name, item.score);
      }
      const after = await read();
      for (const field of ["week", "rngState", "marketSeed", "mod", "cash", "science", "pipeline"])
        assert.deepEqual(after[field], before[field]);
    } else if (key === "approved") {
      await press(button("Ricerca", id("campus-command-dock")));
      await press(button("Gestione"));
      await press(id("rd-jump-" + before.pipeline[0].id));
      const preview = id("launch-supply-preview");
      await preview.waitFor();
      await pulse(id("research-program"), before, before.pipeline[0].indication);
      await shot("lancio", preview);
      await press(button("Metti in commercio"));
      const after = await read();
      assert.equal(after.products.length, 1);
      assert.equal(after.pipeline[0].stage, "launched");
      assert.equal(
        after.products[0].weeklyDemand,
        m.productDemandAt(after, after.products[0], 100),
      );
    } else {
      const product = before.products[0];
      await press(button("Apri bilancio", id("atelier-command-deck")));
      await press(button("Mercato", page.getByRole("group", { name: "Sezioni bilancio" })));
      const card = id("product-supply-card-" + product.id);
      const verifyPrices = async (state) => {
        const p = state.products[0];
        const texts = await card.locator(".rd-prices > *").allInnerTexts();
        assert.equal(texts.length, 3);
        for (const [i, step] of [-5, 0, 5].entries()) {
          const price = m.listPrice(p.price + step);
          const quote = m.productSaleAt(state, p, price);
          const label = texts[i].replace(/\s+/g, " ");
          assert.ok(label.includes(price + "%"), label);
          assert.ok(label.includes(m.euro(quote.revenue)), label);
          assert.match(label, new RegExp("\\b" + quote.weeklyDemand + "\\b"));
        }
      };
      await pulse(card, before, product.indication);
      await verifyPrices(before);
      await shot("prezzi", card, "start");
      for (const [cmd, delta] of [
        ["raise", 5],
        ["lower", 0],
        ["lower", -5],
      ]) {
        await press(id(cmd + "-" + product.id));
        const current = await read();
        const p = current.products[0];
        assert.equal(p.price, product.price + delta);
        for (const field of ["stock", "lastSold", "weeklyDemand", "salesWeek"])
          assert.equal(p[field], product[field]);
        for (const field of ["cash", "week", "rngState"])
          assert.equal(current[field], before[field]);
        const demand = m.productDemandAt(current, p, p.price);
        assert.match(
          await card.locator(".rd-prices > div").innerText(),
          new RegExp("\\b" + demand + "\\b"),
        );
        await pulse(card, current, product.indication);
        await verifyPrices(current);
        if (delta > 0) await shot("aumento", card, "start");
        console.log(width, p.price, demand);
      }
      await shot("sconto", card, "start");
      const current = await read();
      const expected = m.productDemandAt(current, current.products[0], current.products[0].price);
      const quote = m.productSaleAt(current, current.products[0], current.products[0].price);
      await press(button("Avanza di una settimana"));
      await page.waitForFunction(
        (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week > w,
        current.week,
      );
      const next = await read();
      assert.equal(next.week, current.week + 1);
      assert.equal(next.products[0].weeklyDemand, expected);
      assert.equal(next.products[0].lastSold, expected);
      assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
      assert.equal(next.lastWeekSummary.revenue.commerce, quote.revenue);
      assert.ok(
        (await id("last-product-revenue").innerText()).includes(
          quote.revenue.toLocaleString("it-IT"),
        ),
      );
      await pulse(card, next, product.indication);
      await verifyPrices(next);
      await shot("vendita", card, "start");
      await shot("incasso", id("last-product-revenue"));
      console.log(width, "sold", next.week, expected, next.lastWeekSummary.revenue.commerce);
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campus-command-dock").waitFor();
      const restored = await read();
      for (const field of ["week", "rngState", "cash", "products", "demandVersion"])
        assert.deepEqual(restored[field], next[field]);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(width, key, errors, (await page.locator("body").innerText()).slice(-520));
    await page.screenshot({ path: out + "/" + width + "-" + key + "-failure.png" });
    throw error;
  } finally {
    await page.close();
  }
}
try {
  for (const width of widths) for (const key of routes) await test(width, key);
} finally {
  await browser.close();
}
