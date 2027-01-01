import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { startCampus, stepCampus } = load(
  "src/tycoon/engine/scenarioProgress.ts",
);
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { seedFromString } = load("src/tycoon/engine/foundation.ts");
const { buyIntroUpgrade, canAdvance } = load("src/tycoon/engine/session.ts");
const { buyCalibrationLounge } = load(
  "src/tycoon/engine/starterCalibration.ts",
);
const { scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");

const save = load("src/tycoon/save.ts");
const { factoryOpportunity } = load("src/tycoon/engine/campaignAdvice.ts");
const { decisionCash } = load("src/tycoon/events.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");

export function installStorage() {
  const restore = [];
  for (const key of ["localStorage", "sessionStorage"]) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    const data = new Map();
    const value = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, String(v)),
      removeItem: (k) => data.delete(k),
      clear: () => data.clear(),
    };
    Object.defineProperty(globalThis, key, { configurable: true, value });
    restore.push(() =>
      original
        ? Object.defineProperty(globalThis, key, original)
        : Reflect.deleteProperty(globalThis, key),
    );
  }
  return () => restore.forEach((f) => f());
}

// Match the historical scenario benchmark's expanded map, staffing and order policy.
// Only the random seed is set directly. No free technology, plots, cash or awards.
export function begin(id, focus, seed, difficulty = "standard") {
  const initial = m.newGame(
    "Aurelia benchmark",
    focus,
    2,
    id === "sandbox" ? "sandbox" : difficulty,
  );
  initial.rngState = seedFromString(String(seed));
  return startCampus(initial, id, save.getCareer());
}

export function resolve(game, cheapestOnly = false) {
  if (!game.pendingDecision) return game;
  // Finance the plant out of the campus's own earnings. A grant or tax credit
  // with a guaranteed positive balance is worth the filing cost. Use only the
  // figures shown before confirmation, never a peek at the next random draw.
  if (!cheapestOnly && game.scenario?.id === "fabbrica") {
    const surplus = m.currentDecisionChoices(game).find(c =>
      (c.cost ?? 0) <= game.cash && decisionCash(game,c).minimum > game.cash
    );
    if (surplus) return m.resolveDecision(game,surplus.id);
  }
  const [choice] = game.pendingDecision.choices
    .filter((c) => (c.cost ?? 0) <= Math.max(0, game.cash))
    .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
  assert.ok(choice);
  return m.resolveDecision(game, choice.id);
}

