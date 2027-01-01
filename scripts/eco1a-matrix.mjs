// One process per arm, so the trial price never changes another arm or game.
// node scripts/eco1a-matrix.mjs instant|price|team > result.jsonl
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { simulate } from "./world2b-tech.mjs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const [arm, only] = process.argv.slice(2);
assert.ok(["instant", "price", "team"].includes(arm));
if (arm === "price")
  for (const t of m.TECH) if (t.era === "late") t.cash = Math.round(t.cash * 1.5);
const groups = [
  ["sintesi", "standard"],
  ["biologici", "sfida"],
  ["biologici", "standard"],
  ["sintesi", "sfida"],
];
const trials = [];
for (let i = 0; i < 20; i++) {
  const market = 42 + 37 * i;
  const [focus, difficulty] = groups[i % 4];
  for (const route of ["lean", "lab", "launch"]) trials.push({ market, focus, difficulty, route });
}
for (const difficulty of ["standard", "sfida"])
  for (const route of ["wait", "thin"])
    trials.push({ market: 42, focus: "sintesi", difficulty, route });
function trial(c) {
  const { market, focus, difficulty, route } = c;
  const snapshots = [],
    starts = {},
    finishes = {},
    used = new Set();
  let closed = 0,
    late = 0,
    floor = Infinity,
    peak = 0,
    peakWeek = 0,
    idle = 0,
    first = 0;
  const seen = (g) => [...g.tech, ...(g.adoption?.queue ?? []).map((p) => p.id)];
  const result = withoutFloating(() =>
    simulate(42, focus, difficulty, route, {
      market,
      start(g) {
        assert.equal(g.marketSeed, market);
        if (arm !== "team") delete g.adoption;
        else assert.equal(g.adoption.version, 1);
        for (const id of g.tech) starts[id] = finishes[id] = 1;
      },
      observe(before, g, { core, sales, capex }) {
        const bought = seen(before).filter((id) => !starts[id]);
        for (const id of bought) starts[id] = before.week;
        for (const id of before.tech) finishes[id] ??= before.week;
        for (const id of g.tech) finishes[id] ??= g.week;
        if (bought.length > peak) {
          peak = bought.length;
          peakWeek = before.week;
        }
        for (const d of g.productionReport.deliveries)
          if (d.promise) {
            closed++;
            if (!d.onTime) late++;
          }
        if (!g.productionReport.work?.length) idle++;
        if (!first && g.stats.batches) first = g.week;
        floor = Math.min(floor, g.cash, before.cash);
        // Evidence of use is a satisfied operational requirement, independent of
        // the cash or knowledge left to buy mastery. Sample on changes and milestones.
        const checkpoint = [52, 104, 260].includes(g.week) || g.distress.bankrupt;
        if (checkpoint || bought.length || g.week % 4 === 0) {
          const check = { ...g, cash: 1e9, science: 1e9 };
          for (const id of g.tech) if (!used.has(id) && !m.masteryGate(check, id)) used.add(id);
        }
        if (checkpoint) {
          const branches = {};
          for (const id of used) {
            const b = m.techDef(id).branch;
            branches[b] = (branches[b] ?? 0) + 1;
          }
          snapshots.push({
            week: g.week,
            cash: g.cash,
            floor,
            debt: g.finance?.loan ?? 0,
            core,
            sales,
            capex,
            lots: g.stats.batches,
            closed,
            late,
            idle,
            points: +g.science.toFixed(2),
            owned: g.tech.length,
            queued: g.adoption?.queue.length ?? 0,
            used: used.size,
            branches,
            mastered: g.mastered.length,
            peak,
            peakWeek,
          });
        }
      },
    }),
  );
  assert.ok(result.bankrupt || result.final === 261);
  assert.equal(first, 4);
  return {
    arm,
    ...c,
    first,
    launch: result.launch,
    failed: result.bankrupt ? result.final : null,
    all:
      finishes && Object.keys(finishes).length === m.TECH.length
        ? Math.max(...Object.values(finishes))
        : null,
    starts,
    finishes,
    snapshots,
  };
}
for (const [index, c] of trials.entries()) {
  if (only && !only.split(",").map(Number).includes(index)) continue;
  try {
    console.log(JSON.stringify({ index, ...trial(c) }));
  } catch (e) {
    console.error(index, c, e);
    process.exitCode = 1;
  }
}
