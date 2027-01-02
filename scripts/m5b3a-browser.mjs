// AURELIA_TEST_URL=http://127.0.0.1:4832/aurelia/ node scripts/m5b3a-browser.mjs [folder] [width]
import assert from "node:assert/strict";
import { demo } from "./m5b3a-fixture.mjs";
import { runJourneys } from "./world2-browser.mjs";

async function walk({ page, id, read, press, week, menu, settle, snapshot }) {
  console.log("apertura", page.viewportSize().width);
  page.setDefaultTimeout(240000);
  const g = await read();
  const special = g.jobs.find((j) => j.contractKind === "specialist");
  const room = g.rooms.find((r) => r.type === "verification");
  const panel = id("verification-panel");
  const shot = async (label) => {
    await settle();
    await panel.evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const bad = await panel.evaluate((el) =>
      [el, ...el.querySelectorAll("*")]
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => [n.tagName, n.className, n.scrollWidth, n.clientWidth]),
    );
    assert.deepEqual(bad, []);
    await snapshot(label);
  };
  const open = async () => {
    await press("board-lines");
    await id("dispatch-verification").waitFor();
    await press("dispatch-verification");
    await panel.waitFor();
  };
  const toggle = async (on) => {
    await press(on ? "verification-on" : "verification-off");
    await page.waitForFunction(
      ({ id, on }) =>
        !JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).rooms.find((r) => r.id === id)
          .verificationPaused === on,
      { id: room.id, on },
    );
    assert.deepEqual((await read()).jobs, g.jobs);
    assert.equal((await read()).cash, g.cash);
  };
  await open();
  const ticket = id("verification-order-" + special.id);
  assert.match(await ticket.innerText(), /Sala verifiche/);
  assert.match(
    await id("verification-forecast").innerText(),
    /Solo laboratorio\s*1\s*Con delega\s*2/,
  );
  await shot("02-delega");
  await toggle(false);
  assert.match(await ticket.innerText(), /Laboratorio/);
  await shot("01-laboratorio");
  console.log("ricarica partita");
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  console.log("partita caricata");
  assert.ok((await read()).rooms.find((r) => r.id === room.id).verificationPaused);
  await menu();
  await open();
  await toggle(true);
  console.log("ricarica partita");
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  console.log("partita caricata");
  console.log("avanzamento");
  const next = await week(g.week + 1);
  assert.equal(next.productionReport.deliveries.length, 2);
  assert.ok(next.productionReport.qcByRoom[room.id] > 0);
  await settle();
  await snapshot("03-campus");
  await menu();
  await open();
  assert.match(await id("verification-delivered").innerText(), /Siena Labs/);
  await shot("04-esito");
  await page.keyboard.press("Escape");
  await menu();
  await press("board-deliveries");
  await settle();
  await snapshot("05-consegne");
}
await runJourneys("m5b3a", { verifiche: [() => demo().before, walk] }, [[320, 680]]);
