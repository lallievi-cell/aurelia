import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { resolve, begin, installStorage, play } from "./ux85-fixture.mjs";
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");
const { campaignTip } = load("src/tycoon/engine/campaignAdvice.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { loungeSeats, hasTech, gameDifficulty } = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const campuses = ["officina", "crescita", "fabbrica"];
const seeds = [13, 42, 79, 112, 197, 8, 222, 35, 6, 120];
const quick = process.argv.includes("--quick");

function verifyTransfer(slot) {
  const raw = save.exportSlotJson(slot);
  assert.ok(raw);
  const primary = save.loadSlot(slot),
    records = save.getCareer();
  const expected = stepCampus(resolve(primary), records);
  const restore = installStorage();
  try {
    const dst = "slot-4";
    const preview = save.previewSlotJson(dst, raw);
    assert.notEqual(typeof preview, "string");
    assert.deepEqual(save.getCareer(), {});
    assert.equal(save.loadSlot(dst), null);
    const copy = save.importSlotJson(dst, raw, preview.token);
    assert.notEqual(typeof copy, "string");
    assert.deepEqual(save.getCareer(), records);
    for (const key of ["cash", "science", "difficulty", "rngState", "scenario", "stats"])
      assert.deepEqual(copy[key], primary[key], key);
    assert.deepEqual(save.saveCampaignSlot(dst, copy), { saved: true, rewards: [] });
    const resumed = stepCampus(resolve(save.activateSlot(dst)), save.getCareer());
    assert.equal(resumed.week, primary.week + 1);
    assert.equal(resumed.lastWeekSummary.cashFlow.reconciliation, 0);
    for (const key of ["cash", "science", "rngState", "scenario", "stats", "productionReport"])
      assert.deepEqual(resumed[key], expected[key], key);
  } finally {
    restore();
  }
}

function run(seed, focus, difficulty, compact) {
  const restore = installStorage();
  const result = { seed, focus, difficulty, compact };
  try {
    for (const [i, id] of campuses.entries()) {
      const slot = "slot-" + (i + 1);
      const entry = (result[id] = { min: Infinity, tips: [] });
      const metrics = play(
        id,
        slot,
        focus,
        seed,
        false,
        (g) => {
          if (g.stats.batches) entry.first ??= g.week;
          // Observe at start of week, so purchases happened in the previous one.
          if (loungeSeats(g).length) entry.sofa ??= g.week - 1;
          if (hasTech(g, "classeC")) entry.classe ??= g.week - 1;
          entry.min = Math.min(entry.min, g.cash);
          const tip = campaignTip(g, scenarioObjectives(g.scenario, g)[g.scenario.stars], false);
          assert.ok(tip.text.trim());
          if (!entry.tips.some((x) => x[1] === tip.text)) entry.tips.push([g.week, tip.text]);
        },
        { difficulty, maxTurns: 220, earlyLounge: compact, compact },
      );
      Object.assign(entry, metrics);
      const game = save.loadSlot(slot);
      assert.equal(gameDifficulty(game), difficulty);
      entry.min = Math.min(entry.min, game.cash);
      verifyTransfer(slot);
    }
    assert.deepEqual(save.getCareer(), { officina: 3, crescita: 3, fabbrica: 3 });
    const records = save.getCareer(),
      free = begin("sandbox", focus, seed);
    const next = stepCampus(free, records);
    assert.deepEqual(next.scenario, free.scenario);
    assert.deepEqual(save.saveCampaignSlot("slot-4", next), { saved: true, rewards: [] });
    assert.deepEqual(save.getCareer(), records);
    assert.equal(save.activateSlot("slot-4").scenario.id, "sandbox");
  } catch (e) {
    result.failure = e.message;
    console.error(seed, focus, difficulty, compact, e);
    process.exitCode = 1;
  } finally {
    restore();
  }
  console.log(JSON.stringify(result));
}

withoutFloating(() => {
  for (const seed of quick ? [42] : seeds)
    for (const compact of seeds.indexOf(seed) < 5 ? [false, true] : [false])
      for (const focus of quick ? ["sintesi"] : ["sintesi", "biologici"])
        for (const difficulty of ["standard", "sfida"]) run(seed, focus, difficulty, compact);
});
