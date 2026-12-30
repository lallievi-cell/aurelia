import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { seedFromString } = load("src/tycoon/engine/foundation.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { startScenario, advanceScenario } = load("src/tycoon/engine/scenarios.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

const seeds = Array.from({ length: 20 }, (_, i) => i + 1);
const ticks = 104;

// Keep one pilot order at a time. Never accept a forecast delay or skip a dilemma.
function manage(game, upgrade) {
  function apply(result) {
    if (typeof result === "string") assert.fail(result);
    game = result;
  }
  if (game.pendingDecision) {
    const choice = game.pendingDecision.choices
      .filter((c) => (c.cost ?? 0) <= Math.max(0, game.cash))
      .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
    assert.ok(choice, "No affordable decision");
    apply(model.resolveDecision(game, choice.id));
  }
  if (game.stats.batches && !game.firstImprovement) apply(buyIntroUpgrade(game, upgrade));
  if (!game.jobs.length) {
    const best = game.offers
      .filter((o) => o.tier === "pilota" && model.contractKind(o) !== "rush")
      .map((offer) => ({ offer, forecast: model.contractForecast(game, offer) }))
      .filter(({ forecast }) => forecast.feasible && !forecast.deadlineRisk)
      .sort(
        (a, b) =>
          Number(!!b.offer.intro) - Number(!!a.offer.intro) ||
          (b.forecast.margin ?? -100) - (a.forecast.margin ?? -100) ||
          a.offer.id.localeCompare(b.offer.id),
      )[0];
    if (best) apply(model.acceptOffer(game, best.offer.id));
  }
  return game;
}

function trial(seed, upgrade) {
  const label = `${upgrade}, seed ${seed}`;
  const initial = model.newGame("Aurelia benchmark", "sintesi", 2);
  initial.rngState = seedFromString(String(seed));
  const setup = setupPilot(initial);
  assert.deepEqual(setup.errors, [], label);
  let game = setup.game;
  let career = {};
  let run = startScenario("officina", career);
  const earned = new Set();
  let rewardCount = 0;
  const actual = [];
  const expected = [];
  const deliveries = [];
  let fourSingles = null;

  for (let i = 0; i < ticks; i++) {
    const previous = manage(game, upgrade);
    assert.ok(canAdvance(previous), `${label}, blocked week ${previous.week}`);
    game = model.tick(previous);
    assert.equal(game.lastWeekSummary.cashFlow.reconciliation, 0, label);
    assert.ok(!game.distress?.bankrupt, label);
    const step = advanceScenario(run, career, previous, game);
    run = step.run;
    career = step.career;
    rewardCount += step.rewards.length;
    for (const reward of step.rewards) {
      const id = typeof reward === "string" ? reward : reward.id;
      assert.ok(id && !earned.has(id), `${label}, invalid or duplicate reward ${id}`);
      earned.add(id);
    }
    assert.equal(earned.size, run.stars, label);
    while (actual.length < run.stars) actual.push(game.week);

    // Independent calendar for this one-line campus, using closed weeks and customer lots.
    for (const delivery of game.productionReport.deliveries) {
      const job = previous.jobs.find((j) => j.id === delivery.jobId);
      assert.ok(job && !job.ownProductId, label);
      deliveries.push(game.week <= job.due);
    }
    assert.equal(run.deliveries, deliveries.length, label);
    assert.equal(run.week, game.week, label);
    const onTime = (count) => deliveries.slice(-count).filter(Boolean).length;
    if (deliveries.length >= 3 && game.firstImprovement === upgrade) expected[0] ??= game.week;
    if (expected[0] && deliveries.length >= 10 && game.cash > 0 && onTime(5) >= 4) {
      expected[1] ??= game.week;
    }
    const morale = game.staff.reduce((sum, s) => sum + s.morale, 0) / game.staff.length;
    if (expected[1] && deliveries.length >= 20 && onTime(10) >= 8 && morale >= 70) {
      const net = game.ledger.slice(-4).map((w) => operationalRevenue(w) - w.expenses.total);
      assert.equal(net.length, 4);
      if (net.every((n) => n > 0)) fourSingles ??= game.week;
      if (net[0] + net[1] > 0 && net[2] + net[3] > 0) expected[2] ??= game.week;
    }
    assert.deepEqual(actual, expected, `${label}, week ${game.week}`);
  }
  return { actual, fourSingles, rewards: earned.size, duplicates: rewardCount - earned.size };
}

function weeks(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return { wins: 0 };
  const lowerMedian = sorted[Math.floor((sorted.length - 1) / 2)];
  return { wins: sorted.length, min: sorted[0], lowerMedian, max: sorted.at(-1) };
}

for (const upgrade of ["speed", "quality"]) {
  const trials = seeds.map((seed) => withoutFloating(() => trial(seed, upgrade)));
  const stars = [0, 1, 2].map((i) => weeks(trials.map((t) => t.actual[i])));
  console.log(
    "AURELIA_SCENARIO_CALIBRATION",
    JSON.stringify({
      upgrade,
      legalRuns: trials.length,
      ticks,
      stars,
      fourSingles: weeks(trials.map((t) => t.fourSingles)),
      twoPairs: stars[2],
      uniqueRewards: trials.reduce((sum, t) => sum + t.rewards, 0),
      duplicateRewards: trials.reduce((sum, t) => sum + t.duplicates, 0),
    }),
  );
  assert.equal(stars[2].wins, seeds.length, `${upgrade} did not complete all first campuses`);
}
