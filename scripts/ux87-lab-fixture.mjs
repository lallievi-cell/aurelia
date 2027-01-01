import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
import { begin } from "./ux85-fixture.mjs";

const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
export const step = (g) => stepCampus(g, {});

export function valid(g) {
  if (typeof g === "string") throw new Error(g);
  return g;
}

// Play to the first sale, pay for both plots and build the entire route.
export function acrossCampus() {
  let g = setupPilot(begin("officina", "sintesi", 42)).game;
  g = valid(m.acceptOffer(g, g.offers[0].id));
  while (g.week < 8 && !g.stats.batches) g = step(g);
  assert.equal(g.week, 4);
  g = valid(m.buyTech(g, "scoperta"));
  g = valid(m.buyParcel(g, "logistica"));
  g = valid(m.buyParcel(g, "scienza"));
  g = valid(m.placeRoom(g, "discovery", 28, 7));
  const room = g.rooms.at(-1),
    person = g.staff.find((s) => s.role === "scientist");
  for (const tile of m.connectionPlan(g, room)) g = valid(m.placeCorridor(g, tile.c, tile.r));
  g = valid(m.installGear(g, room.id, 0, "banco"));
  return { game: valid(m.assign(g, person.id, room.id)), id: person.id };
}
