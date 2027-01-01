import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { funded, deferred } from "./world2c-fixture.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const rules = BALANCE.nara;
const cases = { funded, deferred };
const openings = new Map();
const client = (g, id) => g.clients.find((c) => c.id === id);
const direct = (g) => g.offers.filter((o) => o.story);
const sum = (rows) => rows.reduce((n, row) => n + row.amount, 0);

function start(make) {
  if (!openings.has(make)) openings.set(make, make());
  return structuredClone(openings.get(make));
}

function tick(g) {
  return withoutFloating(() => {
    const next = stepCampus(g, {});
    assert.equal(next.week, g.week + 1);
    const ledger = next.lastWeekSummary;
    assert.equal(ledger.cashFlow.reconciliation, 0);
    assert.equal(ledger.revenue.batches, sum(next.productionReport.deliveries));
    return resolve(next);
  });
}

function until(g, week = g.nara.decision) {
  while (g.week < week) g = tick(g);
  return g;
}

function resume(g) {
  const restore = installStorage();
  try {
    assert.ok(save.saveCampaignSlot("slot-1", g).saved);
    const raw = save.exportSlotJson("slot-1");
    const preview = save.previewSlotJson("slot-2", raw);
    assert.notEqual(typeof preview, "string", String(preview));
    const copy = save.importSlotJson("slot-2", raw, preview.token);
    assert.notEqual(typeof copy, "string", String(copy));
    const loaded = save.loadSlot("slot-2");
    assert.deepEqual(loaded.nara, g.nara);
    assert.equal(loaded.marketSeed, g.marketSeed);
    return loaded;
  } finally {
    restore();
  }
}

function quote(g, story) {
  assert.equal(direct(g).length, 1);
  const [o] = direct(g);
  const premium = { expansion: rules.fundingPremium, bridge: rules.bridgePremium, return: 0 }[
    story
  ];
  const week = g.nara.decision + (story === "return" ? rules.pause : 0);
  assert.equal(o.story, story);
  assert.equal(o.clientId, story === "bridge" ? "siena" : "nara");
  assert.equal(o.batches, { expansion: rules.volume, bridge: 2, return: 1 }[story]);
  assert.equal(o.expires, week + rules.signWeeks - 1);
  assert.equal(o.pay, Math.round((o.basePay * (100 + premium)) / 100));
  assert.equal(m.latePenaltyFor(o, g), story === "expansion" ? o.pay - o.basePay : 0);
  if (story === "expansion") assert.equal(g.week + o.dueWeeks, week + rules.duration);
  assert.equal(o.flexPay, undefined);
  assert.equal(m.acceptOffer(g, o.id, true), g);
  return o;
}

test("WORLD.2c · stessa partita da zero o ripresa durante il preavviso, anche dopo l’export", () => {
  for (const [outcome, make] of Object.entries(cases)) {
    const g = start(make);
    const paused = tick(g);
    assert.equal(paused.nara.outcome, undefined);
    assert.equal(direct(paused).length, 0);
    const decided = until(g);
    assert.equal(decided.nara.outcome, outcome);
    const snapshot = ({ nara, offers, cash, rngState }) =>
      JSON.parse(JSON.stringify({ nara, offers, cash, rngState }));
    for (const other of [until(make()), until(resume(paused)), resume(decided)]) {
      assert.deepEqual(snapshot(other), snapshot(decided));
    }
  }
});

test("WORLD.2c · il lavoro precedente incide sulla quotazione, aspettare non sposta la scadenza", () => {
  const g = start(funded);
  const now = until(g);
  const o = quote(now, "expansion");
  const busy = until(m.acceptOffer(g, g.offers[0].id));
  const alternative = quote(busy, "expansion");
  assert.notEqual(alternative.basePay, o.basePay);
  const last = resume(until(now, o.expires));
  const delayed = quote(last, "expansion");
  assert.equal(delayed.pay, o.pay);
  const signed = m.acceptOffer(last, o.id);
  assert.equal(signed.jobs[0].due, now.week + rules.duration);
  assert.equal(signed.jobs[0].pay, o.pay);
});

