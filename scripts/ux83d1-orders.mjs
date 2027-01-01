import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { twoLines } from "./ux83-fixture.mjs";
const [folder = "test-results/ux83d1", size = "390", profile = "orders"] = process.argv.slice(2);
const width = Number(size),
  height = { 320: 680, 390: 844, 667: 375, 1280: 800 }[width],
  mobile = width < 1000;
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const game = twoLines();
const [first, second] = game.jobs;
if (profile === "names") {
  second.client = first.client;
  second.due = first.due;
}
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width, height },
  isMobile: mobile,
  hasTouch: mobile,
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(45000);
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
const id = (name) => page.getByTestId(name);
const button = (name) => page.getByRole("button", { name, exact: true });
const press = (el) => (mobile ? el.tap() : el.click());
const tap = (name) => press(id(name));
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
const snap = async (name) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(140);
  await page.screenshot({ path: folder + "/" + name + ".png", animations: "disabled" });
  console.log(width, name);
  const overflow = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "body,.aurelia-contract-drawer,.aurelia-dispatch,.dispatch-ticket,.aurelia-material-grid,.aurelia-material-card,.stock-stepper,.job-supplies",
      ),
    ]
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
  );
  assert.deepEqual(overflow, []);
};
const step = async () => {
  const week = (await read()).week;
  await press(button("Avanza di una settimana"));
  await page.waitForFunction(
    (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week > w,
    week,
  );
  return read();
};
const enter = () =>
  press(id("campus-command-dock").getByRole("button", { name: "Contratti", exact: true }));
const close = () => press(button("Chiudi scheda commessa"));
try {
  await page.addInitScript((seed) => {
    if (sessionStorage.started) return;
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    sessionStorage.started = "yes";
  }, game);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await enter();
  const before = await read();
  if (profile === "management") {
    await press(button("Gestione"));
    await id("contract-jobs").locator("summary").filter({ hasText: second.client }).click();
    await tap("job-stock");
    await id("materials-return").waitFor();
    assert.equal(await page.locator("#contract-material-job").inputValue(), second.id);
    await tap("materials-return");
    await id("job-stock").waitFor({ state: "visible" });
    assert.equal(
      await id("job-stock").evaluate((el) => el.closest("[data-job-id]").dataset.jobId),
      second.id,
    );
    await press(button("Torna alla bacheca"));
  }
  await tap("board-lines");
  const peer = id("dispatch-peer"),
    target = id("dispatch-target");
  await peer.waitFor();
  await snap("01-lines");
  assert.equal(await target.getAttribute("data-working"), "true");
  assert.equal(await peer.getAttribute("data-working"), "false");
  assert.equal(await peer.getAttribute("data-job-id"), second.id);
  assert.match(await peer.innerText(), /Mancano materiali/);
  await press(peer.getByTestId("dispatch-stock"));
  await id("contract-materials").waitFor();
  const select = page.locator("#contract-material-job");
  assert.equal(await select.inputValue(), second.id);
  if (profile === "names") {
    const options = await select.locator("option").allTextContents();
    assert.equal(new Set(options).size, 2);
    await select.selectOption(first.id);
    assert.equal(await id("material-order-min-api").count(), 0);
    await select.selectOption(second.id);
  }
  if (profile === "stale") {
    await tap("materials-auto-buy");
    await step();
    await page.getByText(/Questo lotto è uscito/).waitFor();
    assert.equal(await id("material-order-min-api").count(), 0);
    await snap("expired");
    await tap("materials-return");
    await id("active-job").waitFor();
    assert.equal(await id("active-job").getAttribute("data-job-id"), second.id);
    assert.deepEqual(errors, []);
    console.log("OK stale");
  } else {
    await snap("02-stock");
    assert.deepEqual(await read(), before);
    await tap("material-order-min-api");
    await page.waitForFunction(
      (cash) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash < cash,
      before.cash,
    );
    const bought = await read();
    assert.deepEqual([bought.api, bought.cash, bought.autoBuy], [2, before.cash - 7800, false]);
    assert.equal(await id("material-order-min-api").count(), 0);
    await snap("03-bought");
    await tap("materials-return");
    await id("queued-job").waitFor();
    assert.equal(await id("queued-job").getAttribute("data-job-id"), second.id);
    await tap("compare-job");
    await target.waitFor();
    assert.equal(await target.getAttribute("data-job-id"), second.id);
    assert.deepEqual(
      await page
        .locator(".dispatch-ticket")
        .evaluateAll((els) => els.map((el) => el.dataset.working)),
      ["true", "true"],
    );
    await snap("04-ready");
    await close();
    const result = await step();
    assert.equal(result.api, 0);
    assert.ok(result.jobs.every((j) => j.progress > 0 && j.materialsReserved));
    await snap("05-work");
    for (let i = 0; i < 2; i++) await step();
    const saved = await read();
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("atelier-command-deck").waitFor();
    const restored = await read();
    assert.deepEqual(
      [restored.week, restored.cash, restored.api, restored.jobs.map((j) => j.id)],
      [saved.week, saved.cash, saved.api, saved.jobs.map((j) => j.id)],
    );
    assert.equal(restored.week, before.week + 3);
    assert.deepEqual(errors, []);
    console.log("OK", width, profile, restored.week);
  }
} catch (e) {
  console.error(errors);
  await snap("failure").catch(() => {});
  throw e;
} finally {
  await browser.close();
}
