// Re-run on the WORLD.1c engine. No loyalty rule is applied to play itself.
// tmp=$(mktemp -d)
// git archive 28bdb09 src/tycoon scripts/aurelia-test-loader.mjs package.json | tar -x -C "$tmp"
// ln -s "$PWD/node_modules" "$tmp/node_modules"
// cp scripts/world2a-calibration.mjs "$tmp/scripts/"
// node "$tmp/scripts/world2a-calibration.mjs" > "$tmp/calibrazione.json"
// cmp "$tmp/calibrazione.json" docs/implementation/world2a/calibrazione.json
// On WORLD.2a, compare the live rank and warning on every turn as well:
// node scripts/world2a-calibration.mjs --verify | cmp - docs/implementation/world2a/calibrazione.json
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const seeds = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const verify = process.argv.includes("--verify");

// Match WORLD.1c on a pilot campus with no upgrades. A third policy accepts
// only single-lot offers after the tutorial, waiting if none are feasible.
function simulate(seed, policy) {
  const m = load("src/tycoon/model.ts");
  const { setupPilot } = load("src/tycoon/engine/simulator.ts");
  const { canAdvance } = load("src/tycoon/engine/session.ts");
  const standing = verify ? load("src/tycoon/engine/clientRelationship.ts").standing : null;
  const { game, errors } = setupPilot(m.newGame("Aurelia " + seed, "sintesi", 2));
  assert.deepEqual(errors, []);
  let g = game,
    bankrupt = false;
  const closed = new Set(),
    trace = [];
  for (let turn = 1; turn <= 260; turn++) {
    if (g.pendingDecision) {
      const choice = g.pendingDecision.choices
        .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
        .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      assert.ok(choice);
      g = m.resolveDecision(g, choice.id);
    }
    assert.ok(canAdvance(g));
    if (!g.jobs.length) {
      const possible = g.offers.filter(
        (o) => o.tier === "pilota" && m.contractForecast(g, o).feasible,
      );
      const intro = possible.find((o) => o.intro);
      const routine = possible.find((o) => m.contractKind(o) === "routine");
      const rush = possible.find((o) => m.contractKind(o) === "rush");
      const single = possible.find((o) => o.batches === 1);
      const pick =
        intro ??
        (policy === "routine" ? routine : policy === "rushFirst" ? (rush ?? routine) : single);
      if (pick) {
        g = m.acceptOffer(g, pick.id);
        assert.equal(g.jobs[0].id, pick.id);
      }
    }
    const next = m.tick(g);
    assert.equal(next.week, g.week + 1);
    assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
    bankrupt = !!next.distress.bankrupt;
    for (const c of next.clients) {
      const h = c.memory.history[0];
      if (h?.week !== next.week || h.kind === "guided") {
        if (standing) {
          const current = standing(c);
          const before = standing(g.clients.find((old) => old.id === c.id));
          assert.equal(current.level, h?.week === next.week ? "occasional" : before.level);
          assert.equal(current.review, before.review);
        }
        continue;
      }
      assert.ok(!closed.has(h.jobId));
      closed.add(h.jobId);
      assert.ok(h.promise);
      const kept = h.week <= h.due && !(h.promise.priority === "quality-v1" && h.scrap > 0);
      // One line with one job. Score at settlement, before the rival can
      // contact the same client later in the week (e.g. seed 449, S42).
      const before = g.clients.find((old) => old.id === c.id);
      const confidence = before.trust + h.delta;
      assert.ok(confidence === c.trust || (next.week % 7 === 0 && confidence - 2 === c.trust));
      trace.push({
        week: next.week,
        id: c.id,
        confidence,
        lots: h.lots,
        kept,
        actual: standing?.(c),
      });
    }
    g = next;
    if (bankrupt) break;
  }
  return { seed, policy, weeks: g.week, bankrupt, closures: closed.size, trace };
}

