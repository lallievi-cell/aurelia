// Reproduce in this checkout, then compare against the pre-adoption engine.
// tmp=$(mktemp -d)
// git archive 4bae7a1 src/tycoon scripts/aurelia-test-loader.mjs scripts/ux85-fixture.mjs package.json docs/implementation/world2c/carriere.json | tar -x -C "$tmp"
// ln -s "$PWD/node_modules" "$tmp/node_modules"
// cp scripts/eco1a-carriere.mjs "$tmp/scripts/"
// node "$tmp/scripts/eco1a-carriere.mjs" > "$tmp/before.json"
// node scripts/eco1a-carriere.mjs > "$tmp/after.json"
// cmp "$tmp/before.json" "$tmp/after.json" && cmp "$tmp/before.json" docs/implementation/eco1a/carriere.json
//
// One career resets at each campus. All award samples are taken at settlement.
// "core" is cumulative operational revenue less expenses, including technology,
// excluding grants, goals and capital expenditure. Cash minima use weekly closes.
// Orders count only promises settled, lots include the guided delivery. Decisions
// are events raised. Breaks are staff visits. noJob counts empty weeks with no
// work, delivery or remaining order. Checks record S52 and S104 when reached.
// An acquired date of zero denotes the original grant. Used records the first
// observed evidence. Knowledge is unspent inventory, not a measured loss.
// Every entry/fork retains the dates, including those after the final award.
// Large keeps signing largest orders first. Small prefers fewer lots. Master
// and quality preserve large's ordering and add the paid interventions below.
// Match the native WORLD.2c careers and fork each Fabbrica save at star two.
// Keep the original customer selection and all campaign requirements through
// that point. Each branch plays to star three AND an equal 24-turn horizon.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play, resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { startCampus, stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { pairs } = JSON.parse(
  readFileSync(new URL("../docs/implementation/world2c/carriere.json", import.meta.url)),
);
const late = m.TECH.filter((t) => t.era === "late").map((t) => t.id);
assert.equal(late.length, 14);
const horizon = 24;
const reserveWeeks = 3;
const policies = ["large", "small", "master", "quality"];
const complete = { officina: 3, crescita: 3, fabbrica: 3 };
const round = (x) => Number(x.toFixed(2));

