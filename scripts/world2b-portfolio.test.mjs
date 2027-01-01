import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { opening, suspended } from "./world2b-fixture.mjs";
import { resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { renewalImpact, workload } = load("src/tycoon/engine/clientPortfolio.ts");
const { standing, settleRelationship } = load("src/tycoon/engine/clientRelationship.ts");
const { selectClient } = load("src/tycoon/engine/clientOffers.ts");
const { promiseReceipt } = load("src/tycoon/engine/clientPromise.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const siena = (g) => g.clients.find((c) => c.id === "siena");
const tick = (g) => withoutFloating(() => resolve(stepCampus(g, {})));
const restore = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const play = (g) => {
  for (let i = 0; i < 19 && g.jobs.length; i++) g = tick(g);
  assert.equal(g.jobs.length, 0);
  return g;
};
let open, paused;
const start = () => structuredClone((open ??= opening()));
const lost = () => structuredClone((paused ??= suspended()));
const renew = (g) => m.signRenewal(g, g.jobs[0].id);

test("WORLD.2b · mercati diversi solo dopo l’avvio, ricarica stabile e salvataggi classici", () => {
  const create = (n) => m.newGame("Alba", "sintesi", 2, "standard", n);
  for (const key of [0, 9, 4294967295]) {
    const g = create(key);
    assert.deepEqual(g.offers, create().offers);
    assert.equal(restore(g).marketSeed, key);
  }
  for (const key of [undefined, -1, 0.5, 2 ** 32, "12", null]) {
    assert.equal(create(key).marketSeed, undefined);
    assert.equal(restore({ ...create(1), marketSeed: key }).marketSeed, undefined);
  }
  const run = (n) => {
    let g = start();
    g.marketSeed = n;
    g.offers = [];
    for (let i = 0; i < 4; i++) g = tick(g);
    return g.offers;
  };
  const books = new Set(
    Array.from({ length: 6 }, (_, i) => JSON.stringify(run(i + 1).map((o) => o.clientId))),
  );
  assert.ok(books.size >= 3);
  assert.deepEqual(run(1), run(1));
});

test("WORLD.2b · il carico conta solo lotti esterni ancora da consegnare", () => {
  const g = start();
  g.jobs[1].done = 1;
  g.jobs.push({ ...g.jobs[1], ownProductId: "casa" }, { ...g.jobs[0], done: 2 });
  assert.deepEqual(workload(g), { name: "Siena Labs", lots: 2, total: 3, clients: 2 });
  assert.equal(workload(g, g.offers[0]).total, 3 + g.offers[0].batches);
  assert.equal(workload({ ...g, jobs: [] }), undefined);
});
test("WORLD.2b · la stima segnala nuovi ritardi senza cambiare la partita o le offerte", () => {
  const g = start(),
    id = g.jobs[0].id,
    o = g.offers[0];
  o.dueWeeks = m.contractForecast(g, o).expectedWeeks;
  const old = structuredClone(g);
  const p = renewalImpact(g, id);
  assert.deepEqual(p.share, { name: "Siena Labs", lots: 4, total: 6, clients: 2 });
  assert.deepEqual(p.delays, [{ name: "Marrow", weeks: 4, late: true }]);
  assert.deepEqual(p.risks, [o.client]);
  assert.deepEqual(g, old);
  assert.equal(renewalImpact(g, "missing"), undefined);
  assert.deepEqual(renew(g).offers, old.offers);
});

test("WORLD.2b · il rinnovo è liberabile una volta sola anche dopo salvataggio", () => {
  const g = start(),
    signed = restore(renew(g)),
    job = signed.jobs.at(-1);
  const fee = m.renewalReleaseCost(job);
  assert.equal(fee, 15624);
  assert.equal(typeof m.pinJob(signed, job.id, null), "string");
  assert.equal(typeof m.releaseRenewal({ ...signed, cash: fee - 1 }, job.id), "string");
  assert.ok(m.reservedRenewal(job));
  const next = restore(m.releaseRenewal(signed, job.id)),
    j = next.jobs.at(-1);
  assert.equal(next.cash, signed.cash - fee);
  assert.deepEqual(next.pendingCash.at(-1), { kind: "penalties", amount: -fee, week: g.week });
  assert.deepEqual(
    [j.pay, j.due, j.prefer, j.reservedLine, j.releaseFee],
    [job.pay, job.due, null, undefined, undefined],
  );
  assert.equal(typeof m.releaseRenewal(next, j.id), "string");
  assert.equal(typeof m.signRenewal(next, g.jobs[0].id), "string");
  assert.equal(m.orderedQueue(next)[0].clientId, "marrow");
});
test("WORLD.2b · né un rinnovo antico né uno avviato vengono addebitati", () => {
  const g = renew(start()),
    j = g.jobs.at(-1);
  for (const patch of [
    { releaseFee: undefined },
    { releaseFee: 1 },
    { releaseFee: -5000, pay: -105000 },
    { status: "active" },
    { done: 1 },
    { roomId: j.prefer },
  ])
    assert.equal(m.renewalReleaseCost({ ...j, ...patch }), undefined);
  const room = g.rooms.find((r) => r.id === j.reservedLine);
  const noProduction = { ...g, jobs: [j] };
  assert.match(m.roomRemovalBlock(noProduction, room), /rinnovo/);
  delete j.releaseFee;
  const saved = restore(g);
  assert.ok(m.reservedRenewal(saved.jobs.at(-1)));
  assert.equal(typeof m.releaseRenewal(saved, j.id), "string");
});

test("WORLD.2b · stessa settimana 40, priorità a Siena o urgenza di Marrow", () => {
  const g = renew(start()),
    fee = m.renewalReleaseCost(g.jobs.at(-1));
  const a = play(g),
    b = play(m.releaseRenewal(g, g.jobs.at(-1).id));
  const result = (x, id) => x.clients.find((c) => c.id === id).memory.history[0];
  assert.ok(fee > 0);
  assert.ok(result(a, "marrow").week > result(a, "marrow").due);
  assert.ok(result(b, "marrow").week <= result(b, "marrow").due);
  for (const x of [a, b]) assert.ok(result(x, "siena").week <= result(x, "siena").due);
});
test("WORLD.2b · sospensione dopo due ritardi, proposta privata e riapertura con un solo lotto", () => {
  const g = restore(lost()),
    c = siena(g);
  const old = structuredClone(g);
  assert.ok(standing(c).suspended);
  assert.equal(c.memory.history[0].promise.contactChange, "paused");
  assert.match(promiseReceipt(c.memory.history[0].promise).recovery, /sospesi/);
  assert.equal(
    selectClient(
      { ...g, clients: [c] },
      "pilota",
      "routine",
      () => 0,
      () => true,
    ),
    undefined,
  );
  const q = m.clientRecoveryQuote(g, c.id);
  assert.deepEqual(g, old);
  assert.deepEqual([q.offer.batches, q.offer.pay, q.due], [1, 149425, 62]);
  const signed = restore(m.signRecovery(g, c.id));
  assert.deepEqual(signed.offers, g.offers);
  assert.equal(signed.jobs.length, 1);
  assert.equal(typeof m.signRecovery(signed, c.id), "string");
  const active = tick(signed);
  assert.equal(typeof m.signRenewal(active, active.jobs[0].id), "string");
  const next = restore(play(active)),
    after = siena(next);
  assert.equal(standing(after).suspended, undefined);
  assert.equal(standing(after).level, standing(c).level);
  assert.equal(after.memory.history[0].kind, "recovery");
  assert.equal(after.memory.history[0].promise.contactChange, "open");
  assert.equal(typeof m.signRecovery(next, c.id), "string");
});
test("WORLD.2b · una prova fallita non toglie altri livelli e si può ritentare", () => {
  const g = m.signRecovery(lost(), "siena");
  const before = standing(siena(g)).level;
  g.jobs[0].due = g.week;
  const after = restore(play(g)),
    c = siena(after);
  assert.equal(standing(c).suspended, true);
  assert.equal(standing(c).level, before);
  assert.equal(c.memory.history[0].promise.contactChange, "retry");
  assert.equal(typeof m.signRecovery(after, c.id), "object");
});
test("WORLD.2b · precedenti offerte restano valide, nessuna prova parallela", () => {
  const g = lost(),
    o = m.clientRecoveryQuote(g, "siena").offer;
  delete o.recoveryOrder;
  g.offers.push(o);
  const saved = restore(g);
  assert.equal(typeof m.signRecovery(saved, "siena"), "string");
  const next = play(m.acceptOffer(saved, o.id));
  assert.equal(standing(siena(next)).suspended, undefined);
  assert.equal(siena(next).memory.history[0].kind, "order");
});
test("WORLD.2b · un accordo scaduto non fa perdere due volte lo stesso livello", () => {
  const c = siena(start());
  settleRelationship(c, standing(c));
  assert.ok(standing(c).review);
  settleRelationship(c, standing(c));
  const paused = structuredClone(standing(c));
  assert.equal(paused.suspended, true);
  settleRelationship(c, standing(c), c.memory.history[0], true);
  assert.deepEqual(standing(c), paused);
});
