// Reach the turn with real orders, wear and scenario progression.
// The only predetermined input is the benchmark seed, as in UX8.5.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const save = load("src/tycoon/save.ts");
const slot = "slot-1";
// UX8.8 changes which decisions are offered on this route. Keep the same
// collisions, including the second lot still pending when the line breaks.
export const FAULT = 126,
  FAULT_AND_RADIO = 342,
  DECISION = 7;
const previousWeek = { [DECISION]: 56, [FAULT]: 51, [FAULT_AND_RADIO]: 54 };

export function collision(seed = FAULT) {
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
