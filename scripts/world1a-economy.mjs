// Run this same file against the WORLD.0 engine (2049443) and then the candidate.
// In a separate worktree of 2049443 copy this script into scripts/ and install
// the same dependencies as the candidate before taking the first measurement.
// node scripts/world1a-economy.mjs > before.json   (and again > after.json)
// node scripts/world1a-economy.mjs --compare before.json after.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { load } from "./aurelia-test-loader.mjs";

const horizons = [52, 104, 260];
const seeds = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const policies = ["routine", "rushFirst"];

function simulate(seed, policy) {
  const m = load("src/tycoon/model.ts");
  const { setupPilot } = load("src/tycoon/engine/simulator.ts");
  const { canAdvance } = load("src/tycoon/engine/session.ts");
  const { withoutFloating } = load("src/tycoon/floating.ts");
  return withoutFloating(() => {
    const setup = setupPilot(m.newGame("Aurelia " + seed, "sintesi", 2));
    assert.deepEqual(setup.errors, []);
    let game = setup.game;
    const history = [];
    const snapshots = [];
    const closed = new Set();
    const lastLate = new Map();
    let oster36 = null;
    const counts = {
      turns: 0,
      minCash: game.cash,
      signed: 0,
      rush: 0,
      lots: 0,
      lateLots: 0,
      closed: 0,
      late: 0,
      lateGain: 0,
      lateLoss: 0,
      nextOnTime: 0,
      trustRestored: 0,
      osterLate: 0,
      osterLateGain: 0,
      workWeeks: 0,
      qcWaitWeeks: 0,
      operating: 0,
      expenses: 0,
      penalties: 0,
    };
    for (const horizon of horizons) {
      while (counts.turns < horizon && !game.distress?.bankrupt) {
        if (game.pendingDecision) {
          const choice = game.pendingDecision.choices
            .filter((c) => (c.cost ?? 0) <= Math.max(0, game.cash))
            .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
          assert.ok(choice);
          history.push([game.week, game.pendingDecision.id, choice.id]);
          game = m.resolveDecision(game, choice.id);
          assert.equal(game.pendingDecision, null);
        }
        assert.ok(canAdvance(game));
        if (!game.jobs.length) {
          // Choose by order in the inbox instead of payout so a change of trust
          // doesn't accidentally change the bot's ranking of two offers.
          const candidates = game.offers.filter(
            (o) => o.tier === "pilota" && m.contractForecast(game, o).feasible,
          );
          const isRush = (o) => m.contractKind(o) === "rush";
          const routine = candidates.find((o) => m.contractKind(o) === "routine");
          const offer =
            candidates.find((o) => o.intro) ??
            (policy === "routine" ? routine : (candidates.find(isRush) ?? routine));
          if (offer) {
            history.push([
              game.week,
              offer.id,
              offer.clientId,
              offer.batches,
              m.contractKind(offer),
              offer.dueWeeks,
            ]);
            game = m.acceptOffer(game, offer.id);
            assert.equal(game.jobs[0].id, offer.id);
            counts.signed++;
            if (isRush(offer)) counts.rush++;
          }
        }
        const next = m.tick(game);
        assert.equal(next.week, game.week + 1);
        const ledger = next.lastWeekSummary;
        assert.equal(ledger.cashFlow.reconciliation, 0);
        assert.equal(ledger.cashEnd, next.cash);
        assert.equal(ledger.cashFlow.financing, 0);
        assert.equal(next.finance?.loan ?? 0, 0);
        counts.turns++;
        counts.minCash = Math.min(counts.minCash, next.cash);
        counts.operating += ledger.cashFlow.operating;
        counts.expenses += ledger.expenses.total;
        counts.penalties += ledger.expenses.penalties;
        // A necessary trust threshold for followOn, not a guarantee of an offer.
        if (next.clients.find((c) => c.id === "oster").trust >= 36) oster36 ??= counts.turns;
        const report = next.productionReport;
        if (report.work.some((w) => w.amount > 0 && w.phase === "reazione")) counts.workWeeks++;
        if (report.waitingQC > 0) counts.qcWaitWeeks++;
        for (const d of report.deliveries) {
          counts.lots++;
          if (!d.onTime) counts.lateLots++;
          if (next.jobs.some((j) => j.id === d.jobId)) continue;
          assert.ok(!closed.has(d.jobId));
          closed.add(d.jobId);
          counts.closed++;
          // Net trust movement through the closing turn, before resolving a new dilemma.
          const trust = (g) => g.clients.find((c) => c.id === d.clientId).trust;
          // Each late close can have at most one immediate follow-up for that client.
          if (d.onTime) {
            if (lastLate.has(d.clientId)) {
              counts.nextOnTime++;
              if (trust(next) >= lastLate.get(d.clientId)) counts.trustRestored++;
              lastLate.delete(d.clientId);
            }
            continue;
          }
          counts.late++;
          lastLate.set(d.clientId, trust(game));
          const gain = trust(next) > trust(game);
          if (gain) counts.lateGain++;
          if (trust(next) < trust(game)) counts.lateLoss++;
          if (d.clientId === "oster") {
            counts.osterLate++;
            if (gain) counts.osterLateGain++;
          }
        }
        game = next;
      }
      snapshots.push({
        horizon,
        ...counts,
        oster36,
        cash: game.cash,
        bankrupt: Boolean(game.distress?.bankrupt),
        actions: history.length,
      });
    }
    return { seed, policy, history, snapshots };
  });
}

