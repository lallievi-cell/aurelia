// Run from the repository root. No fabricated cash, jobs, analyst or lab.
// node scripts/world2a-fabbrica.mjs > docs/implementation/world2a/fabbrica.json
// node scripts/world2a-fabbrica.mjs 6
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play, resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const options = { difficulty: "sfida", maxTurns: 220, earlyLounge: false, compact: false };
const { comparison } = JSON.parse(
  readFileSync(new URL("../docs/implementation/world1c/ordini.json", import.meta.url), "utf8"),
);
const strategies = ["immediate", "staggered", "small", "lab"];

function action(result) {
  assert.notEqual(typeof result, "string", typeof result === "string" ? result : undefined);
  return result;
}

// Leave three weeks of fixed costs, including the new equipment. No extra
// analyst fits in this room. Use actual staffed capacity, not the catalogue sum.
function invest(g, stats) {
  if (stats.investment || m.techGate(g, "analitica")) return g;
  const room = g.rooms.find((r) => r.type === "qc");
  const index = room.slots.findIndex((s) => !s.item);
  const power = m.powerReport(g);
  if (index < 0 || power.supply - power.demand < m.gearDef("hplc").kw) return g;
  const unlocked = action(m.buyTech(g, "analitica"));
  if (m.canInstall(unlocked, room.id, index, "hplc")) return g;
  const installed = action(m.installGear(unlocked, room.id, index, "hplc"));
  const fixed = m.weeklyFixedCost(installed).total;
  if (
    installed.cash < fixed * BALANCE.finance.upgradeReserveWeeks ||
    !m.gearOn(installed, room.id, index) ||
    m.qcCapacity(installed) <= m.qcCapacity(g)
  )
    return g;
  stats.investment = {
    week: g.week,
    cash: g.cash - installed.cash,
    science: +(g.science - installed.science).toFixed(2),
    weekly: fixed - m.weeklyFixedCost(g).total,
    before: +m.qcCapacity(g).toFixed(2),
    after: +m.qcCapacity(installed).toFixed(2),
  };
  return installed;
}

function simulate(start, records, strategy, audit) {
  let g = structuredClone(start);
  const stats = {
    third: null,
    turns: 0,
    signed: 0,
    doubles: 0,
    lots: 0,
    lateLots: 0,
    closed: 0,
    lateOrders: 0,
    waitingTwo: 0,
    queueBlocked: 0,
    queueAlone: 0,
    belowFive: 0,
    cashMin: g.cash,
    decisionMin: null,
    cashAtThird: null,
    firstWeek: null,
    firstFour: null,
    investment: null,
  };
  const lastFour = () => g.scenario.recent.reduce((n, w) => n + w.lines.length, 0);
  const finish = () => {
    stats.third = g.week;
    stats.cashAtThird = g.cash;
    stats.finalFourLots = lastFour();
    assert.ok(scenarioObjectives(g.scenario, g)[2].every((q) => q.met));
  };
  if (g.scenario.stars === 3) finish();
  // At star two the fixture has already resolved this week's event.
  while (g.scenario.stars === 2) {
    if (stats.turns) g = resolve(g);
    stats.decisionMin = Math.min(stats.decisionMin ?? g.cash, g.cash);
    const missing = scenarioObjectives(g.scenario, g)[2].filter((q) => !q.met);
    if (missing.some((q) => q.id === "fabbrica.queue")) {
      stats.queueBlocked++;
      if (missing.length === 1) stats.queueAlone++;
    }
    if (lastFour() < 5) stats.belowFive++;
    if (strategy === "lab") g = invest(g, stats);
    // Keep the WORLD.1c upgrades, line readiness checks and two-job ceiling.
    for (const r of g.rooms) {
      if (
        ["pilot", "plant", "qc"].includes(r.type) &&
        g.cash > 1_000_000 &&
        !m.canUpgradeGear(g, r.id, 0)
      )
        g = action(m.upgradeGear(g, r.id, 0));
    }
    const signed = [];
    const order = strategy === "small" ? 1 : -1;
    for (const o of [...g.offers].sort((a, b) => order * (a.batches - b.batches))) {
      if (g.jobs.length >= 2 || (strategy === "staggered" && signed.length)) break;
      if (!m.deskLines(g, o.tier).some((l) => l.ready)) continue;
      if (audit) checkQueueRisk(g, o, records, audit);
      g = action(m.acceptOffer(g, o.id));
      signed.push(o.id);
    }
    stats.signed += signed.length;
    if (signed.length > 1) stats.doubles++;
    assert.ok(canAdvance(g));
    const previous = g;
    g = stepCampus(g, records);
    assert.equal(g.week, previous.week + 1);
    assert.equal(g.scenario.week, g.week);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.ok(!g.distress?.bankrupt);
    assert.ok(g.week <= 1 + options.maxTurns);
    stats.cashMin = Math.min(stats.cashMin, stats.decisionMin, previous.cash, g.cash);
    const report = g.productionReport;
    if (report.waitingQC >= 2) stats.waitingTwo++;
    for (const lot of report.deliveries) {
      stats.lots++;
      const job = previous.jobs.find((j) => j.id === lot.jobId);
      assert.equal(lot.onTime, g.week <= job.due);
      if (!lot.onTime) stats.lateLots++;
      if (lot.lotNumber === job.batches) {
        stats.closed++;
        if (!lot.onTime) stats.lateOrders++;
      }
    }
    stats.turns++;
    if (stats.turns === 1) stats.firstWeek = { signed, waiting: report.waitingQC };
    if (stats.turns === 4) {
      assert.equal(stats.lots, lastFour());
      stats.firstFour = {
        lots: stats.lots,
        waitingTwo: stats.waitingTwo,
        lateLots: stats.lateLots,
        cash: g.cash,
      };
    }
    if (g.scenario.stars === 3) finish();
  }
  assert.equal(g.scenario.stars, 3);
  assert.equal(stats.turns, g.week - start.week);
  assert.equal(stats.lots, g.scenario.deliveries - start.scenario.deliveries);
  if (strategy === "staggered") assert.equal(stats.doubles, 0);
  const completed = (game, field) => game.clients.reduce((n, c) => n + c.memory[field], 0);
  assert.equal(stats.closed, completed(g, "closed") - completed(start, "closed"));
  assert.equal(
    stats.closed - stats.lateOrders,
    completed(g, "onTime") - completed(start, "onTime"),
  );
  return { stats, game: g };
}

