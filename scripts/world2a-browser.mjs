// WORLD.2a — run the Pages bundle with two earned, isolated careers.
// node scripts/world2a-browser.mjs test-results/world2a [390|1280|--prepare]
// Set AURELIA_CASE=siena or factory to repeat only that route.
import assert from "node:assert/strict";
import { runJourneys } from "./world2-browser.mjs";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./world2a-fixture.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const euros = (n) => n.toLocaleString("it-IT");
const m = load("src/tycoon/model.ts");
const { standing } = load("src/tycoon/engine/clientRelationship.ts");
const save = load("src/tycoon/save.ts");
const siena = (g) => g.clients.find((c) => c.id === "siena");
const proposal = (g) => g.offers.find((o) => o.clientId === "siena");

function factory() {
  const restore = installStorage();
  const settings = { difficulty: "sfida", maxTurns: 220, earlyLounge: false, compact: false };
  try {
    let snapshot;
    for (const [index, id] of ["officina", "crescita", "fabbrica"].entries()) {
      play(
        id,
        "slot-" + (index + 1),
        "sintesi",
        6,
        false,
        (g) => {
          if (id === "fabbrica" && g.week === 115) {
            assert.equal(g.scenario.stars, 2);
            snapshot = structuredClone({ ...g, scenarioCareer: save.getCareer() });
          }
        },
        settings,
      );
    }
    assert.ok(snapshot);
    return snapshot;
  } finally {
    restore();
  }
}

async function promotion({ id, press, read, snapshot, settle, center, open, sign, week, page }) {
  const start = await read();
  const first = proposal(start);
  assert.deepEqual(
    [start.week, siena(start).memory.closed, standing(siena(start)).level, first.batches],
    [35, 1, "occasional", 2],
  );
  await open(first);
  assert.equal(await id("offer-rank").innerText(), "Occasionale");
  assert.equal(await id("offer-flex").count(), 0);
  assert.equal(await id("offer-queue-warning").count(), 0);
  await press("client-open-offer");
  await id("client-profile").waitFor();
  assert.equal(await id("client-rank").getAttribute("data-rank"), "occasional");
  assert.match(await id("client-next-step").innerText(), /altri 2 lotti.*Fiducia richiesta 50/i);
  await snapshot("01-occasionale");
  await press("client-close");
  assert.equal((await sign(first)).due, start.week + first.dueWeeks);
  await press("priority-order");
  await id("job-promise").waitFor();
  await week(36);
  const firstLot = await week(37);
  assert.deepEqual(
    [firstLot.jobs[0].done, siena(firstLot).memory.closed, standing(siena(firstLot)).level],
    [1, 1, "occasional"],
  );
  await id("delivery-ticket").waitFor();
  assert.equal(await id("delivery-ticket").getAttribute("data-lot-id"), first.id + ":L001");
  assert.equal(await id("relationship-change").count(), 0);
  await settle();
  await center(id("delivery-ticket"));
  await snapshot("02-primo-lotto");
  await week(38);
  const end = await week(39);
  const c = siena(end);
  const lot = end.productionReport.deliveries[0];
  assert.deepEqual(
    [c.trust, c.memory.closed, standing(c).level, lot.promise.relationshipChange],
    [54, 2, "regular", "regular"],
  );
  assert.deepEqual(
    c.memory.history.map((h) => h.week),
    [39, 24],
  );
  await id("relationship-change").waitFor();
  assert.equal(await id("delivery-ticket").getAttribute("data-lot-id"), first.id + ":L002");
  assert.match(await id("relationship-change").innerText(), /abituale/i);
  await settle();
  await center(id("delivery-ticket"));
  await snapshot("03-promozione");
  await press("client-open-delivery");
  await id("client-profile").waitFor();
  assert.equal(await id("client-rank").getAttribute("data-rank"), "regular");
  assert.match(await id("client-next-step").innerText(), /partner/i);
  await snapshot("04-abituale");
  const o = proposal(end);
  assert.deepEqual(
    [o.clientDeal, o.batches, o.pay, o.dueWeeks, o.flexPay],
    ["return", 2, 328096, 10, Math.round(o.pay * 0.98)],
  );
  await press("client-next");
  await id("offer-flex").waitFor();
  assert.equal(await id("offer-rank").innerText(), "Abituale");
  const quote = async (flex) => {
    assert.equal(await id("offer-flex").getAttribute("aria-pressed"), String(flex));
    assert.ok(
      (await page.locator(".aurelia-offer-value").innerText()).includes(
        euros(flex ? o.flexPay : o.pay),
      ),
    );
    assert.equal(
      await page.locator(".aurelia-offer-kpi strong").first().innerText(),
      o.dueWeeks + Number(flex) + " sett.",
    );
    assert.deepEqual(proposal(await read()), o);
  };
  await quote(false);
  await snapshot("05-offerta");
  await press("offer-flex");
  await quote(true);
  await press("offer-flex");
  await quote(false);
  await press("offer-flex");
  await quote(true);
  await snapshot("06-settimana-extra");
  const base = m.acceptOffer(end, o.id).jobs.find((j) => j.id === o.id);
  const chosen = await sign(o);
  assert.deepEqual(
    [chosen.pay, chosen.due, chosen.extraWeek, chosen.flexPay],
    [o.flexPay, base.due + 1, true, undefined],
  );
  await press("priority-order");
  await id("job-promise").waitFor();
  const active = await week(40);
  const q = m.renewalQuote(active, o.id);
  assert.deepEqual([q.relationshipWeeks, q.offer.pay, q.due], [1, 328096, 51]);
  const renewal = id("renewal-quote");
  await renewal.waitFor();
  await settle();
  assert.match(await id("renewal-loyalty").innerText(), /settiman/i);
  assert.ok((await renewal.innerText()).includes(euros(q.offer.pay)));
  assert.ok((await renewal.innerText()).includes("S" + q.due));
  await center(renewal);
  await snapshot("07-agenda");
  await press("sign-renewal");
  await renewal.waitFor({ state: "hidden" });
  const saved = await read();
  const reservation = saved.jobs.find((j) => j.renewalOf === o.id);
  assert.ok(m.reservedRenewal(reservation));
  assert.deepEqual([reservation.due, reservation.pay], [q.due, q.offer.pay]);
  console.log(
    JSON.stringify({
      client: o.client,
      trust: c.trust,
      week: end.week,
      due: chosen.due,
      pay: chosen.pay,
      renewal: q.due,
    }),
  );
}

