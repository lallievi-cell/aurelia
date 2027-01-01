// Reach the turn with real orders, wear and scenario progression.
// The only predetermined input is the benchmark seed, as in UX8.5.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const save = load("src/tycoon/save.ts");
const slot = "slot-1";
const previousWeek = { 79: 43, 112: 47, 197: 49 };

// 112 = delivery + star + breakdown. 197 adds Radio. 79 replaces the
// breakdown with a mandatory decision. All three are actual playthroughs.
export function collision(seed = 112) {
  const restore = installStorage();
  try {
    return withoutFloating(() => {
      let snapshot;
      play("officina", slot, "sintesi", seed, false, (g) => {
        if (g.week !== previousWeek[seed]) return;
        assert.deepEqual(save.saveCampaignSlot(slot, g), { saved: true, rewards: [] });
        snapshot = {
          game: save.activateSlot(slot),
          career: save.getCareer(),
          index: localStorage.getItem(save.SLOTS_STORAGE_KEY),
          mirror: localStorage.getItem(save.LEGACY_SAVE_KEY),
          slot,
        };
      });
      assert.ok(snapshot, "Unrecognized or unreachable collision seed " + seed);
      const after = stepCampus(snapshot.game, snapshot.career);
      const recorded = save.activateSlot(slot);
      // Verify that reloading immediately before the award changes no outcome.
      assert.deepEqual(after.scenario, recorded.scenario);
      assert.equal(after.cash, recorded.cash);
      assert.equal(after.rngState, recorded.rngState);
      assert.deepEqual(after.productionReport.deliveries, recorded.productionReport.deliveries);
      return { ...snapshot, after };
    });
  } finally {
    restore();
  }
}
