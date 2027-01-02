// node scripts/world3b-capacita.mjs > docs/implementation/world3b/capacita.jsonl
// node scripts/world3b-capacita.mjs 0 1 20 prudent > docs/implementation/world3b/prudenza.jsonl
// node scripts/world3b-capacita.mjs 0 1 20 upgrade > docs/implementation/world3b/ammodernamento.jsonl
// For parallel workers pass offset and stride, then sort records by market.
// Stress test only: a smaller pool of accessible contracts, not a retail event.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { base } from "./m5b2c-candidati-fixture.mjs";
import { candidate, equip } from "./m5b2b-fixture.mjs";
import { room, ok } from "./m5b2c-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const markets = JSON.parse(
  readFileSync("docs/implementation/m5b2c/candidati.json", "utf8"),
).records;
assert.equal(markets.length, 20);
const [offset = 0, stride = 1, limit = 20] = process.argv.slice(2).map(Number);
const prudent = process.argv[5] === "prudent";
const forks = { single: null, early: 40, recovery: 104 };

// Separate, discarded branch. Keep buying from the top of the catalogue
// until cash, knowledge, prerequisites or the installation queue stop us.
function basket(state) {
  let g = state;
  const buys = [];
  for (;;) {
    const next = m.TECH.find((t) => !m.hasTech(g, t.id) && !m.techGate(g, t.id));
    if (!next) break;
    g = ok(m.buyTech(g, next.id));
    buys.push(next.id);
    assert.ok(buys.length <= m.TECH.length);
  }
  return {
    paid: buys.length,
    live: buys.filter((id) => m.hasTech(g, id)).length,
    wait: (m.adoptionPlan(g).at(-1)?.due ?? g.week) - g.week,
  };
}

