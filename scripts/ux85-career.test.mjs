import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { resolve, begin, installStorage, play } from "./ux85-fixture.mjs";
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const save = load("src/tycoon/save.ts");
const complete = { officina: 3, crescita: 3, fabbrica: 3 };

for (const seed of [42, 79])
  for (const focus of ["sintesi", "biologici"]) {
    test(`UX8.5 · ${focus} ${seed} · nove stelle, riapertura di ogni traguardo e ripetizione dopo la carriera`, (t) => {
      t.after(installStorage());
      withoutFloating(() => {
        assert.equal(begin("crescita", focus, seed), null);
        const first = play("officina", "slot-1", focus, seed);
        assert.equal(begin("fabbrica", focus, seed), null);
        const second = play("crescita", "slot-2", focus, seed);
        const third = play("fabbrica", "slot-3", focus, seed);
        assert.deepEqual(save.getCareer(), complete);
        t.diagnostic(
          JSON.stringify({
            officina: first.awards,
            crescita: second.awards,
            pause: second.lounge,
            impianto: third.firstReady,
            fabbrica: third.awards,
          }),
        );

        // The company and the scenario clock keep running after the final badge.
        const factory = save.activateSlot("slot-3");
        const continued = stepCampus(resolve(factory), save.getCareer());
        assert.equal(continued.scenario.week, factory.week + 1);
        assert.deepEqual(save.saveCampaignSlot("slot-3", continued), {
          saved: true,
          rewards: [],
        });
        const free = begin("sandbox", focus, seed);
        assert.deepEqual(scenarioObjectives(free.scenario, free), []);
        const later = stepCampus(free, save.getCareer());
        assert.equal(later.week, 2);
        assert.deepEqual(later.scenario, free.scenario);
        assert.deepEqual(save.saveCampaignSlot("slot-4", later), {
          saved: true,
          rewards: [],
        });
        assert.deepEqual(
          save.listSaveSlots().map((e) => e.summary.scenario),
          [
            { id: "officina", stars: 3 },
            { id: "crescita", stars: 3 },
            { id: "fabbrica", stars: 3 },
            { id: "sandbox", stars: 0 },
          ],
        );
        play("officina", "slot-1", focus, seed, true);
        assert.equal(save.activateSlot("slot-1").scenario.stars, 1);
        assert.equal(save.activateSlot("slot-4").scenario.id, "sandbox");
        assert.equal(save.activateSlot("slot-3").week, continued.week);
        assert.deepEqual(save.getCareer(), complete);
      });
    });
  }