// Isolate the second signature. Four real turns, with no later orders or
// upgrades, so a change of policy cannot explain the difference in the queue.
function checkQueueRisk(g, offer, records, audit) {
  if (!g.jobs.length) {
    assert.equal(m.orderQueueRisk(g, offer), undefined);
    return;
  }
  const snapshot = structuredClone(g);
  const warning = m.orderQueueRisk(g, offer);
  assert.deepEqual(g, snapshot);
  assert.deepEqual(m.orderQueueRisk(g, offer), warning);
  assert.deepEqual(g, snapshot);
  const follow = (game) =>
    Array.from({ length: 4 }, () => {
      game = stepCampus(resolve(game), records);
      assert.equal(game.lastWeekSummary.cashFlow.reconciliation, 0);
      return game.productionReport.waitingQC;
    });
  const withoutOrder = follow(g);
  const withOrder = follow(action(m.acceptOffer(g, offer.id)));
  const i = withOrder.findIndex((waiting, t) => waiting >= 2 && waiting > withoutOrder[t]);
  const observed =
    i === -1
      ? undefined
      : {
          week: g.week + i + 1,
          waiting: withOrder[i],
          roomId: g.rooms.find((room) => room.type === "qc").id,
        };
  audit.comparisons++;
  if (warning) audit.warnings++;
  if (warning?.week !== observed?.week) audit.differences.push(g.week);
  // A machine fault does not clear a sample already waiting for QC.
  if ([115, 142, 148].includes(g.week)) {
    const job = g.jobs[0];
    const fault = g.rooms.find((r) => r.id === job.roomId)?.fault ?? 0;
    if (g.week !== 115) {
      assert.ok(fault > 0);
      assert.equal(job.step, "rilascio");
    }
    assert.ok(observed);
    assert.deepEqual(warning, observed);
    audit.cases.push({
      week: g.week,
      client: job.client,
      next: offer.client,
      fault,
      warning,
      withoutOrder,
      withOrder,
    });
  }
}

function compare(row) {
  const { seed } = row;
  const restore = installStorage();
  try {
    play("officina", "slot-1", "sintesi", seed, false, undefined, options);
    play("crescita", "slot-2", "sintesi", seed, false, undefined, options);
    let start, records;
    const { firstReady, awards } = play(
      "fabbrica",
      "slot-3",
      "sintesi",
      seed,
      false,
      (g) => {
        if (!start && g.scenario.stars === 2) {
          start = structuredClone(g);
          records = save.getCareer();
        }
      },
      options,
    );
    const final = save.loadSlot("slot-3");
    assert.deepEqual(awards, [row.first, row.second, row.thirdLargerFirst]);
    // Seed 42 wins both stars in a single turn, leaving no choice to test.
    if (!start) {
      assert.equal(row.second, row.thirdLargerFirst);
      start = final;
      records = save.getCareer();
    }
    assert.equal(start.week, row.second);
    const comparison = {
      seed,
      firstReady,
      first: row.first,
      second: row.second,
      cash: start.cash,
      active: start.jobs.map((j) => j.id),
      offers: start.offers.map(({ id, client, batches }) => ({ id, client, batches })),
    };
    const audit =
      seed === 6 ? { comparisons: 0, warnings: 0, differences: [], cases: [] } : undefined;
    for (const strategy of strategies) {
      const { stats, game } = simulate(
        start,
        records,
        strategy,
        strategy === "immediate" ? audit : undefined,
      );
      comparison[strategy] = stats;
      if (strategy === "immediate") {
        for (const field of ["week", "cash", "rngState", "scenario", "stats"])
          assert.deepEqual(game[field], final[field], field);
      }
      if (strategy === "small") assert.equal(stats.third, row.thirdSmallerFirst);
    }
    if (seed === 6) {
      const base = JSON.parse(
        readFileSync(new URL("../docs/implementation/world1c/coda.json", import.meta.url), "utf8"),
      );
      assert.deepEqual(awards, base.awards);
      assert.equal(firstReady, base.firstReady);
      assert.equal(comparison.immediate.decisionMin, base.minCash);
      assert.equal(comparison.immediate.queueBlocked, base.missing["fabbrica.queue"]);
      assert.equal(comparison.immediate.queueAlone, base.alone["fabbrica.queue"]);
      assert.equal(comparison.immediate.belowFive, base.missing["fabbrica.pace-5"]);
      comparison.queueRisk = audit;
      assert.deepEqual(
        audit.cases.map((c) => [c.week, c.client, c.next, c.warning.week]),
        [
          [115, "Marrow", "Quill", 116],
          [142, "Quill", "Marrow", 143],
          [148, "Siena Labs", "Nara", 150],
        ],
      );
      assert.equal(audit.cases[0].withoutOrder[0], comparison.staggered.firstWeek.waiting);
      assert.equal(audit.cases[0].withOrder[0], comparison.immediate.firstWeek.waiting);
    }
    return comparison;
  } finally {
    restore();
  }
}

