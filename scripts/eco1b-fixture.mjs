// node scripts/eco1b-fixture.mjs /tmp/starts [offset] [stride]
// Play each career in order using UX8.5's actions and real saves. The first
// action replaces the unseeded benchmark with the same market as ECO.1a.
// The snapshots include the reward for star two before the next decision.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";
const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { startCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

const markets = Array.from({ length: 20 }, (_, i) => 42 + i * 37);
export const careers = markets.flatMap((seed) =>
  ["standard", "sfida"].flatMap((difficulty) =>
    ["sintesi", "biologici"].map((focus) => ({ seed, focus, difficulty })),
  ),
);
export function key({ seed, focus, difficulty }) {
  return [seed, focus, difficulty].join("-");
}
export function starts({ seed, focus, difficulty }) {
  const restore = installStorage();
  const result = {};
  const cutoff = Symbol("two stars");
  try {
    for (const [i, id] of ["officina", "crescita", "fabbrica"].entries()) {
      const slot = "slot-" + (i + 1);
      const stars = [];
      function watch(g) {
        if (g.week === 1) {
          const fresh = startCampus(
            m.newGame(g.name, focus, 2, difficulty, seed),
            id,
            save.getCareer(),
          );
          const { game, errors } = setupPilot(fresh);
          assert.deepEqual(errors, []);
          Object.assign(g, game);
          // These saved ECO.1b and ECO.1c careers predate the M5b.2c rotation.
          delete g.candidateRotation;
          assert.equal(g.marketSeed, seed);
          assert.ok(save.saveCampaignSlot(slot, g).saved);
          return;
        }
        if (g.scenario.stars <= stars.length) return;
        const earned = save.loadSlot(slot);
        while (stars.length < earned.scenario.stars) stars.push(earned.week);
        if (id === "officina" || stars.length < 2 || result[id]) return;
        // A strong turn can earn both remaining stars at once. Retain that
        // outcome and exclude it from time-to-star comparisons downstream.
        result[id] = save.exportSlotJson(slot);
        if (id === "fabbrica") throw cutoff;
      }
      try {
        play(id, slot, focus, seed, false, watch, { difficulty, maxTurns: 220 });
        if (!result[id]) watch(save.loadSlot(slot));
      } catch (e) {
        if (e !== cutoff) throw e;
      }
    }
    assert.ok(result.crescita && result.fabbrica);
    return result;
  } finally {
    restore();
  }
}
if (fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? "")) {
  const [out, offset = "0", stride = "1", only] = process.argv.slice(2);
  mkdirSync(out, { recursive: true });
  for (let i = Number(offset); i < careers.length; i += Number(stride)) {
    if (only && !only.split(",").map(Number).includes(i)) continue;
    const c = careers[i];
    const t = performance.now();
    try {
      const pair = withoutFloating(() => starts(c));
      for (const [id, raw] of Object.entries(pair))
        writeFileSync(join(out, key(c) + "-" + id + ".json"), raw);
      console.log(
        i,
        key(c),
        JSON.parse(pair.crescita).week,
        JSON.parse(pair.fabbrica).week,
        Math.round(performance.now() - t),
      );
    } catch (e) {
      console.error(i, key(c), e);
      process.exitCode = 1;
    }
  }
}
