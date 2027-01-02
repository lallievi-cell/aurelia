// AURELIA_TEST_URL=http://127.0.0.1:4796/aurelia/ node scripts/m5b2a-browser.mjs test-results/m5b2a [390|1280]
import assert from "node:assert/strict";
import { runJourneys } from "./world2-browser.mjs";
import { scenario } from "./m5b2a-fixture.mjs";

async function change({ page, press, read, id, week, snapshot, settle, menu }) {
  const shot = async (name) => {
    await settle();
    const overflow = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          ".line-change,.change-estimate,.change-projection,.change-heading,.change-started,.dispatch-ticket",
        ),
      )
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => n.className),
    );
    assert.deepEqual(overflow, []);
    await snapshot(name);
  };
  const start = await read(),
    [nara, lumen] = start.jobs;
  await press("board-lines");
  await id("plan-line-change").waitFor();
  assert.match(await id("line-change").innerText(), /Lumen/);
  await shot("01-scelta");
  await press("plan-line-change");
  await id("undo-line-change").waitFor();
  assert.equal((await read()).jobs[0].handoff.jobId, lumen.id);
  await press("undo-line-change");
  assert.deepEqual((await read()).jobs, start.jobs);
  await press("plan-line-change");
  assert.equal((await read()).cash, start.cash);
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  await menu();
  await press("board-lines");
  await id("undo-line-change").waitFor();
  await shot("02-prenotata");
  const after = await week(18);
  assert.equal(after.jobs[0].done, 1);
  assert.ok(after.jobs[1].switchSetup);
  assert.equal(after.productionReport.deliveries[0].jobId, nara.id);
  await id("change-started").waitFor();
  await shot("03-cambio");
  await page.keyboard.press("Escape");
  const working = await week(19, /Ripara con la squadra|Usa materiali meno pregiati/);
  assert.equal(working.productionReport.switchTime[nara.roomId], 0.25);
  const first = await week(20);
  assert.equal(first.productionReport.deliveries[0].jobId, lumen.id);
  assert.ok(first.productionReport.deliveries[0].onTime);
  if (!(await id("board-deliveries").isVisible())) await menu();
  await press("board-deliveries");
  await shot("04-lumen");
  await page.keyboard.press("Escape");
  for (let w = 21; w < 25; w++) await week(w);
  const end = await week(25);
  assert.equal(end.jobs.length, 0);
  assert.equal(end.productionReport.deliveries[0].jobId, nara.id);
  assert.ok(end.productionReport.deliveries[0].onTime);
  if (!(await id("board-deliveries").isVisible())) await menu();
  await press("board-deliveries");
  await shot("05-nara");
}
await runJourneys("m5b2a", { cambio: [scenario, change] });
