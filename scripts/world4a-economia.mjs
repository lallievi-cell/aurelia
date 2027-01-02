// node scripts/world4a-economia.mjs > docs/implementation/world4a/simulazioni.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { ok } from "./m5b2c-fixture.mjs";
import { autumn, book, offers, prepare, reopen } from "./world4a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { records } = JSON.parse(readFileSync("docs/implementation/m5b3a/economia.json", "utf8"));
assert.equal(new Set(records.map((r) => r.market)).size, 20);
const strategies = ["automatic", "week38", "week42", "full"];
const conflicts = [];
// Sign the same urgent offer. Either serve the first customer through completion
// or change after this lot. No additional orders while clearing the queue.
function finish(g, big, urgent) {
  const result = { penalties: 0, lastBig: null, lastUrgent: null };
  while (g.jobs.length) {
    assert.ok(g.week < 75);
    g = operate(g, 0);
    result.penalties += g.lastWeekSummary.expenses.penalties;
    for (const d of g.productionReport.deliveries) {
      if (d.jobId === big.id && d.lotNumber === big.batches) result.lastBig = g.week;
      if (d.jobId === urgent.id && d.lotNumber === urgent.batches) result.lastUrgent = g.week;
    }
  }
  assert.ok(result.lastBig && result.lastUrgent);
  return result;
}
function firstConflict(g) {
  const big = g.jobs.find(
    (j) => j.status === "active" && !j.clauses.rush && j.batches >= 3 && j.batches - j.done >= 2,
  );
  if (!big) return;
  for (const o of offers(g)) {
    if (!o.clauses.rush || o.clientId === big.clientId) continue;
    const signed = m.acceptOffer(g, o.id);
    const next = signed.jobs.find((j) => j.id === o.id);
    if (!next || m.lineSwitchBlock(signed, big, next)) continue;
    const swap = ok(m.planLineSwitch(signed, big.id, next.id));
    const terms = (j) => ({ client: j.clientId, lots: j.batches, due: j.due });
    assert.deepEqual(signed.jobs.map(terms), swap.jobs.map(terms));
    conflicts.push({
      market: g.marketSeed,
      week: g.week,
      big: terms(big),
      urgent: terms(next),
      queue: finish(signed, big, next),
      change: finish(swap, big, next),
    });
    break;
  }
}

function shortOrders(g) {
  if (g.jobs.length) return g;
  const o = offers(g).find((o) => o.clauses.rush && o.batches === 1);
  if (!o) return g;
  const next = m.acceptOffer(g, o.id);
  assert.equal(next.jobs[0].id, o.id);
  return next;
}

