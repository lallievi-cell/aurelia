// Use the same probe on both revisions. Only the simulator changes.
// tmp=$(mktemp -d)
// git archive 0232f8e src/tycoon scripts/aurelia-test-loader.mjs package.json | tar -x -C "$tmp"
// ln -s "$PWD/node_modules" "$tmp/node_modules"
// cp scripts/world1c-economy.mjs "$tmp/scripts/"
// node "$tmp/scripts/world1c-economy.mjs" > "$tmp/before.json"
// node scripts/world1c-economy.mjs > "$tmp/after.json"
// node scripts/world1c-economy.mjs --compare "$tmp/before.json" "$tmp/after.json" > "$tmp/economia.json"
// cmp "$tmp/economia.json" docs/implementation/world1c/economia.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { load } from "./aurelia-test-loader.mjs";

const horizons = [52, 104, 260];
const seeds = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const policies = ["routine", "rushFirst"];
const upgrades = ["speed", "quality"];
const kinds = ["routine", "rush", "specialist"];

function counters() {
  return {
    offers: 0,
    signed: 0,
    tight: 0,
    risky: 0,
    lots: 0,
    lateLots: 0,
    paid: 0,
    closed: 0,
    late: 0,
    lateWithoutWarning: 0,
    lateTrustGain: 0,
    nextOnTime: 0,
    trustRecovered: 0,
    extraScience: 0,
  };
}