const sample = process.argv[2]
  ? comparison.filter((r) => r.seed === Number(process.argv[2]))
  : comparison;
assert.ok(sample.length);
const results = withoutFloating(() => sample.map(compare));

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const active = results.filter((r) => r.immediate.turns > 0);
const common = results.filter((r) => strategies.every((s) => r[s].firstFour));
const summary = {};
for (const name of strategies) {
  const routes = results.map((r) => r[name]);
  const deltas = results.map((r) => r[name].third - r.immediate.third);
  const totals = {};
  for (const field of [
    "turns",
    "lots",
    "lateLots",
    "closed",
    "lateOrders",
    "waitingTwo",
    "queueBlocked",
    "queueAlone",
    "belowFive",
  ]) {
    totals[field] = routes.reduce((n, r) => n + r[field], 0);
  }
  summary[name] = {
    faster: deltas.filter((n) => n < 0).length,
    tied: deltas.filter((n) => n === 0).length,
    slower: deltas.filter((n) => n > 0).length,
    medianTurns: median(routes.map((r) => r.turns)),
    medianWithChoice: active.length ? median(active.map((r) => r[name].turns)) : null,
    investments: routes.filter((r) => r.investment).length,
    totals,
    firstFour: common.length
      ? {
          medianCash: median(common.map((r) => r[name].firstFour.cash)),
          lots: common.reduce((n, r) => n + r[name].firstFour.lots, 0),
          waitingTwo: common.reduce((n, r) => n + r[name].firstFour.waitingTwo, 0),
          lateLots: common.reduce((n, r) => n + r[name].firstFour.lateLots, 0),
        }
      : null,
  };
}
const report = {
  reference: "28bdb0970f8dbed7a38ad2b69926aa0df6104170",
  command: "node scripts/world2a-fabbrica.mjs" + (process.argv[2] ? " " + process.argv[2] : ""),
  options,
  focus: "sintesi",
  campus: "fabbrica",
  method: [
    "Riferimento WORLD.1c in ordini.json e coda.json. WORLD.2a usa i termini di base senza rinnovi. Per il seme 6 ogni firma che affianca un ordine nel percorso immediato è confrontata con quattro turni reali senza ulteriori firme o migliorie, con e senza il nuovo ordine.",
    "Partita riprodotta fino alla seconda stella. Le quattro strategie ripartono dalla stessa cassa, offerte, ordini e stato casuale. Le offerte successive possono divergere.",
    "Immediata e laboratorio privilegiano gli ordini grandi. Sfalsata limita le nuove firme a una a settimana. Piccoli inverte la priorità. Sempre al massimo due ordini in corso.",
    "Laboratorio acquista Analitica e HPLC solo con corrente e tre settimane di costi fissi disponibili dopo gli acquisti. La capacità indicata tiene conto del personale assegnato.",
    "waitingTwo conta i turni conclusi con almeno due lotti in coda. queueBlocked e belowFive contano gli obiettivi mancanti a inizio turno sulle quattro settimane appena concluse.",
    "decisionMin rileva la cassa dopo le decisioni, come in WORLD.1c. cashMin include anche l'istante prima e dopo ciascun avanzamento.",
    "I totali finiscono alla terza stella. Per confrontare cassa e flusso a parità di durata, firstFour usa solo i semi con almeno quattro turni in tutte le strategie.",
  ],
  noChoice: results.filter((r) => !r.immediate.turns).map((r) => r.seed),
  commonFourSeeds: common.map((r) => r.seed),
  summary,
  results,
};
console.log(JSON.stringify(report, null, 2));
