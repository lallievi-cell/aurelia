import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { clientIdentity } = load("src/tycoon/engine/clientDirectory.ts");
const { openContract } = load("src/tycoon/engine/workingCapital.ts");
const { earlierDebt, recordClientWeek } = load("src/tycoon/engine/clientMemory.ts");
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const client = (g, id = "oster") => g.clients.find((c) => c.id === id);
const memory = (g) => client(g).memory;
function advance(g) {
  const next = withoutFloating(() => m.tick(g));
  if (!next.pendingDecision) return next;
  const [choice] = m
    .currentDecisionChoices(next)
    .filter((c) => (c.cost ?? 0) <= Math.max(0, next.cash))
    .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
  return m.resolveDecision(next, choice.id);
}

let desk = setupPilot(m.newGame("Aurelia 79", "sintesi", 2)).game;
while (desk.week < 7) {
  for (const o of desk.offers) desk = m.declineOffer(desk, o.id);
  desk = advance(desk);
}
function signed(window = 3) {
  const g = reopen(desk);
  const o = g.offers.find((o) => o.clientId === "oster");
  o.dueWeeks = window;
  return m.acceptOffer(g, o.id);
}
const first = advance(advance(signed()));
const before = advance(first);
const late = advance(before);

test("WORLD.1b · dieci identità distinte e nessun dato condiviso tra clienti o partite", () => {
  const roster = desk.clients.map((c) => clientIdentity(c.id));
  assert.equal(roster.length, 10);
  for (const key of ["contact", "initials"])
    assert.equal(new Set(roster.map((c) => c[key])).size, 10);
  assert.equal(clientIdentity("nara").contact, "Sofia Bellini");
  assert.equal(clientIdentity("__proto__"), clientIdentity("sconosciuto"));
  assert.equal(new Set(desk.clients.map((c) => c.memory.history)).size, 10);
  assert.ok(
    desk.clients.every((c) => !c.memory.partial && c.memory.since === 1 && c.memory.lots === 0),
  );
  assert.ok(late.clients.filter((c) => c.id !== "oster").every((c) => c.memory.closed === 0));
});

test("WORLD.1b · previsione neutra, primo lotto senza chiusura, secondo lotto con saldo reale", () => {
  const g = reopen(before);
  const copy = structuredClone(g.clients);
  m.previewLineTurn(g);
  assert.deepEqual(g.clients, copy);
  assert.equal(first.week, 9);
  assert.deepEqual(
    [memory(first).lots, memory(first).closed, memory(first).earned],
    [1, 0, 134450],
  );
  const r = memory(reopen(late));
  assert.deepEqual([r.lots, r.closed, r.onTime, r.earned, r.collected], [2, 1, 0, 268901, 268901]);
  assert.deepEqual(
    r.history.map((h) => [h.week, h.due, h.lots, h.delta, h.kind]),
    [[11, 10, 2, -3, "order"]],
  );
  assert.deepEqual(r.history[0].promise, late.productionReport.deliveries[0].promise);
  g.jobs[0].due = 11;
  client(g).trust = 98;
  const onTime = memory(reopen(advance(g)));
  assert.equal(onTime.onTime, 1);
  assert.equal(onTime.history[0].delta, 2);
  assert.deepEqual(memory(advance(reopen(late))), r);
});

test("WORLD.1b · vecchio ordine a metà, senza promessa o storico inventato", () => {
  const old = structuredClone(before);
  for (const c of old.clients) delete c.memory;
  delete old.jobs[0].promise;
  const g = reopen(old);
  assert.equal(client(g).trust, client(old).trust);
  assert.equal(g.cash, old.cash);
  assert.deepEqual([memory(g).since, memory(g).partial, memory(g).lots], [10, true, 0]);
  const next = reopen(advance(g));
  const r = memory(next);
  assert.deepEqual([r.since, r.lots, r.earned, r.closed], [10, 1, 134451, 1]);
  assert.equal(r.history[0].lots, 2);
  assert.equal(r.history[0].promise, undefined);
  assert.equal(r.history[0].delta, client(next).trust - client(g).trust);
  assert.deepEqual(memory(reopen(next)), r);
});