function complete(started, story, late = false) {
  const o = quote(started, story);
  const due = started.week + o.dueWeeks;
  const before = client(started, o.clientId).memory;
  let g = resume(m.acceptOffer(started, o.id));
  assert.equal(g.cash, started.cash);
  assert.equal(m.acceptOffer(g, o.id), g);
  assert.equal(g.jobs[0].story, story);
  assert.equal(g.jobs[0].due, due);
  assert.equal(g.jobs[0].pay, o.pay);

  const operator = g.staff.find((s) => s.role === "operator" && s.roomId);
  if (late) g = m.assign(g, operator.id, null);
  const deliveries = [];
  // The campus inspection at S29 is also booked under penalties. Compare the
  // same weeks with no signature to separate that fine from contractual fees.
  let baseline = m.declineOffer(started, o.id);
  const penalties = (game) =>
    game.lastWeekSummary.transactions.filter((t) => t.kind === "penalties");
  let fees = 0;
  while (g.jobs.length && g.week < due + 2 * rules.duration) {
    g = tick(g);
    baseline = tick(baseline);
    assert.equal(direct(g).length, 0);
    const transactions = g.lastWeekSummary.transactions;
    const batches = g.productionReport.deliveries.filter((d) => d.jobId === o.id);
    assert.equal(sum(transactions.filter((t) => t.kind === "batches")), sum(batches));
    deliveries.push(...batches);
    const expected = penalties(baseline);
    fees += sum(penalties(g)) - sum(expected);
    if (late && g.week === due + 1) {
      expected.push({ week: g.week, kind: "penalties", amount: o.basePay - o.pay });
      g = resume(g);
      assert.equal(g.jobs[0].lateHit, true);
      g = m.assign(g, operator.id, operator.roomId);
    }
    assert.deepEqual(penalties(g), expected);
  }
  assert.equal(g.jobs.length, 0);
  assert.equal(deliveries.length, o.batches);
  assert.equal(new Set(deliveries.map((d) => d.lotId)).size, o.batches);
  assert.ok(deliveries.every((d) => d.paidNow && d.onTime === !late));
  assert.equal(sum(deliveries), o.pay);
  assert.equal(sum(deliveries) + fees, late ? o.basePay : o.pay);
  assert.equal(g.stats.revenue - started.stats.revenue, o.pay);

  g = resume(g);
  const memory = client(g, o.clientId).memory;
  assert.equal(memory.closed, before.closed + 1);
  assert.equal(memory.onTime, before.onTime + Number(!late));
  assert.equal(memory.earned - before.earned, o.pay);
  assert.equal(memory.collected - before.collected, o.pay);
  const row = memory.history[0];
  assert.equal(row.jobId, o.id);
  assert.equal(row.week, g.week);
  assert.equal(row.due, due);
  assert.equal(row.lots, o.batches);
  assert.equal(row.kind, "order");
  assert.deepEqual(row.promise, deliveries.at(-1).promise);
  assert.equal(row.promise.weeksLate, Math.max(0, g.week - due));
  return g;
}

test("WORLD.2c · espansione puntuale, ogni euro del premio compare negli incassi e nel profilo", () => {
  const g = complete(resume(until(start(funded))), "expansion");
  assert.equal(g.nara.outcome, "funded");
});

test("WORLD.2c · linea ferma oltre la data, una sola penale anche ricaricando prima di ripartire", () => {
  complete(until(start(funded)), "expansion", true);
});

test("WORLD.2c · il ponte si consuma una volta e Nara torna con un lotto", () => {
  const g = until(start(deferred));
  assert.equal(g.nara.bridge, "siena");
  const back = g.nara.decision + rules.pause;
  let next = complete(resume(g), "bridge");
  assert.equal(client(next, "nara").memory.closed, client(g, "nara").memory.closed);
  assert.ok(next.week < back);
  next = complete(resume(until(next, back)), "return");
  assert.equal(next.nara.outcome, "deferred");
  assert.equal(client(next, "siena").memory.closed, client(g, "siena").memory.closed + 1);
});

for (const refuse of [true, false]) {
  test(
    "WORLD.2c · nessuna seconda proposta dopo " + (refuse ? "il rifiuto" : "la scadenza"),
    () => {
      for (const [outcome, make] of Object.entries(cases)) {
        let g = until(start(make));
        const seen = new Map();
        const back = g.week + rules.pause;
        while (g.week <= back + rules.signWeeks + 1) {
          if (outcome === "deferred" && g.week < back)
            assert.ok(!g.offers.some((o) => o.clientId === "nara"));
          for (const o of direct(g)) {
            if (seen.has(o.id)) {
              assert.ok(!refuse && g.week <= o.expires);
              continue;
            }
            quote(g, o.story);
            seen.set(o.id, o.story);
            if (refuse) {
              const before = g;
              g = m.declineOffer(g, o.id);
              assert.equal(g.cash, before.cash);
              assert.equal(client(g, o.clientId).trust, client(before, o.clientId).trust);
              assert.equal(direct(g).length, 0);
            }
          }
          if (g.week === g.nara.decision + rules.signWeeks) g = resume(g);
          assert.equal(g.jobs.length, 0);
          g = tick(g);
        }
        assert.deepEqual(
          [...seen.values()],
          outcome === "funded" ? ["expansion"] : ["bridge", "return"],
        );
        assert.equal(direct(g).length, 0);
        for (const id of seen.keys()) assert.equal(m.acceptOffer(g, id), g);
      }
    },
  );
}
