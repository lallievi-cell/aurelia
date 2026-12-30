import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { startScenario, advanceScenario } = load("src/tycoon/engine/scenarios.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

// Replay the third, already unlocked campus. Each company name selects the
// normal seed through newGame. No edits to money, terrain, roster or RNG.
function trial(n, focus, finance) {
  const loan = finance ? 250_000 : 0;
  const name = "Fabbrica " + n;
  const base = model.newGame(name, focus, 2);
  const setup = setupPilot(base);
  assert.deepEqual(setup.errors, []);
  let game = setup.game;
  let minCash = game.cash;
  let built = null;
  let career = { officina: 1, crescita: 1 };
  let run = startScenario("fabbrica", career);
  const stars = [];
  let oldSecond;
  const deliveries = [];
  const queues = [];

  function apply(value) {
    if (typeof value === "string") assert.fail(name + ", week " + game.week + ": " + value);
    game = value;
    minCash = Math.min(minCash, game.cash);
  }
  function equipRoom(type, c, r, gear) {
    apply(model.placeRoom(game, type, c, r));
    const id = game.rooms.at(-1).id;
    apply(model.installGear(game, id, 0, gear));
    return id;
  }
  function expand() {
    if (!game.stats.batches || built) return;
    if (!game.firstImprovement) apply(buyIntroUpgrade(game, "speed"));
    if (!model.hasTech(game, "scoperta")) {
      apply(model.buyTech(game, "scoperta"));
      apply(model.buyTech(game, "utilities"));
      equipRoom("power", 1, 5, "trasformatore");
      for (let r = 6; r <= 9; r++) apply(model.placeCorridor(game, 3, r));
      const lab = equipRoom("discovery", 0, 7, "banco");
      apply(model.assign(game, game.staff.find((s) => s.role === "scientist").id, lab));
    }
    // Biologici starts with GMP. Sintesi must earn it.
    for (const id of ["gmp", "reattore50", "classeC"]) {
      if (!model.hasTech(game, id) && !model.techGate(game, id)) apply(model.buyTech(game, id));
    }
    const pilot = game.rooms.find((r) => r.type === "pilot");
    if (pilot.slots[0].item.level === 1 && model.hasTech(game, "reattore50")) {
      apply(model.upgradeGear(game, pilot.id, 0));
    }
    const candidate = game.candidates.find((c) => c.role === "operator");
    if (
      candidate &&
      game.stats.batches >= 3 &&
      game.staff.filter((s) => s.role === "operator").length === 1
    ) {
      apply(model.hire(game, candidate.id));
    }
    const op = game.staff.find((s) => s.role === "operator" && !s.roomId);
    if (!model.hasTech(game, "classeC") || !op || game.cash < 1_100_000) return;
    if (finance) {
      // The same two amounts exposed by the finance panel.
      apply(model.borrowMoney(game, 200_000));
      apply(model.borrowMoney(game, 50_000));
    }
    apply(model.buyParcel(game, "produzione"));
    equipRoom("gown", 4, 5, "armadietti");
    const plant = equipRoom("plant", 4, 8, "reattore-gmp");
    apply(model.assign(game, op.id, plant));
    built = game.week;
    assert.deepEqual(model.powerReport(game).off, []);
  }
  function manage() {
    if (game.pendingDecision) {
      const choice = game.pendingDecision.choices
        .filter((c) => (c.cost ?? 0) <= Math.max(0, game.cash))
        .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      assert.ok(choice);
      apply(model.resolveDecision(game, choice.id));
    }
    expand();
    // Prefer long pilot orders. With both lines available, accept deadline
    // risk but keep at most two contracts in the campus at any time.
    const limit = built ? 2 : 1;
    if (game.jobs.length >= limit) return;
    const best = game.offers
      .filter((o) => model.deskLines(game, o.tier).some((l) => l.ready))
      .map((o) => ({ o, f: model.contractForecast(game, o) }))
      .filter(({ f }) => f.feasible && (built || !f.deadlineRisk))
      .sort(
        (a, b) =>
          Number(!!b.o.intro) - Number(!!a.o.intro) ||
          Number(a.o.tier !== "pilota") - Number(b.o.tier !== "pilota") ||
          b.o.batches - a.o.batches ||
          (b.f.margin ?? -100) - (a.f.margin ?? -100) ||
          a.o.id.localeCompare(b.o.id),
      );
    for (const { o } of best) {
      if (game.jobs.length >= limit) break;
      apply(model.acceptOffer(game, o.id));
    }
  }

  for (let turn = 0; turn < 104 && run.stars < 3; turn++) {
    manage();
    assert.ok(canAdvance(game));
    const next = model.tick(game);
    assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0, name);
    assert.equal(next.finance.loan, built ? loan : 0, name);
    if (next.distress.bankrupt) {
      assert.equal(focus, "sintesi", name);
      assert.equal(loan, 0, name);
      return { name, focus, built, loan, stars, bankrupt: next.week, minCash: Math.min(minCash, next.cash) };
    }

    // Independent check from the orders, their due dates and the QC report.
    for (const d of next.productionReport.deliveries) {
      const job = game.jobs.find((j) => j.id === d.jobId);
      assert.ok(job && !job.ownProductId, name);
      deliveries.push({ week: next.week, line: d.roomId, onTime: next.week <= job.due });
    }
    queues.push(next.productionReport.waitingQC);
    const window = deliveries.filter((d) => d.week > next.week - 4);
    const both = new Set(window.map((d) => d.line)).size === 2;
    const punctual = (n) => deliveries.slice(-n).filter((d) => d.onTime).length;
    if (both && deliveries.length >= 4) {
      stars[0] ??= next.week;
      if (deliveries.length >= 10 && window.length >= 4 && punctual(5) >= 4) oldSecond ??= next.week;
      const balanced = window.every((delivery) =>
        window.some((other) => other !== delivery && other.line === delivery.line));
      if (deliveries.length >= 15 && balanced && punctual(5) >= 4) stars[1] ??= next.week;
      if (
        stars[1] &&
        deliveries.length >= 20 &&
        window.length >= 5 &&
        punctual(10) >= 8 &&
        queues.slice(-4).every((q) => q <= 1)
      )
        stars[2] ??= next.week;
    }
    const step = advanceScenario(run, career, game, next);
    const expectedRewards = stars
      .slice(run.stars)
      .map((_, i) => "fabbrica.star-" + (run.stars + i + 1));
    assert.deepEqual(
      step.rewards.map((r) => r.id),
      expectedRewards,
      name,
    );
    run = step.run;
    career = step.career;
    assert.equal(run.week, next.week, name);
    assert.equal(run.deliveries, deliveries.length, name);
    assert.equal(run.stars, stars.length, name);
    apply(next);
  }
  return {
    name,
    focus,
    loan,
    built,
    stars,
    oldSecond,
    minCash,
    endCash: game.cash,
    deliveries: run.deliveries,
    lastFour: run.recent.flatMap((w) => w.lines).length,
  };
}

for (const [focus, finance] of [["biologici", false], ["sintesi", false], ["sintesi", true]]) {
  const trials = Array.from({ length: 10 }, (_, i) =>
    withoutFloating(() => trial(i + 1, focus, finance)));
  const completed = trials.filter((t) => t.stars.length === 3);
  console.log("AURELIA_FACTORY_CALIBRATION", JSON.stringify({
    focus,
    finance,
    completed: completed.length,
    simultaneousBefore: completed.filter((t) => t.stars[0] === t.oldSecond).length,
    simultaneousAfter: completed.filter((t) => t.stars[0] === t.stars[1]).length,
    trials,
  }));
  for (const result of trials) {
    if (result.bankrupt) continue;
    assert.equal(result.stars.length, 3, result.name);
    assert.ok(result.stars[0] < result.stars[1], result.name);
    assert.ok(result.stars[1] < result.stars[2], result.name);
  }
  if (finance || focus === "biologici") assert.equal(completed.length, trials.length);
}
