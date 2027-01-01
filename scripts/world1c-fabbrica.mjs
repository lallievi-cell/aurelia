// Reproduce the long gap between stars two and three before changing the
// relationship system. Measure the wait, without enshrining it as a target.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const { scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");
const seed = Number(process.argv[2] ?? 6);
assert.ok(Number.isSafeInteger(seed) && seed >= 0);
const restore = installStorage();
const missing = {},
  alone = {};
let minCash = null,
  turns = 0;
const options = { difficulty: "sfida", maxTurns: 220, earlyLounge: false, compact: false };
if (process.argv.includes("--piccoli")) options.smallerFirst = true;
function inspect(g) {
  if (g.scenario.stars !== 2) return;
  const unmet = scenarioObjectives(g.scenario, g)[2].filter((q) => !q.met);
  turns++;
  minCash = Math.min(minCash ?? g.cash, g.cash);
  for (const { id } of unmet) {
    missing[id] = (missing[id] ?? 0) + 1;
    if (unmet.length === 1) alone[id] = (alone[id] ?? 0) + 1;
  }
}
try {
  withoutFloating(() => {
    play("officina", "slot-1", "sintesi", seed, false, undefined, options);
    play("crescita", "slot-2", "sintesi", seed, false, undefined, options);
    const { firstReady, awards } = play(
      "fabbrica",
      "slot-3",
      "sintesi",
      seed,
      false,
      inspect,
      options,
    );
    assert.equal(awards.length, 3);
    console.log(
      JSON.stringify(
        { seed, options, firstReady, awards, turns, missing, alone, minCash },
        null,
        2,
      ),
    );
  });
} finally {
  restore();
}
