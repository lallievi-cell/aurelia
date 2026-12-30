import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const ok = (game) => {
  if (typeof game === "string") throw new Error(game);
  return game;
};

// A funded campus with twelve deliveries. All rooms, gear, technologies, new hires,
// assignments, priorities and battery charge then come from the public commands.
export function networkCampus() {
  let game = model.newGame("Officine Riviera", "sintesi", 2);
  game.stats.batches = 12;
  game.cash = 5_000_000;
  game.science = 200;
  game.guideHidden = true;
  const place = (type, c, r, ...items) => {
    game = ok(model.placeRoom(game, type, c, r));
    const room = game.rooms.at(-1);
    assert.ok(model.roomOnline(game, room), type);
    for (const [index, item] of items.entries())
      game = ok(model.installGear(game, room.id, index, item));
    return room.id;
  };
  const buy = (...keys) => {
    for (const key of keys) game = ok(model.buyTech(game, key));
  };
  assert.ok(model.roomBuildGate(game, "energycenter"));
  assert.equal(typeof model.buyTech(game, "rete-campus"), "string");
  assert.equal(typeof model.buyTech(game, "interventi-coordinati"), "string");
  for (let r = 6; r <= 8; r++) game = ok(model.placeCorridor(game, 3, r));
  place("warehouse", 4, 0);
  const qc = place("qc", 1, 7, "bilancia");
  buy("gmp", "reattore50", "analitica", "classeC", "utilities", "monitoraggio", "manutenzione");
  game = ok(model.buyParcel(game, "produzione"));
  const shop = place("workshop", 0, 3, "banco-riparazioni", "carrello-diagnostico");
  const pilot = place("pilot", 4, 4, "reattore", "cappa");
  const plant = place("plant", 4, 8);
  const bank = place("power", 1, 5, "trasformatore", "quadro-consumi");
  assert.ok(model.canInstall(game, shop, 2, "terminale-manutenzioni"));
  assert.equal(typeof model.toggleCoordination(game, shop), "string");
  assert.equal(typeof model.buyTech(game, "rete-campus"), "string");
  assert.equal(typeof model.buyTech(game, "interventi-coordinati"), "string");
  buy("riserva", "acquisti", "movimentazione");
  game = ok(model.installGear(game, bank, 2, "accumulatore"));
  const legacy = game;
  buy("rete-campus", "interventi-coordinati");
  const center = place("energycenter", 5, 2, "console-rete", "ripartitore");
  game = ok(model.installGear(game, shop, 2, "terminale-manutenzioni"));
  game = ok(model.installGear(game, qc, 1, "hplc"));
  game = ok(model.upgradeGear(game, pilot, 0));
  const mechanic = game.staff.find((s) => s.role === "operator").id;
  const technician = game.candidates.find((s) => s.role === "operator").id;
  game = ok(model.hire(game, technician));
  game = ok(model.assign(game, mechanic, shop));
  game = ok(model.assign(game, technician, center));
  game = ok(model.prioritizeRoom(game, pilot));
  game = ok(model.prioritizeRoom(game, center));
  game = ok(model.setReserveTarget(game, shop));
  for (let turn = 0; turn < 4; turn++) {
    assert.ok(canAdvance(game));
    game = model.tick(game);
  }
  assert.ok(canAdvance(game));
  assert.equal(model.reserveStatus(game).charge, 12);
  return { legacy, game, bank, center, shop, pilot, plant, qc, mechanic, technician };
}

// Only the two breakdowns are staged. Travel, dispatch, parts, recovery and
// scheduling are left to the simulation.
export function maintenanceCampus(fixture) {
  const { shop, pilot, plant } = fixture;
  const game = ok(model.installGear(fixture.game, plant, 0, "reattore-gmp"));
  for (const line of game.rooms.filter((r) => [pilot, plant].includes(r.id))) {
    line.fault = 3;
    line.wear = 24;
  }
  return ok(model.toggleCoordination(game, shop));
}
