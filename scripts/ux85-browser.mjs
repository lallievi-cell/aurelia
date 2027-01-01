// Run after ux85-paired.mjs --quick --second --saves <directory>. Use exactly the games written by that run.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

import { load } from "./aurelia-test-loader.mjs";
const { licenseValue } = load("src/tycoon/model.ts");
const { remainingStudy } = load("src/tycoon/engine/researchDossier.ts");

const folder = process.argv[2] || "test-results/ux85";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";

await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function investigate(game, run) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(75000);
  const id = (name) => page.getByTestId(name);
  const button = (name, root = page) => root.getByRole("button", { name, exact: true });
  const tab = (name) => button(name, id("campus-command-dock")).tap();
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const snap = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      name,
    );
    await page.screenshot({ path: folder + "/" + name + ".png", animations: "disabled" });
  };
  const focus = async (target) => {
    await target.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  };
  try {
    await page.addInitScript((seed) => {
      if (sessionStorage.started) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }, game);
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await run({ page, tab, id, button, read, snap, focus });
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

try {
  const saved = async (name) =>
    JSON.parse(
      await readFile((process.argv[3] || folder + "/saves") + "/" + name + ".json", "utf8"),
    );
  const patent = await saved("patent"),
    approved = await saved("approved"),
    replenished = await saved("stock");
  const p = patent.pipeline[0];
  const decision = async ({ tab, id, button }) => {
    await tab("Ricerca");
    await button("Gestione").tap();
    await id("rd-jump-" + p.id).tap();
    return id("research-status-" + p.id);
  };
  await investigate(patent, async (ui) => {
    const { page, id, read, snap, focus } = ui;
    const report = await decision(ui);
    const before = await read();
    await report.locator(".rd-license summary").tap();
    const compare = id("license-compare");
    await compare.waitFor();
    await focus(compare);
    const amount = licenseValue(p, patent);
    assert.ok((await compare.innerText()).includes(amount.toLocaleString("it-IT")));
    assert.ok(
      (await compare.innerText()).includes(remainingStudy(patent, p).cost.toLocaleString("it-IT")),
    );
    const preview = await read();
    for (const field of ["cash", "week", "rngState", "pipeline"])
      assert.deepEqual(preview[field], before[field]);
    await snap("licenza");
    await id("license-accept").tap();
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).pipeline[0].stage === "licensed",
    );
    const result = await read();
    assert.equal(result.cash, before.cash + amount);
    assert.equal(result.stats.licenses, before.stats.licenses + 1);
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("campus-command-dock").waitFor();
    assert.equal((await read()).pipeline[0].stage, "licensed");
    assert.equal((await read()).cash, result.cash);
  });
  await investigate(approved, async (ui) => {
    const { page, read, button, id, snap, focus } = ui;
    await decision(ui);
    const launch = button("Metti in commercio");
    await id("launch-supply-preview").waitFor();
    await focus(launch);
    await snap("lancio");
    await launch.tap();
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).products.length === 1,
    );
    const result = await read();
    assert.equal(result.products[0].code, p.code);
    assert.equal(result.pipeline[0].stage, "launched");
    assert.equal(result.stats.licenses, 0);
    assert.ok(replenished.products[0].stock > result.products[0].stock);
  });
  await investigate(replenished, async ({ page, tab, button, id, focus, snap }) => {
    await tab("Ricerca");
    await page
      .getByRole("group", { name: "Azioni ricerca" })
      .getByRole("button", { name: /^Archivio/ })
      .tap();
    // A single archived project has no filter bar.
    await id("study-archive").waitFor();
    await button("Dossier " + p.code).tap();
    const supply = id("product-supply-card-" + replenished.products[0].id);
    await supply.waitFor();
    await focus(supply);
    assert.match(await supply.innerText(), /100% del valore base/);
    const income = replenished.lastWeekSummary.revenue.commerce;
    assert.ok(income > 0);
    assert.ok(
      (await id("last-product-revenue").innerText()).includes(income.toLocaleString("it-IT")),
    );
    await snap("scorte");
    const product = replenished.products[0];
    await id("visit-market-" + product.id).tap();
    const higher = id("raise-" + product.id);
    await higher.waitFor();
    await focus(higher);
    assert.match(await higher.innerText(), /105%/);
    await higher.tap();
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).products[0].price === 105,
    );
    assert.ok(
      (await id("last-product-revenue").innerText()).includes(income.toLocaleString("it-IT")),
    );
    await snap("prezzi");
  });
  const followup = await saved("second-approved");
  await investigate(followup, async ({ tab, button, read, page, id, snap, focus }) => {
    const project = followup.pipeline.at(-1);
    await tab("Ricerca");
    await button("Gestione").tap();
    await id("rd-jump-" + project.id).tap();
    const before = await read();
    const share = id("launch-market-share");
    await share.waitFor();
    await focus(share);
    const preview = await share.innerText();
    assert.ok(preview.includes(before.playerShare.toLocaleString("it-IT") + "% →"));
    assert.match(preview, /tutti i tuoi farmaci/);
    await snap("secondo-farmaco");
    await button("Metti in commercio").tap();
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).products.length === 2,
    );
    const result = await read();
    assert.ok(result.playerShare > before.playerShare);
    assert.ok(preview.includes("→ " + result.playerShare.toLocaleString("it-IT") + "%"));
    assert.equal(result.products[0].stock, before.products[0].stock);
  });
  console.log("UX8.5 · licenza, rilancio del salvataggio, lancio e riordino completati");
} finally {
  await browser.close();
}
