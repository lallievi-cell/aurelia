// Generate a temporary cache of earned slots. Run from the repository root.
// node scripts/eco1b-fixture.mjs /tmp/starts
// node scripts/eco1b-carriere.mjs run /tmp/starts > /tmp/runs.jsonl
// node scripts/eco1b-carriere.mjs contrasts /tmp/starts > /tmp/contrasts.json
// node scripts/eco1b-carriere.mjs report /tmp/contrasts.json /tmp/runs.jsonl > docs/implementation/eco1b/carriere.json
// "run /tmp/starts 0 2" and "run /tmp/starts 1 2" can be used in parallel.
// "report" accepts one or more JSONL files and checks coverage after sorting.
// Optional short reproduction of the six isolated orders in market 338,
// Biologici / Sfida, index 35, without waiting for the other 79 campaigns.
// node scripts/eco1b-fixture.mjs /tmp/check338 35 80
// node scripts/eco1b-carriere.mjs contrasts /tmp/check338 35
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";
import { careers, key } from "./eco1b-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const campuses = ["crescita", "fabbrica"];
const choices = ["regular", "rush", "product"];
const horizon = 24,
  swap = horizon / 2,
  lead = 6;
const round = (x) => Math.round(x * 100) / 100;
const assertGame = (g) => {
  assert.notEqual(typeof g, "string", typeof g === "string" ? g : undefined);
  return g;
};
const kind = (g) => g.campusPriority?.kind ?? "normal";
const prep = (g) => g.campusPriority?.prep ?? 0;
const read = (path, c, id) => readFileSync(join(path, key(c) + "-" + id + ".json"), "utf8");
function restoreSlot(raw) {
  const slot = "slot-1",
    preview = assertGame(save.previewSlotJson(slot, raw));
  const g = assertGame(save.importSlotJson(slot, raw, preview.token));
  assert.ok(g.scenario.stars >= 2);
  assert.equal(kind(g), "normal");
  assert.equal(prep(g), 0);
  assert.equal(g.pipeline.length, 0);
  return g;
}
function choose(g, k) {
  if (k === kind(g)) return g;
  const changed = m.setCampusPriority(g, k);
  // A cash shortfall can prevent the second allocation. Do not inject funds
  // or retry at a later, more advantageous week.
  if (typeof changed === "string") {
    assert.match(changed, /cassa|euro|€|denaro|fondi/i);
    return g;
  }
  assert.equal(kind(changed), k);
  assert.deepEqual(changed.tech, g.tech);
  return changed;
}
function invest(g) {
  for (const r of g.rooms) {
    if (
      g.cash > 1000000 &&
      ["pilot", "plant", "qc"].includes(r.type) &&
      !m.canUpgradeGear(g, r.id, 0)
    ) {
      g = assertGame(m.upgradeGear(g, r.id, 0));
    }
  }
  return g;
}
// The same desk filters for every allocation. Price, technology, jobs,
// deadline and line forecasts come from the current campus, never a replay
// of future market draws. Requote after signing the first order.
function trade(g, score) {
  const limit = g.scenario.id === "fabbrica" ? 2 : 1;
  while (g.jobs.length < limit) {
    const quotes = g.offers
      .map((o) => ({ o, f: m.contractForecast(g, o) }))
      .filter(({ f }) => f.feasible && !f.deadlineRisk)
      .sort(
        (a, b) =>
          b.f.contribution / b.f.expectedWeeks - a.f.contribution / a.f.expectedWeeks ||
          a.o.id.localeCompare(b.o.id),
      );
    if (!quotes.length) break;
    const { o } = quotes[0];
    g = m.acceptOffer(g, o.id);
    assert.ok(g.jobs.some((j) => j.id === o.id));
    score.signed++;
    if (m.contractKind(o) === "rush") score.rush++;
    else if (o.clientDeal === "recurring") score.regular++;
  }
  return g;
}
function begin(g) {
  return {
    g,
    score: {
      start: g.week,
      star: g.scenario.stars === 3 ? 0 : null,
      turns: 0,
      switched: false,
      bankrupt: false,
      min: g.cash,
      core: 0,
      capex: 0,
      orders: 0,
      late: 0,
      lots: 0,
      lateLots: 0,
      signed: 0,
      rush: 0,
      regular: 0,
      expired: 0,
      expiredRush: 0,
      lineWeeks: 0,
      empty: 0,
      prepAtSwitch: 0,
      science: 0,
      decisions: 0,
    },
  };
}
function play(g, score, career, stock = false) {
  g = resolve(g);
  assert.ok(canAdvance(g));
  if (!stock) g = invest(g);
  g = trade(g, score);
  score.min = Math.min(score.min, g.cash);
  const before = g;
  g = stepCampus(g, career);
  assert.equal(g.week, before.week + 1);
  const ledger = g.lastWeekSummary,
    report = g.productionReport;
  assert.equal(ledger.cashFlow.financing, 0);
  assert.equal(ledger.cashFlow.reconciliation, 0);
  assert.equal(g.finance.loan, 0);
  score.turns++;
  score.min = Math.min(score.min, g.cash);
  score.core += operationalRevenue(ledger) - ledger.expenses.total;
  score.capex -= ledger.cashFlow.investing;
  if (g.lastEventWeek === g.week) score.decisions++;
  if (g.scenario.stars === 3 && score.star === null) score.star = score.turns;
  score.bankrupt = g.distress.bankrupt;
  for (const d of report.deliveries) {
    score.lots++;
    if (!d.onTime) score.lateLots++;
    if (d.promise) {
      score.orders++;
      if (!d.onTime) score.late++;
    }
  }
  // All installed production lines count, including faults and stops.
  // A check by itself does not use the production room.
  const lines = before.rooms.filter((r) => r.type === "pilot" || r.type === "plant");
  score.lineWeeks += lines.length;
  score.empty += lines.filter(
    (r) => !report.work.some((w) => w.roomId === r.id && w.amount > 0),
  ).length;
  for (const o of before.offers) {
    if (o.expires < g.week && !g.offers.some((a) => a.id === o.id)) {
      score.expired++;
      if (m.contractKind(o) === "rush") score.expiredRush++;
    }
  }
  score.science = round(g.science);
  return g;
}
function part(state, cycle, career, stock = false) {
  const score = structuredClone(state.score);
  let g = state.g;
  if (score.turns === swap) score.prepAtSwitch = prep(g);
  if (!score.bankrupt && cycle !== kind(g)) {
    g = choose(resolve(g), cycle);
    if (score.turns === swap) score.switched = kind(g) === cycle;
    else assert.equal(kind(g), cycle);
    score.min = Math.min(score.min, g.cash);
  }
  for (let n = 0; n < swap && !score.bankrupt; n++) g = play(g, score, career, stock);
  return { g, score };
}
function finish({ g, score }) {
  const busy = score.lineWeeks - score.empty;
  return {
    ...score,
    cash: g.cash,
    prep: prep(g),
    margin: round(score.core / score.lineWeeks),
    productiveMargin: busy ? round(score.core / busy) : null,
    active: g.jobs.length,
  };
}
function paths(g, career) {
  const result = {};
  for (const first of choices) {
    const initial = part(begin(g), first, career);
    for (const after of choices) {
      const name = first === after ? first : first + "-" + after;
      result[name] = finish(part(initial, after, career));
    }
  }
  for (const name of ["normal", "save"]) {
    const stock = name === "save";
    result[name] = finish(part(part(begin(g), "normal", career, stock), "normal", career, stock));
  }
  return result;
}
// Separate paid study, where the factory has retained its scientist and lab.
// Operate the same order desk in both trials. At the end of week six, start
// a discovery only if three full weeks of running costs remain on hand.
function study(g, career, policy) {
  const score = begin(g).score;
  g = choose(resolve(g), policy);
  for (let i = 0; i < lead && !score.bankrupt; i++) g = play(g, score, career);
  if (score.bankrupt) return { stop: "bankrupt" };
  g = resolve(g);
  if (!m.researchPlan(g).labs.length) return { stop: "lab" };
  if (g.cash < 70000 + 3 * m.weeklyFixedCost(g).total) return { stop: "reserve" };
  const earned = prep(g);
  g = assertGame(
    m.startProgram(g, m.INDICATIONS[0], g.focus === "biologici" ? "biologico" : "chimica"),
  );
  assert.equal(prep(g), 0);
  const launch = g.week;
  const credit = round(g.pipeline[0].progress);
  if (earned) assert.ok(credit > 0);
  while (!score.bankrupt && !g.pipeline[0].waiting && score.turns < horizon) {
    g = play(g, score, career);
  }
  return {
    earned,
    credit,
    elapsed: g.week - launch,
    done: g.pipeline[0].waiting && !score.bankrupt,
    bankrupt: score.bankrupt,
    core: score.core,
    lots: score.lots,
  };
}
function one(raw, id) {
  const restore = installStorage();
  try {
    const g = restoreSlot(raw),
      career = save.getCareer();
    assert.equal(g.scenario.id, id);
    const baseline = JSON.stringify(g);
    const groups = paths(g, career);
    const experiments =
      id === "fabbrica"
        ? Object.fromEntries(["product", "normal"].map((k) => [k, study(g, career, k)]))
        : null;
    assert.equal(JSON.stringify(g), baseline);
    const offers = g.offers.map((o) => [o.clientId, m.contractKind(o), o.batches, o.pay]);
    return {
      id,
      week: g.week,
      stars: g.scenario.stars,
      cash: g.cash,
      science: round(g.science),
      jobs: g.jobs.length,
      lab: !!m.researchPlan(g).labs.length,
      offers,
      groups,
      experiments,
    };
  } finally {
    restore();
  }
}
const [cmd, path, ...args] = process.argv.slice(2);
if (cmd === "run") {
  const [offset = "0", stride = "1", only] = args;
  for (let i = +offset; i < careers.length; i += +stride) {
    if (only && !only.split(",").map(Number).includes(i)) continue;
    const t = performance.now(),
      c = careers[i];
    for (const id of campuses) {
      try {
        const result = withoutFloating(() => one(read(path, c, id), id));
        process.stdout.write(JSON.stringify({ i, ...c, ...result }) + "\n");
      } catch (e) {
        console.error("FAIL", i, id, e);
        process.exitCode = 1;
      }
    }
    console.error(i, key(c), Math.round(performance.now() - t));
  }
}