// Replay each fixed trajectory. A player can recover on the next promise
// even if no compatible offer appears for many weeks. No timer runs on idle.
const rule = { trust: 50, lots: 4, minSize: 2, weeksWithKeptOrders: 2, window: 5, floor: 40 };
const policies = ["routine", "rushFirst", "oneOnly"];
const horizons = [52, 104, 260];
const windows = [8, 12, 16, 24, 32, 52];
// Median of the central pair for even samples, nearest rank for P75/P90.
function quantile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  return p === 0.5 && n % 2 === 0
    ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2
    : sorted[Math.ceil(n * p) - 1];
}
function compare(runs, change = {}) {
  const { trust, lots, minSize, window, floor } = { ...rule, ...change };
  const checkRuntime = verify && !Object.keys(change).length;
  const first = [],
    unique = [],
    micro = [],
    waits = [],
    misses = [],
    delays = [];
  let exposed = 0,
    recovered = 0,
    repeat = 0,
    low = 0,
    returned = 0,
    unresolved = 0,
    current = 0;
  const byClient = {};
  for (const run of runs) {
    const clients = new Map();
    let enrolled = false;
    for (const row of run.trace) {
      const { week, id, confidence } = row;
      const c = clients.get(id) ?? { active: false, known: false, warning: null, recent: [] };
      clients.set(id, c);
      c.recent.push(row);
      if (c.recent.length > window) c.recent.shift();
      if (c.active && !row.kept && confidence < floor) {
        low++;
        c.active = false;
        c.warning = null;
      } else if (c.active) {
        if (c.warning !== null) {
          waits.push(week - c.warning);
          if (row.kept) delays.push(week - c.warning);
          c.warning = null;
          if (row.kept) recovered++;
          else {
            repeat++;
            c.active = false;
            misses.push(week);
          }
        } else if (!row.kept) {
          exposed++;
          c.warning = week;
        }
      } else if (row.kept && confidence >= trust) {
        const kept = c.recent.filter((entry) => entry.kept);
        c.active =
          new Set(kept.map((entry) => entry.week)).size >= rule.weeksWithKeptOrders &&
          kept.reduce((n, entry) => n + entry.lots, 0) >= lots &&
          kept.some((entry) => entry.lots >= minSize);
        if (c.active && c.known) returned++;
        if (c.active && !c.known) {
          c.known = true;
          unique.push(week);
          byClient[id] = (byClient[id] ?? 0) + 1;
          if (kept.every((entry) => entry.lots === 1)) micro.push(week);
          if (!enrolled) {
            first.push(week);
            enrolled = true;
          }
        }
      }
      if (checkRuntime) {
        const label = [run.policy, run.seed, id, "S" + week].join(" ");
        assert.equal(row.actual.level, c.active ? "regular" : "occasional", label);
        assert.equal(row.actual.review, c.warning !== null, label);
      }
    }
    for (const c of clients.values()) {
      if (c.active) current++;
      if (c.warning !== null) unresolved++;
    }
  }
  return {
    campuses: first.length,
    earliestWeek: first.length ? Math.min(...first) : null,
    medianFirstWeek: quantile(first, 0.5),
    p90FirstWeek: quantile(first, 0.9),
    // At turn zero it is already S1. Count each client once per campus.
    byTurn: horizons.map((t) => unique.filter((w) => w <= t + 1).length),
    singleLotOnly: micro.length,
    activeAtEnd: current,
    warnings: exposed,
    recovered,
    secondMiss: repeat,
    lossWeeks: misses,
    lowTrust: low,
    returned,
    unresolved,
    byClient,
    nextClosure: {
      n: waits.length,
      median: quantile(waits, 0.5),
      p75: quantile(waits, 0.75),
      p90: quantile(waits, 0.9),
      within: windows.map((t) => waits.filter((w) => w <= t).length),
      recoveriesWithin: windows.map((t) => delays.filter((w) => w <= t).length),
    },
  };
}
function summary(runs) {
  assert.deepEqual(
    runs.map((r) => r.seed),
    seeds,
  );
  const baseline = compare(runs);
  assert.equal(baseline.singleLotOnly, 0);
  assert.equal(baseline.nextClosure.n, baseline.recovered + baseline.secondMiss);
  assert.equal(
    baseline.activeAtEnd,
    baseline.byTurn.at(-1) + baseline.returned - baseline.secondMiss - baseline.lowTrust,
  );
  const exit45 = compare(runs, { floor: 45 });
  const allTime = compare(runs, { window: Infinity });
  const variants = [];
  for (const lots of [3, 4])
    for (const trust of [45, 50, 55, 60])
      for (const minSize of [1, 2]) {
        const row = compare(runs, { trust, lots, minSize });
        variants.push([
          lots,
          trust,
          minSize,
          row.campuses,
          row.earliestWeek,
          row.medianFirstWeek,
          row.p90FirstWeek,
          ...row.byTurn,
          row.singleLotOnly,
        ]);
      }
  return {
    runs: runs.length,
    completed: runs.filter((r) => !r.bankrupt && r.weeks === 261).length,
    bankrupt: runs.filter((r) => r.bankrupt).length,
    medianBankruptcyWeek: quantile(
      runs.filter((r) => r.bankrupt).map((r) => r.weeks),
      0.5,
    ),
    closed: runs.reduce((n, r) => n + r.closures, 0),
    single: runs.reduce((n, r) => n + r.trace.filter((row) => row.lots === 1).length, 0),
    broken: runs.reduce((n, r) => n + r.trace.filter((row) => !row.kept).length, 0),
    baseline,
    variants,
    alternativeFloor45: {
      lowTrust: exit45.lowTrust,
      secondMiss: exit45.secondMiss,
      returned: exit45.returned,
      activeAtEnd: exit45.activeAtEnd,
    },
    withoutFiveOrderLimit: {
      byTurn: allTime.byTurn,
      medianFirstWeek: allTime.medianFirstWeek,
      activeAtEnd: allTime.activeAtEnd,
    },
  };
}

function report(runs) {
  return {
    base: "28bdb09",
    seeds,
    horizonsInTurns: horizons,
    rule,
    nextClosureWindowsInWeeks: windows,
    variantColumns: [
      "lots",
      "trust",
      "minSize",
      "campuses",
      "earliestWeek",
      "medianFirstWeek",
      "p90FirstWeek",
      "clientsBy52",
      "clientsBy104",
      "clientsBy260",
      "singleLotOnly",
    ],
    policies: Object.fromEntries(
      policies.map((p) => [p, summary(runs.filter((r) => r.policy === p))]),
    ),
  };
}
if (isMainThread) {
  const outputs = await Promise.all(
    [seeds.slice(0, 10), seeds.slice(10)].map(
      (group) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: group,
            argv: process.argv.slice(2),
          });
          worker.once("error", reject);
          worker.once("message", resolve);
          worker.once("exit", (code) => {
            if (code !== 0) reject(new Error("Worker exit " + code));
          });
        }),
    ),
  );
  console.log(JSON.stringify(report(outputs.flat()), null, 2));
} else {
  const { withoutFloating } = load("src/tycoon/floating.ts");
  parentPort.postMessage(
    withoutFloating(() => workerData.flatMap((seed) => policies.map((p) => simulate(seed, p)))),
  );
}
