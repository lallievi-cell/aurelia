// AURELIA_TEST_URL=http://127.0.0.1:4793/aurelia/ node scripts/m5b2b-browser.mjs
import assert from "node:assert/strict";
import { example } from "./m5b2b-fixture.mjs";
import { runJourneys } from "./world2-browser.mjs";

async function watch({ page, press, id, read, snapshot, menu, settle, week, center }) {
  const state = await read();
  const room = state.rooms.find((r) => r.type === "automation");
  const pilot = state.rooms.find((r) => r.type === "pilot");
  const selected = async () => (await read()).rooms.find((r) => r.id === room.id).automationTarget;
  const panel = id("automation-panel");
  const show = async (name) => {
    await settle();
    if (name === "01-linea") {
      const action = await id("automation-connect").boundingBox();
      const dock = await id("campus-command-dock").boundingBox();
      assert.ok(
        action.height >= 44 && action.y + action.height <= (dock?.y ?? page.viewportSize().height),
        JSON.stringify({ action, dock }),
      );
    } else await center(panel);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    const bad = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          "[data-testid=room-management],[data-testid=automation-panel],.signal-choice,.signal-estimate,.signal-action,.signal-info,.signal-room",
        ),
      )
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => n.className),
    );
    assert.deepEqual(bad, []);
    await snapshot(name);
  };
  await press("board-lines");
  await press("dispatch-automation");
  await panel.waitFor();
  assert.match(await panel.innerText(), /Quill/);
  assert.match(await id("automation-estimate").innerText(), /S45.*S44/s);
  await show("01-linea");
  await press("automation-connect");
  await id("automation-off").waitFor();
  assert.equal(await selected(), pilot.id);
  assert.equal((await read()).cash, state.cash);
  await show("02-collegata");
  await press("automation-off");
  await id("automation-connect").waitFor();
  assert.equal(await selected(), undefined);
  await press("automation-connect");
  await id("automation-off").waitFor();
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  assert.equal(await selected(), pilot.id);
  const next = await week(43);
  assert.equal(next.productionReport.supervision.centerId, room.id);
  assert.equal(next.productionReport.deliveries[0].client, "Quill");
  await menu();
  await press("board-lines");
  await press("dispatch-automation");
  await id("automation-log").waitFor();
  await show("03-turno");
  await press("automation-visit");
  await id("automation-back").waitFor();
  await press("automation-back");
  await id("automation-log").waitFor();
  await page.keyboard.press("Escape");
  await settle();
  await snapshot("04-campus");
  const end = await week(44, /Non rilanciare/);
  assert.equal(end.productionReport.deliveries[0].client, "Quill");
  assert.equal(end.productionReport.deliveries[0].lotNumber, 2);
  assert.ok(end.productionReport.deliveries[0].onTime);
  if (!(await id("board-deliveries").isVisible())) await menu();
  await press("board-deliveries");
  await settle();
  await snapshot("05-quill");
}
await runJourneys("m5b2b", { centro: [() => example(79), watch] });