function metrics(g) {
  return {
    week: 1,
    minCash: g.cash,
    core: 0,
    lots: 0,
    lateLots: 0,
    orders: 0,
    lateOrders: 0,
    decisions: 0,
    noJob: 0,
    peak: 0,
    acquired: Object.fromEntries(g.tech.map((id) => [id, 0])),
    used: {},
    mastered: {},
  };
}
// Use requires a delivered course, active gear or work performed on that line.
// A perk of GMP at signature is not counted as use of a changing room.
function observe(g, meter) {
  assert.equal(g.week, ++meter.week);
  assert.equal(g.pipeline.length + g.products.length + (g.adoption?.queue.length ?? 0), 0);
  const report = g.productionReport,
    ledger = g.lastWeekSummary;
  assert.equal(ledger.cashFlow.reconciliation, 0);
  assert.equal(ledger.cashFlow.financing, 0);
  assert.equal(g.finance.loan, 0);
  meter.core += operationalRevenue(ledger) - ledger.expenses.total;
  meter.minCash = Math.min(meter.minCash, ledger.cashEnd);
  for (const d of report.deliveries) {
    meter.lots++;
    meter.lateLots += Number(!d.onTime);
    if (d.promise) {
      meter.orders++;
      meter.lateOrders += Number(!d.onTime);
    }
  }
  if (!g.distress.bankrupt) assert.equal(meter.lots, g.scenario.deliveries);
  if (g.lastEventWeek === g.week) meter.decisions++;
  if (!g.jobs.length && !report.work.length && !report.deliveries.length) meter.noJob++;
  const purchased = g.tech.filter((id) => !Object.hasOwn(meter.acquired, id));
  meter.peak = Math.max(meter.peak, purchased.length);
  for (const id of purchased) meter.acquired[id] = g.week - 1;
  for (const id of g.mastered) meter.mastered[id] ??= g.week - 1;
  const works = (r) => report.work.some((w) => w.roomId === r.id && w.amount > 0);
  const gear = (type, def, level = 1, work = false) =>
    g.rooms.some(
      (r) =>
        r.type === type &&
        (!work || works(r)) &&
        r.slots.some(
          (s, i) => s.item?.defId === def && s.item.level >= level && m.gearOn(g, r.id, i),
        ),
    );
  const uses = {
    formazione: g.scenario.courses > 0,
    gmp: gear("gown", "armadietti"),
    reattore50: gear("pilot", "reattore", 2, true),
    classeC: gear("plant", "reattore-gmp", 1, true),
    utilities: gear("power", "trasformatore"),
    scoperta: m.researchPlan(g, "now").science > 0,
    analitica: report.qcUsed > 0 && gear("qc", "hplc"),
  };
  for (const [id, active] of Object.entries(uses))
    if (active && g.tech.includes(id)) meter.used[id] ??= g.week;
}
function snapshot(g, meter) {
  const { acquired, used, mastered, ...values } = meter;
  return {
    ...values,
    cash: g.lastWeekSummary.cashEnd,
    debt: g.finance.loan,
    knowledge: round(g.science),
    breaks: g.scenario.visits,
    held: Object.keys(acquired).length,
    used: Object.keys(used).length,
    mastered: Object.keys(mastered).length,
  };
}
function timeline({ acquired, used, mastered }) {
  return { acquired, used, mastered };
}
function checked(result) {
  if (typeof result === "string") throw new Error(result);
  return result;
}
function prefix(pair) {
  const restore = installStorage();
  const cutoff = Symbol("second star");
  const entries = [];
  try {
    for (const [i, row] of pair.results.entries()) {
      const slot = "slot-" + (i + 1);
      const stars = [],
        checks = [];
      let meter;
      function watch(g) {
        if (g.week === 1) {
          const fresh = startCampus(
            m.newGame(g.name, g.focus, 2, g.difficulty, pair.seed),
            row.id,
            save.getCareer(),
          );
          const { game, errors } = setupPilot(fresh);
          assert.deepEqual(errors, []);
          assert.deepEqual(game, {
            ...g,
            rngState: game.rngState,
            marketSeed: pair.seed,
            ...(game.adoption ? { adoption: { version: 1, queue: [] } } : {}),
          });
          Object.assign(g, game);
          assert.ok(save.saveCampaignSlot(slot, g).saved);
          meter = metrics(g);
          return;
        }
        // UX8.5 resolves the next decision before its observer. Re-read the actual
        // award save here to sample star balances before that next decision.
        if (g.scenario.stars > stars.length) g = save.loadSlot(slot);
        observe(g, meter);
        if ([52, 104].includes(g.week)) checks.push(snapshot(g, meter));
        while (stars.length < g.scenario.stars) {
          assert.equal(g.week, row.after[stars.length]);
          stars.push(snapshot(g, meter));
        }
        if (row.id === "fabbrica" && stars.length >= 2) throw cutoff;
      }
      try {
        play(row.id, slot, pair.focus, pair.seed, false, watch, {
          difficulty: pair.difficulty,
          maxTurns: 220,
        });
        watch(save.loadSlot(slot));
      } catch (e) {
        if (e !== cutoff) throw e;
      }
      entries.push({ campus: row.id, stars, checks, ...timeline(meter) });
      if (row.id === "fabbrica") {
        assert.equal(stars.length, 2);
        return { entries, meter, raw: save.exportSlotJson(slot) };
      }
    }
  } finally {
    restore();
  }
}

