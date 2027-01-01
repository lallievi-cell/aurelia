// UX8.4 · phone regression for player vocabulary, catalogue navigation and real charges.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

import { fresh } from "./ux83-fixture.mjs";

const folder = process.argv[2] || "test-results/ux84";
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
  const advance = async () => {
    const week = (await read()).week;
    await button("Avanza di una settimana").tap();
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week > w,
      week,
    );
    return read();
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
    await run({ page, tab, id, button, read, snap, advance });
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

try {
  const menu = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await menu.goto(url, { waitUntil: "domcontentloaded" });
  await menu.getByTestId("menu-glossary").tap();
  const search = menu.getByRole("searchbox");
  for (const [text, entry] of [
    ["Come mai perdo soldi?", "mantenimento"],
    ["Come faccio ad assumere?", "assunzione"],
    ["Cos’è il Q.C.?", "sigla-qc"],
  ]) {
    await search.fill(text);
    const top = menu.locator(".atlas-entry").first();
    assert.equal(await top.getAttribute("data-testid"), "glossary-term-" + entry);
    await menu.screenshot({ path: folder + "/search-" + entry + ".png", animations: "disabled" });
    await search.press("Enter");
    await menu.getByTestId("glossary-detail").waitFor();
    await menu.screenshot({ path: folder + "/" + entry + ".png", animations: "disabled" });
    await menu.getByTestId("glossary-back-to-list").tap();
  }
  await menu.close();
  console.log("Glossario OK");
  await investigate(fresh(), async ({ page, id, tab, button, snap }) => {
    await tab("Tecnologie");
    await button("Catalogo", id("technology-console")).tap();
    const search = page.locator("#technology-search");
    for (const [term, required, linkName, origin] of [
      ["secondo progetto", "lancio", "Lancio globale", "piattaforma"],
      ["farmacia", "brevetti", "Brevetti", "clinica1"],
    ]) {
      await search.fill(term);
      const card = id("tech-" + origin);
      const link = card
        .locator(".aurelia-tech-prerequisites")
        .getByRole("button", { name: new RegExp(linkName) });
      await link.scrollIntoViewIfNeeded();
      await snap(term.split(" ")[0]);
      await link.tap();
      const target = id("tech-" + required);
      await target.waitFor();
      await page.waitForFunction(
        (t) => document.activeElement?.dataset.testid === t,
        "tech-" + required,
      );
      assert.equal(await search.inputValue(), "");
      await snap(required);
      await target.getByTestId("catalogue-return").tap();
      await page.waitForFunction(
        (t) => document.activeElement?.dataset.testid === t,
        "tech-" + origin,
      );
      assert.equal(await search.inputValue(), term);
      assert.ok(await card.isVisible());
    }
  });
  console.log("R3 OK");
  await investigate(fresh(), async ({ page, id, tab, button, read, snap, advance }) => {
    await tab("Bilancio");
    await button("Prestiti").tap();
    const panel = id("finance-debt-planner");
    const amount = page.locator("#debt-amount");
    await amount.fill("200000");
    await id("debt-confirm").tap();
    await button("Rimborso", panel).tap();
    await amount.fill("50000");
    await id("debt-confirm").scrollIntoViewIfNeeded();
    assert.match(await id("debt-this-week").innerText(), /155/);
    assert.match(await id("debt-next-week").innerText(), /340/);
    await snap("repay");
    await id("debt-confirm").tap();
    assert.equal((await read()).finance.loan, 150000);
    for (const charge of [155, 340])
      assert.equal((await advance()).lastWeekSummary.expenses.interest, charge);
  });
  console.log("E09 OK");
} finally {
  await browser.close();
}
