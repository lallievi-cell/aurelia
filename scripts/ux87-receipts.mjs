// Historic contracts in isolated slots. The test visits both views of the same delivered lot.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { openContract } = load("src/tycoon/engine/workingCapital.ts");
const out = process.argv[2] || "test-results/ux87-receipts";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
async function check(mode, width, height) {
  const { game, errors } = setupPilot(m.newGame("Aurora", "sintesi", 2));
  assert.deepEqual(errors, []);
  let g = m.acceptOffer(game, game.offers[0].id);
  const advance = mode === "full" ? g.jobs[0].pay : 15000;
  g.jobs[0].payment = openContract(g, advance, 3);
  while (g.week < 10 && !g.stats.batches) g = m.tick(g);
  assert.equal(g.stats.batches, 1);
  const lot = g.productionReport.deliveries[0];
  assert.equal(lot.amountDue, lot.amount - advance);
  if (mode === "old") delete lot.amountDue;
  const mobile = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => errors.push(error.message));
  const id = (name) => page.getByTestId(name);
  const press = async (el) => {
    if (typeof el === "string") el = id(el);
    await (mobile ? el.tap() : el.click());
  };
  const image = async (name) => {
    await page.screenshot({
      path: out + "/" + mode + "-" + name + ".png",
      animations: "disabled",
      timeout: 60000,
    });
    assert.deepEqual(
      await page
        .locator('[data-testid="finance-receipt"],[data-testid="contract-deliveries"],body')
        .evaluateAll((nodes) =>
          nodes
            .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
            .map((n) => n.className),
        ),
      [],
    );
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  try {
    await page.addInitScript((game) => {
      if (sessionStorage.seeded) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.seeded = "true";
    }, g);
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await id("campus-command-dock").waitFor();
    const before = await read();
    await press(id("campus-command-dock").getByRole("button", { name: "Bilancio", exact: true }));
    const text = await id("finance-receipt").innerText();
    assert.equal(await id("finance-receipt").getAttribute("data-amount"), "0");
    if (mode === "old") assert.match(text, /Saldo da verificare/);
    else {
      assert.ok(text.includes(advance.toLocaleString("it-IT") + " € già anticipati"), text);
      if (mode === "partial")
        assert.ok(text.includes(lot.amountDue.toLocaleString("it-IT") + " € da incassare"), text);
      else assert.doesNotMatch(text, /da incassare/);
    }
    await image("finance");
    await press("finance-receipt");
    await id("contract-deliveries").waitFor();
    assert.equal(await id("delivery-cash").getAttribute("data-amount"), "0");
    assert.equal(Number(await id("delivery-terms").getAttribute("data-amount")), lot.amount);
    if (mode === "old")
      assert.match(await id("contract-deliveries").innerText(), /Controlla i crediti/);
    else
      assert.ok(
        (await id("delivery-advance").innerText()).includes(advance.toLocaleString("it-IT")),
      );
    if (mode === "partial")
      assert.ok(
        (await id("delivery-outstanding").innerText()).includes(
          lot.amountDue.toLocaleString("it-IT"),
        ),
      );
    else assert.equal(await id("delivery-outstanding").count(), 0);
    if (mode === "full") {
      assert.match(await id("delivery-ticket").innerText(), /Già pagato/);
      assert.doesNotMatch(await id("contract-deliveries").innerText(), /a credito|da incassare/);
    }
    await image("report");
    await press("delivery-finance");
    await id("finance-receipt").waitFor();
    assert.deepEqual(await read(), before);
    assert.deepEqual(errors, []);
    console.log("OK", mode, width, lot.amount, advance, lot.amountDue);
  } catch (e) {
    console.error(mode, (await page.locator("body").innerText()).slice(0, 540));
    await page.screenshot({ path: out + "/" + mode + "-failure.png" });
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const args of [
    ["partial", 390, 844],
    ["full", 320, 640],
    ["old", 1280, 800],
  ]) {
    if (!process.argv[3] || process.argv[3] === args[0]) await check(...args);
  }
} finally {
  await browser.close();
}