// Keep the long no-upgrade economy comparison separate from actual campaign
// progression. In L’officina buy one improvement and use routine orders only.
function simulate(seed, strategy) {
  const campus = upgrades.includes(strategy);
  const policy = campus ? "routine" : strategy;
  const stars = [null, null, null];
  const m = load("src/tycoon/model.ts");
  const { setupPilot } = load("src/tycoon/engine/simulator.ts");
  const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
  const { startCampus, stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
  const { withoutFloating } = load("src/tycoon/floating.ts");
  return withoutFloating(() => {
    const initial = m.newGame("Aurelia " + seed, "sintesi", 2);
    const setup = setupPilot(campus ? startCampus(initial, "officina", {}) : initial);
    assert.deepEqual(setup.errors, []);
    let g = setup.game;
    const history = [],
      snapshots = [];
    const clients = Object.fromEntries(
      g.clients.map((c) => [
        c.id,
        {
          ...counters(),
          rushOffers: 0,
          specialistOffers: 0,
          singleLotOffers: 0,
        },
      ]),
    );
    const contracts = Object.fromEntries(kinds.map((kind) => [kind, counters()]));
    const deals = {};
    const counts = {
      ...counters(),
      turns: 0,
      decisions: 0,
      operating: 0,
      expenses: 0,
      penalties: 0,
      scrapped: 0,
      readyIdle: 0,
      noFeasible: 0,
      noRoutine: 0,
      noRoutineOnSchedule: 0,
      minCash: g.cash,
      firstLotWeek: null,
      firstLotPaid: null,
      secondLotWeek: null,
    };
    const seen = new Set(),
      closed = new Set(),
      late = new Map(),
      warnings = new Set();
    function add(o, key, amount = 1) {
      counts[key] += amount;
      clients[o.clientId][key] += amount;
      contracts[m.contractKind(o)][key] += amount;
    }
    for (const horizon of campus ? [104] : horizons) {
      while (counts.turns < horizon && !g.distress?.bankrupt) {
        const label = strategy + " " + seed + " S" + g.week;
        if (g.pendingDecision) {
          const choice = g.pendingDecision.choices
            .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
            .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
          assert.ok(choice, label);
          history.push([g.week, g.pendingDecision.id, choice.id]);
          g = m.resolveDecision(g, choice.id);
          assert.equal(g.pendingDecision, null, label);
          counts.decisions++;
        }
        if (campus && g.stats.batches && !g.firstImprovement) {
          g = buyIntroUpgrade(g, strategy);
          assert.equal(typeof g, "object", label);
        }
        assert.ok(canAdvance(g), label);
        // Count each proposal once, on first appearance before the player's
        // signing decision. Offers still visible next week do not count twice.
        for (const o of g.offers) {
          if (seen.has(o.id)) continue;
          seen.add(o.id);
          add(o, "offers");
          if (o.clientDeal) {
            const deal = (deals[o.clientDeal] ??= {
              offers: 0,
              singleLot: 0,
              threeLots: 0,
              signed: 0,
              closed: 0,
            });
            deal.offers++;
            if (o.batches === 1) deal.singleLot++;
            if (o.batches === 3) deal.threeLots++;
          }
          const c = clients[o.clientId];
          if (m.contractKind(o) === "rush") c.rushOffers++;
          if (m.contractKind(o) === "specialist") c.specialistOffers++;
          if (o.batches === 1) c.singleLotOffers++;
        }
        if (!g.jobs.length) {
          const available = g.offers
            .filter((o) => o.tier === "pilota")
            .map((o) => ({ o, f: m.contractForecast(g, o) }))
            .filter(({ f }) => f.feasible);
          const routines = available.filter(({ o }) => m.contractKind(o) === "routine");
          if (m.releaseReady(g) && m.deskLines(g, "pilota").some((l) => l.ready)) {
            counts.readyIdle++;
            if (!available.length) counts.noFeasible++;
            if (!routines.length) counts.noRoutine++;
            if (!routines.some(({ f }) => !f.deadlineRisk)) counts.noRoutineOnSchedule++;
          }
          // Same priority and inbox order as WORLD.1a. Do not rank by payout.
          const pick =
            available.find(({ o }) => o.intro) ??
            (policy === "rushFirst"
              ? available.find(({ o }) => m.contractKind(o) === "rush")
              : undefined) ??
            routines[0];
          if (!counts.turns) {
            assert.ok(pick?.o.intro, label);
            assert.equal(pick.o.batches, 1, label);
            assert.equal(pick.f.risk, 0, label);
          }
          if (pick) {
            const { o, f } = pick;
            history.push([g.week, o.id, o.clientId, o.batches, m.contractKind(o), o.dueWeeks]);
            add(o, "signed");
            if (o.clientDeal) deals[o.clientDeal].signed++;
            if (f.tightDeadline) add(o, "tight");
            if (f.deadlineRisk) add(o, "risky");
            if (f.tightDeadline || f.deadlineRisk) {
              warnings.add(o.id);
              assert.ok(
                g.rooms.some((r) => r.id === f.riskRoomId),
                label,
              );
            }
            g = m.acceptOffer(g, o.id);
            assert.equal(g.jobs[0].id, o.id, label);
          }
        }
        const next = campus ? stepCampus(g, {}) : m.tick(g);
        if (campus) {
          for (let i = 0; i < next.scenario.stars; i++) stars[i] ??= next.week;
        }
        const ledger = next.lastWeekSummary;
        assert.equal(next.week, g.week + 1, label);
        assert.equal(ledger.cashFlow.reconciliation, 0, label);
        assert.equal(ledger.cashEnd, next.cash, label);
        assert.equal(ledger.cashFlow.financing, 0, label);
        assert.equal(next.finance?.loan ?? 0, 0, label);
        counts.turns++;
        counts.minCash = Math.min(counts.minCash, next.cash);
        counts.operating += ledger.cashFlow.operating;
        counts.expenses += ledger.expenses.total;
        counts.penalties += ledger.expenses.penalties;
        counts.scrapped += next.productionReport.scrapped;
        for (const d of next.productionReport.deliveries) {
          const job = g.jobs.find((j) => j.id === d.jobId);
          assert.equal(job.clientId, d.clientId, label);
          assert.equal(d.lotNumber, job.done + 1, label);
          assert.equal(d.onTime, next.week <= job.due, label);
          assert.ok(d.paidNow, label);
          if (!counts.lots) {
            assert.ok(job.intro && d.onTime && !job.scrap && d.amount === job.pay, label);
            counts.firstLotWeek = next.week;
            counts.firstLotPaid = d.amount;
          } else counts.secondLotWeek ??= next.week;
          add(job, "lots");
          add(job, "paid", d.amount);
          if (!d.onTime) add(job, "lateLots");
          const final = d.lotNumber === job.batches;
          assert.equal(!next.jobs.some((j) => j.id === job.id), final, label);
          if (!final) continue;
          assert.ok(!closed.has(job.id), label);
          closed.add(job.id);
          add(job, "closed");
          if (job.clientDeal) deals[job.clientDeal].closed++;
          add(job, "extraScience", job.science);
          const trust = (state) => state.clients.find((c) => c.id === job.clientId).trust;
          if (!d.onTime) {
            add(job, "late");
            if (!warnings.has(job.id)) add(job, "lateWithoutWarning");
            if (trust(next) > trust(g)) add(job, "lateTrustGain");
            late.set(job.clientId, trust(g));
          } else if (late.has(job.clientId)) {
            add(job, "nextOnTime");
            if (trust(next) >= late.get(job.clientId)) add(job, "trustRecovered");
            late.delete(job.clientId);
          }
        }
        g = next;
        if (campus && stars[2]) break;
      }
      assert.equal(counts.signed, counts.closed + g.jobs.length);
      assert.equal(counts.lots, g.stats.batches);
      for (const { id, memory } of g.clients) {
        assert.equal(memory.lots, clients[id].lots);
        assert.equal(memory.closed, clients[id].closed);
        assert.equal(memory.onTime, clients[id].closed - clients[id].late);
        assert.equal(memory.collected, clients[id].paid);
      }
      if (campus)
        return {
          seed,
          upgrade: strategy,
          stars,
          bankrupt: Boolean(g.distress?.bankrupt),
          minCash: counts.minCash,
        };
      snapshots.push({
        ...counts,
        horizon,
        cash: g.cash,
        science: g.science,
        bankrupt: Boolean(g.distress?.bankrupt),
      });
    }
    return { seed, policy, history, snapshots, clients, contracts, deals };
  });
}

if (!isMainThread) {
  parentPort.postMessage(workerData.map(([seed, policy]) => simulate(seed, policy)));
} else if (process.argv[2] === "--careers") {
  const inputs = process.argv.slice(3).map((path) =>
    readFileSync(path, "utf8")
      .trim()
      .split(/\r?\n/)
      .map((line) => JSON.parse(line)),
  );
  assert.equal(inputs.length, 2);
  console.log(JSON.stringify(careers(...inputs), null, 2));
} else if (process.argv[2] === "--compare") {
  const inputs = process.argv.slice(3).map((path) => JSON.parse(readFileSync(path, "utf8")));
  assert.equal(inputs.length, 2);
  console.log(JSON.stringify(compare(...inputs), null, 2));
} else {
  const tasks = [...policies, ...upgrades].flatMap((strategy) =>
    seeds.map((seed) => [seed, strategy]),
  );
  const workers = 4;
  const results = await Promise.all(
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
  const rows = results.flat();
  console.log(
    JSON.stringify({
      economy: rows.filter((r) => r.policy),
      officina: rows.filter((r) => r.upgrade),
    }),
  );
}

function median(values) {
  const s = values.filter((v) => v !== null).sort((a, b) => a - b);
  if (!s.length) return null;
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2;
}

function totals(rows, keys) {
  return Object.fromEntries(
    keys.map((k) => {
      const value = rows.reduce((n, r) => n + Number(r[k]), 0);
      assert.ok(Number.isFinite(value), k);
      return [k, k === "extraScience" ? Math.round(value * 10) / 10 : value];
    }),
  );
}

function summary(rows) {
  const range = (key) => {
    const values = rows.map((r) => r[key]).filter((v) => v !== null);
    return values.length ? [Math.min(...values), Math.max(...values)] : null;
  };
  return {
    ...totals(rows, [
      ...Object.keys(counters()),
      "turns",
      "decisions",
      "scrapped",
      "penalties",
      "expenses",
      "readyIdle",
      "noFeasible",
      "noRoutine",
      "noRoutineOnSchedule",
      "bankrupt",
    ]),
    paidFirstLot: rows.filter((r) => r.firstLotPaid > 0).length,
    firstLotWeekRange: range("firstLotWeek"),
    firstLotPaidRange: range("firstLotPaid"),
    secondLotWeekRange: range("secondLotWeek"),
    lowestCash: Math.min(...rows.map((r) => r.minCash)),
    medianCash: median(rows.map((r) => r.cash)),
    medianOperating: median(rows.map((r) => r.operating)),
    medianScience: Math.round(10 * median(rows.map((r) => r.science))) / 10,
  };
}

function distribution(rows, field) {
  return Object.fromEntries(
    [...new Set(rows.flatMap((r) => Object.keys(r[field] ?? {})))].sort().map((id) => {
      const group = rows.map((r) => r[field]?.[id]).filter(Boolean);
      const counts = totals(group, Object.keys(group[0]));
      return [id, counts];
    }),
  );
}

function pair(rows, seed, policy) {
  const matches = rows.filter((r) => r.seed === seed && r.policy === policy);
  assert.equal(matches.length, 1);
  const [r] = matches;
  assert.deepEqual(
    r.snapshots.map((s) => s.horizon),
    horizons,
  );
  for (const s of r.snapshots) assert.ok(s.turns === s.horizon || s.bankrupt);
  return r;
}

function compareCampus(before, after) {
  function sample(rows, upgrade) {
    const group = seeds.map((seed) => {
      const matches = rows.filter((r) => r.seed === seed && r.upgrade === upgrade);
      assert.equal(matches.length, 1);
      return matches[0];
    });
    const stars = [0, 1, 2].map((i) => {
      const weeks = group.map((r) => r.stars[i]);
      return {
        star: i + 1,
        awarded: weeks.filter(Boolean).length,
        medianWeek: median(weeks),
        weeks,
      };
    });
    return {
      stars,
      lowestCash: Math.min(...group.map((r) => r.minCash)),
      bankrupt: group.filter((r) => r.bankrupt).map((r) => r.seed),
    };
  }
  return upgrades.map((upgrade) => ({
    upgrade,
    before: sample(before, upgrade),
    after: sample(after, upgrade),
  }));
}

function compare(base, candidate) {
  const before = base.economy,
    after = candidate.economy;
  const officina = compareCampus(base.officina, candidate.officina);
  const runs = seeds.length * policies.length;
  assert.equal(before.length, runs);
  assert.equal(after.length, runs);
  const sides = { before, after };
  const results = policies.map((policy) => {
    const pairs = seeds.map((seed) => [pair(before, seed, policy), pair(after, seed, policy)]);
    const checkpoints = horizons.map((horizon, i) => {
      const left = pairs.map(([r]) => r.snapshots[i]);
      const right = pairs.map(([, r]) => r.snapshots[i]);
      const changed = (predicate) => seeds.filter((_, k) => predicate(left[k], right[k]));
      const cashDelta = seeds.map((_, k) => right[k].cash - left[k].cash);
      const actions = (r) => JSON.stringify(r.history.filter((a) => a[0] <= horizon));
      return {
        horizon,
        before: summary(left),
        after: summary(right),
        medianPairedCashDelta: median(cashDelta),
        cashDelta,
        changedActions: pairs.filter(([a, b]) => actions(a) !== actions(b)).length,
        lessCash: changed((a, b) => b.cash < a.cash).length,
        fewerLots: changed((a, b) => b.lots < a.lots),
        moreLateOrders: changed((a, b) => b.late > a.late),
        lostRoutineAccess: changed((a, b) => b.noRoutine > a.noRoutine),
        bankrupt: changed((_, b) => b.bankrupt),
      };
    });
    return { policy, checkpoints };
  });
  const distribution260 = {};
  const rushFirstVsRoutine = {};
  for (const [name, rows] of Object.entries(sides)) {
    distribution260[name] = {
      clients: distribution(rows, "clients"),
      contracts: distribution(rows, "contracts"),
      deals: distribution(rows, "deals"),
    };
    rushFirstVsRoutine[name] = horizons.map((horizon, i) => {
      const matches = seeds.map((seed) =>
        policies.map((policy) => pair(rows, seed, policy).snapshots[i]),
      );
      return {
        horizon,
        moreCash: matches.filter(([a, b]) => b.cash > a.cash).length,
        moreLateLots: matches.filter(([a, b]) => b.lateLots > a.lateLots).length,
        moreCashAndNoMoreLateLots: matches.filter(
          ([a, b]) => b.cash > a.cash && b.lateLots <= a.lateLots,
        ).length,
      };
    });
  }
  return { reference: "0232f8e", seeds, results, rushFirstVsRoutine, distribution260, officina };
}

// Separate UX8.7 full-career matrix. All awards, transfers, first-week
// replays and Sandbox isolation have to pass in the original runner.
function careers(before, after) {
  const reference = "0232f8e4c102d535fa9e493f157f227e8693f685";
  const commands = [
    "tmp=$(mktemp -d)",
    "git archive " +
      reference +
      ' src/tycoon scripts/aurelia-test-loader.mjs scripts/ux85-fixture.mjs scripts/ux87-career.mjs package.json | tar -x -C "$tmp"',
    'ln -s "$PWD/node_modules" "$tmp/node_modules"',
    'node "$tmp/scripts/ux87-career.mjs" > "$tmp/before.jsonl"',
    'node scripts/ux87-career.mjs > "$tmp/after.jsonl"',
    'node scripts/world1c-economy.mjs --careers "$tmp/before.jsonl" "$tmp/after.jsonl" > "$tmp/carriere.json"',
    'cmp "$tmp/carriere.json" docs/implementation/world1c/carriere.json',
  ];
  const id = (r) => [r.seed, r.focus, r.difficulty, r.compact].join("-");
  function completed(rows) {
    assert.equal(rows.length, 60);
    assert.equal(new Set(rows.map(id)).size, 60);
    const runs = rows.flatMap((r) => {
      assert.ok(!r.failure, id(r));
      return [r.officina, r.crescita, r.fabbrica];
    });
    for (const run of runs) assert.equal(run.awards.length, 3);
    return {
      careers: rows.length,
      campuses: runs.length,
      firstDeliveryS4: runs.filter((r) => r.first === 4).length,
      stars: runs.reduce((n, r) => n + r.awards.length, 0),
      awardWeeks: runs.reduce((n, r) => n + new Set(r.awards).size, 0),
      turns: runs.reduce((n, r) => n + r.awards[2] - 1, 0),
    };
  }
  const range = (values) => ({
    min: Math.min(...values),
    median: median(values),
    max: Math.max(...values),
  });
  function stats(runs) {
    const value = (f) => range(runs.map(f));
    return {
      officina3: value((r) => r.officina.awards[2]),
      crescita3: value((r) => r.crescita.awards[2]),
      classC: value((r) => r.fabbrica.classe),
      line2: value((r) => r.fabbrica.firstReady),
      waitForLine2: value((r) => r.fabbrica.firstReady - r.fabbrica.classe),
      line2ToFirstStar: value((r) => r.fabbrica.awards[0] - r.fabbrica.firstReady),
      line2ToThirdStar: value((r) => r.fabbrica.awards[2] - r.fabbrica.firstReady),
      fabbrica3: value((r) => r.fabbrica.awards[2]),
      fabbricaMinCash: value((r) => r.fabbrica.min),
      negativeCash: runs.filter((r) => r.fabbrica.min < 0).map(id),
    };
  }
  const totals = { before: completed(before), after: completed(after) };
  const groups = [];
  for (const compact of [false, true])
    for (const difficulty of ["standard", "sfida"]) {
      const left = before.filter((r) => r.compact === compact && r.difficulty === difficulty);
      assert.equal(left.length, compact ? 10 : 20);
      const right = left.map((r) => after.find((c) => id(c) === id(r)));
      const delta = left.map((r, i) => right[i].fabbrica.awards[2] - r.fabbrica.awards[2]);
      groups.push({
        compact,
        difficulty,
        count: left.length,
        before: stats(left),
        after: stats(right),
        fabbrica3Delta: range(delta),
        earlier: delta.filter((n) => n < 0).length,
        same: delta.filter((n) => n === 0).length,
        later: delta.filter((n) => n > 0).length,
        weeksBySeedAndFocus: Object.fromEntries(
          left.map((r, i) => [r.seed + "-" + r.focus, delta[i]]),
        ),
      });
    }
  return { reference, commands, totals, groups };
}