// Counterfactual: same save, one free production desk, no new order until
// that contract closes. Assess punctuality and actual operating income per
// elapsed week, including the one-off allocation fee and any penalty.
function isolate(g, career, o, k) {
  const original = g.week;
  g = choose(g, k);
  const f = m.contractForecast(g, o);
  g = m.acceptOffer(g, o.id);
  assert.equal(g.jobs[0].id, o.id);
  const faults = [],
    stopped = [];
  let core = 0,
    paid = 0,
    late = 0,
    penalty = 0,
    last = null;
  while (g.jobs.length && !g.distress.bankrupt && g.week < original + horizon) {
    g = stepCampus(resolve(g), career);
    for (const e of g.log)
      if (e.week === g.week && e.news?.kind === "fault") faults.push([e.news.roomId, g.week]);
    if (!g.productionReport.work.length) stopped.push(g.week);
    const ledger = g.lastWeekSummary;
    assert.equal(ledger.cashFlow.reconciliation, 0);
    assert.equal(g.finance.loan, 0);
    core += operationalRevenue(ledger) - ledger.expenses.total;
    penalty += ledger.expenses.penalties;
    for (const d of g.productionReport.deliveries) {
      assert.equal(d.jobId, o.id);
      paid++;
      if (!d.onTime) late++;
      if (d.promise) last = g.week;
    }
  }
  const elapsed = g.week - original;
  if (last) assert.equal(paid, o.batches);
  return [
    f.expectedWeeks,
    elapsed,
    paid,
    last,
    late,
    penalty,
    core,
    round(core / elapsed),
    f.serviceRisk ?? null,
    faults,
    stopped,
  ];
}
function isolatedOrders(path, only) {
  const out = [];
  for (const [i, c] of careers.entries()) {
    if (only && !only.split(",").map(Number).includes(i)) continue;
    for (const id of campuses) {
      const raw = read(path, c, id);
      const initial = JSON.parse(raw);
      if (initial.jobs.length || !initial.offers.some((o) => m.contractKind(o) === "rush"))
        continue;
      const restore = installStorage();
      try {
        const g = resolve(restoreSlot(raw)),
          career = save.getCareer();
        const deals = ["routine", "rush"].map((k) =>
          g.offers.find((o) => m.contractKind(o) === k && m.contractForecast(g, o).feasible),
        );
        if (!deals.every(Boolean)) continue;
        const results = deals.map((o) => ({
          customer: o.clientId,
          lots: o.batches,
          amount: o.pay,
          weeks: o.dueWeeks,
          ...Object.fromEntries(
            ["normal", "regular", "rush"].map((k) => [k, isolate(g, career, o, k)]),
          ),
        }));
        out.push({ i, ...c, id, week: g.week, regular: results[0], rush: results[1] });
        console.error(
          i,
          id,
          g.week,
          ...results.map(
            (r) =>
              r.customer +
              " " +
              ["normal", "regular", "rush"].map((k) => r[k][1] + "/" + r[k][4]).join(" "),
          ),
        );
      } finally {
        restore();
      }
    }
  }
  return out;
}
if (cmd === "contrasts")
  console.log(JSON.stringify(withoutFloating(() => isolatedOrders(path, args[0]))));

