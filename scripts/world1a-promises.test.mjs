import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { customerReceipt, recordTurn } = load("src/tycoon/engine/turnNews.ts");
const { closingTrust, promiseReceipt } = load("src/tycoon/engine/clientPromise.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const trust = (g, id = "oster") => g.clients.find((c) => c.id === id).trust;
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const tick = (g) => withoutFloating(() => m.tick(g));
const resolve = (g) => {
  if (!g.pendingDecision) return g;
  const [choice] = m
    .currentDecisionChoices(g)
    .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
    .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
  return m.resolveDecision(g, choice.id);
};

// Same naturally generated two-lot order as WORLD.0, before the final week.
const pilot = () => setupPilot(m.newGame("Aurelia 79", "sintesi", 2)).game;
function desk() {
  let g = pilot();
  while (g.week < 7) {
    for (const o of g.offers) g = m.declineOffer(g, o.id);
    g = resolve(tick(g));
  }
  return g;
}
const offer = (g) => g.offers.find((o) => o.clientId === "oster");
const original = desk();
const signed = m.acceptOffer(original, offer(original).id);
const first = tick(resolve(tick(signed)));
const before = resolve(tick(resolve(first)));
const final = (late = 0) => {
  const g = reopen(before);
  g.jobs[0].due = g.week + 1 - late;
  return g;
};
const lot = (g) => g.productionReport.deliveries[0];
const close = (g) => recordTurn(g, tick(g));

test("Oster · un solo saldo al termine del secondo lotto, inclusa la settimana promessa", () => {
  assert.equal(offer(original).batches, 2);
  assert.equal(signed.jobs[0].promise, "date-v1");
  assert.equal(lot(first).lotNumber, 1);
  assert.equal(lot(first).promise, undefined);
  assert.equal(trust(first), 34);
  assert.equal(before.week, 10);
  const onTime = close(final());
  const late = close(final(1));
  assert.deepEqual([trust(onTime), trust(late)], [42, 31]);
  assert.equal(lot(onTime).lotNumber, 2);
  assert.equal(lot(onTime).amount + lot(first).amount, offer(original).pay);
  assert.equal(late.cash, onTime.cash);
  assert.match(customerReceipt(late).brief, /Incassati .* € · Fiducia −3$/);
  for (const g of [onTime, late]) {
    const d = lot(g);
    assert.equal(d.promise.delta, trust(g) - 34);
    assert.equal(d.promise.weeksLate, d.onTime ? 0 : 1);
    const detail = customerReceipt(g).detail;
    assert.match(
      detail,
      d.onTime ? /In tempo · Fiducia \+8/ : /settimana di ritardo · Fiducia −3.*recuperare/,
    );
    assert.equal(g.log[0].news.detail, detail);
    const restored = reopen(g);
    assert.equal(customerReceipt(restored).detail, detail);
    assert.equal(trust(restored), trust(g));
    const later = close(resolve(restored));
    assert.equal(trust(later), trust(g));
    assert.equal(customerReceipt(later), undefined);
    assert.equal(later.log.filter((e) => e.news?.detail === detail).length, 1);
  }
});

test("Limiti di fiducia e riapertura di una firma precedente", () => {
  for (const [start, late, delta] of [
    [100, 0, 0],
    [98, 0, 2],
    [0, 1, 0],
    [1, 1, -1],
  ]) {
    const g = final(late);
    g.clients.find((c) => c.id === "oster").trust = start;
    const end = close(g);
    assert.equal(trust(end), start + delta);
    assert.equal(lot(end).promise.delta, delta);
    if (!delta) assert.match(customerReceipt(end).detail, /Fiducia invariata/);
    assert.doesNotMatch(customerReceipt(end).detail, /Fiducia [−+]0/);
  }
  const old = final(1);
  delete old.jobs[0].promise;
  const end = close(reopen(old));
  assert.equal(lot(end).promise, undefined);
  assert.equal(trust(end), 42);
  assert.equal(lot(end).amount, lot(close(final(1))).amount);
  assert.equal(promiseReceipt({ weeksLate: -1, delta: 55 }), undefined);
});

test("Marrow · lo scarto è addebitato all’errore, il rifacimento non lo cancella", () => {
  const g = structuredClone(original);
  const o = offer(g);
  const c = g.clients.find((c) => c.id === "marrow");
  // Hold terms/line constant and vary only the customer.
  Object.assign(o, { client: c.name, clientId: c.id, dueWeeks: 12 });
  let previous = m.acceptOffer(g, o.id);
  assert.equal(previous.jobs[0].promise, "quality-v1");
  while (previous.week < before.week) previous = resolve(tick(previous));
  const clean = close(previous);
  assert.equal(trust(clean, c.id), c.trust + 8);
  let failed;
  for (let seed = 1; seed <= 500; seed++) {
    const fork = structuredClone(previous);
    fork.rngState = seed * 8191;
    const attempt = tick(fork);
    if (attempt.productionReport.scrapped) {
      failed = attempt;
      break;
    }
  }
  assert.ok(failed);
  assert.equal(trust(failed, c.id), c.trust - 2);
  assert.ok(failed.log.some((e) => e.text.includes("Fiducia −2")));
  let end = reopen(failed);
  end.rngState = 1; // hold the retry to one failed attempt
  while (end.jobs.length && end.week < 19) end = close(resolve(end));
  assert.equal(end.jobs.length, 0);
  assert.equal(lot(end).promise.delta, 0);
  assert.equal(lot(end).lotNumber, 2);
  assert.equal(trust(end, c.id), c.trust - 2);
  assert.match(customerReceipt(end).detail, /scarto.*Fiducia invariata.*senza scarti/);
  assert.equal(closingTrust({ ...previous.jobs[0], scrap: 1 }, 11, true), 1);
  assert.equal(closingTrust({ ...previous.jobs[0], due: 10 }, 11, true), 0);
});

function partnership(late) {
  const g = final(late);
  const job = g.jobs[0];
  job.partnershipId = "deal";
  g.partnership = {
    id: job.partnershipId,
    roomId: "hq",
    clientId: job.clientId,
    clientName: job.client,
    tier: job.tier,
    targetBatches: job.batches,
    delivered: job.done,
    scrapped: 0,
    startWeek: 7,
    dueWeek: job.due,
    clauses: [],
    milestoneBonus: 10000,
    latePenalty: 5000,
    meetingCost: 6000,
    status: "active",
  };
  return g;
}

test("Accordo · ritardo, proroga e saturazione della fiducia si applicano una volta sola", () => {
  const missed = partnership(1);
  const end = close(missed);
  assert.equal(end.partnership.status, "failed");
  assert.equal(trust(end), 28);
  assert.equal(lot(end).promise.delta, -6);
  const memory = reopen(end).clients.find((c) => c.id === "oster").memory;
  assert.equal(memory.history[0].kind, "agreement");
  assert.equal(memory.history[0].delta, -6);
  assert.deepEqual(memory.history[0].promise, lot(end).promise);
  assert.equal(end.cash, close(final(1)).cash - 5000);
  assert.match(customerReceipt(end).detail, /Accordo scaduto · Fiducia −6/);
  const template = partnership(1);
  template.tech.push("partnership");
  const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
  const site = loungeBuildCell(template, "meeting");
  const extended = m.placeRoom(template, "meeting", site.c, site.r);
  extended.partnership.roomId = extended.rooms.find((r) => r.type === "meeting").id;
  extended.pendingDecision = {
    id: "partnership_milestone_dinner",
    target: { key: "deal", week: extended.week },
  };
  const dinner = m.resolveDecision(extended, "host_executive_dinner");
  assert.equal(dinner.jobs[0].due, 11);
  assert.equal(dinner.partnership.dueWeek, 11);
  const success = close(reopen(dinner));
  assert.equal(success.partnership.status, "completed");
  assert.equal(trust(success), 48);
  assert.equal(lot(success).promise.delta, 14);
  const cap = partnership(0);
  cap.clients.find((c) => c.id === "oster").trust = 96;
  assert.equal(lot(close(cap)).promise.delta, 4);
  const already = partnership(2);
  already.clients.find((c) => c.id === "oster").trust = 28;
  already.partnership = null;
  const after = close(reopen(already));
  assert.equal(trust(after), 28);
  assert.equal(after.cash, close(final(2)).cash);
  assert.match(customerReceipt(after).detail, /Accordo già chiuso · Fiducia invariata/);
});

test("Guida protetta e rinnovo con una propria promessa", () => {
  let { game } = setupPilot(m.newGame("Aurora", "sintesi", 2));
  game.stats.batches = 1;
  game.science = 60;
  const seller = game.candidates.find((c) => c.role === "commercial").id;
  game = m.assign(m.hire(game, seller), seller, "hq");
  for (const id of ["gmp", "commerciale", "rinnovi"]) game = m.buyTech(game, id);
  game = m.installGear(game, "hq", 1, "sala");
  game = m.installGear(game, "hq", 2, "agenda");
  const source = game.offers.find((o) => o.intro);
  const active = tick(m.acceptOffer(game, source.id));
  assert.equal(active.jobs[0].promise, undefined);
  const next = reopen(m.signRenewal(active, source.id));
  assert.ok(next.jobs.find((j) => j.renewalOf === source.id).promise);
  assert.equal(next.jobs.find((j) => j.id === source.id).promise, undefined);
  assert.equal(typeof m.signRenewal(next, source.id), "string");
});

test("Previsione · il rischio apre il collo di bottiglia effettivo", () => {
  const g = structuredClone(original);
  const o = offer(g);
  o.dueWeeks = 3;
  const ref = m.contractForecast(g, o);
  const room = (id) => g.rooms.find((r) => r.id === id);
  assert.equal(room(ref.riskRoomId).type, "pilot");
  const waiting = structuredClone(before.jobs[0]);
  // Inject competing requests already in the control queue, separate from the quoted line.
  for (let i = 0; i < 20; i++)
    g.jobs.push({ ...waiting, id: "qc" + i, roomId: "other" + i, step: "rilascio", progress: 0 });
  const busy = m.contractForecast(g, o);
  assert.ok(busy.expectedWeeks > ref.expectedWeeks);
  assert.equal(room(busy.riskRoomId).type, "qc");
});

test("Incasso multiplo · un esito per chiusura e nessun esito per le scorte", () => {
  const end = close(final(1));
  const timely = lot(close(final()));
  end.productionReport.deliveries.push(
    { ...timely, client: "Secondo", jobId: "other" },
    { ...timely, amount: 0, paidNow: false, client: "Scorte" },
  );
  const receipt = customerReceipt(end);
  assert.match(receipt.detail, /Oster & Vale · Una settimana di ritardo · Fiducia −3/);
  assert.match(receipt.detail, /Secondo · In tempo · Fiducia \+8/);
  assert.doesNotMatch(receipt.detail, /Scorte/);
});

test("Il premio di puntualità, la penale firmata e la fattura restano distinti", () => {
  const penalized = final(1);
  const job = penalized.jobs[0];
  Object.assign(job, { clauses: { ...job.clauses, penalty: true }, latePenaltyAmount: 1400 });
  const result = close(penalized);
  assert.equal(close(final(1)).cash - result.cash, m.latePenaltyFor(job, penalized));
  assert.equal(trust(result), 31);
  const already = structuredClone(penalized);
  already.jobs[0].lateHit = true;
  assert.equal(close(already).cash, close(final(1)).cash);
  const deferred = final(1);
  deferred.jobs[0].payment = { advanceRemaining: 0, delayWeeks: 2 };
  const invoiced = close(deferred);
  assert.equal(lot(invoiced).paidNow, false);
  assert.equal(customerReceipt(invoiced).paid, 0);
  assert.equal(trust(invoiced), 31);
  assert.equal(lot(invoiced).promise.delta, -3);
  assert.equal(invoiced.receivables[0].amount, lot(invoiced).amount);
  const collected = close(resolve(close(resolve(reopen(invoiced)))));
  assert.equal(collected.receivables.length, 0);
  assert.equal(trust(collected), 31);
  assert.equal(customerReceipt(collected), undefined);
});
