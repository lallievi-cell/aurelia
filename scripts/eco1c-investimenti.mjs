// Run in the repository root. Keep the compiled simulation and its fixtures
// together in each checkout. A fresh state per process prevents any trial
// from changing a future game's rules or prices. Raw saves stay outside Git.
// d=$(mktemp -d)
// mkdir -p "$d/slots"
// git archive 26b854b src/tycoon scripts package.json | tar -x -C "$d"
// ln -s "$PWD/node_modules" "$d/node_modules"
// cp scripts/eco1c-investimenti.mjs "$d/scripts/"
// (cd "$d" && ECO1C_CACHE=slots node scripts/eco1c-investimenti.mjs run base > base.jsonl)
// node scripts/eco1c-investimenti.mjs run flex > "$d/flex.jsonl"
// (cd "$d" && node scripts/eco1c-investimenti.mjs career base > career-base.jsonl)
// node scripts/eco1c-investimenti.mjs career flex > "$d/career-flex.jsonl"
// node scripts/eco1c-investimenti.mjs experiment "$d/slots" > "$d/pos.jsonl"
// node scripts/eco1c-investimenti.mjs report "$d/base.jsonl" "$d/flex.jsonl" "$d/career-base.jsonl" "$d/career-flex.jsonl" "$d/pos.jsonl" > docs/implementation/eco1c/investimenti.json
// For parallel runs append offset and stride, for instance run flex 0 2 and run flex 1 2.
// The report accepts comma-separated shards within each run or experiment.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { load } from "./aurelia-test-loader.mjs";
import { simulate } from "./world2b-tech.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const save = load("src/tycoon/save.ts");
const { startCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const [cmd, arm, ...args] = process.argv.slice(2);
const groups = [
  ["sintesi", "standard"],
  ["biologici", "sfida"],
  ["biologici", "standard"],
  ["sintesi", "sfida"],
];
const markets = Array.from({ length: 20 }, (_, i) => ({
  market: 42 + 37 * i,
  focus: groups[i % 4][0],
  difficulty: groups[i % 4][1],
}));
const cases = [
  ...markets.flatMap((c) => ["wait", "lab", "launch", "lean"].map((route) => ({ ...c, route }))),
  ...["standard", "sfida"].map((difficulty) => ({ ...markets[0], difficulty, route: "thin" })),
];
const arms = ["base", "flex"];
const branches = [...new Set(m.TECH.map((t) => t.branch))];
const money = (n) => Math.round(n * 100) / 100;
const queued = (g) => g.adoption?.queue ?? [];
const digest = (g) => createHash("sha256").update(JSON.stringify(g)).digest("hex");
// A second, conservative signal in addition to the game's mastery gates.
// Observe real work, study, training and commissioning of operating equipment.
// No claim that the measured effect is the only possible use of that node.
function observed(g, before) {
  const working = (type) =>
    g.rooms.some(
      (r) =>
        r.type === type && g.productionReport.work.some((w) => w.roomId === r.id && w.amount > 0),
    );
  const machine = (type, id, level = 1) =>
    g.rooms.some(
      (r) =>
        r.type === type &&
        r.slots.some(
          (s, i) => s.item?.defId === id && s.item.level >= level && m.gearOn(g, r.id, i),
        ),
    );
  const lab = m.researchPlan(g, "now");
  const use = {
    gmp: machine("gown", "armadietti"),
    formazione:
      g.scenario?.courses > 0 ||
      g.staff.some((s) => s.skill > (before.staff.find((p) => p.id === s.id)?.skill ?? s.skill)),
    utilities: machine("power", "trasformatore"),
    reattore50: working("pilot") && machine("pilot", "reattore", 2),
    scaleup: working("pilot") && machine("pilot", "reattore", 3),
    classeC: working("plant") && machine("plant", "reattore-gmp"),
    continuo: working("plant") && machine("plant", "reattore-gmp"),
    analitica: g.productionReport.qcUsed > 0 && machine("qc", "hplc"),
    scoperta: lab.science > 0 || lab.labs.some((l) => l.projectWork > 0),
    memoria: lab.labs.some((l) => l.archiveBonus > 0),
    selezione: g.rooms.some((r) => r.type === "hr" && r.interviewWeek),
    freddo: machine("cold", "freezer"),
    brevetti: g.pipeline.some((p) => p.patented),
    licenze: g.stats.licenses > 0,
  };
  const programs = {
    preclinical: "preclinica",
    phase1: "clinica1",
    phase2: "clinica2",
    phase3: "clinica3",
    dossier: "affari",
  };
  for (const p of g.pipeline)
    if (programs[p.stage] && p.progress > 0) use[programs[p.stage]] = true;
  return use;
}
function tracker(initial) {
  const started = Object.fromEntries(initial.tech.map((id) => [id, 0]));
  const acquired = { ...started };
  const deployed = {},
    eligible = {},
    mastered = {};
  let first = 0,
    floor = initial.cash,
    core = 0,
    closed = 0,
    late = 0,
    lateLots = 0,
    peak = 0,
    peakWeek = 0,
    maxInstant = 0,
    checks = 0,
    cost = 0;
  const milestones = {},
    spending = [];
  function step(before, g, campaign = false) {
    const ledger = g.lastWeekSummary;
    assert.equal(ledger.cashFlow.financing, 0);
    assert.equal(ledger.cashFlow.reconciliation, 0);
    core += operationalRevenue(ledger) - ledger.expenses.total;
    if (!first && g.stats.batches) first = g.week;
    floor = Math.min(floor, g.cash, campaign ? ledger.cashEnd : before.cash);
    for (const d of g.productionReport.deliveries) {
      if (!d.onTime) lateLots++;
      if (d.promise) {
        closed++;
        if (!d.onTime) late++;
      }
    }
    const opening = campaign ? g : before;
    const financed = [...opening.tech, ...queued(opening).map((p) => p.id)].filter(
      (id) => !Object.hasOwn(started, id),
    );
    let instant = 0;
    for (const id of financed) {
      started[id] = g.week - 1;
      cost += m.techDef(id).cash;
      if (opening.tech.includes(id)) instant++;
    }
    if (financed.length > peak) {
      peak = financed.length;
      peakWeek = g.week - 1;
    }
    if (financed.length) spending.push([g.week - 1, financed.length, instant]);
    maxInstant = Math.max(maxInstant, instant);
    for (const id of opening.tech) acquired[id] ??= g.week - 1;
    for (const id of g.tech) acquired[id] ??= g.week;
    for (const id of g.mastered) mastered[id] ??= g.week - 1;
    if (g.tech.length) {
      const use = observed(g, before);
      const unfunded = { ...g, cash: 1e9, science: 1e9 }; // Predicate only. Never played.
      for (const id of g.tech) {
        if (!eligible[id] && !m.masteryGate(unfunded, id)) eligible[id] = g.week;
        if (use[id] && acquired[id] < g.week) deployed[id] ??= g.week;
      }
    }
    for (const n of [5, 10, 20, 30, 38, m.TECH.length])
      if (g.tech.length >= n && !milestones[n]) {
        milestones[n] = Object.values(acquired).sort((a, b) => a - b)[n - 1];
      }
    checks++;
  }
  function snapshot(g) {
    const used = Object.keys(deployed),
      active = Object.keys(acquired);
    const usedBranches = branches.map(
      (b) => used.filter((id) => m.techDef(id).branch === b).length,
    );
    assert.ok(used.length <= active.length);
    const n = active.length;
    const exposure = active
      .filter((id) => !deployed[id])
      .reduce((s, id) => s + m.techDef(id).cash * Number(started[id] > 0), 0);
    return {
      week: g.week,
      cash: g.lastWeekSummary.cashEnd,
      floor,
      debt: g.finance.loan,
      core,
      lots: g.stats.batches,
      lateLots,
      closed,
      late,
      points: money(g.science),
      owned: n,
      queued: queued(g).length,
      eligible: Object.keys(eligible).length,
      observed: used.length,
      usedBranches,
      mastered: g.mastered.length,
      cost,
      unobservedValue: exposure,
      peak,
      maxInstant,
      peakWeek,
    };
  }
  return {
    step,
    snapshot,
    result: () => ({
      first,
      checks,
      spending,
      started,
      acquired,
      mastered,
      deployed,
      eligible,
      milestones,
    }),
  };
}
function advanced(c) {
  const { market, focus, difficulty, route } = c;
  let trackerState;
  const samples = [],
    states = {};
  const result = simulate(42, focus, difficulty, route, {
    market,
    start(g) {
      assert.equal(g.marketSeed, market);
      assert.ok(g.adoption);
      trackerState = tracker(g);
    },
    observe(before, g, { core }) {
      trackerState.step(before, g);
      if ([52, 104, 260].includes(g.week) || g.distress.bankrupt) {
        const s = trackerState.snapshot(g);
        assert.equal(s.core, core);
        samples.push(s);
      }
      if ([4, 52, 104].includes(g.week)) {
        const { adoption, ...rest } = g;
        states[g.week] = digest({ ...rest, queue: adoption.queue });
        if (route === "wait" && g.week === 104 && process.env.ECO1C_CACHE)
          writeFileSync(process.env.ECO1C_CACHE + "/" + market + ".json", JSON.stringify(g));
      }
    },
  });
  assert.ok(result.bankrupt || result.final === 261);
  const t = trackerState.result();
  assert.equal(t.first, 4);
  return {
    states,
    launch: result.launch,
    failed: result.bankrupt ? result.final : null,
    ...t,
    samples,
  };
}
if (cmd === "run") {
  assert.ok(arms.includes(arm));
  const [offset = "0", stride = "1", only] = args;
  assert.ok(+stride > 0);
  for (let i = Number(offset); i < cases.length; i += Number(stride)) {
    if (only && !only.split(",").map(Number).includes(i)) continue;
    const c = cases[i],
      start = performance.now();
    try {
      const r = withoutFloating(() => advanced(c));
      console.log(JSON.stringify({ i, arm, ...c, ...r }));
      console.error(
        i,
        c.market,
        c.route,
        r.samples.at(-1).peak,
        Math.round(performance.now() - start),
      );
    } catch (e) {
      console.error("FAIL", i, c, e);
      process.exitCode = 1;
    }
  }
}
function campaign(c) {
  const { market, focus, difficulty } = c;
  const restore = installStorage();
  const result = [];
  try {
    for (const [i, campus] of ["officina", "crescita", "fabbrica"].entries()) {
      const slot = "slot-" + (i + 1);
      let trackerState, prior;
      const samples = [],
        stars = [];
      function watch(g) {
        if (g.week === 1) {
          const newCampus = startCampus(
            m.newGame(g.name, focus, 2, difficulty, market),
            campus,
            save.getCareer(),
          );
          const { game, errors } = setupPilot(newCampus);
          assert.deepEqual(errors, []);
          Object.assign(g, game);
          assert.ok(save.saveCampaignSlot(slot, g).saved);
          prior = g;
          trackerState = tracker(g);
          return;
        }
        if (g.scenario.stars > stars.length) g = save.loadSlot(slot);
        assert.equal(g.week, prior.week + 1);
        trackerState.step(prior, g, true);
        prior = g;
        if ([52, 104, 260].includes(g.week)) samples.push(trackerState.snapshot(g));
        while (stars.length < g.scenario.stars) stars.push(trackerState.snapshot(g));
      }
      play(campus, slot, focus, market, false, watch, {
        difficulty,
        maxTurns: 260,
        smallerFirst: true,
      });
      watch(save.loadSlot(slot));
      assert.equal(stars.length, 3);
      const stats = trackerState.result();
      result.push({ campus, ...stats, stars, samples });
    }
    return result;
  } finally {
    restore();
  }
}
if (cmd === "career") {
  for (const [i, c] of markets.entries()) {
    if (args[0] && !args[0].split(",").map(Number).includes(i)) continue;
    const start = performance.now();
    try {
      const runs = withoutFloating(() => campaign(c));
      console.log(JSON.stringify({ i, arm, ...c, runs }));
      console.error(
        i,
        c.market,
        runs.map((r) => r.stars.map((s) => s.week)),
        Math.round(performance.now() - start),
      );
    } catch (e) {
      console.error("FAIL", i, c, e);
      process.exitCode = 1;
    }
  }
}
// Independent experiment on the actual S104 states. Simulate 16 more weeks
// with unchanged staff, equipment, desk and calendar. Each arm starts over
// from a fresh copy. Only this isolated run varies the quick-install rule.
const experiments = ["base", "fixed", "flex", "hold", "master"];
const coreMid = new Set(["classeC", "analitica", "scaleup", "memoria", "selezione"]);
// Same priority as world2b-tech. Work through the list until nothing else
// can become eligible at the current date, honoring real prices and gates.
const preference = [
  ...new Set([
    "utilities",
    "scoperta",
    "formazione",
    "memoria",
    "gmp",
    "reattore50",
    "analitica",
    "scaleup",
    "classeC",
    "freddo",
    "acque",
    "asettico",
    "stabilita",
    "packaging",
    "lancio",
    "piattaforma",
    ...m.TECH.map((t) => t.id),
  ]),
];
const { BALANCE } = load("src/tycoon/balance.ts");
function spend(g, policy) {
  if (policy === "hold") return g;
  if (policy === "master") {
    const id = "reattore50";
    if (
      !g.mastered.includes(id) &&
      !m.masteryGate(g, id) &&
      g.cash >= 250000 + m.masteryCost(id).cash
    )
      g = m.masterTech(g, id);
    assert.notEqual(typeof g, "string");
    return g;
  }
  if (g.cash < 1500000) return g;
  const rules = BALANCE.adoption,
    live = rules.quick;
  assert.equal(live, 2);
  try {
    let n;
    do {
      n = g.tech.length;
      for (const id of preference) {
        if (
          g.tech.includes(id) ||
          g.cash < m.techDef(id).cash + 250000 ||
          g.science < m.techDef(id).sci
        )
          continue;
        // With a free slot for every medium technology this is ECO.1b.
        // Fixed keeps only five named mid-size tools instant. No gate is
        // bypassed and large projects still consume team capacity as usual.
        rules.quick =
          policy === "base" || (policy === "fixed" && coreMid.has(id))
            ? m.TECH.length
            : policy === "fixed"
              ? 0
              : live;
        if (m.techGate(g, id)) continue;
        g = m.buyTech(g, id);
        assert.notEqual(typeof g, "string");
      }
    } while (g.tech.length > n);
    return g;
  } finally {
    rules.quick = live;
  }
}
function replay(raw, policy, weeks = 16) {
  let g = JSON.parse(raw);

  const state = tracker(g),
    prior = g,
    original = g.tech.length;
  const composition = {};
  while (g.week < prior.week + weeks && !g.distress.bankrupt) {
    if (g.pendingDecision) {
      const options = g.pendingDecision.choices.filter((c) => (c.cost ?? 0) <= Math.max(g.cash, 0));
      const choice =
        options.find((c) => c.id === "counter_offer") ??
        options.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      g = m.resolveDecision(g, choice.id);
    }
    g = spend(g, policy);
    if (g.week === prior.week)
      Object.assign(composition, {
        instant: g.tech.length - original,
        funded: g.tech.length - original + queued(g).length,
        rest: g.cash,
        unspent: money(g.science),
      });
    if (g.jobs.length < 2) {
      const quotes = g.offers
        .filter((o) => ["pilota", "standard"].includes(o.tier))
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter(({ f }) => f.feasible)
        .sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
      for (const { o } of quotes) {
        if (g.jobs.length >= 2) break;
        g = m.acceptOffer(g, o.id);
        assert.notEqual(typeof g, "string");
      }
    }
    const before = g;
    g = m.tick(g);
    assert.equal(g.week, before.week + 1);
    state.step(before, g);
  }
  const s = state.snapshot(g),
    t = state.result();
  const fresh = Object.keys(t.deployed).filter((id) => !prior.tech.includes(id));
  const paid = g.mastered
    .filter((id) => !prior.mastered.includes(id))
    .reduce((sum, id) => sum + m.masteryCost(id).cash, 0);
  return {
    ...composition,
    week: g.week,
    bankrupt: g.distress.bankrupt,
    cash: g.cash,
    min: s.floor,
    net: s.core,
    grossOfPurchases: s.core + s.cost + paid,
    orders: s.closed,
    late: s.late,
    lots: g.stats.batches - prior.stats.batches,
    knowledge: s.points,
    active: s.owned,
    stillQueued: s.queued,
    mastered: s.mastered,
    newObserved: fresh,
    purchases: t.spending.length,
  };
}
if (cmd === "experiment") {
  const path = arm;
  for (const [i, c] of markets.entries()) {
    if (args[0] && !args[0].split(",").map(Number).includes(i)) continue;
    if (!existsSync(path + "/" + c.market + ".json")) continue;
    const raw = readFileSync(path + "/" + c.market + ".json", "utf8");
    assert.equal(JSON.parse(raw).week, 104);
    const { adoption, ...rest } = JSON.parse(raw);
    const state = digest({ ...rest, queue: adoption.queue });
    const results = withoutFloating(() =>
      Object.fromEntries(experiments.map((k) => [k, replay(raw, k)])),
    );
    console.log(JSON.stringify({ i, ...c, state, results }));
    console.error(i, c.market, ...experiments.map((k) => results[k].net));
  }
}
// Both arms cover all 20 markets for every strategy and two extra stress tests.
const fields = [
  "week",
  "cash",
  "floor",
  "debt",
  "core",
  "lots",
  "lateLots",
  "closed",
  "late",
  "points",
  "owned",
  "queued",
  "eligible",
  "observed",
  "usedBranches",
  "mastered",
  "cost",
  "unobservedValue",
  "peak",
  "maxInstant",
  "peakWeek",
];
const isolateFields = [
  "instant",
  "funded",
  "rest",
  "unspent",
  "week",
  "bankrupt",
  "cash",
  "min",
  "net",
  "grossOfPurchases",
  "orders",
  "late",
  "lots",
  "knowledge",
  "active",
  "stillQueued",
  "mastered",
  "newObserved",
  "purchases",
];
const allTech = m.TECH.map((t) => t.id);
const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((a, b) => a - b),
    mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : money((s[mid - 1] + s[mid]) / 2);
};
const cols = (x, keys) =>
  keys.map((k) => {
    assert.ok(Object.hasOwn(x, k), k);
    assert.ok(Array.isArray(x[k]) || typeof x[k] === "boolean" || Number.isFinite(x[k]), k);
    return x[k];
  });