async function congestion({
  id,
  read,
  open,
  sign,
  press,
  center,
  snapshot,
  settle,
  page,
  btn,
  menu,
  week,
}) {
  const start = await read();
  const marrow = start.offers.find((o) => o.clientId === "marrow");
  const quill = start.offers.find((o) => o.clientId === "quill");
  assert.equal(m.orderQueueRisk(start, quill), undefined);
  await open(marrow);
  assert.equal(await id("offer-queue-warning").count(), 0);
  await sign(marrow);
  const before = await read();
  const risk = m.orderQueueRisk(before, quill);
  assert.deepEqual(
    [risk.week, risk.waiting, before.rooms.find((r) => r.id === risk.roomId).type],
    [116, 2, "qc"],
  );
  await open(quill);
  const alert = id("offer-queue-warning");
  await alert.waitFor();
  assert.match(await alert.innerText(), /2 lotti.*116/);
  assert.match(await id("contract-readiness").innerText(), /Consegna in tempo secondo la stima/);
  await settle();
  await center(alert);
  await snapshot("08-coda");
  await press(alert);
  await id("room-management").waitFor();
  assert.equal(
    await page.locator(".campus-sheet-title h2").textContent(),
    m.campusRoomName(
      before,
      before.rooms.find((r) => r.id === risk.roomId),
    ),
  );
  assert.ok((await read()).offers.some((o) => o.id === quill.id));
  await snapshot("09-laboratorio");
  await press(btn("Chiudi scheda"));
  await menu();
  await open(quill);
  await sign(quill);
  const actual = await week(risk.week);
  assert.equal(actual.productionReport.waitingQC, risk.waiting);
  console.log(
    JSON.stringify({ client: quill.client, ...risk, actual: actual.productionReport.waitingQC }),
  );
}
await runJourneys("world2a", { siena: [opening, promotion], factory: [factory, congestion] });