const fixed = ["normal", ...choices],
  rotations = choices.flatMap((first) =>
    choices.filter((after) => after !== first).map((after) => first + "-" + after),
  );
const policies = [...fixed, "save", ...rotations];
const columns = [
  "turns",
  "bankrupt",
  "switched",
  "star",
  "core",
  "cash",
  "min",
  "capex",
  "lineWeeks",
  "empty",
  "margin",
  "productiveMargin",
  "lots",
  "lateLots",
  "orders",
  "late",
  "signed",
  "regular",
  "rush",
  "expired",
  "expiredRush",
  "active",
  "prepAtSwitch",
  "prep",
  "science",
  "decisions",
];
const summaries = [
  "finished",
  "bankrupt",
  "newStars",
  "medianTurnsToNewStar",
  "medianCore",
  "medianMargin",
  "medianCashFloor",
  "lowestCash",
  "medianCapitalSpend",
  "lots",
  "lateLots",
  "orders",
  "lateOrders",
  "expiredOffers",
  "unusedLineWeeks",
  "installedLineWeeks",
  "fullPrep",
  "failedChanges",
];
const sum = (a, k) => a.reduce((n, r) => n + r[k], 0);
function median(a) {
  if (!a.length) return null;
  const sorted = [...a].sort((x, y) => x - y),
    i = Math.floor(a.length / 2);
  return sorted.length % 2 ? sorted[i] : round((sorted[i - 1] + sorted[i]) / 2);
}
function compact(row, fields) {
  return fields.map((k) => {
    assert.ok(Object.hasOwn(row, k), k);
    const value = row[k];
    assert.ok(value === null || typeof value === "boolean" || Number.isFinite(value), k);
    return typeof value === "boolean" ? Number(value) : value;
  });
}
function complete(s) {
  return !s.bankrupt && s.turns === horizon;
}
function aggregate(rows, k) {
  const all = rows.map((row) => row.groups[k]),
    good = all.filter(complete);
  const stars = all.filter((s) => s.star > 0);
  const mid = (f) => median(good.map((r) => r[f]));
  return [
    good.length,
    all.filter((s) => s.bankrupt).length,
    stars.length,
    median(stars.map((r) => r.star)),
    mid("core"),
    mid("margin"),
    mid("min"),
    Math.min(...all.map((r) => r.min)),
    mid("capex"),
    sum(good, "lots"),
    sum(good, "lateLots"),
    sum(good, "orders"),
    sum(good, "late"),
    sum(good, "expired"),
    sum(good, "empty"),
    sum(good, "lineWeeks"),
    good.filter((s) => s.prep === 5).length,
    rotations.includes(k) ? all.filter((s) => !s.switched).length : 0,
  ];
}
function strongest(groups, keys) {
  const live = keys.filter((k) => complete(groups[k]));
  const peak = Math.max(...live.map((k) => groups[k].core));
  const tied = live.filter((k) => groups[k].core === peak);
  return tied.length === 1 ? tied[0] : tied.length ? "tie" : "none";
}
function spread(rows) {
  const wins = Object.fromEntries([...fixed, "tie", "none"].map((k) => [k, 0]));
  const sfida = Object.fromEntries([...fixed, "tie", "none"].map((k) => [k, 0]));
  for (const row of rows) {
    const k = strongest(row.groups, fixed);
    wins[k]++;
    if (row.difficulty === "sfida") sfida[k]++;
  }
  const all = rows.filter((r) => fixed.every((k) => complete(r.groups[k])));
  const spare = all.filter((r) => complete(r.groups.save));
  const beats = (r, a, b) => r.groups[a].core > r.groups[b].core;
  const changes = all.filter((r) =>
    rotations.some(
      (k) => complete(r.groups[k]) && r.groups[k].switched && fixed.every((m) => beats(r, k, m)),
    ),
  );
  const fixedPair = all.map((r) => r.groups.regular.core - r.groups.rush.core);
  const byMarket = [...new Set(rows.map((r) => r.seed))]
    .map((seed) => all.filter((r) => r.seed === seed))
    .filter((group) => group.length === 4);
  const strict = [];
  for (const focus of ["sintesi", "biologici"])
    for (const difficulty of ["standard", "sfida"]) {
      const group = rows.filter(
        (r) => r.focus === focus && r.difficulty === difficulty && r.stars === 2,
      );
      for (const a of fixed)
        for (const b of fixed) {
          if (a === b) continue;
          const comparable = group
            .map((r) => [r.groups[a], r.groups[b]])
            .filter(
              ([x, y]) =>
                complete(x) &&
                complete(y) &&
                x.orders &&
                y.orders &&
                x.star !== null &&
                y.star !== null,
            );
          const victories = comparable.filter(
            ([x, y]) => x.core > y.core && x.star < y.star && x.late * y.orders < y.late * x.orders,
          ).length;
          strict.push({ focus, difficulty, a, b, n: comparable.length, victories });
        }
    }
  return {
    rows: rows.length,
    jointStars: rows.filter((r) => r.stars === 3).length,
    lab: rows.filter((r) => r.lab).length,
    rushOffered: rows.filter((r) => r.offers.some((o) => o[1] === "rush")).length,
    byPolicy: Object.fromEntries(policies.map((k) => [k, aggregate(rows, k)])),
    bestFixed: wins,
    bestFixedSfida: sfida,
    paired: {
      n: all.length,
      allFourContexts: byMarket.length,
      reversedByContext: byMarket.filter(
        (group) =>
          group.some((r) => beats(r, "regular", "rush")) &&
          group.some((r) => beats(r, "rush", "regular")),
      ).length,
      regularOverRush: fixedPair.filter((x) => x > 0).length,
      rushOverRegular: fixedPair.filter((x) => x < 0).length,
      topSwitchOverAllFixed: changes.length,
      saveCompared: spare.length,
      saveOverNormal: spare.filter((r) => beats(r, "save", "normal")).length,
      upgradesOverSave: spare.filter((r) => beats(r, "normal", "save")).length,
      saveOverAllFixed: spare.filter((r) => fixed.every((m) => beats(r, "save", m))).length,
    },
    strongestSimultaneousAdvantage: strict.sort(
      (x, y) => y.victories - x.victories || y.n - x.n,
    )[0],
  };
}
function studies(rows) {
  const ex = rows.map((r) => r.experiments);
  const statuses = (k) =>
    Object.fromEntries(
      ["lab", "reserve", "bankrupt", "incomplete", "done"].map((reason) => [
        reason,
        ex.filter((t) => (t[k].stop ?? (t[k].done ? "done" : "incomplete")) === reason).length,
      ]),
    );
  const pairs = ex.filter((t) => t.product.done && t.normal.done);
  const delta = pairs.map((t) => t.normal.elapsed - t.product.elapsed);
  return {
    product: statuses("product"),
    normal: statuses("normal"),
    bothDone: pairs.length,
    faster: delta.filter((x) => x > 0).length,
    slower: delta.filter((x) => x < 0).length,
    medianProduct: median(pairs.map((t) => t.product.elapsed)),
    medianNormal: median(pairs.map((t) => t.normal.elapsed)),
    medianSaved: median(delta),
    medianPrep: median(pairs.map((t) => t.product.earned)),
  };
}
const rowKeys = [
  "index",
  "seed",
  "focus",
  "difficulty",
  "campus",
  "week",
  "stars",
  "cash",
  "knowledge",
  "jobs",
  "lab",
  "offers",
  "paths",
  "study",
];
function contrastSummary(rows, contrasts) {
  const cases = rows.filter(
    (r) =>
      r.jobs === 0 &&
      r.offers.some((o) => o[1] === "rush") &&
      r.offers.some((o) => o[1] === "routine"),
  );
  assert.deepEqual(
    contrasts.map((t) => [t.i, t.id, t.week]),
    cases.map((t) => [t.i, t.id, t.week]),
  );
  for (const test of contrasts) {
    for (const branch of [test.regular, test.rush]) {
      for (const k of ["normal", "regular", "rush"]) {
        const [, elapsed, paid, closed, late, , , perWeek] = branch[k];
        assert.ok(
          elapsed > 0 &&
            elapsed <= horizon &&
            paid <= branch.lots &&
            late <= paid &&
            Number.isFinite(perWeek),
        );
        if (closed !== null) assert.equal(closed, test.week + elapsed);
      }
    }
  }
  const completed = contrasts.filter((t) =>
    [t.regular, t.rush].every((o) => ["normal", "regular", "rush"].every((k) => o[k][3] !== null)),
  );
  const flips = completed.filter(
    (t) => t.regular.regular[1] < t.regular.rush[1] && t.rush.rush[1] < t.rush.regular[1],
  );
  const punctual = (t) => t.rush.rush[4] === 0 && t.rush.regular[4] > 0;
  return {
    positions: contrasts.length,
    allSixOrdersClosed: completed.length,
    fasterOnBothMatching: flips.length,
    betterNetPerWeekOnBothMatching: completed.filter(
      (t) => t.regular.regular[7] > t.regular.rush[7] && t.rush.rush[7] > t.rush.regular[7],
    ).length,
    rushPreventsLate: completed.filter(punctual).length,
    rushPreventsLateAndBothFaster: flips.filter(punctual).length,
  };
}
function report(entries, contrasts) {
  const expected = careers.flatMap((c, i) => campuses.map((id) => ({ i, ...c, id })));
  const rows = entries.sort((x, y) => x.i - y.i || campuses.indexOf(x.id) - campuses.indexOf(y.id));
  assert.equal(new Set(careers.map((c) => c.seed)).size, 20);
  assert.equal(rows.length, 160);
  for (const [i, r] of rows.entries()) {
    const { seed, focus, difficulty, id } = r;
    assert.deepEqual({ i: r.i, seed, focus, difficulty, id }, expected[i]);
    assert.ok(r.stars >= 2);
    assert.equal(Object.keys(r.groups).length, policies.length);
    for (const k of policies) {
      const s = r.groups[k];
      assert.ok(complete(s) || s.bankrupt);
      assert.equal(s.start, r.week);
      assert.ok(s.empty <= s.lineWeeks && s.late <= s.orders && s.lateLots <= s.lots);
      assert.equal(s.lineWeeks, s.turns * (id === "fabbrica" ? 2 : 1));
      assert.ok(s.prep >= 0 && s.prep <= 5);
    }
  }
  const experiments = rows.filter((r) => r.id === "fabbrica");
  const meta = {
    methods: [
      "Venti mercati da 42 a 745, passo 37. Ciascuno è ripetuto in Sintesi e Biologici, Standard e Sfida. Stesse aperture di ECO.1a, prima registrazione con almeno due stelle. Conservate anche seconda e terza stella assegnate nello stesso turno.",
      "Dallo stesso salvataggio si giocano 24 turni per strategia salvo insolvenza. Le coppie di nomi indicano un cambio dopo 12 turni. Se manca il denaro la priorità resta quella iniziale. Le linee possono lavorare durante tutto il confronto.",
      "Massimo un contratto aperto in Crescita e due in Fabbrica. Fra i preventivi fattibili senza ritardo stimato si massimizza il margine prima delle spese fisse per settimana stimata. In caso di parità vale l’identificativo. Gli altri ordini e gli imprevisti possono poi divergere.",
      "La gestione normale non usa alcuna specializzazione. Con più di un milione di cassa si migliora il primo strumento di ogni linea e dei controlli quando possibile. La variante di risparmio rimanda quei miglioramenti e continua a lavorare. Nessuna nuova tecnologia o stanza, nessun prestito.",
      "Core misura i ricavi operativi meno le spese inclusa la riorganizzazione, senza premi o investimenti in strutture. Margin divide il netto per settimane di linea installata, productiveMargin soltanto per quelle con lavoro in produzione. Guasti e soste rientrano in empty.",
      "Star indica turni fino alla terza stella, zero se già ottenuta, null se assente. Nelle colonne regular conta le firme non urgenti con l’accordo ricorrente di Siena, rush tutte le firme urgenti. La velocità per i clienti abituali dipende invece dal rapporto con ciascun cliente. Prep varia da zero a cinque quote, prima di un eventuale cambio e alla fine. Nei campi binari 1 indica vero.",
      "Per le sintesi contano i percorsi completi salvo insolvenze, stelle, minimo assoluto e cambi mancati. bestFixed confronta il netto delle politiche costanti superstiti inclusa la gestione normale. Il miglior cambio tra sei alternative è un limite a posteriori, non una scelta prevedibile.",
      "Il vantaggio simultaneo richiede più netto, terza stella prima e una quota maggiore di ordini puntuali su coppie complete con terza stella e almeno un ordine chiuso da entrambi. Esclusi i premi simultanei all’inizio. Si riporta il massimo per stessa combinazione di indirizzo e difficoltà su 20 mercati.",
      "Prova separata di Fabbrica. Dopo sei turni si avvia uno studio con laboratorio operativo, 70.000 € e tre settimane di riserva. Si misura la durata fino alla prima Scoperta entro il turno 24. Le durate e i netti della prova di studio possono coprire periodi diversi.",
      "Controllo a linee vuote. Primo ordine regolare fattibile e prima urgenza fattibile. Per ciascuno si prova una sola firma con lo stesso campus e tre priorità diverse, fino a chiusura o al limite di 24 turni. Il netto include il costo di tutte le stanze.",
    ],
    policies,
    columns,
    summaries,
    rowKeys,
    offer: ["customer", "kind", "lots", "pay"],
    isolatedColumns: [
      "expected",
      "elapsed",
      "delivered",
      "lastWeek",
      "lateLots",
      "penalties",
      "core",
      "corePerWeek",
      "serviceRisk",
      "faultRoomAndWeek",
      "weeksWithoutWork",
    ],
    results: Object.fromEntries(
      campuses.map((id) => [id, spread(rows.filter((r) => r.id === id))]),
    ),
    studies: studies(experiments),
    contrastSummary: contrastSummary(rows, contrasts),
  };
  const packed = rows.map((r) => [
    r.i,
    r.seed,
    r.focus,
    r.difficulty,
    r.id,
    r.week,
    r.stars,
    r.cash,
    r.science,
    r.jobs,
    Number(r.lab),
    r.offers,
    policies.map((k) => compact(r.groups[k], columns)),
    r.experiments,
  ]);
  const section = (name, items) =>
    ',\n  "' +
    name +
    '": [\n    ' +
    items.map((item) => JSON.stringify(item)).join(",\n    ") +
    "\n  ]";
  return (
    JSON.stringify(meta, null, 2).slice(0, -1).trimEnd() +
    section("isolated", contrasts) +
    section("rows", packed) +
    "\n}\n"
  );
}
if (cmd === "report") {
  const contrasts = JSON.parse(readFileSync(path, "utf8"));
  const records = args.flatMap((file) =>
    readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line)),
  );
  process.stdout.write(report(records, contrasts));
}

// A single policy (or a set of switches with a common first half) can be
// resampled in a separate process for the price and work-rate sensitivity run.
export function replay(raw, first, alternatives) {
  const restore = installStorage();
  try {
    const g = restoreSlot(raw);
    const career = save.getCareer();
    const half = part(begin(g), first, career);
    return Object.fromEntries(
      alternatives.map((k) => [
        k === first ? first : first + "-" + k,
        finish(part(half, k, career)),
      ]),
    );
  } finally {
    restore();
  }
}