const timeline = (r) =>
  Object.keys(r.started).map((id) => [
    allTech.indexOf(id),
    r.started[id],
    r.acquired[id] ?? null,
    r.eligible[id] ?? null,
    r.deployed[id] ?? null,
    r.mastered[id] ?? null,
  ]);
function summary(rows) {
  const at = (week) =>
    rows.flatMap((r) => r.samples.filter((s) => s.week === week && (!r.failed || r.failed > week)));
  const finish = at(260),
    weeks = rows.flatMap((r) => (r.milestones[51] ? [r.milestones[51]] : []));
  const week38 = rows.flatMap((r) => (r.milestones[38] ? [r.milestones[38]] : []));
  const checkpoints = [52, 104, 260].map((w) => {
    const s = at(w);
    return [w, s.length, ...snapshotMedians.map((k) => median(s.map((d) => d[k])))];
  });
  return {
    n: rows.length,
    failed: rows.filter((r) => r.failed).length,
    finishes: finish.length,
    launches: rows.filter((r) => r.launch).length,
    maxOrdersOneTurn: Math.max(...rows.map((r) => r.samples.at(-1).peak)),
    maxInstantOneTurn: Math.max(...rows.map((r) => r.samples.at(-1).maxInstant)),
    all: weeks.length,
    medianWeek51: median(weeks),
    medianWeek38: median(week38),
    checkpoints,
  };
}
const snapshotMedians = [
  "cash",
  "floor",
  "core",
  "lots",
  "closed",
  "late",
  "points",
  "owned",
  "eligible",
  "observed",
  "mastered",
  "peak",
  "maxInstant",
];
function pairedSummary(before, after) {
  const completed = before.map((r, i) => [r, after[i]]).filter(([a, b]) => !a.failed && !b.failed);
  const diff = (k) => completed.map(([a, b]) => b.samples.at(-1)[k] - a.samples.at(-1)[k]);
  const profit = diff("core");
  const both38 = completed.filter(([a, b]) => a.milestones[38] && b.milestones[38]);
  return {
    paired: completed.length,
    moreNet: profit.filter((d) => d > 0).length,
    lessNet: profit.filter((d) => d < 0).length,
    sameNet: profit.filter((d) => d === 0).length,
    medianNetChange: median(profit),
    medianExtraWeeksTo38: median(both38.map(([a, b]) => b.milestones[38] - a.milestones[38])),
    sameOwned: diff("owned").filter((d) => d === 0).length,
    sameObserved: diff("observed").filter((d) => d === 0).length,
  };
}
function starSummary(rows) {
  return ["officina", "crescita", "fabbrica"].map((campus, i) => {
    const paths = rows.map((row) => row.runs[i]);
    return {
      campus,
      peak: Math.max(...paths.map((p) => p.stars.at(-1).peak)),
      stages: [0, 1, 2].map((star) =>
        starMedians.map((k) => median(paths.map((r) => r.stars[star][k]))),
      ),
    };
  });
}
const starMedians = [
  "week",
  "cash",
  "floor",
  "core",
  "lots",
  "late",
  "points",
  "owned",
  "observed",
  "mastered",
];
function experimentSummary(rows) {
  const completed = rows.filter((r) => experiments.every((k) => !r.results[k].bankrupt));
  const samples = (key) => completed.map((r) => r.results[key]);
  const better = (a, b) => completed.filter((r) => r.results[a].net > r.results[b].net).length;
  const wins = (a, b) =>
    completed.filter((r) => {
      const x = r.results[a],
        y = r.results[b];
      return x.net > y.net && x.orders > y.orders && x.late * y.orders < y.late * x.orders;
    }).length;
  return {
    paired: completed.length,
    masterOverHold: better("master", "hold"),
    holdOverMaster: better("hold", "master"),
    holdOverFlex: better("hold", "flex"),
    flexOverHold: better("flex", "hold"),
    masterStrictlyBetterNetOrdersPunctuality: wins("master", "hold"),
    holdStrictlyBetterNetOrdersPunctuality: wins("hold", "master"),
    medians: Object.fromEntries(
      experiments.map((k) => [
        k,
        Object.fromEntries(
          [
            "funded",
            "instant",
            "rest",
            "min",
            "net",
            "grossOfPurchases",
            "orders",
            "late",
            "lots",
            "active",
            "stillQueued",
            "purchases",
          ].map((f) => [f, median(samples(k).map((r) => r[f]))]),
        ),
      ]),
    ),
  };
}
function readAll(files) {
  const rows = new Map();
  for (const file of files) {
    for (const line of readFileSync(file, "utf8").trim().split("\n")) {
      const row = JSON.parse(line);
      if (rows.has(row.i)) assert.deepEqual(row, rows.get(row.i));
      rows.set(row.i, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.i - b.i);
}
function validate(rows, reference, policy) {
  assert.equal(rows.length, reference.length);
  rows.forEach((r, j) => {
    assert.equal(r.i, reference[j].i);
    for (const [key, value] of Object.entries(reference[j])) assert.equal(r[key], value);
    if (policy) assert.equal(r.arm, policy);
  });
}
function joint(data) {
  const choices = ["wait", "lab", "launch", "lean"];
  const contrasts = [];
  for (const a of choices)
    for (const b of choices) {
      if (a === b) continue;
      const rows = data
        .filter((r) => r.route === a)
        .map((r) => [r, data.find((q) => q.market === r.market && q.route === b)]);
      const ok = rows.filter(
        ([x, y]) =>
          y &&
          !x.failed &&
          !y.failed &&
          x.milestones[10] &&
          y.milestones[10] &&
          x.samples.at(-1).closed &&
          y.samples.at(-1).closed,
      );
      const wins = ok.filter(([x, y]) => {
        const p = x.samples.at(-1),
          q = y.samples.at(-1);
        return (
          p.core > q.core &&
          x.milestones[10] < y.milestones[10] &&
          p.late * q.closed < q.late * p.closed
        );
      });
      contrasts.push([a, b, ok.length, wins.length]);
    }
  return contrasts;
}
function recovery() {
  return ["standard", "sfida"].map((difficulty) => {
    const early = difficulty === "standard" ? 44 : 49;
    const runs = [];
    const end = Symbol("recovery");
    try {
      simulate(42, "sintesi", difficulty, "thin", {
        market: 42,
        start(g) {
          assert.ok(g.adoption);
        },
        observe(before, g) {
          if (g.week !== early && g.week !== 52) return;
          const cash = g.cash;
          const r = replay(JSON.stringify(g), "hold", 24);
          runs.push({
            from: g.week,
            cash,
            installed: g.tech.length,
            to: r.week,
            bankrupt: r.bankrupt,
            min: r.min,
            remaining: r.cash,
            net: r.net,
            lots: r.lots,
            late: r.late,
          });
          if (g.week === 52) throw end;
        },
      });
    } catch (err) {
      if (err !== end) throw err;
    }
    assert.equal(runs.length, 2);
    return { difficulty, runs };
  });
}
function report(first, second, pre, post, positions) {
  const casesUsed = cases.map((r, i) => ({ i, ...r }));
  const marketList = markets.map((r, i) => ({ i, ...r }));
  for (const [data, career, policy] of [
    [first, pre, "base"],
    [second, post, "flex"],
  ]) {
    validate(data, casesUsed, policy);
    validate(career, marketList, policy);
    for (const row of data) {
      assert.equal(row.first, 4);
      if (!row.failed)
        assert.deepEqual(
          row.samples.map((s) => s.week),
          [52, 104, 260],
        );
      for (const s of row.samples) {
        assert.ok(
          s.owned <= allTech.length &&
            s.observed <= s.owned &&
            s.mastered <= s.owned &&
            s.maxInstant <= s.peak &&
            s.queued <= 3,
        );
        assert.equal(
          s.usedBranches.reduce((a, b) => a + b, 0),
          s.observed,
        );
      }
    }
    for (const row of career) {
      assert.equal(row.runs.length, 3);
      for (const r of row.runs) {
        assert.equal(r.stars.length, 3);
        assert.equal(r.first, 4);
        assert.ok(r.stars.every((s) => s.queued === 0));
      }
    }
  }
  validate(
    positions,
    marketList.filter((m) =>
      first.some((r) => r.route === "wait" && r.market === m.market && r.states[104]),
    ),
  );
  const pairs = first.map((a, i) => {
    const b = second[i];
    assert.ok(a.states[4]);
    assert.equal(a.states[4], b.states[4]);
    if (a.route === "lean") assert.deepEqual(a.samples, b.samples);
    if (a.route === "launch") assert.equal(a.launch, b.launch);
    if (a.route === "wait" && a.states[104]) {
      const pos = positions.find((p) => p.market === a.market);
      assert.equal(a.states[104], b.states[104]);
      assert.equal(a.states[104], pos.state);
      for (const r of [a, b]) {
        const probe = pos.results[r.arm];
        const purchases = r.spending.find((t) => t[0] === 104);
        assert.deepEqual(purchases, [104, probe.funded, probe.instant]);
      }
    }
    if (a.route === "wait" && !a.states[104]) {
      assert.ok(a.failed < 104);
      assert.equal(a.failed, b.failed);
    }
    const detail = (r) => [
      r.first,
      r.launch,
      r.failed,
      r.samples.map((s) => cols(s, fields)),
      timeline(r),
    ];
    return [a.i, a.market, a.focus, a.difficulty, a.route, detail(a), detail(b)];
  });
  const careers = pre.map((r, i) => {
    const pack = (x) =>
      x.runs.map((p) => [
        p.first,
        p.stars.map((s) => cols(s, fields)),
        p.samples.map((s) => cols(s, fields)),
        timeline(p),
      ]);
    return [r.i, r.market, r.focus, r.difficulty, pack(r), pack(post[i])];
  });
  const subsets = ["wait", "lab", "launch", "lean", "thin"].map((route) => {
    const a = first.filter((r) => r.route === route),
      b = second.filter((r) => r.route === route);
    return [route, { base: summary(a), flex: summary(b), change: pairedSummary(a, b) }];
  });
  for (const [i, p] of pre.entries()) {
    const q = post[i];
    assert.deepEqual(p.runs[0].stars, q.runs[0].stars);
    assert.deepEqual(p.runs[2].stars, q.runs[2].stars);
  }
  const details = positions.map((r) => [
    r.i,
    r.market,
    r.state,
    ...experiments.map((k) => cols(r.results[k], isolateFields)),
  ]);
  const combined = { base: joint(first), flex: joint(second) };
  const metadata = {
    baseline: "26b854b",
    methods: [
      "I 20 mercati sono gli stessi della matrice ECO.1a. Cinque per ogni combinazione di indirizzo e difficoltà, senza incrocio completo. Su ciascuno si confrontano quattro strategie. Laboratorio con risparmio fino a S104 (wait), laboratorio con acquisti progressivi (lab), prodotto proprio (launch) e linea pilota (lean). Due prove con riserva bassa su 42 Sintesi. Stessa condotta e stessi prezzi per i due motori.",
      "La prima consegna guidata avviene a S4. Per il gioco avanzato si usa simulate di WORLD.2b con il mercato indicato. Si confronta lo stato dopo il primo pagamento, e per il risparmio lo stato completo a S104 prima degli acquisti. La firma SHA-256 conserva la coda e omette i dati tecnici della sua versione.",
      "Ogni osservazione è alla chiusura del turno precedente. Il netto core comprende le spese di ricerca e del personale. Esclude premi e acquisti di strutture. La cassa minima considera anche il saldo dopo le azioni, in campagna considera chiusure e saldi osservati dopo eventuali decisioni. Debito e riconciliazione controllati. Closed conta gli ordini conclusi, late quelli in ritardo. Points è la conoscenza inutilizzata a quella data.",
      "Peak conta le nuove tecnologie finanziate in un turno, comprese quelle in coda. MaxInstant il picco delle sole attive subito. Le padronanze sono pagate e conteggiate separatamente. Cost somma i prezzi delle tecnologie finanziate, esclusi padronanze e regali iniziali. Zero nella cronologia indica dotazione di partenza, null un evento mai osservato.",
      "Eligible indica che è stata soddisfatta la condizione di uso richiesta per la padronanza, indipendentemente dal saldo. Observed è una misura distinta e prudente. Cerca lavoro sulle linee e nei controlli, attività del laboratorio, formazione o aumento abilità, progressi nelle fasi, selezioni e attrezzature in funzione. La funzione observed dello script elenca le verifiche. Alcuni benefici passivi restano fuori dalla misura. UnobservedValue è il costo di catalogo degli sblocchi pagati e attivi privi di questa evidenza, non una stima di denaro perso.",
      "I dati di campagna sono per campus. Condotta UX8.5 con ordini piccoli dopo la seconda stella di Fabbrica. Stato al premio, incluse le stelle simultanee, e a S52 e S104 se raggiunte. La prima consegna è verificata su ogni campus e nella matrice avanzata.",
      "Nella prova separata si riparte dalle stesse posizioni a S104 per 16 turni, solo per i campus che le raggiungono, senza nuove stanze o attrezzature. Valgono priorità, riserva di 250.000 €, soglia di 1,5 milioni per riprendere gli acquisti e regole di firma del laboratorio. Base riproduce l’installazione immediata delle intermedie, flex le prime due ogni settimana. Fixed accoda tutte le intermedie tranne Classe C, Analitica, Scale-up, Memoria e Selezione. Hold evita altri acquisti. Master paga solo la padronanza del Reattore 50 L.",
      "Combined riprende il confronto di ECO.1a. Fra due percorsi nello stesso mercato che raggiungono sia il decimo sblocco sia S260 si contano le vittorie simultanee in netto, tempo al decimo sblocco e quota di ordini puntuali. Questo tempo favorisce chi investe presto nel laboratorio. Alerts segnala almeno 16 vittorie su 20 mercati e mantiene esplicito il numero di percorsi sopravvissuti.",
      "Recovery ripete la traiettoria thin su 42 Sintesi con la regola attuale, sospendendo gli acquisti di tecnologie dopo l’allestimento del laboratorio o a S52. Seguono fino a 24 turni di servizio alle stesse condizioni.",
      "Rest e unspent sono le disponibilità subito dopo la prima decisione. GrossOfPurchases somma al netto solo il prezzo delle tecnologie e della padronanza appena pagate. Purchases conta settimane con almeno una tecnologia finanziata. Le mediane usano solo casi sopravvissuti alla data indicata. Le scelte possono modificare il calendario dei clienti e gli eventi successivi.",
    ],
    tech: allTech,
    branches,
    fields,
    timeline: ["technologyIndex", "funded", "active", "eligible", "observed", "mastered"],
    rowKeys: ["case", "market", "focus", "difficulty", "route", "base", "flex"],
    advanced: ["firstDelivery", "launch", "bankruptcy", "checks", "timeline"],
    careerKeys: ["index", "market", "focus", "difficulty", "base", "flex"],
    campusOrder: ["officina", "crescita", "fabbrica"],
    campus: ["firstDelivery", "stars", "checks", "timeline"],
    isolated: ["index", "market", "state104", ...experiments],
    isolateFields,
    checkpointMedians: ["week", "count", ...snapshotMedians],
    results: Object.fromEntries(subsets),
    starMedians,
    campaign: { base: starSummary(pre), flex: starSummary(post) },
    experiments: experimentSummary(positions),
    combinedColumns: ["better", "than", "comparable", "wins"],
    combined,
    alerts: Object.fromEntries(
      Object.entries(combined).map(([arm, pairs]) => [arm, pairs.filter((row) => row[3] >= 16)]),
    ),
    recovery: withoutFloating(recovery),
  };
  const section = (key, list) =>
    ',\n  "' + key + '": [\n    ' + list.map((r) => JSON.stringify(r)).join(",\n    ") + "\n  ]";
  return (
    JSON.stringify(metadata, null, 2).slice(0, -1).trimEnd() +
    section("pairs", pairs) +
    section("careers", careers) +
    section("positions", details) +
    "\n}\n"
  );
}
if (cmd === "report") {
  const [b, c, d, e] = args;
  const series = (x) => readAll(x.split(","));
  process.stdout.write(
    report(series(arm), series(b), readAll([c]), readAll([d]), readAll(e.split(","))),
  );
}