// Invest only when the paid intervention leaves three weeks of fixed costs.
// Analitica alone is insufficient. Verify extra staffed QC capacity in place.
function invest(g, policy) {
  if (policy === "master") {
    for (const id of ["reattore50", "classeC"]) {
      if (
        !g.mastered.includes(id) &&
        !m.masteryGate(g, id) &&
        g.cash >= m.masteryCost(id).cash + reserveWeeks * m.weeklyFixedCost(g).total
      )
        g = checked(m.masterTech(g, id));
    }
  }
  if (policy !== "quality" || g.tech.includes("analitica") || m.techGate(g, "analitica")) return g;
  const r = g.rooms.find((r) => r.type === "qc"),
    i = r.slots.findIndex((s) => !s.item);
  if (i < 0) return g;
  const unlocked = checked(m.buyTech(g, "analitica"));
  if (m.canInstall(unlocked, r.id, i, "hplc")) return g;
  const installed = checked(m.installGear(unlocked, r.id, i, "hplc"));
  if (
    installed.cash < reserveWeeks * m.weeklyFixedCost(installed).total ||
    !m.gearOn(installed, r.id, i) ||
    m.qcCapacity(installed) <= m.qcCapacity(g)
  )
    return g;
  return installed;
}
function finish({ raw, meter: base }, policy) {
  const restore = installStorage();
  try {
    const slot = "slot-3";
    const preview = checked(save.previewSlotJson(slot, raw));
    let g = checked(save.importSlotJson(slot, raw, preview.token));
    const meter = structuredClone(base);
    assert.equal(g.week, meter.week);
    const result = { policy };
    let min = g.cash;
    const checks = [];
    while (!g.distress.bankrupt && (!result.star || g.week < base.week + horizon)) {
      assert.ok(g.week < 260);
      g = invest(resolve(g), policy);
      for (const r of g.rooms)
        if (
          ["pilot", "plant", "qc"].includes(r.type) &&
          g.cash > 1000000 &&
          !m.canUpgradeGear(g, r.id, 0)
        )
          g = checked(m.upgradeGear(g, r.id, 0));
      for (const o of [...g.offers].sort(
        (a, b) => (policy === "small" ? 1 : -1) * (a.batches - b.batches),
      )) {
        if (g.jobs.length >= 2) break;
        if (m.deskLines(g, o.tier).some((l) => l.ready)) g = checked(m.acceptOffer(g, o.id));
      }
      assert.ok(canAdvance(g));
      g = stepCampus(g, save.getCareer());
      observe(g, meter);
      min = Math.min(min, g.cash);
      if ([52, 104].includes(g.week)) checks.push(snapshot(g, meter));
      if (!g.distress.bankrupt && !result.star && g.scenario.stars === 3) {
        assert.ok(scenarioObjectives(g.scenario, g)[2].every((q) => q.met));
        result.star = snapshot(g, meter);
        assert.ok(save.saveCampaignSlot(slot, g).saved);
        assert.deepEqual(save.getCareer(), complete);
        g = save.activateSlot(slot);
      }
      if (g.week === base.week + horizon)
        result.window = {
          core: meter.core - base.core,
          minCash: min,
          lots: meter.lots - base.lots,
          lateLots: meter.lateLots - base.lateLots,
          orders: meter.orders - base.orders,
          lateOrders: meter.lateOrders - base.lateOrders,
          decisions: meter.decisions - base.decisions,
          knowledge: round(g.science),
          cash: g.cash,
        };
    }
    if (g.distress.bankrupt) result.bankrupt = snapshot(g, meter);
    return { ...result, checks, ...timeline(meter) };
  } finally {
    restore();
  }
}
function run(pair) {
  const { seed, focus, difficulty } = pair;
  const start = prefix(pair);
  const forks = policies.map((p) => finish(start, p));
  const control = forks[0],
    reference = pair.results[2];
  assert.equal(control.star?.week, reference.after[2]);
  assert.equal(control.bankrupt?.week, reference.bankrupt);
  if (pair.retryAfterTwoStars) assert.equal(forks[1].star.week, pair.retryAfterTwoStars.awards[2]);
  return { seed, focus, difficulty, entries: start.entries, forks };
}
const columns = [
  "week",
  "cash",
  "minCash",
  "debt",
  "core",
  "lots",
  "lateLots",
  "orders",
  "lateOrders",
  "knowledge",
  "held",
  "used",
  "mastered",
  "peak",
  "decisions",
  "breaks",
  "noJob",
];
const windowColumns = [
  "cash",
  "minCash",
  "core",
  "lots",
  "lateLots",
  "orders",
  "lateOrders",
  "knowledge",
  "decisions",
];
function pack(row, fields = columns) {
  const values = fields.map((k) => row[k]);
  assert.ok(values.every(Number.isFinite));
  return values;
}
function median(rows, field) {
  const values = rows.map((r) => r[field]).sort((a, b) => a - b);
  const i = Math.floor(values.length / 2);
  return values.length % 2 ? values[i] : round((values[i - 1] + values[i]) / 2);
}
function starSummary(rows) {
  return {
    n: rows.length,
    median: columns.map((k) => median(rows, k)),
    lowestCash: Math.min(...rows.map((s) => s.minCash)),
    negativeCore: rows.filter((s) => s.core < 0).length,
    lateLots: rows.reduce((n, r) => n + r.lateLots, 0),
    lots: rows.reduce((n, r) => n + r.lots, 0),
    decisions: rows.reduce((n, r) => n + r.decisions, 0),
    turns: rows.reduce((n, r) => n + r.week - 1, 0),
  };
}
function policySummary(rows) {
  const completed = rows.filter((f) => f.star);
  const windows = rows.filter((f) => f.window);
  return {
    ninth: starSummary(completed.map((f) => f.star)),
    bankruptBefore: rows.filter((f) => !f.star).length,
    bankruptAfter: completed.filter((f) => f.bankrupt).length,
    horizonCount: windows.length,
    windowMedian: windowColumns.map((k) =>
      median(
        windows.map((f) => f.window),
        k,
      ),
    ),
  };
}
// Compare operating income for equal time after the second star. Count only
// completed pairs surviving the observation, and disclose any exclusions.
function compare(runs, i, j) {
  const rows = runs
    .map((r) => [r.forks[i], r.forks[j]])
    .filter((pair) => pair.every((f) => f.star && f.window && !f.bankrupt));
  const wins = (a, b) =>
    a.window.core > b.window.core &&
    a.star.week < b.star.week &&
    a.window.lateLots * b.window.lots < b.window.lateLots * a.window.lots;
  return {
    first: policies[i],
    second: policies[j],
    n: rows.length,
    firstHigherCore: rows.filter(([a, b]) => a.window.core > b.window.core).length,
    secondHigherCore: rows.filter(([a, b]) => a.window.core < b.window.core).length,
    firstEarlier: rows.filter(([a, b]) => a.star.week < b.star.week).length,
    secondEarlier: rows.filter(([a, b]) => a.star.week > b.star.week).length,
    firstWinsAll: rows.filter(([a, b]) => wins(a, b)).length,
    secondWinsAll: rows.filter(([a, b]) => wins(b, a)).length,
  };
}
function report(runs) {
  assert.deepEqual(
    runs.map((r) => [r.seed, r.focus, r.difficulty]),
    pairs.map((p) => [p.seed, p.focus, p.difficulty]),
  );
  const paths = runs.flatMap((r) => r.entries.concat(r.forks));
  const ids = [...new Set(paths.flatMap((p) => Object.keys(p.acquired)))];
  const controls = runs.map((r) => r.entries.flatMap((e) => e.stars));
  const orderStats = Object.fromEntries(
    policies.map((p, i) => [p, policySummary(runs.map((r) => r.forks[i]))]),
  );
  return {
    baseline: "4bae7a1",
    pairedCareers: runs.length,
    policies,
    horizon,
    reserveWeeks,
    columns,
    windowColumns,
    technology: {
      lateCount: late.length,
      latePurchased: ids.filter((id) => late.includes(id)),
      beyondPurchased: ids.filter((id) => m.techDef(id).era === "oltre"),
      branches: Object.fromEntries(ids.map((id) => [id, m.techDef(id).branch])),
      peakNewTech: Math.max(
        ...paths.flatMap((p) =>
          (p.stars ?? [p.star, p.bankrupt].filter(Boolean)).map((s) => s.peak),
        ),
      ),
    },
    sharedStars: Array.from({ length: 8 }, (_, i) => starSummary(controls.map((c) => c[i]))),
    policiesAtNinth: orderStats,
    pairwise: policies.flatMap((p, i) =>
      policies.map((q, j) => (j > i ? compare(runs, i, j) : null)).filter(Boolean),
    ),
    runs: runs.map(({ entries, forks, ...caseData }) => ({
      ...caseData,
      common: entries.map(({ stars, checks, ...other }) => ({
        ...other,
        stars: stars.map((s) => pack(s)),
        checks: checks.map((s) => pack(s)),
      })),
      endings: forks.map(({ star, window, bankrupt, checks, ...other }) => ({
        ...other,
        star: star ? pack(star) : null,
        ...(bankrupt ? { bankrupt: pack(bankrupt) } : {}),
        window: window ? pack(window, windowColumns) : null,
        checks: checks.map((s) => pack(s)),
      })),
    })),
  };
}
const results = pairs.map((p) => withoutFloating(() => run(p)));
process.stdout.write(
  await format(JSON.stringify(report(results)), { parser: "json", printWidth: 100 }),
);