function test(start, contraction, hireFrom, respectWarnings = false) {
  let g = start,
    worker;
  const seen = new Map(),
    active = new Set(),
    closed = new Set(),
    stages = [];
  const dates = {};
  let profit = 0,
    floor = g.cash,
    cost = 0,
    punctual = 0,
    late = 0,
    unassignedWages = 0;
  while (g.week < 260 && !g.distress.bankrupt) {
    if (g.week === 40 || g.week === 52 || g.week === 104) {
      stages.push({
        offers: 0,
        accessible: 0,
        orders: 0,
        lots: 0,
        weeksWithWork: 0,
        lineWeeks: 0,
        idle: 0,
        produced: 0,
        done: 0,
      });
    }
    const s = stages.at(-1);
    if (process.argv[5] === "upgrade" && !dates.upgraded) {
      const before = g.cash;
      const pilot = room(g, "pilot").id;
      if (g.week === 40) {
        g = ok(m.installGear(g, pilot, 2, "cappa"));
        for (const type of ["pilot", "qc"])
          while (room(g, type).level < 3) g = ok(m.upgradeRoom(g, room(g, type).id));
      }
      for (const id of ["analitica", "scaleup"])
        if (!m.hasTech(g, id) && !m.techGate(g, id)) g = ok(m.buyTech(g, id));
      if (m.hasTech(g, "scaleup") && !m.canUpgradeGear(g, pilot, 0)) {
        g = ok(m.upgradeGear(g, pilot, 0));
        assert.equal(room(g, "pilot").slots[0].item.level, 3);
        assert.ok(m.deskLines(g, "standard").some((l) => l.id === pilot && l.operational));
        dates.upgraded = g.week;
      }
      cost += before - g.cash;
    }
    if (hireFrom !== null) {
      const before = g.cash;
      if (!m.hasTech(g, "classeC") && !m.techGate(g, "classeC")) g = ok(m.buyTech(g, "classeC"));
      if (
        !worker &&
        g.week >= hireFrom &&
        candidate(g) &&
        g.cash >= 250000 + m.hireCost(candidate(g).skill)
      ) {
        worker = candidate(g);
        g = ok(m.hire(g, worker.id));
        dates.hire = g.week;
      }
      if (!room(g) && worker && m.hasTech(g, "classeC") && g.cash >= 1250000) {
        g = ok(m.buyParcel(g, "produzione"));
        for (let r = 6; r <= 12; r++) if (!g.tiles[r][3].corridor) g = ok(m.placeCorridor(g, 3, r));
        g = equip(equip(g, "gown"), "plant");
        g = ok(m.assign(g, worker.id, room(g).id));
        dates.open = g.week;
        assert.ok(m.deskLines(g, "standard").some((l) => l.id === room(g).id && l.operational));
      }
      if (worker && !room(g)) unassignedWages += worker.salary;
      cost += before - g.cash;
    }
    floor = Math.min(floor, g.cash);
    const offers = [];
    for (const o of g.offers) {
      if (o.expires < g.week || !["pilota", "standard"].includes(o.tier)) continue;
      if (!seen.has(o.id)) {
        s.offers++;
        // One in four for the severe stress test, one in two for a milder one. Preserve
        // each already available offer and every signed commitment.
        const accessible =
          !contraction || g.week < 52 || g.week >= 104 || s.offers % contraction === 1;
        seen.set(o.id, accessible);
        if (accessible) s.accessible++;
      }
      if (seen.get(o.id)) offers.push(o);
    }
    if (g.jobs.length < 2) {
      const eligible = offers
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter((x) => x.f.feasible)
        .sort((a, b) => b.f.margin - a.f.margin);
      for (const { o } of eligible) {
        if (g.jobs.length >= 2) break;
        // Check again after each signature. A feasible order may still be late.
        if (respectWarnings) {
          const updated = m.contractForecast(g, o);
          if (!updated.feasible || updated.deadlineRisk || updated.tightDeadline) continue;
        }
        g = ok(m.acceptOffer(g, o.id));
        assert.ok(!active.has(o.id));
        active.add(o.id);
        s.orders++;
        s.lots += o.batches;
      }
    }
    const prior = g;
    g = m.tick(g);
    assert.equal(g.week, prior.week + 1);
    const ledger = g.lastWeekSummary,
      report = g.productionReport;
    assert.equal(ledger.cashFlow.reconciliation, 0);
    assert.equal(ledger.revenue.commerce, 0);
    profit += operationalRevenue(ledger) - ledger.expenses.total;
    const working = new Set(
      report.work.filter((w) => w.amount > 0 && w.phase !== "rilascio").map((w) => w.roomId),
    );
    const lines = [room(prior, "pilot"), room(prior)].filter(Boolean);
    if (working.size) s.weeksWithWork++;
    s.lineWeeks += lines.length;
    s.idle += lines.filter((r) => !working.has(r.id)).length;
    s.produced += report.deliveries.length;
    if (room(prior) && working.has(room(prior).id)) dates.work ??= g.week;
    for (const d of report.deliveries) {
      const j = prior.jobs.find((j) => j.id === d.jobId);
      if (!active.has(d.jobId) || d.lotNumber !== j.batches) continue;
      assert.ok(!closed.has(j.id));
      closed.add(j.id);
      s.done++;
      if (d.onTime) punctual++;
      else late++;
      if (punctual === 10) dates.tenth ??= g.week;
    }
    floor = Math.min(floor, g.cash);
    if ([52, 104, 260].includes(g.week) || g.distress.bankrupt)
      Object.assign(s, {
        end: g.week,
        cash: g.cash - g.finance.loan,
        floor,
        profit,
        late,
        punctual,
        basket: basket(g),
      });
    if (g.pendingDecision && !g.distress.bankrupt) {
      const choices = m
        .currentDecisionChoices(g)
        .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash));
      const choice =
        choices.find((c) => c.id === "counter_offer") ??
        choices.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      g = ok(m.resolveDecision(g, choice.id));
    }
  }
  return { dates, cost, unassignedWages, failed: g.distress.bankrupt, stages };
}
withoutFloating(() => {
  for (let i = offset; i < limit; i += stride) {
    const { market, focus, difficulty } = markets[i];
    const start = base(market, focus, difficulty);
    assert.equal(start.week, 40);
    const data = { market, focus, difficulty };
    if (process.argv[5] === "upgrade") {
      data.upgrade = { normal: test(start, 0, null) };
      console.log(JSON.stringify(data));
      continue;
    }
    for (const [id, date] of Object.entries(forks)) {
      if (prudent) {
        data[id] = { selective: test(start, 0, date, true), half: test(start, 2, date) };
        continue;
      }
      const normal = test(start, 0, date);
      const shock = test(start, 4, date);
      assert.deepEqual(normal.stages[0], shock.stages[0]);
      data[id] = { normal, shock };
    }
    console.log(JSON.stringify(data));
  }
});