test("WORLD.1b · anticipo dispari, saldo sullo stesso turno della chiusura e trasferimento tra slot", (t) => {
  t.after(installStorage());
  let g = signed(4);
  g.jobs[0].payment = openContract(g, 15001, 2);
  g = advance(advance(g));
  const paid = (game) => {
    const r = memory(game);
    return [r.earned, r.collected, r.appliedAdvance, r.closed];
  };
  assert.deepEqual(paid(g), [134450, 7501, 7501, 0]);
  assert.equal(g.receivables[0].memoryClientId, "oster");
  assert.ok(save.saveSlot("slot-1", g));
  const raw = save.exportSlotJson("slot-1");
  const preview = save.previewSlotJson("slot-2", raw);
  assert.deepEqual(preview.changes, []);
  save.importSlotJson("slot-2", raw, preview.token);
  const stage = save.loadSlot("slot-2");
  assert.deepEqual(memory(stage), memory(g));
  g = advance(advance(stage));
  assert.deepEqual(paid(g), [268901, 141950, 15001, 1]);
  assert.equal(g.receivables.length, 1);
  assert.equal(g.receivables[0].amount, 126951);
  g = advance(advance(reopen(g)));
  assert.equal(g.receivables.length, 0);
  assert.deepEqual(paid(g), [268901, 268901, 15001, 1]);
  assert.deepEqual(paid(advance(g)), paid(g));
  assert.deepEqual(paid(save.loadSlot("slot-1")), [134450, 7501, 7501, 0]);
});

test("WORLD.1b · una vecchia fattura non estingue un nuovo credito dello stesso cliente", () => {
  const g = reopen(before);
  g.jobs[0].payment = { advanceRemaining: 0, delayWeeks: 3 };
  g.receivables = [
    { id: "old:1", client: client(g).name, amount: 20000, dueWeek: 12, memoryClientId: "oster" },
  ];
  memory(g).owner = "marrow";
  const migrated = reopen(g);
  assert.equal(earlierDebt(migrated, client(migrated)), 20000);
  const sameName = structuredClone(migrated);
  client(sameName, "marrow").name = client(g).name;
  assert.equal(earlierDebt(sameName, client(sameName)), 0);
  const settled = advance(advance(migrated));
  assert.equal(earlierDebt(settled, client(settled)), 0);
  assert.equal(memory(settled).collected, 0);
  assert.equal(memory(advance(advance(settled))).collected, 134451);
});

test("WORLD.1b · memoria corrotta isolata per cliente, senza perdita di fiducia o cassa", () => {
  for (const breakIt of [
    (r) => r.history[0].week++,
    (r) => (r.history[0].promise.weeksLate = 0),
    (r) => r.collected++,
    (r) => (r.history = [null]),
    (r) => (r.version = 99),
    (r) => (r.history[0].promise.priority = "unknown"),
  ]) {
    const g = structuredClone(late);
    breakIt(memory(g));
    const fixed = reopen(g);
    assert.deepEqual(
      [memory(fixed).partial, memory(fixed).since, memory(fixed).closed],
      [true, 11, 0],
    );
    assert.deepEqual(client(fixed, "marrow"), client(late, "marrow"));
    assert.deepEqual([fixed.cash, client(fixed).trust, client(fixed).last], [late.cash, 31, 11]);
  }
});

test("WORLD.1b · cinque chiusure recenti, totali illimitati, esclusione delle scorte interne", () => {
  const prev = reopen(before);
  const next = structuredClone(prev);
  next.week++;
  const job = prev.jobs[0];
  const lot = late.productionReport.deliveries[0];
  prev.jobs = Array.from({ length: 8 }, (_, i) => ({
    ...job,
    id: "j" + i,
    ownProductId: i === 7 ? "internal" : undefined,
    renewalOf: i === 6 ? "j5" : undefined,
  }));
  next.productionReport.deliveries = prev.jobs.map((j) => ({ ...lot, jobId: j.id }));
  recordClientWeek(prev, next);
  const r = memory(reopen(next));
  assert.equal(r.closed, 7);
  assert.equal(r.earned, 134450 + 7 * 134451);
  assert.equal(r.history[0].kind, "renewal");
  assert.deepEqual(
    r.history.map((row) => row.jobId),
    ["j6", "j5", "j4", "j3", "j2"],
  );
});

test("WORLD.1b · nessuna settimana di riserva avvisa senza addebitare una penale", () => {
  const g = reopen(desk);
  const o = g.offers.find((o) => o.clientId === "oster");
  o.clauses.penalty = true;
  o.latePenaltyAmount = 10000;
  const weeks = m.contractForecast(g, o).expectedWeeks;
  assert.ok(weeks > 1);
  const plan = (extra) => m.contractForecast(g, { ...o, dueWeeks: weeks + extra });
  const [delayed, tight, ready] = [-1, 0, 1].map(plan);
  assert.ok(delayed.deadlineRisk && !delayed.tightDeadline);
  assert.ok(tight.feasible && tight.tightDeadline && !tight.deadlineRisk);
  assert.equal(tight.riskRoomId, delayed.riskRoomId);
  assert.equal(tight.expectedPenalty, 0);
  assert.equal(tight.profit, ready.profit);
  assert.ok(!ready.tightDeadline && !ready.deadlineRisk);
  assert.equal(m.contractForecast(g, { ...o, dueWeeks: weeks, intro: true }).tightDeadline, false);
});
