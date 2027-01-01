// Real pre-award exports from WORLD.1b (#355, 0232f8e). Replay the critical
// turn with today's engine even when the new customer rules change early offers.
// Regenerate with `node scripts/fixtures/ux86/regenerate.mjs`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const save = load("src/tycoon/save.ts");
const slot = "slot-1";
export const FAULT = 126,
  FAULT_AND_RADIO = 342,
  DECISION = 7;
const expected = new Map([
  [FAULT, { previousWeek: 51, cash: 2203942, rngState: 1142971607 }],
  [FAULT_AND_RADIO, { previousWeek: 54, cash: 2598396, rngState: 3835254717 }],
  [DECISION, { previousWeek: 56, cash: 1845237, rngState: 3679161571 }],
]);

export function collision(seed = FAULT) {
  const baseline = expected.get(seed);
  assert.ok(baseline, "Unrecognized collision seed " + seed);
  // Keep the from-scratch campaign checks, including all three awards, in
  // independent storage. The new route need not finish on the historic week.
  const restoreRun = installStorage();
  try {
    withoutFloating(() => play("officina", slot, "sintesi", seed));
  } finally {
    restoreRun();
  }

  const restore = installStorage();
  try {
    return withoutFloating(() => {
      const file = new URL(`./fixtures/ux86/${seed}.json.gz.b64`, import.meta.url);
      const raw = gunzipSync(Buffer.from(readFileSync(file, "utf8"), "base64")).toString("utf8");
      const game = save.importSlotJson(slot, raw);
      assert.equal(typeof game, "object", String(game));
      assert.equal(game.week, baseline.previousWeek);
      assert.deepEqual(save.saveCampaignSlot(slot, game), { saved: true, rewards: [] });
      const snapshot = {
        game: save.activateSlot(slot),
        career: save.getCareer(),
        index: localStorage.getItem(save.SLOTS_STORAGE_KEY),
        mirror: localStorage.getItem(save.LEGACY_SAVE_KEY),
        slot,
      };
      assert.deepEqual(snapshot.career, { officina: 2 });
      const uninterrupted = stepCampus(game, snapshot.career);
      const after = stepCampus(snapshot.game, snapshot.career);
      assert.deepEqual(after, uninterrupted);
      assert.equal(after.cash, baseline.cash);
      assert.equal(after.rngState, baseline.rngState);
      assert.ok(save.saveCampaignSlot(slot, after).saved);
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