export function play(id, slot, focus, seed, replay = false, observe, options = {}) {
  const campus = begin(id, focus, seed, options.difficulty);
  assert.ok(campus);
  assert.equal(campus.scenario.stars, 0);
  const setup = setupPilot(campus);
  assert.deepEqual(setup.errors, []);
  let g = setup.game,
    enrolled = 0,
    firstReady = null;
  const improvement = id === "fabbrica" || seed === 79 ? "speed" : "quality";
  const awards = [],
    lounge = [],
    recent = [];
  const maxTurns =
    options.maxTurns ?? (id === "fabbrica" ? 140 : id === "crescita" ? 96 : 80);
  const target = replay ? 1 : 3;
  const apply = (value) => {
    if (typeof value === "string")
      throw new Error(
        value + " · " + g.week + " · " + g.cash + " · " + g.science,
      );
    g = value;
    return g;
  };
  function put(type, x, y, gear) {
    const room = apply(m.placeRoom(g, type, x, y)).rooms.at(-1);
    for (const tile of m.connectionPlan(g, room) ?? [])
      apply(m.placeCorridor(g, tile.c, tile.r));
    for (const [i, name] of gear.entries())
      apply(m.installGear(g, room.id, i, name));
    return room.id;
  }

  assert.deepEqual(save.saveCampaignSlot(slot, g), {
    saved: true,
    rewards: [],
  });
  for (let turn = 0; turn < maxTurns && g.scenario.stars < target; turn++) {
    apply(resolve(g, options.cheapestOnly));
    observe?.(g);
    if (g.stats.batches && !g.firstImprovement)
      apply(buyIntroUpgrade(g, improvement));
    if (
      id === "crescita" &&
      options.earlyLounge &&
      g.stats.batches &&
      !g.rooms.some((r) => r.type === "lounge")
    )
      apply(buyCalibrationLounge(g, "sofa"));
    if (
      id === "crescita" &&
      g.stats.batches &&
      !m.hasTech(g, "formazione") &&
      !m.techGate(g, "formazione")
    ) {
      apply(m.buyTech(g, "formazione"));
      put("classroom", 0, 5, ["docente", "lavagna-aula"]);
      if (!options.earlyLounge) apply(buyCalibrationLounge(g, "sofa"));
    }
    if (id === "fabbrica") {
      if (g.stats.batches >= 10 && !m.hasTech(g, "scoperta")) {
        apply(m.buyTech(g, "utilities"));
        const power = put("power", 1, 5, ["trasformatore"]);
        apply(m.upgradeGear(g, power, 0));
        apply(m.buyTech(g, "scoperta"));
        const lab = put("discovery", 7, 2, ["banco"]);
        apply(m.assign(g, g.staff.find((s) => s.role === "scientist").id, lab));
      }
      // Keep a reserve for the first industrial order instead of buying every upgrade.
      for (const t of ["gmp", "reattore50", "classeC"]) {
        if (m.hasTech(g, t)) continue;
        if (m.techGate(g, t)) break;
        apply(m.buyTech(g, t));
      }
      const canExpand =
        !firstReady &&
        m.hasTech(g, "utilities") &&
        m.hasTech(g, "classeC") &&
        g.candidates.some((s) => s.role === "operator");
      // Preserve the same reserve after expansion with or without the new plot.
      const threshold =
        1_680_000 - (canExpand && options.compact ? m.parcelPurchaseQuote(g, "produzione").cost : 0);
      if (canExpand && options.financePlant) apply(options.financePlant(g, threshold));
      if (canExpand && g.cash > threshold) {
        if (!options.compact) {
          apply(m.buyParcel(g, "produzione"));
          for (let r = 6; r <= 9; r++)
            if (!g.tiles[r][3].corridor) apply(m.placeCorridor(g, 3, r));
        }
        put("gown", 4, 5, ["armadietti"]);
        const plant = put("plant", options.compact ? 0 : 4, options.compact ? 7 : 8, [
          "reattore-gmp",
          "filtro",
        ]);
        const op = g.candidates.find((s) => s.role === "operator");
        apply(m.hire(g, op.id));
        apply(m.assign(g, op.id, plant));
        firstReady = g.week;
      }
      for (const r of g.rooms) {
        if (!["pilot", "plant", "qc"].includes(r.type)) continue;
        if (firstReady && g.cash > 1_000_000 && !m.canUpgradeGear(g, r.id, 0)) {
          if (options.keepReserve && m.upgradeReserve(g, r.slots[0].item).short) continue;
          apply(m.upgradeGear(g, r.id, 0));
        }
      }
    }
    if (
      id === "crescita" &&
      !g.jobs.length &&
      m.hasTech(g, "formazione") &&
      enrolled < 2 &&
      !g.staff.some((s) => s.course)
    ) {
      const room = g.rooms.find((r) => r.type === "classroom");
      const student = g.staff.find(
        (s) => s.role === ["operator", "qa"][enrolled],
      );
      enrolled++;
      apply(m.startCourse(g, room.id, student.id));
    }
    if (firstReady) {
      // WORLD.1c diagnostic only. Both routes use the same orders until star two.
      const smallerFirst = options.smallerFirst && g.scenario.stars === 2;
      const bySize = (a, b) => smallerFirst ? a.batches - b.batches : b.batches - a.batches;
      for (const o of [...g.offers].sort(bySize)) {
        if (g.jobs.length >= 2) break;
        if (!m.deskLines(g, o.tier).some((l) => l.ready)) continue;
        apply(m.acceptOffer(g, o.id));
      }
    } else if (!g.jobs.length) {
      const suggested = options.considerRush ? factoryOpportunity(g)?.offer.id : undefined;
      const best = g.offers
        .filter((o) => o.tier === "pilota" && (m.contractKind(o) !== "rush" || o.id === suggested))
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter(({ f }) => f.feasible && !f.deadlineRisk)
        .sort(
          (a, b) =>
            Number(!!b.o.intro) - Number(!!a.o.intro) ||
            (b.f.margin ?? -100) - (a.f.margin ?? -100) ||
            a.o.id.localeCompare(b.o.id),
        )[0];
      if (best) apply(m.acceptOffer(g, best.o.id));
    }

    assert.ok(canAdvance(g));
    const previous = g;
    g = stepCampus(g, save.getCareer());
    assert.equal(g.week, previous.week + 1);
    assert.ok(!g.distress?.bankrupt);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
    const run = g.scenario;
    assert.equal(run.week, g.week);
    const report = g.productionReport,
      ledger = g.lastWeekSummary;
    const net = operationalRevenue(ledger) - ledger.expenses.total;
    recent.push({
      net,
      lines: report.deliveries.map((l) => l.roomId),
      waiting: report.waitingQC,
    });
    assert.deepEqual(run.recent, recent.slice(-4));
    if (id === "crescita" && run.visits > 0 && !previous.scenario.visits) {
      // Replay just this week with the same team, orders and room, without the sofa.
      const room = previous.rooms.find((r) => r.type === "lounge");
      const empty = m.removeGear(previous, room.id, 0);
      assert.notEqual(typeof empty, "string");
      assert.equal(m.loungeSeats(empty).length, 0);
      const missed = stepCampus(empty, save.getCareer());
      assert.equal(missed.week, g.week);
      assert.equal(missed.scenario.visits, 0);
      assert.equal(missed.scenario.stars, 0);
      assert.equal(missed.scenario.deliveries, run.deliveries);
      assert.ok(run.deliveries >= 3);
    }
    for (const visit of Object.values(report.staffLoungeVisits ?? {})) {
      assert.ok(visit.rest > 0 && visit.recovery > 0);
      assert.ok(m.loungeSeats(g).some((s) => s.roomId === visit.roomId));
      lounge.push(g.week);
    }
    assert.equal(run.visits, lounge.length);
    assert.ok(run.stars >= previous.scenario.stars);
    if (run.stars === previous.scenario.stars) continue;
    const steps = Array.from(
      { length: run.stars - previous.scenario.stars },
      (_, i) => previous.scenario.stars + 1 + i,
    );
    for (const n of steps) {
      assert.ok(scenarioObjectives(run, g)[n - 1].every((goal) => goal.met));
      awards.push(g.week);
    }
    const result = save.saveCampaignSlot(slot, g);
    assert.ok(result.saved);
    assert.deepEqual(
      result.rewards.map((r) => r.id),
      replay ? [] : steps.map((n) => id + ".star-" + n),
    );
    assert.equal(save.getCareer()[id], replay ? 3 : run.stars);
    const reloaded = save.activateSlot(slot);
    assert.deepEqual(reloaded.scenario, run);
    assert.equal(reloaded.cash, g.cash);
    g = reloaded;
    assert.deepEqual(save.saveCampaignSlot(slot, g), {
      saved: true,
      rewards: [],
    });
  }
  assert.equal(g.scenario.stars, target, id + " · " + JSON.stringify(awards));
  if (!replay) {
    const last = recent.slice(-4);
    if (id === "officina") {
      assert.ok(last[0].net + last[1].net > 0);
      assert.ok(last[2].net + last[3].net > 0);
    } else if (id === "crescita") {
      assert.ok(lounge.length >= 3 && lounge[0] <= awards[0]);
      assert.equal(g.scenario.courses, 2);
    } else {
      const lines = last.flatMap((w) => w.lines);
      assert.equal(new Set(lines).size, 2);
      assert.ok(lines.length >= 5 && last.every((w) => w.waiting <= 1));
    }
  }
  return { awards, firstReady, lounge };
}
