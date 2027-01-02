// Run scripts/world3b-fixture.mjs into the same directory first.
// AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/world3b-browser.mjs [directory] [width] [partial|partner|recovery|premium]
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const out = process.argv[2] || "test-results/world3b";
const widths = process.argv[3] ? [Number(process.argv[3])] : [320, 390, 1280];
const paths = ["partial", "partner", "recovery", "premium"].filter(
  (key) => !process.argv[4] || process.argv[4] === key,
);
assert.ok(paths.length);
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const save = async (name) => JSON.parse(await readFile(out + "/" + name + ".json", "utf8"));
const seed = await save("choice");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function visit(width, path) {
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
  const product = seed.products[0].id;
  const card = id("product-supply-card-" + product);
  const receipt = card.getByTestId("product-receipt");
  const summary = receipt.locator("summary");
  const details = receipt.getByTestId("product-breakdown");

  async function shot(name, el, block = "center") {
    await id("campus-feedback").waitFor({ state: "hidden" });
    await page.evaluate(() => document.fonts.ready);
    await el.evaluate((n, block) => n.scrollIntoView({ block, behavior: "instant" }), block);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const overflow = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          'body,[data-testid^="product-supply-card-"],[data-testid="product-receipt"],[data-testid="product-receipt"] *,[data-testid="staff-posts"],.rd-prices',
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
    console.log(width, path, name);
  }

  async function market() {
    await press(button("Apri bilancio", id("atelier-command-deck")));
    await press(button("Mercato", page.getByRole("group", { name: "Sezioni bilancio" })));
    await summary.waitFor();
    assert.equal(await details.isVisible(), false);
    assert.ok((await summary.boundingBox()).height >= 44);
  }

  function compare(state, expected) {
    for (const field of ["week", "cash", "products", "rngState", "playerShare", "portfolioVersion"])
      assert.deepEqual(state[field], expected[field], field);
    assert.equal(state.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.equal(state.lastWeekSummary.revenue.commerce, state.products[0].lastSale.revenue);
  }

  async function inspect(state) {
    const sale = state.products[0].lastSale;
    const before = await read();
    if (!(await details.isVisible())) await press(summary);
    await details.waitFor();
    const text = await receipt.innerText();
    for (const label of ["S" + sale.week, sale.price + "%", sale.revenue.toLocaleString("it-IT")])
      assert.ok(text.includes(label), label + " in " + text);
    const lost = sale.requested - sale.fromStock - sale.external;
    assert.deepEqual(
      await details.locator("dd").allInnerTexts(),
      [sale.reference, sale.requested, sale.stockBefore].map(String),
    );
    assert.deepEqual(
      await details.locator(".receipt-counts b").allInnerTexts(),
      [sale.fromStock, sale.external, lost].map(String),
    );
    assert.equal(await receipt.getAttribute("data-loss"), String(lost > 0));
    if (sale.shortage === "no-analyst") assert.match(text, /analista/i);
    if (sale.external) assert.match(text, /terzista/i);
    compare(await read(), before);
    return text;
  }

  async function advance(name) {
    const expected = await save(name);
    await press(button("Avanza di una settimana"));
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week === w,
      expected.week,
    );
    compare(await read(), expected);
    return inspect(expected);
  }

  try {
    await page.route("https://fonts.**/*", (r) => r.abort());
    await page.addInitScript((g) => {
      if (sessionStorage.started) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(g));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }, seed);
    assert.ok((await page.goto(url, { waitUntil: "domcontentloaded" }))?.ok());
    await id("campus-command-dock").waitFor();
    compare(await read(), seed);

    if (path === "recovery") {
      const analyst = seed.staff.find((s) => s.role === "qa");
      const room = seed.rooms.find((r) => r.type === "qc");
      await press(button("Staff", id("campus-command-dock")));
      await press(id("personnel-token-" + analyst.id));
      const assign = id("staff-post-" + room.id);
      await shot("analista", assign);
      await press(assign);
      assert.equal((await read()).staff.find((s) => s.id === analyst.id).roomId, room.id);
      await shot("incarico", assign);
      await press(button("Chiudi profilo"));
    }

    await market();
    if (path === "premium") {
      const premium = await save("premium");
      const target = premium.products[0].price;
      const receiptBefore = await inspect(seed);
      for (let price = seed.products[0].price; price < target; price += 5) {
        await press(id("raise-" + product));
      }
      compare(await read(), { ...seed, products: [{ ...seed.products[0], price: target }] });
      assert.equal(await inspect(seed), receiptBefore);
      await shot("listino", card, "start");
      await advance("premium");
      await shot("rincaro", receipt);
    } else if (path === "partner") {
      const mode = id("product-mode-outsource-" + product);
      const previous = await inspect(seed);
      await press(mode);
      assert.equal(await mode.getAttribute("aria-pressed"), "true");
      assert.equal(await inspect(seed), previous);
      compare(await read(), {
        ...seed,
        products: [{ ...seed.products[0], productionMode: "outsource" }],
      });
      await shot("esterno", mode);
      await advance("partner");
      await shot("terzista", receipt);
    } else if (path === "recovery") {
      await advance("recovery");
      await shot("recupero", receipt);
    } else {
      await shot("scelta", card, "start");
      const previous = await advance("partial");
      await shot("perdita", receipt);
      const sold = await read();
      await press(id("raise-" + product));
      compare(await read(), { ...sold, products: [{ ...sold.products[0], price: 90 }] });
      assert.equal(await inspect(sold), previous);
      await shot("prezzo", card, "start");
      await press(id("lower-" + product));
      compare(await read(), sold);
      await press(summary);
      assert.equal(await details.isVisible(), false);
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campus-command-dock").waitFor();
      compare(await read(), sold);
      await market();
      assert.equal(await inspect(sold), previous);
      await advance("empty");
      await shot("esaurito", receipt);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(width, path, errors, (await page.locator("body").innerText()).slice(-450));
    await page.screenshot({ path: out + "/" + width + "-" + path + "-failure.png" });
    throw error;
  } finally {
    await page.close();
  }
}

try {
  for (const width of widths) for (const path of paths) await visit(width, path);
} finally {
  await browser.close();
}
