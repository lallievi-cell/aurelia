import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const { CAMPUSES, startScenario, scenarioObjectives, advanceScenario, readCareer, readScenario } =
  load("src/tycoon/engine/scenarios.ts");
const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { buyIntroUpgrade, canAdvance } = load("src/tycoon/engine/session.ts");

function begin(id = "officina", career = {}) {
  const run = startScenario(id, career);
  assert.ok(run);
  return { run, career, rewards: [] };
}

// Small closed-week fixtures for exact boundary cases. The final test plays actual commands.
function week(state, opts = {}) {
  const { run, career } = state;
  const w = run.week + 1;
  const {
    lines = ["pilot"],
    late = 0,
    net = 1,
    morale = 75,
    cash = 10,
    visits = 0,
    course = false,
    waiting = 0,
  } = opts;
  const before = {
    week: w - 1,
    stats: { batches: run.deliveries + (opts.extra ?? 0) },
    jobs: [],
    staff: [],
  };
  const after = {
    week: w,
    stats: { batches: before.stats.batches + lines.length },
    rooms: [],
    staff: [{ morale }],
    firstImprovement: "speed",
    cash,
    lastWeekSummary: {
      week: w,
      revenue: { batches: 100, commerce: 0, licenses: 0, grants: 500, goals: 500 },
      expenses: { total: 100 - net },
      cashFlow: { reconciliation: 0, financing: 500 },
    },
    productionReport: { week: w, deliveries: [], waitingQC: waiting, staffLoungeVisits: {} },
  };
  lines.forEach((roomId, i) => {
    const jobId = "j" + w + "-" + i;
    before.jobs.push({ id: jobId, due: i < late ? w - 1 : w });
    after.productionReport.deliveries.push({
      roomId,
      jobId,
      lotId: jobId + ":L001",
      paidNow: false,
    });
  });
  for (let i = 0; i < visits; i++) after.productionReport.staffLoungeVisits[i] = { rest: 0.2 };
  if (course) {
    before.staff = [
      { id: "a", course: { modules: 1 } },
      { id: "b", course: { modules: 1 } },
    ];
    after.staff = [
      { id: "a", morale, course: { modules: 2 } },
      { id: "b", morale, course: { modules: 2, mode: "tutor", second: true } },
    ];
  }
  opts.edit?.(before, after);
  const original = structuredClone({ run, career, before, after });
  const step = advanceScenario(run, career, before, after);
  assert.deepEqual({ run, career, before, after }, original);
  assert.deepEqual(advanceScenario(run, career, before, after), step);
  assert.deepEqual(advanceScenario(step.run, step.career, before, after).rewards, []);
  return step;
}

function repeat(state, n, opts) {
  for (let i = 0; i < n; i++) state = week(state, opts);
  return state;
}

test("M6.0 · three distinct paths with stable objective IDs, sequential unlocks and no IPO", () => {
  assert.equal(startScenario("crescita", {}), null);
  assert.equal(startScenario("fabbrica", { crescita: 3 }), null);
  assert.equal(startScenario("unknown", {}), null);
  const all = { officina: 1, crescita: 1 };
  const ids = [];
  for (const id of CAMPUSES) {
    const goals = scenarioObjectives(begin(id, all).run, model.newGame("Stelle", "sintesi"));
    assert.equal(goals.length, 3);
    ids.push(...goals.flat().map((g) => g.id));
  }
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(readCareer({ officina: 1, crescita: Infinity, fabbrica: 4, other: 3 }), {
    officina: 1,
  });
});

test("M6.0 · old slots, corrupt saves and Sandbox cannot generate campaign rewards", () => {
  const free = begin("sandbox", { officina: 1 });
  assert.deepEqual(repeat(free, 22), free);
  assert.deepEqual(scenarioObjectives(free.run, {}), []);
  for (const v of [
    undefined,
    {},
    model.newGame("V3", "sintesi"),
    { ...free.run, id: "mystery" },
    { ...free.run, stars: 3 },
    { ...free.run, version: 2 },
    { ...free.run, onTime: [false] },
    { ...free.run, week: NaN },
  ]) {
    assert.equal(readScenario(v, free.career), null);
  }
  assert.equal(readScenario(begin("crescita", free.career).run, {}), null);
});

test("M6.0 · weekly report ignores internal stock, repeated receipt, scrap and off-calendar event", () => {
  const step = week(begin(), {
    extra: 1,
    edit: (before, after) => {
      before.jobs.push({ id: "own", due: 1, ownProductId: "p1" });
      const report = after.productionReport;
      report.deliveries.push(
        { ...report.deliveries[0] },
        { jobId: "own", lotId: "own:L001", roomId: "plant" },
      );
      report.scrapped = 2;
    },
  });
  assert.equal(step.run.deliveries, 1);
  assert.deepEqual(step.run.onTime, [true]);
  assert.deepEqual(step.run.recent[0].lines, ["pilot"]);
});

test("M6.0 · skip incomplete, stale, insolvent or unreconciled transitions", () => {
  const s = repeat(begin(), 2);
  for (const edit of [
    (_, a) => a.week++,
    (_, a) => a.productionReport.week--,
    (_, a) => a.lastWeekSummary.week--,
    (_, a) => (a.distress = { bankrupt: true }),
    (_, a) => (a.lastWeekSummary.cashFlow.reconciliation = 1),
    (_, a) => a.stats.batches++,
    (_, a) => (a.cash = Infinity),
    (b) => (b.jobs = []),
  ]) {
    assert.deepEqual(week(s, { edit }), s);
  }
});

