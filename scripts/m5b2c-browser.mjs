// AURELIA_TEST_URL=http://127.0.0.1:4803/aurelia/ node scripts/m5b2c-browser.mjs
import assert from "node:assert/strict";
import { demo, room } from "./m5b2c-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { runJourneys } from "./world2-browser.mjs";
async function walk({ page, id, read, press, snapshot, week, settle, menu, btn }) {
  const g = await read(),
    plant = room(g);
  assert.equal(g.week, 77);
  const show = async (name) => {
    await settle();
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    const bad = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          ".selector-board,.selector-controls,.selector-ticket,.selector-result,.line-change,.aurelia-personnel-gallery",
        ),
      )
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => n.className),
    );
    assert.deepEqual(bad, []);
    await snapshot(name);
  };
  const open = async () => {
    await press("board-lines");
    await press("dispatch-selector");
    await id("selector-result").waitFor();
  };
  await open();
  assert.match(await id("selector-target").innerText(), /Oster & Vale.*S82.*S80/s);
  await show("01-scelta");
  const box = await id("selector-deadlines").boundingBox(),
    dock = await id("campus-command-dock").boundingBox();
  assert.ok(
    box.height >= 44 && box.y > 0 && box.y + box.height <= (dock?.y ?? page.viewportSize().height),
    JSON.stringify({ box, dock }),
  );
  const policy = async (mode) => {
    await press("selector-" + mode);
    await page.waitForFunction(
      ({ room, policy }) =>
        (JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).rooms.find((r) => r.id === room)
          ?.linePolicy ?? "manual") === policy,
      { room: plant.id, policy: mode },
    );
  };
  await policy("rush");
  await policy("manual");
  await policy("deadlines");
  assert.equal((await read()).cash, g.cash);
  await show("02-scadenze");
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  assert.equal(room(await read()).linePolicy, "deadlines");
  const change = await week(78);
  assert.equal(change.productionReport.lineChanges[0].delegated, true);
  await menu();
  await open();
  assert.match(await id("selector-result").innerText(), /Cambio in corso/);
  await show("03-cambio");
  await page.keyboard.press("Escape");
  await show("04-impianto");
  const turn = await week(79);
  assert.ok(turn.productionReport.switchTime[plant.id] > 0);
  const paid = await week(80);
  assert.ok(paid.productionReport.deliveries.some((d) => d.client === "Oster & Vale" && d.onTime));
  await menu();
  await press("board-deliveries");
  await show("05-incasso");
  await press(btn("Staff", id("campus-command-dock")));
  await press("personnel-recruit");
  const filter = page.getByRole("combobox", { name: "Ruolo candidato" });
  const role = ["qa", "scientist", "commercial", "operator"].find(
    (k) => !paid.candidates.some((c) => c.role === k),
  );
  await filter.selectOption(role);
  await id("recruit-next").waitFor();
  assert.match(await id("recruit-next").innerText(), /prevista a S[0-9]+/);
  await show("06-candidati");
}
await runJourneys("m5b2c", { flessibili: [() => operate(demo(), 0), walk] });