function compare(before, after) {
  const median = (values) => {
    const sorted = values.toSorted((a, b) => a - b);
    if (!sorted.length) return null;
    return (
      (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2
    );
  };
  return policies.map((policy) => {
    const pairs = seeds.map((seed) =>
      [before, after].map((side) => {
        const match = side.filter((x) => x.seed === seed && x.policy === policy);
        assert.equal(match.length, 1);
        return match[0];
      }),
    );
    const checkpoints = horizons.map((horizon, i) => {
      const sides = [0, 1].map((n) => pairs.map((pair) => pair[n].snapshots[i]));
      const samples = sides.map((rows) => {
        for (const row of rows) {
          assert.equal(row.horizon, horizon);
          assert.ok(row.turns === horizon || row.bankrupt);
        }
        const totals = {};
        for (const key of [
          "turns",
          "signed",
          "rush",
          "lots",
          "lateLots",
          "closed",
          "late",
          "lateGain",
          "lateLoss",
          "nextOnTime",
          "trustRestored",
          "osterLate",
          "osterLateGain",
          "workWeeks",
          "qcWaitWeeks",
          "expenses",
          "penalties",
          "bankrupt",
        ]) {
          totals[key] = rows.reduce((sum, row) => sum + Number(row[key]), 0);
        }
        const osterWeeks = rows.map((r) => r.oster36).filter((week) => week != null);
        return {
          ...totals,
          reachedOster36: osterWeeks.length,
          medianTurnOster36: median(osterWeeks),
          medianCash: median(rows.map((r) => r.cash)),
          lowestCash: Math.min(...rows.map((r) => r.minCash)),
          medianOperating: median(rows.map((r) => r.operating)),
        };
      });
      const actions = (row) => JSON.stringify(row.history.slice(0, row.snapshots[i].actions));
      const changedActions = pairs
        .filter(([a, b]) => actions(a) !== actions(b))
        .map((pair) => pair[0].seed);
      const cashDelta = pairs.map(([a, b]) => b.snapshots[i].cash - a.snapshots[i].cash);
      return {
        horizon,
        before: samples[0],
        after: samples[1],
        changedActions,
        medianPairedCashDelta: median(cashDelta),
        cashDelta,
      };
    });
    return { policy, checkpoints };
  });
}

// Does the rush-first policy dominate the routine policy on these same seeds?
function comparePolicies(rows) {
  const get = (seed, policy, i) =>
    rows.find((r) => r.seed === seed && r.policy === policy).snapshots[i];
  return horizons.map((horizon, i) => {
    const pairs = seeds.map((seed) => [get(seed, "routine", i), get(seed, "rushFirst", i)]);
    return {
      horizon,
      moreCash: pairs.filter(([r, u]) => u.cash > r.cash).length,
      moreLateLots: pairs.filter(([r, u]) => u.lateLots > r.lateLots).length,
      moreCashAndNoMoreLateLots: pairs.filter(
        ([r, u]) => u.cash > r.cash && u.lateLots <= r.lateLots,
      ).length,
    };
  });
}

if (!isMainThread) {
  parentPort.postMessage(workerData.map(([seed, policy]) => simulate(seed, policy)));
} else if (process.argv[2] === "--compare") {
  const [before, after] = process.argv
    .slice(3)
    .map((path) => JSON.parse(readFileSync(path, "utf8")));
  console.log(
    JSON.stringify(
      {
        seeds,
        results: compare(before, after),
        rushFirstVsRoutine: { before: comparePolicies(before), after: comparePolicies(after) },
      },
      null,
      2,
    ),
  );
} else {
  const tasks = seeds.flatMap((seed) => policies.map((policy) => [seed, policy]));
  const workers = 4;
  const rows = await Promise.all(
    Array.from(
      { length: workers },
      (_, i) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: tasks.filter((_, k) => k % workers === i),
          });
          worker.once("message", resolve);
          worker.once("error", reject);
          worker.once("exit", (code) => {
            if (code !== 0) reject(new Error("Worker exit " + code));
          });
        }),
    ),
  );
  console.log(JSON.stringify(rows.flat()));
}
