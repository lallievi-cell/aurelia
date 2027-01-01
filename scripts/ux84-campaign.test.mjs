import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const { ACHIEVEMENTS_LIST } = load("src/tycoon/achievements.ts");
const { startScenario, scenarioObjectives, advanceScenario, SCENARIOS } = load(
  "src/tycoon/engine/scenarios.ts",
);
const { newGame, DIFFICULTY_PROFILES } = load("src/tycoon/model.ts");

function achievement(id) {
  const item = ACHIEVEMENTS_LIST.find((ach) => ach.id === id);
  assert.ok(item, id);
  return item;
}

test("UX8.4 · installation, approval and inclusive financial thresholds match the descriptions", () => {
  const g = newGame("Riviera", "sintesi", 2);
  const pioneer = achievement("sterile_pioneer");
  assert.doesNotMatch(pioneer.description, /WFI|isolatore|attiva/i);
  assert.equal(pioneer.isUnlocked(g), false);
  g.rooms.push({ type: "sterile", slots: [{ item: { defId: "bioreattore" } }] });
  assert.equal(pioneer.isUnlocked(g), true);
  const approval = achievement("regulatory_greenlight");
  g.stats.approvals = 1;
  assert.equal(approval.isUnlocked(g), true);
  assert.doesNotMatch(approval.description, /FDA|EMA/);
  for (const [id, threshold, update] of [
    [
      "self_funded",
      10_000_000,
      (n) => {
        g.cash = n;
      },
    ],
    [
      "big_pharma_titan",
      350_000_000,
      (n) => {
        g.stats.highestValuation = n;
      },
    ],
    [
      "market_blockbuster",
      30,
      (n) => {
        g.playerShare = n;
      },
    ],
  ]) {
    const item = achievement(id);
    assert.match(item.description, /almeno/);
    update(threshold - 1);
    assert.equal(item.isUnlocked(g), false);
    update(threshold);
    assert.equal(item.isUnlocked(g), true);
  }
  assert.equal(g.products.length, 0);
  const expansion = achievement("campus_expander");
  assert.match(expansion.description, /almeno 5 terreni/);
  const { campusLayout } = load("src/tycoon/engine/campusLayout.ts");
  const parcels = campusLayout(2).parcels;
  assert.ok(parcels.length > 5);
  g.owned = parcels.slice(0, 4).map((p) => p.id);
  assert.equal(expansion.isUnlocked(g), false);
  g.owned.push(parcels[4].id);
  assert.equal(expansion.isUnlocked(g), true);
});

test("UX8.4 · Scala and zero scrap apply to a single process across orders", () => {
  const item = achievement("zero_scrap_campaign");
  assert.match(item.description, /stesso processo di classe Scala/);
  const g = {
    processes: [
      { tier: "premium", runs: 1, scrap: 0 },
      { tier: "premium", runs: 2, scrap: 0 },
    ],
  };
  assert.equal(item.isUnlocked(g), false);
  g.processes[1].runs++;
  assert.equal(item.isUnlocked(g), true);
  g.processes[1].scrap++;
  assert.equal(item.isUnlocked(g), false);
});

test("UX8.4 · one completion per learner, excluding tutors, and morale across all employees", () => {
  const career = { officina: 1 };
  const run = startScenario("crescita", career);
  for (const mode of ["tutor", "pair"]) {
    const before = {
      week: 1,
      stats: { batches: 0 },
      jobs: [],
      staff: ["a", "b"].map((id, i) => ({ id, course: { modules: 1, mode, second: i === 1 } })),
    };
    const after = {
      week: 2,
      stats: { batches: 0 },
      rooms: [],
      cash: 100,
      staff: [
        ...before.staff.map((person) => ({
          ...person,
          morale: 80,
          course: { ...person.course, modules: 2 },
        })),
        { id: "c", morale: 49, roomId: null },
      ],
      lastWeekSummary: {
        week: 2,
        revenue: { batches: 0, licenses: 0, commerce: 0 },
        expenses: { total: 1 },
        cashFlow: { reconciliation: 0 },
      },
      productionReport: {
        week: 2,
        deliveries: [],
        waitingQC: 0,
        staffLoungeVisits: { a: { rest: 0 }, b: { rest: 0.1 } },
      },
    };
    const updated = advanceScenario(run, career, before, after).run;
    assert.equal(updated.courses, mode === "tutor" ? 1 : 2);
    assert.equal(updated.visits, 1);
    const goals = scenarioObjectives(updated, after)[1];
    const training = goals.find((g) => g.id === "crescita.training");
    assert.equal(training.current, updated.courses);
    assert.match(training.detail, /due corsi.*tutor/i);
    const morale = goals.find((g) => g.id === "crescita.morale-70");
    assert.match(morale.label, /tutta la squadra/);
    assert.equal(morale.current, 69);
    assert.equal(morale.met, false);
  }
});

test("UX8.4 · both two-week periods are visible, and breaking even does not qualify", () => {
  const run = startScenario("officina", {});
  run.week = 18;
  run.recent = [-2, 2, 4, -3].map((net) => ({ net, lines: [], waiting: 0 }));
  const goal = () =>
    scenarioObjectives(run, { staff: [], cash: 1 })[2].find((g) => g.id === "officina.surplus");
  assert.equal(goal().current, 1);
  assert.match(goal().detail, /15–16 in pareggio.*17–18 in utile/);
  run.recent[0].net--;
  assert.match(goal().detail, /15–16 in perdita/);
  run.recent[0].net = 1;
  assert.ok(goal().met);
});

test("UX8.4 · the factory needs recent deliveries from two lines and difficulty states the correct closure period", () => {
  const run = startScenario("fabbrica", { officina: 1, crescita: 1 });
  assert.match(SCENARIOS.fabbrica.firstStar, /4 lotti.*4 settimane.*2 linee/);
  run.deliveries = 4;
  run.recent = [{ lines: ["a", "a", "a", "a"], waiting: 0, net: 1 }];
  const goals = () => scenarioObjectives(run, { staff: [] })[0];
  assert.ok(!goals().every((g) => g.met));
  run.recent[0].lines[0] = "b";
  assert.ok(goals().every((g) => g.met));
  for (const profile of Object.values(DIFFICULTY_PROFILES)) {
    if (profile.allowBankruptcy)
      assert.ok(profile.summary.includes(profile.bankruptcyWeeks + " settimane di fila"));
    else assert.match(profile.summary, /continuare a giocare/);
  }
});
