// Run scripts/m5b3b-fixture.mjs into the same directory first.
// AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/m5b3b-browser.mjs [directory] [width] [same|higher]
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const out = process.argv[2] || "test-results/m5b3b";
const widths = process.argv[3] ? [Number(process.argv[3])] : [320, 390, 1280];
const paths = ["same", "higher"].filter((key) => !process.argv[4] || process.argv[4] === key);
assert.ok(paths.length);
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const save = async (name) => JSON.parse(await readFile(out + "/" + name + ".json", "utf8"));
const seed = await save("ready");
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
          'body,[data-testid^="product-supply-card-"],[data-testid="product-receipt"],[data-testid="product-receipt"] *,[data-testid="staff-posts"],.rd-prices,.ms-panel,.ms-panel *',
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
    for (const field of [
      "week",
      "cash",
      "products",
      "marketStudy",
      "rngState",
      "playerShare",
      "portfolioVersion",
    ])
      assert.deepEqual(state[field], expected[field], field);
    assert.equal(state.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.equal(state.lastWeekSummary.revenue.commerce, state.products[0].lastSale.revenue);
  }

  const panel = card.getByTestId("market-study");
  const toggle = panel.locator(".ms-toggle");
  async function advance(week) {
    await press(button("Avanza di una settimana"));
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week === w,
      week,
      { timeout: 13000 },
    );
  }
  const open = async () => {
    if ((await toggle.getAttribute("aria-expanded")) !== "true") await press(toggle);
  };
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

    await market();
    await open();
    const before = await save("before");
    const report = await save("report");
    if (path === "same") {
      await shot("01-domanda", panel);
      await press(id("start-market"));
      await press(id("cancel-market"));
      compare(await read(), seed);
    }
    await press(id("start-market"));
    await id("cancel-market").waitFor();
    compare(await read(), before);
    if (path === "same") await shot("02-studio", panel);
    await advance(report.week);
    await id("scenario-85").waitFor();
    compare(await read(), report);
    assert.match(await id("market-cover").innerText(), /26–28/);
    if (path === "same") await shot("03-stime", panel);
    await press(id("scenario-100"));
    assert.match(await id("market-cover").innerText(), /bastare/);
    compare(await read(), report);
    if (path === "higher") {
      await shot("04-prezzo", panel);
      await press(id("apply-scenario"));
      assert.equal((await read()).products[0].price, 100);
    } else {
      await press(id("scenario-85"));
    }
    for (let i = 1; i <= 6; i++) {
      await advance(report.week + i);
      assert.equal((await read()).products[0].marketReport.observations.length, i);
      if (i === 3 && path === "same") {
        await shot("05-meta", panel);
        await page.reload({ waitUntil: "domcontentloaded" });
        await id("campus-command-dock").waitFor();
        await market();
        await open();
        assert.equal((await read()).products[0].marketReport.observations.length, i);
      }
    }
    const final = await save(path === "same" ? "after" : "higher");
    compare(await read(), final);
    await shot(path === "same" ? "06-vendite" : "07-alternativa", panel);
    const score = await id("market-score").innerText();
    assert.match(score, path === "same" ? /25 su 28/ : /24 su 24/);
    if (path === "higher") {
      assert.match(score, /Al 100% · 24 richieste/);
      assert.match(score, /scarto 0/);
      await press(id("scenario-85"));
      assert.match(await id("market-score").innerText(), /26 richieste ricostruite/);
      await shot("09-riferimento", panel);
    }
    await press(panel.locator(".ms-notes summary"));
    await shot("08-ipotesi-" + path, panel.locator(".ms-notes"));
    await press(id("repeat-market"));
    await id("cancel-market").waitFor();
    await press(id("cancel-market"));
    compare(await read(), final);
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
