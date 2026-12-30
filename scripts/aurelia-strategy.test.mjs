import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const session = load("src/tycoon/engine/session.ts");
const simulation = load("src/tycoon/engine/simulator.ts");
const strategy = load("src/tycoon/engine/strategyCalibration.ts");
const { seedFromString } = load("src/tycoon/engine/foundation.ts");

test("M5.4 stops with a diagnostic when the player cannot advance", (t) => {
  t.mock.method(session, "canAdvance", () => false);
  const tick = t.mock.method(model, "tick", () => assert.fail("advanced during a pause"));
  const trial = strategy.strategyTrial("cdmo_volume", 42);
  assert.equal(tick.mock.callCount(), 0);
  assert.deepEqual(trial.samples, []);
  assert.match(trial.errors[0], /Week 1: cannot advance/);
});

for (const seed of strategy.STRATEGY_SEEDS) {
  test(`M5.4 seed ${seed}: equal initial RNG and playable weeks`, (t) => {
    const setup = simulation.setupPilot;
    const advance = model.tick;
    const rows = [];
    let steps = 0;
    t.mock.method(simulation, "setupPilot", (game) => {
      assert.equal(game.rngState, seedFromString(String(seed)));
      return setup(game);
    });
    t.mock.method(model, "tick", (game) => {
      assert.ok(session.canAdvance(game), `week ${game.week} must be playable`);
      steps++;
      return advance(game);
    });
    for (const profile of strategy.STRATEGY_PROFILES) {
      steps = 0;
      const trial = strategy.strategyTrial(profile, seed);
      assert.deepEqual(trial.errors, [], profile);
      assert.equal(steps, 260, profile);
      assert.deepEqual(trial.samples.map((sample) => sample.week), strategy.STRATEGY_HORIZONS);
      for (const row of trial.samples) {
        assert.equal(row.reconciliationErrors, 0, profile);
        assert.equal(row.bankrupt, false, profile);
        assert.ok(Number.isSafeInteger(row.cash), profile);
      }
      const final = trial.samples.at(-1);
      if (profile === "rd_products") assert.ok(final.licensesCompleted >= 1, "the licensing route must be exercised");
      rows.push({profile, ...final});
    }
    t.diagnostic(JSON.stringify(rows));
  });
}
