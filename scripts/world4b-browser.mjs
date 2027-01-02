// Run scripts/world4b-fixture.mjs into the same directory first.
// AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/world4b-browser.mjs [directory] [width] [choice|low|paidBefore|missBefore|recovery]
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const out = process.argv[2] || "test-results/world4b";
const widths = process.argv[3] ? [Number(process.argv[3])] : [320, 390, 1280];
const paths = ["choice", "low", "paidBefore", "missBefore", "recovery"].filter(
  (key) => !process.argv[4] || process.argv[4] === key,
);
assert.ok(paths.length);
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const save = async (name) => JSON.parse(await readFile(out + "/" + name + ".json", "utf8"));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function visit(width, path) {
  const seed = await save(path);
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
  async function shot(name, el, block = "center") {
    await id("campus-feedback").waitFor({ state: "hidden" });
    await page.evaluate(() => document.fonts.ready);
    await el.evaluate((n, block) => n.scrollIntoView({ block, behavior: "instant" }), block);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const overflow = await page.evaluate(() =>
      Array.from(document.querySelectorAll("body,.winter-entry,.winter-card,.winter-card *"))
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

  async function board() {
    await press(button("Contratti", id("campus-command-dock")));
    const tab = page.locator('[data-station-tab="offers"]');
    if ((await tab.getAttribute("aria-pressed")) !== "true") await press(tab);
    const opener = id("winter-open");
    await opener.waitFor();
    assert.ok((await opener.boundingBox()).height >= 44);
    await press(opener);
    await id("winter-card").waitFor();
  }
  const compare = async (expected) => {
    const live = await read();
    for (const key of ["week", "api", "cash", "rngState", "winter", "pendingCash"])
      assert.deepEqual(live[key], expected[key], key);
  };
  try {
    await page.addInitScript((g) => {
      if (sessionStorage.started) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(g));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }, seed);
    assert.ok((await page.goto(url, { waitUntil: "domcontentloaded" }))?.ok());
    await id("campus-command-dock").waitFor();
    await compare(seed);
    const card = id("winter-card"),
      ticket = id("pharmacy-ticket");
    if (path === "choice") {
      await board();
      await press(id("pharmacy-expand"));
      await press(id("pharmacy-rounds"));
      assert.match(await card.innerText(), /S255 e S262/);
      await shot("rounds", id("pharmacy-offer"));
      await press(button("Decido più tardi"));
      await compare(seed);
      await press(id("pharmacy-expand"));
      await press(id("pharmacy-departure"));
      assert.match(await id("pharmacy-estimate").innerText(), /57 su 64/);
      await id("pharmacy-product").selectOption(seed.products[1].id);
      assert.match(await id("pharmacy-estimate").innerText(), /66 su 64/);
      await compare(seed);
      assert.match(await card.innerText(), /1[.]216[.]000/);
      assert.ok((await id("pharmacy-sign").boundingBox()).height >= 44);
      await shot("choice", id("pharmacy-offer"));
      await press(id("pharmacy-sign"));
      await ticket.waitFor();
      const booked = await save("paidBooked");
      await compare(booked);
      assert.equal(await id("pharmacy-sign").count(), 0);
      await shot("booked", card, "start");
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campus-command-dock").waitFor();
      await compare(booked);
      await press(button("Apri bilancio", id("atelier-command-deck")));
      await press(button("Mercato", page.getByRole("group", { name: "Sezioni bilancio" })));
      await id("product-pickup").waitFor();
      assert.match(await id("product-pickup").innerText(), /64 confezioni a S255/);
      assert.match(await id("product-pickup").locator("..").innerText(), /52 \/ 68/);
      await shot("stock", id("product-pickup"));
    } else if (path === "low") {
      await board();
      assert.equal(await id("pharmacy-offer").count(), 0);
      assert.match(await id("cash-cover").innerText(), /41[.]311/);
      await shot("low", card, "start");
      await press(id("winter-buy"));
      await id("winter-prepared").waitFor();
      assert.equal((await read()).cash, 41311);
    } else if (path === "recovery") {
      await board();
      assert.match(await ticket.innerText(), /Saltato/);
      assert.match(await ticket.innerText(), /Consegnate/);
      await shot("recovery", card, "start");
      await compare(seed);
    } else {
      const name = path === "paidBefore" ? "paid" : "miss";
      const expected = await save(name);
      await board();
      await shot(path, card, "start");
      await press(button("Avanza di una settimana"));
      await page.waitForFunction(
        (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week === w,
        expected.week,
      );
      await compare(expected);
      const after = await read();
      assert.deepEqual(
        after.products.map((p) => p.stock),
        expected.products.map((p) => p.stock),
      );
      assert.equal(after.lastWeekSummary.cashFlow.reconciliation, 0);
      assert.match(await ticket.innerText(), name === "paid" ? /Consegnate 64/ : /57 su 64/);
      await shot(name, card, "start");
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campus-command-dock").waitFor();
      await compare(expected);
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    await page.screenshot({ path: out + "/" + width + "-" + path + "-error.png" });
    console.log(errors);
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const width of widths) for (const path of paths) await visit(width, path);
} finally {
  await browser.close();
}
