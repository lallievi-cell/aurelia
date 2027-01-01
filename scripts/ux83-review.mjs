// Exploratory check. Compare the displayed forecasts with the next real turns.
// See docs/implementation/UX8.3-verifica.md for acceptance criteria.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

import { fresh, oneOrder, twoLines } from "./ux83-fixture.mjs";

const m = load("src/tycoon/model.ts");
const folder = process.argv[2] || "test-results/ux83-review";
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
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await run({ page, tab, id, button, read, snap, advance });
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

try {
  await investigate(twoLines(), async ({ page, id, tab, button, snap, advance }) => {
    await tab("Contratti");
    await id("board-lines").tap();
    await id("dispatch-peer").waitFor();
    await id("dispatch-peer").scrollIntoViewIfNeeded();
    assert.match(await id("dispatch-peer").innerText(), /Mancano materiali/);
    console.log(
      "E03",
      await id("dispatch-target").innerText(),
      await id("dispatch-peer").innerText(),
    );
    await snap("orders-before");
    await button("Chiudi scheda commessa").tap();
    const state = await advance();
    assert.ok(state.jobs[0].progress > 0);
    assert.equal(state.jobs[1].progress, 0);
    console.table(
      state.jobs.map((j) => ({
        client: j.client,
        progress: j.progress,
        issue: m.productionStatus(state, j).issue,
      })),
    );
    await id("board-job").filter({ hasText: "Lumen" }).tap();
    const card = page.getByTestId(/^(active|queued)-job$/).filter({ hasText: "Lumen" });
    console.log("E03", await card.innerText());
    await snap("orders-after");
  });
  await investigate(oneOrder(), async ({ page, id, tab, read, snap }) => {
    await tab("Contratti");
    await id("priority-order").tap();
    console.log("E05", await id("queued-job").innerText());
    await id("job-stock").tap();
    const min = id("material-order-min-api");
    await min.scrollIntoViewIfNeeded();
    assert.ok(await min.isEnabled());
    assert.ok(await id("material-order-api").isDisabled());
    await snap("stock-min");
    await min.tap();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).api === 1);
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("atelier-command-deck").waitFor();
    const after = await read();
    assert.deepEqual([after.api, after.cash, after.autoBuy], [1, 0, false]);
    assert.equal(m.productionStatus(after, after.jobs[0]).blocked, false);
    console.log("E05", after.api, after.cash, after.autoBuy);
  });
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
    console.log("E09", await panel.innerText());
    await snap("repay");
    await id("debt-confirm").tap();
    assert.equal((await read()).finance.loan, 150000);
    for (let i = 1; i <= 2; i++)
      console.log("E09", i, (await advance()).lastWeekSummary.expenses.interest);
  });
  await investigate(fresh(), async ({ page, id, tab, button, snap }) => {
    await tab("Tecnologie");
    await button("Catalogo", id("technology-console")).tap();
    const search = page.locator("#technology-search");
    for (const [term, required] of [
      ["secondo progetto", "Lancio globale"],
      ["farmacia", "Brevetti"],
    ]) {
      await search.fill(term);
      const cards = page.locator("article[data-tech-state]");
      const link = cards
        .locator(".aurelia-tech-prerequisites")
        .getByRole("button", { name: new RegExp(required) });
      await link.tap();
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
          ),
      );
      console.log(
        "R3",
        term,
        required,
        await search.inputValue(),
        await cards.evaluateAll((els) => els.map((e) => e.dataset.testid)),
      );
      await snap(term.split(" ")[0]);
    }
  });
} finally {
  await browser.close();
}
