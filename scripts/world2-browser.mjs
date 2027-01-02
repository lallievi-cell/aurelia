import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const { withoutFloating } = load("src/tycoon/floating.ts");
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
async function visit(browser, width, height, seed, check, backup, out) {
  const mobile = width < 768;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const id = (name) => page.getByTestId(name);
  const btn = (name, parent = page) => parent.getByRole("button", { name, exact: true });
  const press = async (target) => {
    const el = typeof target === "string" ? id(target) : target;
    await (mobile ? el.tap() : el.click());
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const prefix = out + "/" + width + "-";
  const snapshot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: prefix + name + ".png", animations: "disabled" });
    const bad = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          'body,.aurelia-contract-drawer,.aurelia-delivery-ticket,.aurelia-offer,[data-testid^="nara-"],[data-testid^="client-"],[data-testid^="offer-"],[data-testid^="renewal-"],[data-testid="relationship-change"],[data-testid="release-reservation"],[data-testid="campus-confirm"]',
        ),
      ]
        .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.dataset.testid || el.className, el.scrollWidth, el.clientWidth]),
    );
    assert.deepEqual(bad, [], name);
    console.log(width, name);
  };
  const menu = async () => press(btn("Contratti", id("campus-command-dock")));
  const settle = () => id("campus-feedback").waitFor({ state: "hidden" });
  const center = (el) => el.evaluate((n) => n.scrollIntoView({ block: "center" }));
  const open = async (o) => {
    const tab = page.locator('[data-station-tab="offers"]');
    if ((await tab.getAttribute("aria-pressed")) !== "true") await press(tab);
    await press(page.locator('[data-testid="board-offer"][data-offer-id="' + o.id + '"]'));
    await id("sign-offer").waitFor();
    assert.ok(await id("sign-offer").isEnabled());
  };
  const sign = async (o) => {
    await press("sign-offer");
    await page.locator('[data-testid="board-job"][data-job-id="' + o.id + '"]').waitFor();
    return (await read()).jobs.find((j) => j.id === o.id);
  };
  const week = async (w, decision) => {
    await press(btn("Avanza di una settimana"));
    await page.waitForFunction(
      (t) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week >= t,
      w,
    );
    if (decision) {
      const choice = id("event-choice").filter({ hasText: decision });
      await press(choice);
      await press("confirm-event");
      await id("confirm-event").waitFor({ state: "hidden" });
    }
    const g = await read();
    assert.equal(g.week, w);
    assert.ok(!g.pendingDecision);
    return g;
  };
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    assert.ok(
      response?.ok(),
      "Cannot load Pages build at " + url + " (HTTP " + response?.status() + ")",
    );
    await press("menu-load-game");
    const chooser = page.waitForEvent("filechooser");
    await press(btn("Importa backup JSON"));
    await (
      await chooser
    ).setFiles({
      name: "Aurelia.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(seed)),
    });
    await id("import-preview").waitFor();
    await press("import-confirm");
    if (backup) {
      const download = page.waitForEvent("download");
      await press(btn("Esporta"));
      const path = prefix + backup + ".json";
      await (await download).saveAs(path);
      const data = JSON.parse(await readFile(path, "utf8"));
      assert.equal(data.week, seed.week);
      assert.deepEqual(data.offers, JSON.parse(JSON.stringify(seed.offers)));
    }
    await press("load-slot-slot-1");
    await id("campus-command-dock").waitFor();
    assert.equal((await read()).week, seed.week);
    await menu();
    await check({ id, btn, press, read, snapshot, settle, center, open, sign, week, page, menu });
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(prefix, (await page.locator("body").innerText()).slice(-900));
    await page.screenshot({ path: prefix + "failure.png" });
    throw error;
  } finally {
    await page.close();
  }
}

export async function runJourneys(prefix, journeys, extraSizes = []) {
  const out = process.argv[2] || "test-results/" + prefix;
  await mkdir(out, { recursive: true });
  const routes = Object.entries(journeys).filter(
    ([name]) => !process.env.AURELIA_CASE || process.env.AURELIA_CASE === name,
  );
  assert.ok(routes.length);
  const fixtures = routes.map(([name, [generate, check]]) => ({
    name,
    seed: withoutFloating(generate),
    check,
  }));
  if (process.argv[3] === "--prepare") {
    for (const { name, seed } of fixtures)
      await writeFile(out + "/" + name + ".json", JSON.stringify(seed, null, 2));
    process.exit(0);
  }
  const dimensions = [
    ...extraSizes,
    [390, 844],
    [1280, 800],
  ].filter(([w]) => !process.argv[3] || w === Number(process.argv[3]));
  assert.ok(dimensions.length);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    for (const [width, height] of dimensions) {
      for (const { name, seed, check } of fixtures)
        await visit(browser, width, height, seed, check, name, out);
    }
  } finally {
    await browser.close();
  }
}