test("M6.0 · late pilot upgrade works with legacy marker, but the marker alone awards nothing", () => {
  const delayed = repeat(begin(), 5, { edit: (_, a) => (a.firstImprovement = "legacy") });
  assert.equal(delayed.run.stars, 0);
  for (const [type, defId, level] of [
    ["pilot", "filtro-pilota", 1],
    ["qc", "bilancia", 2],
  ]) {
    const step = week(delayed, {
      lines: [],
      edit: (_, a) => {
        a.firstImprovement = "legacy";
        a.rooms = [{ type, slots: [{ item: { defId, level } }] }];
      },
    });
    assert.equal(step.run.stars, 1);
    assert.equal(step.rewards[0].unlock, "crescita");
  }
});

test("M6.0 · punctuality includes the due week and uses the last 5 or 10 deliveries, not payments", () => {
  let s = repeat(begin(), 5);
  s = repeat(s, 2, { late: 1 });
  s = repeat(s, 3);
  assert.equal(s.run.stars, 1);
  s = week(s, { cash: 0 });
  assert.equal(s.run.stars, 1);
  s = week(s, { lines: [] });
  assert.equal(s.run.stars, 2);
  s = repeat(s, 3, { late: 1 });
  s = repeat(s, 7);
  assert.equal(s.run.stars, 2);
  s = week(s, { morale: 69.99 });
  assert.equal(s.run.stars, 2);
  assert.equal(week(s, { lines: [], morale: 70 }).run.stars, 3);
});

test("M6.0 · neither a grant nor financing replaces a profitable fortnight", () => {
  const s = repeat(begin(), 16);
  const close = (a, b, c, d) => [a, b, c, d].reduce((state, net) => week(state, { net }), s);
  assert.equal(close(-1, 1, 1, 8).run.stars, 2);
  assert.equal(close(8, 1, 1, -1).run.stars, 2);
  assert.equal(close(-1, 2, -1, 2).run.stars, 3);
});

test("M6.0 · reloading, retrying in another slot and losing performance preserve one-time awards", () => {
  const first = repeat(begin(), 3);
  const copy = JSON.parse(JSON.stringify(first));
  const resumed = { run: readScenario(copy.run, copy.career), career: readCareer(copy.career) };
  assert.deepEqual(resumed.run, first.run);
  assert.deepEqual(repeat(begin("officina", first.career), 3).rewards, []);
  const mastery = repeat(resumed, 17);
  assert.equal(mastery.rewards[0].id, "officina.star-3");
  const continued = repeat(mastery, 10, { morale: 5, net: -90, late: 1 });
  assert.deepEqual(continued.career, { officina: 3 });
  assert.equal(continued.run.stars, 3);
  assert.equal(continued.run.recent.length, 4);
  assert.equal(continued.run.onTime.length, 10);
  assert.deepEqual(repeat(begin("officina", continued.career), 20).rewards, []);
});

test("M6.0 · Campus in crescita rewards actual pauses, students and morale, excluding tutors", () => {
  let s = repeat(begin("crescita", { officina: 1 }), 3, {
    edit: (_, a) => (a.productionReport.staffLoungeVisits.x = { rest: 0 }),
  });
  assert.equal(s.run.stars, 0);
  s = week(s, { visits: 3 });
  assert.equal(s.rewards[0].unlock, "fabbrica");
  s = repeat(s, 3);
  s = week(s, { course: true });
  assert.equal(s.run.courses, 1);
  assert.equal(s.run.stars, 2);
  s = repeat(s, 7);
  assert.equal(s.run.stars, 2);
  s = week(s, { course: true, morale: 74 });
  assert.equal(s.run.stars, 2);
  assert.equal(week(s).run.stars, 3);
});

test("M6.0 · Fabbrica in fermento needs two productive lines, high throughput and four clean QC weeks", () => {
  let s = repeat(begin("fabbrica", { officina: 1, crescita: 1 }), 8);
  assert.equal(s.run.stars, 0);
  s = week(s, { lines: ["plant"] });
  assert.equal(s.run.stars, 1);
  assert.equal(s.rewards[0].unlock, undefined);
  s = repeat(s, 9);
  assert.equal(s.run.stars, 2);
  const lines = ["pilot", "plant"];
  s = week(s, { lines, waiting: 2 });
  s = repeat(s, 3, { lines, waiting: 1 });
  assert.equal(s.run.stars, 2);
  assert.equal(week(s, { lines }).run.stars, 3);
});

test("M6.0 · real orders, first improvement, save and reload reach the first star", () => {
  const { game, errors } = setupPilot(model.newGame("Riviera", "sintesi"));
  assert.deepEqual(errors, []);
  let g = game,
    s = begin();
  for (let n = 0; n < 24 && !s.run.stars; n++) {
    if (g.pendingDecision)
      g = model.resolveDecision(g, g.pendingDecision.choices.find((c) => !c.cost).id);
    if (g.stats.batches && !g.firstImprovement) g = buyIntroUpgrade(g, "speed");
    if (!g.jobs.length) {
      const o =
        g.offers.find((x) => x.intro) ??
        g.offers.find((x) => x.tier === "pilota" && model.contractForecast(g, x).feasible);
      if (o) g = model.acceptOffer(g, o.id);
    }
    assert.ok(canAdvance(g));
    const next = model.tick(g);
    s = advanceScenario(s.run, s.career, g, next);
    g = model.normalize(JSON.parse(JSON.stringify(next)));
    s.run = readScenario(JSON.parse(JSON.stringify(s.run)), s.career);
    assert.equal(s.run.week, g.week);
  }
  assert.equal(s.run.stars, 1);
  assert.equal(s.rewards[0].unlock, "crescita");
});
