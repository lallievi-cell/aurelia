// node scripts/world2a-extra.mjs > docs/implementation/world2a/tempo.json
// Does the extra week actually save a promise? Replay the same quote both ways.
// Signing and the following weeks are real engine actions, without forced events.
import { load } from "./aurelia-test-loader.mjs";
import assert from "node:assert/strict";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { standing, kept } = load("src/tycoon/engine/clientRelationship.ts");
function decide(g) {
  if (!g.pendingDecision) return g;
  const choice = g.pendingDecision.choices
    .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
    .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
  assert.ok(choice);
  return m.resolveDecision(g, choice.id);
}
function order(g, cap, rushFirst) {
  if (g.jobs.length >= cap) return;
  const possible = g.offers.filter((o) => o.tier === "pilota" && m.contractForecast(g, o).feasible);
  return (
    possible.find((o) => o.intro) ??
    (rushFirst ? possible.find((o) => m.contractKind(o) === "rush") : undefined) ??
    possible.find((o) => m.contractKind(o) === "routine")
  );
}
function alternative(point, pick, cap, rushFirst) {
  let g = m.acceptOffer(m.normalize(JSON.parse(JSON.stringify(point))), pick.id, true);
  const signed = g.jobs.find((j) => j.id === pick.id);
  assert.equal(signed.pay, pick.flexPay);
  assert.equal(signed.due, point.week + pick.dueWeeks + 1);
  for (let n = 0; n < 60 && !g.distress?.bankrupt; n++) {
    if (n) {
      g = decide(g);
      const offer = order(g, cap, rushFirst);
      if (offer) g = m.acceptOffer(g, offer.id);
    }
    g = m.tick(g);
    const c = g.clients.find((c) => c.id === pick.clientId);
    const row = c.memory.history.find((h) => h.jobId === pick.id);
    if (row)
      return { week: row.week, kept: kept(row), change: row.delta, review: standing(c).review };
  }
  throw Error("Alternative incomplete " + pick.id);
}
function compare(cap, seedCount, turns) {
  const result = {
    cap,
    seedCount,
    turns,
    signed: 0,
    completed: 0,
    late: 0,
    oneWeekLate: 0,
    saved: 0,
    pairs: [],
  };
  for (let i = 0; i < seedCount; i++)
    for (const rushFirst of [false, true]) {
      const seed = 42 + i * 37;
      const { game, errors } = setupPilot(m.newGame("Aurelia " + seed, "sintesi", 2));
      assert.deepEqual(errors, []);
      const opened = new Map();
      let g = game;
      for (let t = 0; t < turns && !g.distress?.bankrupt; t++) {
        g = decide(g);
        const offer = order(g, cap, rushFirst);
        if (offer) {
          if (offer.flexPay) {
            result.signed++;
            opened.set(offer.id, { point: g, pick: offer });
          }
          g = m.acceptOffer(g, offer.id);
          assert.equal(g.jobs.at(-1).id, offer.id);
        }
        g = m.tick(g);
        assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
        for (const c of g.clients) {
          const row = c.memory.history[0];
          if (row?.week !== g.week || !opened.has(row.jobId)) continue;
          const { point, pick } = opened.get(row.jobId);
          opened.delete(row.jobId);
          result.completed++;
          if (row.week <= row.due) continue;
          result.late++;
          if (row.week !== row.due + 1) continue;
          result.oneWeekLate++;
          const extra = alternative(point, pick, cap, rushFirst);
          if (extra.kept) result.saved++;
          result.pairs.push({
            seed,
            rushFirst,
            week: point.week,
            order: pick.id,
            client: c.id,
            busy: point.jobs.length,
            estimated: m.contractForecast(point, pick).expectedWeeks,
            term: pick.dueWeeks,
            price: pick.pay,
            extraPrice: pick.flexPay,
            standard: {
              week: row.week,
              kept: kept(row),
              change: row.delta,
              review: standing(c).review,
            },
            extra,
          });
        }
      }
    }
  return result;
}
const results = withoutFloating(() =>
  process.argv.includes("--busy")
    ? [compare(3, 8, 160)]
    : [compare(3, 8, 160), compare(1, 20, 260)],
);
console.log(JSON.stringify(results, null, 2));