function simulate(start, strategy, booking = book) {
  let g = start,
    spent = 0,
    units = 0,
    blocked = false,
    minCash = g.cash;
  let materials = 0,
    lots = 0,
    late = 0,
    overlaps = 0,
    at43,
    at59;
  const deliveries = [],
    calendar = [];
  while (g.week < 60) {
    if (strategy === "full" && g.week === 38) {
      units = m.capOf(g, "api") - g.api;
      spent = units * m.apiPrice(g);
      g = m.orderMat(g, "api", units);
      assert.equal(start.cash - g.cash, spent);
      assert.equal(g.api, m.capOf(g, "api"));
    } else if (strategy === "week" + g.week) {
      const quote = m.winterQuote(g);
      blocked = !!quote.block;
      if (blocked) assert.ok(quote.price >= quote.estimate);
      if (!blocked) {
        g = prepare(g);
        units = g.winter.prepared.units;
        spent = g.winter.prepared.cost;
        assert.equal(typeof m.prepareWinter(g), "string");
      }
    }
    g = booking(g);
    calendar.push(g.jobs.map((j) => [j.id, j.clientId, j.batches, j.due]));
    minCash = Math.min(minCash, g.cash);
    if (
      booking === book &&
      strategy === "week38" &&
      g.week >= 43 &&
      g.week < 55 &&
      !conflicts.some((c) => c.market === g.marketSeed)
    )
      firstConflict(g);
    g = operate(g, 0);
    if (g.week === 43) at43 = g.api;
    if (g.week === 54) g = reopen(g);
    if (g.week === 59) at59 = g.api;
    if (g.week >= 43 && g.week <= 54 && g.mod?.apiMul > 1) overlaps++;
    minCash = Math.min(minCash, g.cash);
    materials += g.lastWeekSummary.expenses.materials;
    for (const d of g.productionReport.deliveries) {
      deliveries.push([g.week, d.jobId, d.lotNumber, d.onTime]);
      if (g.week >= 43 && g.week < 60) {
        lots++;
        if (!d.onTime) late++;
      }
    }
  }
  const w = g.winter;
  assert.deepEqual([w.delivered, w.late, w.productWeeks, w.closingStock], [lots, late, 0, at59]);
  return {
    run: {
      units,
      spent,
      ...(blocked && { blocked }),
      minCash,
      at43,
      at59,
      at60: g.api,
      materials,
      extraUnits: w.units,
      extraCost: w.extraCost,
      cash: g.cash,
    },
    control: { rng: g.rngState, calendar, deliveries, overlaps, lots, late },
  };
}
function study({ market, focus, difficulty }) {
  const g = reopen(autumn({ market, focus, difficulty }));
  const row = {
    market,
    focus,
    difficulty,
    level: g.winter.level,
    startCash: g.cash,
    startStock: g.api,
  };
  let control;
  for (const strategy of strategies) {
    const { run, control: check } = simulate(g, strategy);
    if (!control) control = check;
    // Keep delivery dates, RNG and deadlines comparable. Company rank can
    // change the reward for a later offer, so report other cash effects too.
    assert.deepEqual(control, check, market + " " + strategy);
    row[strategy] = run;
    const baseline = row.automatic;
    run.cashDelta = run.cash - baseline.cash;
    run.materialDelta = baseline.materials - run.materials;
    run.otherDelta = run.cashDelta - run.materialDelta;
    run.materialDeltaAtBase = run.materialDelta + (run.at60 - baseline.at60) * g.market.apiPrice;
  }
  // A quiet line need not use up six units. Compare only with its own baseline.
  const auto = simulate(g, "automatic", shortOrders);
  const ready = simulate(g, "week38", shortOrders);
  assert.deepEqual(auto.control, ready.control);
  row.shortOrders = {
    lots: auto.control.lots,
    at60: ready.run.at60,
    materialDelta: auto.run.materials - ready.run.materials,
    cashDelta: ready.run.cash - auto.run.cash,
  };
  return { ...row, overlaps: control.overlaps, lots: control.lots, late: control.late };
}
function median(values) {
  const s = [...values].sort((a, b) => a - b);
  return (s[Math.floor(s.length / 2)] + s[Math.floor((s.length - 1) / 2)]) / 2;
}
const results = withoutFloating(() => records.map(study));
const summary = {};
for (const key of strategies) {
  const runs = results.map((r) => r[key]);
  const medians = {};
  for (const field of Object.keys(results[0].automatic))
    medians[field] = median(runs.map((r) => r[field]));
  summary[key] = {
    medians,
    minimumCash: Math.min(...runs.map((r) => r.minCash)),
    blocked: runs.filter((r) => r.blocked).length,
    moreCash: runs.filter((r) => r.cashDelta > 0).length,
    lessCash: runs.filter((r) => r.cashDelta < 0).length,
    lowerConsumptionCost: runs.filter((r) => r.materialDeltaAtBase > 0).length,
    higherConsumptionCost: runs.filter((r) => r.materialDeltaAtBase < 0).length,
  };
}
const quiet = results.map((r) => r.shortOrders);
summary.shortOrders = {
  medians: Object.fromEntries(
    Object.keys(quiet[0]).map((k) => [k, median(quiet.map((x) => x[k]))]),
  ),
  moreCash: quiet.filter((x) => x.cashDelta > 0).length,
  lessCash: quiet.filter((x) => x.cashDelta < 0).length,
};
assert.ok(conflicts.some((c) => c.change.penalties < c.queue.penalties));
assert.ok(conflicts.some((c) => c.change.penalties > c.queue.penalties));
console.log(JSON.stringify({ summary, conflicts, results }, null, 2));
