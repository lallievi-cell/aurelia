// Market 227. Keep the desk untouched until both customers offer real work.
// Only public commands from a new game. No substituted terms or extra money.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { buyIntroUpgrade, setGuideHidden } = load("src/tycoon/engine/session.ts");

export function opening(seed, focus = "sintesi", difficulty = "standard") {
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", focus, 2, difficulty, seed));
  assert.deepEqual(errors, []);
  let g = game;
  for (let i = 0; i < 3; i++) g = operate(g, 1);
  assert.equal(g.stats.batches, 1);
  const improved = buyIntroUpgrade(g, "speed");
  assert.notEqual(typeof improved, "string");
  return setGuideHidden(improved, true);
}

export function scenario() {
  return withoutFloating(() => {
    let g = opening(227);
    while (g.week < 16) g = operate(g, 1);
    assert.equal(g.jobs.length, 0);
    const nara = g.offers.find((o) => o.clientId === "nara" && o.batches === 3);
    g = operate(m.acceptOffer(g, nara.id), 0);
    const lumen = g.offers.find((o) => o.clientId === "lumen" && o.clauses.rush);
    g = m.acceptOffer(g, lumen.id);
    assert.equal(g.week, 17);
    assert.deepEqual(
      g.jobs.map((j) => [j.clientId, j.batches, j.status, j.due]),
      [
        ["nara", 3, "active", 28],
        ["lumen", 1, "queued", 22],
      ],
    );
    return g;
  });
}

// Keep the first eligible pair at each size. Use no future draws, outcomes
// or model variants to pick a starting point. Both orders are already signed.
export function starts(market) {
  let g = opening(...market);
  const picked = new Map();
  for (; g.week <= 46; g = operate(g, 0)) {
    const [a] = g.jobs;
    const offers = g.offers.filter(
      (o) => o.expires >= g.week && o.tier === "pilota" && m.contractForecast(g, o).feasible,
    );
    if (!a) {
      const work = offers.sort((x, y) => y.batches - x.batches || y.pay - x.pay)[0];
      if (work) g = m.acceptOffer(g, work.id);
      continue;
    }
    if (
      a.status !== "active" ||
      a.intro ||
      a.batches - a.done < 2 ||
      a.clauses.rush ||
      !m.deskLines(g, a.tier).some((line) => line.id === a.roomId && line.operational)
    )
      continue;
    for (const o of offers) {
      if (o.clientId === a.clientId || !m.materialReadiness(g, o).ready) continue;
      const tag = o.clauses.rush ? "rush" : "ordinary";
      const rank = Number(a.batches - a.done >= 3) * 2 + Number(o.dueWeeks + g.week < a.due);
      if (picked.has(tag) && picked.get(tag).rank >= rank) continue;
      const pair = m.acceptOffer(g, o.id);
      assert.equal(pair.jobs.length, 2);
      picked.set(tag, { rank, pair });
    }
    if (picked.size === 2 && [...picked.values()].every((v) => v.rank >= 2)) break;
  }
  assert.equal(picked.size, 2, "Missing pair " + market);
  return ["ordinary", "rush"].map((tag) => picked.get(tag).pair);
}
