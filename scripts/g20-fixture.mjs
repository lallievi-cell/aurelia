import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { maintenanceCampus, networkCampus } from "./aurelia-network-fixture.mjs";

const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const room = (game, type) => game.rooms.find(r => r.type === type);
function command(next) {
  if (typeof next === "string") throw Error(next);
  return next;
}

// Replay from each preceding save for animation checks. For comparisons between
// cameras, load game directly and pause at the same instant for every picture.
function snapshot(id, before, c, r) {
  return { id, before, game: model.tick(before), focus: { c, r } };
}

function opening() {
  const { game, errors } = setupPilot(model.newGame("Riviera", "sintesi", 2));
  assert.deepEqual(errors, []);
  game.guideHidden = true;
  const ready = model.tick(model.tick(game));
  const order = command(model.acceptOffer(ready, ready.offers.find(o => o.intro).id));
  return snapshot("start", order, 4.65, 1.15);
}

// Use both real M5b.1 policies. The shared fixture seeds cash, science and
// twelve deliveries. Only fault age and wear are set by maintenanceCampus.
// The shared reserve comes under pressure after both lines are repaired.
function network() {
  const fixture = networkCampus();
  const { center, shop, bank, qc } = fixture;
  let game = maintenanceCampus(fixture);
  game = command(model.removeGear(game, bank, 0));
  game = command(model.toggleNetwork(game, center));
  game = command(model.buyRoomDecor(game, center, "planimetria-elettrica"));
  game = command(model.buyRoomDecor(game, shop, "portachiavi-interventi"));
  for (const [role, destination] of [["qa", qc], ["commercial", room(game, "hq").id]]) {
    const { id } = game.candidates.find(p => p.role === role);
    game = command(model.hire(game, id));
    game = command(model.assign(game, id, destination));
  }
  return snapshot("mid", game, 5.85, 2.6);
}

// A dense stress scene on the same two parcels. The additional candidates
// are seeded from the current roster. Hiring, room limits, costs, equipment
// placement and routes still use the same commands as the player.
function crowded() {
  const { game, bank, center, shop, plant } = networkCampus();
  let g = game;
  g.name = "Riviera Festival";
  g.cash = 6_000_000;
  g.science = 150;
  for (const key of ["formazione", "benessere", "tutoraggio", "socialita", "selezione", "scoperta", "pause"])
    g = command(model.buyTech(g, key));
  for (let i = 0; i < 2; i++) g = command(model.upgradeRoom(g, room(g, "hq").id));
  g = command(model.upgradeGear(g, bank, 0));
  g = command(model.installGear(g, plant, 0, "reattore-gmp"));
  g = command(model.installGear(g, room(g, "warehouse").id, 0, "scaffale", "api"));
  g = command(model.toggleNetwork(g, center));
  g = command(model.toggleCoordination(g, shop));
  for (let r = 9; r <= 11; r++) g = command(model.placeCorridor(g, 3, r));
  for (let c = 4; c <= 8; c++) g = command(model.placeCorridor(g, c, 11));
  for (let r = 10; r >= 1; r--) g = command(model.placeCorridor(g, 8, r));
  for (const [type, c, r, ...items] of [
    ["hr", 9, 0, "colloqui", "candidature"],
    ["discovery", 9, 2, "banco"],
    ["lounge", 9, 4, "divano", "angolo-lettura"],
    ["arcade", 9, 6, "cabinato", "tavolo-gioco"],
    ["canteen", 9, 10, "bancone-mensa", "tavolo-mensa"],
    ["cafe", 4, 6, "espresso", "banco-rapido"],
    ["gown", 1, 10, "armadietti"],
  ]) {
    g = command(model.placeRoom(g, type, c, r));
    const { id } = room(g, type);
    for (const [slot, item] of items.entries()) g = command(model.installGear(g, id, slot, item));
  }
  const pool = [...g.staff, ...g.candidates];
  g = command(model.assign(g, g.staff.find(p => p.role === "scientist").id, room(g, "discovery").id));
  for (const [name, type, role] of [
    ["Ada", "cafe"], ["Pietro", "pilot"], ["Emilia", "qc"], ["Leo", "plant"],
    ["Nina", "hr"], ["Giorgio", "hq"], ["Elio", null, "operator"], ["Eva", null, "qa"],
    ["Andrea", null, "scientist"], ["Gioia", null, "commercial"],
  ]) {
    const source = pool.find(p => p.role === (role ?? model.roomDef(type).role));
    const id = "g20-" + name;
    g.candidates.push({ ...source, name, id, roomId: null });
    g = command(model.hire(g, id));
    if (type) g = command(model.assign(g, id, room(g, type).id));
  }
  for (const [type, id] of [
    ["energycenter", "planimetria-elettrica"], ["workshop", "portachiavi-interventi"],
    ["arcade", "neon-dadi"], ["cafe", "mensola-tazze"], ["hr", "bacheca-posizioni"],
  ]) g = command(model.buyRoomDecor(g, room(g, type).id, id));
  g = model.tick(g);
  return snapshot("busy", g, 3.8, 5.25);
}

export function references() {
  return [opening(), network(), crowded()];
}
