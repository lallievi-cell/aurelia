// AURELIA_TEST_URL=http://127.0.0.1:4871/aurelia/ node scripts/world4a-rush-browser.mjs test-results/world4a [320|390|1280]
import assert from "node:assert/strict";
import { runJourneys } from "./world2-browser.mjs";
import { demo } from "./world4a-fixture.mjs";

const scenario = demo();

function journey(swap) {
  return async ({ page, press, read, id, week, snapshot, settle, menu, sign, center }) => {
    const shot = async (name, panel) => {
      await settle();
      if (panel) await center(id(panel));
      const overflow = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '.line-change,.change-estimate,.change-projection,.change-heading,.change-started,[data-testid="winter-card"]',
          ),
        )
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.className),
      );
      assert.deepEqual(overflow, []);
      await snapshot(name);
    };

    await page.waitForFunction(() => {
      const canvas = document.querySelector('[data-testid="campus-scene"] canvas');
      return JSON.parse(canvas?.dataset.renderStats || "{}").frames > 0;
    });
    const start = await read();
    const nara = start.jobs.find((j) => j.clientId === "nara");
    const quill = start.offers.find((o) => o.clientId === "quill" && o.clauses.rush);
    assert.equal(quill.expires, start.week);
    const offers = page.locator('[data-station-tab="offers"]');
    if ((await offers.getAttribute("aria-pressed")) !== "true") await press(offers);
    await press("winter-open");
    await press("winter-rush");
    const signed = await sign(quill);
    assert.equal(signed.due, 55);
    assert.equal((await read()).cash, scenario.accepted.cash);

    if (swap) {
      await press("board-lines");
      const panel = id("line-change");
      await id("plan-line-change").waitFor();
      assert.match(await panel.innerText(), /Quill/);
      assert.match(await panel.innerText(), /Nara/);
      await shot("scambio", "line-change");
      await press("plan-line-change");
      await id("undo-line-change").waitFor();
      assert.equal((await read()).jobs.find((j) => j.id === nara.id).handoff.jobId, quill.id);
      await press("undo-line-change");
      await id("plan-line-change").waitFor();
      assert.ok(!(await read()).jobs.find((j) => j.id === nara.id).handoff);
      await press("plan-line-change");
      await id("undo-line-change").waitFor();
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campus-command-dock").waitFor();
      const restored = await read();
      // An unstarted order omits the default until the next save after loading.
      const orders = restored.jobs.map((j) => ({ materialsReserved: false, ...j }));
      assert.deepEqual(orders, scenario.switched.jobs);
      assert.equal(restored.cash, scenario.switched.cash);
      await menu();
      await press("board-lines");
      await id("undo-line-change").waitFor();
      await shot("scambio-prenotato", "line-change");
    }

    const after = await week(51);
    assert.equal(after.productionReport.deliveries[0].jobId, nara.id);
    assert.equal(!!after.jobs.find((j) => j.id === quill.id).switchSetup, swap);
    if (swap) {
      await id("change-started").waitFor();
      await shot("scambio-inizio", "change-started");
    }
    await page.keyboard.press("Escape");

    const checkpoints = swap
      ? { 54: scenario.peak, 60: scenario.after }
      : { 54: scenario.queued, 60: scenario.late };
    let penalties = after.lastWeekSummary.expenses.penalties;
    for (let w = 52; w <= 60; w++) {
      const g = await week(w, w === 55 ? /Rinuncia al contributo/ : undefined);
      assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
      penalties += g.lastWeekSummary.expenses.penalties;
      if (w === 52)
        assert.equal(g.productionReport.switchTime?.[nara.roomId] ?? 0, swap ? 0.25 : 0);
      const expected = checkpoints[w];
      if (expected) {
        assert.equal(g.cash, expected.cash);
        assert.deepEqual(g.winter, expected.winter);
      }
      const urgent = w === (swap ? 53 : 59);
      const final = w === (swap ? 60 : 57);
      if (urgent || final) {
        const [d] = g.productionReport.deliveries;
        assert.equal(d.jobId, urgent ? quill.id : nara.id);
        assert.equal(d.lotNumber, urgent ? 1 : 3);
        assert.equal(d.onTime, final || swap);
        if (urgent || swap) {
          if (!(await id("board-deliveries").isVisible())) await menu();
          await press("board-deliveries");
          await shot(!swap ? "coda-ritardo" : urgent ? "scambio-consegna" : "scambio-nara");
          await page.keyboard.press("Escape");
        }
      }
    }
    assert.equal(penalties, swap ? 0 : 49340);
    assert.equal((await read()).jobs.length, 0);
  };
}

await runJourneys(
  "world4a",
  {
    scambio: [() => scenario.rush, journey(true)],
    coda: [() => scenario.rush, journey(false)],
  },
  [[320, 680]],
);
