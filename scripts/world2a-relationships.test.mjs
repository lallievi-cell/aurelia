import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { newClientMemory, restoreClientMemory, recordClientWeek } = load(
  "src/tycoon/engine/clientMemory.ts",
);
const {
  standing,
  settleRelationship,
  relationshipSummary,
  quoteFlex,
  flexTerms,
  renewalWeeks,
  agreementWeeks,
} = load("src/tycoon/engine/clientRelationship.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { customerReceipt } = load("src/tycoon/engine/turnNews.ts");
const tick = (g) => withoutFloating(() => m.tick(g));
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
function customer(id = "oster", trust = 50) {
  return { id, trust, last: 0, memory: newClientMemory(id, 1) };
}
const rank = (c) => standing(c).level;
function finish(c, opts = {}) {
  const s = standing(c),
    history = c.memory;
  const {
    kind = "order",
    week = history.closed + 2,
    lots = 2,
    late = 0,
    scrap = 0,
    missed = false,
  } = opts;
  const row = {
    jobId: "test-" + history.closed,
    week,
    due: week - late,
    lots,
    scrap,
    kind,
    delta: 0,
    ...(kind === "guided"
      ? {}
      : {
          promise: {
            priority: c.id === "marrow" ? "quality-v1" : "date-v1",
            weeksLate: late,
            repeated: scrap > 0,
            delta: 0,
            ...(kind === "agreement" ? { agreementId: "agr" + week, agreementDelta: 0 } : {}),
            ...(missed ? { clauseMissed: true } : {}),
          },
        }),
  };
  history.closed++;
  history.lots += lots;
  if (!late) history.onTime++;
  history.history.unshift(row);
  history.history.length = Math.min(history.closed, 5);
  settleRelationship(c, s, row);
  return row.promise?.relationshipChange;
}
function regular(id = "oster", trust = 50) {
  const c = customer(id, trust);
  finish(c);
  finish(c);
  assert.equal(rank(c), "regular");
  return c;
}
test("WORLD.2a · la fiducia iniziale, la guida e cinque micro-ordini non assegnano vantaggi", () => {
  const c = customer("quill", 100);
  assert.equal(rank(c), "first");
  finish(c, { kind: "guided", lots: 1 });
  assert.equal(rank(c), "occasional");
  for (let i = 0; i < 6; i++) finish(c, { lots: 1 });
  assert.equal(rank(c), "occasional");
  assert.equal(renewalWeeks(c), 0);
  assert.match(relationshipSummary(c).next, /più lotti/);
  assert.equal(finish(c), "regular");
  assert.equal(renewalWeeks(c), 1);
  assert.equal(agreementWeeks(c), 0);
});
test("WORLD.2a · servono quattro lotti, due settimane distinte e fiducia 50", () => {
  for (const threshold of [49, 50]) {
    const c = customer("lumen", threshold);
    finish(c, { lots: 2 });
    finish(c, { lots: 1 });
    assert.equal(rank(c), "occasional");
    finish(c, { lots: 1 });
    assert.equal(rank(c), threshold === 49 ? "occasional" : "regular");
  }
  const same = customer();
  finish(same, { week: 8 });
  finish(same, { week: 8 });
  assert.equal(rank(same), "occasional");
  const older = customer();
  finish(older, { lots: 4 });
  for (let i = 0; i < 4; i++) finish(older, { late: 1 });
  finish(older);
  assert.equal(rank(older), "occasional");
});
test("WORLD.2a · una promessa mancata apre il recupero e il tempo da solo non lo consuma", () => {
  const c = regular();
  assert.equal(finish(c, { late: 1 }), "review");
  restoreClientMemory(c, { week: 300 });
  assert.equal(standing(c).review, true);
  assert.equal(finish(c, { week: 301 }), "recovered");
  assert.equal(rank(c), "regular");
  assert.equal(finish(c, { week: 303, late: 1 }), "review");
  assert.equal(finish(c, { week: 304, late: 1 }), "lost-occasional");
  assert.equal(renewalWeeks(c), 0);
  assert.equal(finish(c, { week: 305 }), "regular");
});
test("WORLD.2a · soglia inferiore separata, specificità di Marrow e clausola zero scarti", () => {
  const a = regular("marrow");
  a.trust = 40;
  assert.equal(finish(a, { scrap: 1 }), "review");
  assert.equal(rank(a), "regular");
  const b = regular("marrow");
  b.trust = 39;
  assert.equal(finish(b, { scrap: 1 }), "lost-occasional");
  const c = regular("oster", 80);
  assert.equal(finish(c, { scrap: 1 }), undefined);
  assert.equal(finish(c, { kind: "agreement", scrap: 1, missed: true }), "review");
  assert.equal(standing(c).agreements, 0);
});
test("WORLD.2a · prima un accordo, poi un altro in una settimana diversa. Nessun titolo dalla sola fiducia", () => {
  const c = regular("oster", 100);
  finish(c, { kind: "renewal" });
  assert.equal(rank(c), "regular");
  assert.equal(finish(c, { kind: "agreement", week: 6 }), "partner");
  assert.equal(agreementWeeks(c), 1);
  finish(c, { kind: "agreement", week: 6 });
  assert.equal(rank(c), "partner");
  assert.equal(finish(c, { kind: "agreement", week: 10 }), "strategic");
  assert.equal(agreementWeeks(c), 2);
  for (let i = 0; i < 6; i++) finish(c, { week: 11 + i });
  assert.ok(c.memory.history.every((x) => x.kind === "order"));
  restoreClientMemory(c, { week: 18 });
  assert.equal(rank(c), "strategic");
  finish(c, { week: 19, late: 1 });
  assert.equal(finish(c, { week: 20, late: 1 }), "lost-partner");
  assert.equal(agreementWeeks(c), 1);
});
test("WORLD.2a · lo storico precedente vale solo se documentato e coerente", () => {
  const c = regular();
  delete c.memory.relationship;
  restoreClientMemory(c, { week: 9 });
  assert.equal(rank(c), "regular");
  const unknown = customer("oster", 100);
  unknown.last = 31;
  delete unknown.memory;
  restoreClientMemory(unknown, { week: 34 });
  assert.equal(rank(unknown), "first");
  assert.equal(unknown.memory.partial, true);
  assert.equal(renewalWeeks(unknown), 0);
  const wrong = regular();
  wrong.memory.relationship.level = "strategic";
  restoreClientMemory(wrong, { week: 10 });
  assert.equal(rank(wrong), "regular");
  wrong.memory.history[1].jobId = wrong.memory.history[0].jobId;
  restoreClientMemory(wrong, { week: 10 });
  assert.equal(rank(wrong), "first");
});
test("WORLD.2a · un accordo già scaduto pesa una sola volta anche alla consegna tardiva", () => {
  const c = regular();
  const job = { id: "o1", clientId: c.id, partnershipId: "a", batches: 1, due: 4, scrap: 0 };
  const g = {
    week: 4,
    jobs: [job],
    clients: [c],
    offers: [],
    partnership: { id: "a", status: "active", clientId: c.id },
  };
  const failed = structuredClone(g);
  failed.week = 5;
  failed.partnership.status = "failed";
  failed.partnership.completedWeek = 5;
  recordClientWeek(g, failed);
  assert.equal(standing(failed.clients[0]).review, true);
  const delivered = structuredClone(failed);
  delivered.week = 6;
  delivered.productionReport = {
    deliveries: [
      {
        clientId: c.id,
        jobId: "o1",
        lotNumber: 1,
        onTime: false,
        paidNow: true,
        amount: 200,
        promise: { priority: "date-v1", agreementId: "a", delta: 0, repeated: false, weeksLate: 2 },
      },
    ],
  };
  recordClientWeek(failed, delivered);
  assert.equal(rank(delivered.clients[0]), "regular");
  assert.equal(standing(delivered.clients[0]).review, true);
  assert.equal(delivered.clients[0].memory.earned, 200);
});
function pilot() {
  let g = setupPilot(m.newGame("Aurelia 79", "sintesi", 2)).game;
  while (g.week < 7) {
    for (const o of g.offers) g = m.declineOffer(g, o.id);
    g = resolve(tick(g));
  }
  return g;
}
const seeded = pilot();
const offer = (g) => g.offers.find((o) => o.clientId === "oster");
const client = (g) => g.clients.find((c) => c.id === "oster");
test("WORLD.2a · la scelta modifica prezzo, margine e scadenza prima della firma e mai in seguito", () => {
  const g = structuredClone(seeded);
  const c = client(g),
    o = offer(g);
  Object.assign(c, regular());
  const base = structuredClone(o);
  assert.equal(m.acceptOffer(g, o.id, true), g);
  quoteFlex(o, c);
  assert.equal(o.flexPay, Math.round(base.pay * 0.98));
  const alt = flexTerms(o);
  assert.equal(alt.dueWeeks, o.dueWeeks + 1);
  assert.equal(alt.pay, o.flexPay);
  assert.equal(flexTerms(alt), undefined);
  assert.ok(m.contractForecast(g, alt).profit < m.contractForecast(g, o).profit);
  const standard = m.acceptOffer(g, o.id);
  assert.equal(standard.jobs[0].pay, base.pay);
  assert.equal(standard.jobs[0].due, g.week + base.dueWeeks);
  let signed = m.acceptOffer(reopen(g), o.id, true);
  assert.equal(signed.jobs[0].due, g.week + base.dueWeeks + 1);
  assert.equal(signed.cash, standard.cash);
  assert.equal(signed.cash - g.cash, 20_000); // First-contract goal, shared by both choices.
  assert.equal(m.acceptOffer(signed, o.id, true), signed);
  assert.equal(signed.jobs[0].flexPay, undefined);
  assert.ok(signed.jobs[0].extraWeek);
  client(signed).trust = 10;
  const fixed = reopen(signed);
  assert.equal(fixed.jobs[0].pay, alt.pay);
  assert.equal(fixed.jobs[0].due, g.week + alt.dueWeeks);
  const payouts = [];
  while (signed.jobs.length && signed.week < 20) {
    signed = resolve(tick(signed));
    payouts.push(...signed.productionReport.deliveries.map((l) => l.amount));
  }
  assert.equal(payouts.length, 2);
  assert.equal(
    payouts.reduce((a, b) => a + b, 0),
    alt.pay,
  );
  assert.equal(client(signed).memory.earned, alt.pay);
  assert.equal(client(reopen(signed)).memory.earned, alt.pay);
});
test("WORLD.2a · nessuno sconto su urgenze, prove, vecchie proposte o rifiuti", () => {
  const c = regular();
  for (const change of [
    { intro: true },
    { batches: 1 },
    { contractKind: "rush" },
    { contractKind: "specialist" },
    { contractKind: undefined },
  ]) {
    const o = { ...offer(seeded), ...change };
    quoteFlex(o, c);
    assert.equal(o.flexPay, undefined);
  }
  const g = structuredClone(seeded);
  const original = offer(g);
  const old = structuredClone(original);
  Object.assign(client(g), c);
  assert.deepEqual(offer(reopen(g)), old);
  assert.equal(rank(client(m.declineOffer(g, original.id))), "regular");
  original.flexPay = 1;
  assert.equal(m.acceptOffer(g, original.id, true), g);
});
test("WORLD.2a · promozione alla chiusura e stessa frase nel Diario anche dopo ricarica", () => {
  let g = structuredClone(seeded);
  const c = client(g);
  c.trust = 42;
  finish(c);
  g = m.acceptOffer(g, offer(g).id);
  while (g.jobs.length && g.week < 20) {
    g = resolve(tick(g));
    if (g.jobs.length) assert.equal(rank(client(g)), "occasional");
  }
  assert.equal(rank(client(g)), "regular");
  assert.equal(g.productionReport.deliveries.at(-1).promise.relationshipChange, "regular");
  assert.match(customerReceipt(reopen(g)).detail, /Nuovo livello · Abituale/);
  assert.deepEqual(client(reopen(g)).memory, client(g).memory);
});

const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
const checked = (g) => {
  assert.equal(typeof g, "object", String(g));
  return g;
};
function meeting() {
  const g = setupPilot(m.newGame("Aurelia 42", "sintesi", 2)).game;
  g.stats.batches = 2;
  Object.assign(g, { cash: 3e6, science: 100, week: 8, lastEventWeek: 8 });
  g.tech.push("ricevimento", "commerciale", "rinnovi", "partnership");
  const { c, r } = loungeBuildCell(g, "meeting");
  let next = checked(m.placeRoom(g, "meeting", c, r));
  const room = next.rooms.at(-1).id;
  next = checked(m.installGear(next, room, 0, "tavolo-negoziale"));
  next = checked(m.installGear(next, room, 1, "terminale-accordi"));
  const seller = next.candidates.find((s) => s.role === "commercial").id;
  next = tick(checked(m.assign(checked(m.hire(next, seller)), seller, room)));
  return { g: next, room };
}
test("WORLD.2a · la sala incontri concede una o due settimane senza ricalcolare il premio", () => {
  const { g, room } = meeting();
  const c = client(g);
  Object.assign(c, regular("oster", 85));
  const plain = checked(m.quotePartnership(g, room, c.id, ["fastTrack"]));
  assert.equal(plain.block, null);
  for (let i = 1; i <= 2; i++) {
    finish(c, { kind: "agreement" });
    const price = structuredClone(offer(seeded));
    quoteFlex(price, c);
    assert.equal(price.flexPay, Math.round(price.pay * 0.99));
    const q = checked(m.quotePartnership(g, room, c.id, ["fastTrack"]));
    assert.equal(q.relationshipWeeks, i);
    assert.equal(q.dueWeek, plain.dueWeek + i);
    assert.equal(q.milestoneBonus, plain.milestoneBonus);
    assert.equal(q.baseOrderPay, plain.baseOrderPay);
    const { partnershipImpact } = load("src/tycoon/engine/clientPortfolio.ts");
    const before = structuredClone(g);
    const forecast = partnershipImpact(g, room, c.id, ["fastTrack"]);
    assert.deepEqual(g, before);
    assert.equal(forecast.share.lots, q.targetBatches);
    assert.equal(forecast.due, q.dueWeek);
    const signed = reopen(checked(m.signPartnership(g, room, c.id, ["fastTrack"])));
    assert.equal(signed.jobs.at(-1).due, q.dueWeek);
    assert.equal(signed.partnership.dueWeek, q.dueWeek);
  }
});
test("WORLD.2a · clausola mancata in un accordo consegnato, premio ridotto e niente promozione", () => {
  const { g, room } = meeting();
  Object.assign(client(g), regular("oster", 80));
  let next = checked(m.signPartnership(g, room, "oster", ["zeroScrap"]));
  next.partnership.scrapped = 1;
  next.jobs.at(-1).scrap = 1;
  while (next.partnership.status === "active" && next.week < 30) next = resolve(tick(next));
  assert.equal(next.partnership.status, "completed");
  const actual = client(next);
  assert.equal(rank(actual), "regular");
  assert.equal(standing(actual).review, true);
  const item = actual.memory.history[0];
  assert.equal(item.promise.clauseMissed, true);
  assert.equal(item.promise.relationshipChange, "review");
  const diary = customerReceipt(reopen(next)).detail;
  assert.match(diary, /Premio ridotto per lo scarto/);
  assert.doesNotMatch(diary, /Accordo rispettato/);
});
test("WORLD.2a · migrazione stabile sotto soglia e preventivo immediato dopo un declassamento", () => {
  const c = regular();
  delete c.memory.relationship;
  c.trust = 49;
  restoreClientMemory(c, { week: 8 });
  c.trust = 56;
  assert.equal(rank(c), "occasional");
  assert.equal(finish(c, { week: 9 }), "regular");
  const price = structuredClone(offer(seeded));
  quoteFlex(price, c);
  assert.ok(price.flexPay);
  c.trust = 39;
  finish(c, { week: 10, late: 1 });
  quoteFlex(price, c);
  assert.equal(price.flexPay, undefined);
  assert.equal(rank(c), "occasional");
});
test("WORLD.2a · l’usura visibile anticipa il fermo senza cambiare preventivo o durata", () => {
  const g = structuredClone(seeded),
    o = offer(g);
  const c = client(g);
  Object.assign(c, regular());
  quoteFlex(o, c);
  const line = g.rooms.find((r) => r.type === "pilot");
  g.stats.batches = m.SERVICE.start;
  const normal = m.contractForecast(g, o);
  assert.equal(normal.serviceRisk, undefined);
  line.wear = 22;
  const before = structuredClone(g);
  const { serviceRisk, ...quote } = m.contractForecast(g, o);
  assert.deepEqual(quote, normal);
  assert.deepEqual(serviceRisk, { roomId: line.id, workTurns: 2, downtime: 3 });
  assert.deepEqual(m.contractForecast(g, flexTerms(o)).serviceRisk, serviceRisk);
  assert.equal(m.contractForecast(g, { ...o, intro: true }).serviceRisk, undefined);
  assert.deepEqual(g, before);
  const game = m.acceptOffer(g, o.id);
  const two = tick(tick(game));
  assert.equal(two.rooms.find((r) => r.id === line.id).fault, 3);
  assert.equal(m.contractForecast(two, o).serviceRisk, undefined);
  line.wear = 19;
  assert.equal(m.contractForecast(g, o).serviceRisk, undefined);
});
test("WORLD.2a · il tecnico in grado di intervenire evita un falso allarme alla firma", () => {
  let { game: g } = setupPilot(m.newGame("Interventi", "sintesi", 2));
  g.stats.batches = 12;
  g.science = 80;
  for (const id of ["utilities", "monitoraggio", "manutenzione"]) g = checked(m.buyTech(g, id));
  g = checked(m.placeRoom(g, "workshop", 0, 5));
  const shop = g.rooms.at(-1).id;
  g = checked(m.installGear(g, shop, 0, "banco-riparazioni"));
  const op = g.candidates.find((s) => s.role === "operator");
  assert.ok(op);
  g = tick(checked(m.assign(checked(m.hire(g, op.id)), op.id, shop)));
  const line = g.rooms.find((r) => r.type === "pilot");
  line.wear = 23;
  const o = offer(seeded);
  assert.equal(
    m.workshopPlan(
      g,
      g.rooms.find((r) => r.id === shop),
    ).trip?.target.id,
    line.id,
  );
  assert.ok(m.contractForecast(g, o).feasible);
  assert.equal(m.contractForecast(g, o).serviceRisk, undefined);
  assert.equal(m.contractForecast(m.assign(g, op.id, null), o).serviceRisk.workTurns, 1);
});
