// Compare filing fees on two seeds, then the optional advice on ten.
// Keep the same map, objectives and capital buffer in every case.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const save = load("src/tycoon/save.ts");
function compare(seed, cheapestOnly, considerRush = false) {
  // Follow the in-game warning only on the advice route. --senza-riserva
  // replays the original investment policy (including the seed 42 insolvency).
  const keepReserve=considerRush && !process.argv.includes("--senza-riserva");
  const restore = installStorage();
  try {
    play("officina", "slot-1", "sintesi", seed);
    play("crescita", "slot-2", "sintesi", seed);
    const accepted = [];
    const metrics = play(
      "fabbrica",
      "slot-3",
      "sintesi",
      seed,
      false,
      (g) => {
        const row = g.log[0];
        if (
          row?.decision &&
          row.week === g.week &&
          ["Fondi europei per la ricerca", "Controllo sulle spese di ricerca"].includes(
            row.decision.title,
          )
        ) {
          accepted.push([g.week, row.decision.choice, row.decision.detail]);
        }
      },
      { cheapestOnly, considerRush, keepReserve, maxTurns: 220 },
    );
    const final = save.activateSlot("slot-3");
    assert.equal(final.scenario.stars, 3);
    assert.deepEqual(save.getCareer(), { officina: 3, crescita: 3, fabbrica: 3 });
    assert.equal(final.finance.loan, 0);
    return { seed, cheapestOnly, considerRush, keepReserve, accepted, ...metrics, cash: final.cash };
  } finally {
    restore();
  }
}
withoutFloating(() => {
  if (process.argv.includes("--urgenti")) {
    for (const seed of [42, 79, 13, 112, 197, 8, 222, 35, 6, 120])
      console.log(JSON.stringify(compare(seed, false, true)));
    return;
  }
  for (const seed of [42, 79]) {
    for (const cheapestOnly of [true, false])
      console.log(JSON.stringify(compare(seed, cheapestOnly)));
  }
});
