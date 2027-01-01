import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
export const fresh = () => m.newGame("Mimosa", "sintesi", 2);

function checked(result) {
  if (typeof result === "string") throw new Error(result);
  return result;
}

export function twoLines() {
  let { game } = setupPilot(fresh());
  // Only fast-forward funding and unlocks. Build through the actual placement rules.
  game.cash = 2_000_000;
  game.tech.push("utilities", "classeC", "gmp");
  game.owned.push("produzione");
  for (let r = 6; r <= 14; r++) {
    if (!game.tiles[r][3].corridor) game = checked(m.placeCorridor(game, 3, r));
  }
  function equip(type, c, r, gear) {
    game = checked(m.placeRoom(game, type, c, r));
    const room = game.rooms.at(-1);
    assert.equal(room.type, type);
    game = checked(m.installGear(game, room.id, 0, gear));
    return room.id;
  }
  const plant = equip("plant", 4, 8, "reattore-gmp");
  equip("power", 1, 5, "trasformatore");
  equip("gown", 4, 5, "armadietti");
  const operator = game.candidates.find((c) => c.role === "operator");
  game = checked(m.hire(game, operator.id));
  game = checked(m.assign(game, operator.id, plant));
  game = m.tick(game);
  for (let n = 0; n < 2; n++) game = checked(m.acceptOffer(game, game.offers[0].id));
  const pilot = game.rooms.find((r) => r.type === "pilot");
  game = checked(m.pinJob(game, game.jobs[0].id, pilot.id));
  assert.deepEqual(
    game.jobs.map((j) => [j.client, j.api]),
    [
      ["Quill", 1],
      ["Lumen", 1],
    ],
  );
  return { ...game, api: 1, autoBuy: false, guideHidden: true };
}

export function oneOrder() {
  const { game } = setupPilot(fresh());
  const signed = checked(m.acceptOffer(game, game.offers.find((o) => o.intro).id));
  return { ...signed, cash: 7800, api: 0, autoBuy: false, guideHidden: true };
}
