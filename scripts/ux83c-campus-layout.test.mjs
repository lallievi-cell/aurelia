import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { roomComfort } = load("src/tycoon/engine/roomComfort.ts");

// C04: roomResizeAvailable and roomResizeQuote distinguish flexible rooms from fixed/expandable ones
test("C04 roomResizeAvailable is true for pilot/qc in v2 and false for hq, warehouse, and pack", () => {
  let g = model.newGame("UX83c", "sintesi", 2);
  const hq = g.rooms.find((r) => r.type === "hq");
  assert.ok(hq);
  assert.equal(model.roomResizeAvailable(g, hq), false);

  let pilot = null;
  for (let r = 0; r < 14 && !pilot; r++) {
    for (let c = 0; c < 14 && !pilot; c++) {
      const placed = model.placeRoom(g, "pilot", c, r);
      if (typeof placed === "object") pilot = placed;
    }
  }
  assert.ok(pilot, "Expected a valid placement cell for pilot room");
  const pilotRoom = pilot.rooms.find((r) => r.type === "pilot");
  assert.ok(pilotRoom);
  assert.equal(model.roomResizeAvailable(pilot, pilotRoom), true);
  const quote = model.roomResizeQuote(pilot, pilotRoom.id, {
    c: pilotRoom.c,
    r: pilotRoom.r,
    w: pilotRoom.w + 1,
    h: pilotRoom.h,
  });
  assert.equal(typeof quote.cost, "number");
  assert.equal(typeof quote.upkeep, "number");
  assert.equal(typeof quote.stations, "number");
  assert.ok(quote.added > 0);

  const warehouse = model.roomDef("warehouse");
  assert.equal(warehouse.expand, "s");
  assert.ok(warehouse.anchorsExpanded > warehouse.anchors);
  assert.equal(model.roomResizeAvailable(g, { ...hq, type: "warehouse", id: "wh-test" }), false);
  assert.equal(model.roomResizeAvailable(g, { ...hq, type: "pack", id: "pk-test" }), false);
});

// C05: connectionPlan returns shortest path and previewCorridors handles full vs partial funds
test("C05 connectionPlan and previewCorridors report full path cost and partial funds", () => {
  let g = model.newGame("UX83c", "sintesi", 2);
  // Place an isolated QC room away from the corridor network
  let target = null;
  for (let r = 2; r < 14 && !target; r++) {
    for (let c = 2; c < 14 && !target; c++) {
      const placed = model.placeRoom(g, "qc", c, r);
      if (typeof placed === "object") {
        const room = placed.rooms.find((x) => x.type === "qc");
        if (room && !model.roomOnline(placed, room)) {
          const plan = model.connectionPlan(placed, room);
          if (plan && plan.length >= 2) {
            target = { game: placed, room, plan };
          }
        }
      }
    }
  }
  assert.ok(target, "Expected an isolated QC room with a multi-tile connection plan");

  const fullCost = target.plan.length * model.corridorCost;
  const rich = { ...target.game, cash: fullCost + 10_000 };
  const okPlan = model.previewCorridors(rich, target.plan);
  assert.equal(typeof okPlan, "object");
  assert.equal(okPlan.cost, fullCost);

  const partial = { ...target.game, cash: model.corridorCost };
  const blockedPlan = model.previewCorridors(partial, target.plan);
  assert.equal(typeof blockedPlan, "string");
  assert.ok(Math.floor(partial.cash / model.corridorCost) === 1);
});

// C07: roomAllowedOnLand enforces v1 parcel specialisation while v2 frees owned lots
test("C07 roomAllowedOnLand distinguishes v2 freedom from v1 lot restrictions", () => {
  const g2 = model.newGame("UX83c", "sintesi", 2);
  const g1 = { ...g2, layoutVersion: 1 };
  const sterile = model.roomDef("sterile");
  const qc = model.roomDef("qc");
  assert.equal(model.roomAllowedOnLand(g2, sterile, "fondazione"), true);
  assert.equal(model.roomAllowedOnLand(g1, sterile, "fondazione"), false);
  assert.equal(model.roomAllowedOnLand(g1, sterile, "produzione"), true);
  assert.equal(model.roomAllowedOnLand(g1, qc, "fondazione"), true);
});

// C08: roomComfort applies 100%, 35%, 10%, 0% category decay and ignores weight === 0 items
test("C08 roomComfort applies 1 / 0.35 / 0.1 / 0 category decay and zero weight for aesthetic items", () => {
  const w = 2.2; // pianta-ulivo (flora, office)
  const one = roomComfort({ type: "hq", decor: ["pianta-ulivo"] });
  const two = roomComfort({ type: "hq", decor: ["pianta-ulivo", "pianta-ulivo"] });
  const three = roomComfort({ type: "hq", decor: ["pianta-ulivo", "pianta-ulivo", "pianta-ulivo"] });
  const four = roomComfort({ type: "hq", decor: ["pianta-ulivo", "pianta-ulivo", "pianta-ulivo", "pianta-ulivo"] });
  const withZeroWeight = roomComfort({ type: "hq", decor: ["pianta-ulivo", "ficus"] });

  assert.ok(Math.abs(one.weighted - w * 1) < 1e-9);
  assert.ok(Math.abs(two.weighted - w * (1 + 0.35)) < 1e-9);
  assert.ok(Math.abs(three.weighted - w * (1 + 0.35 + 0.1)) < 1e-9);
  assert.equal(four.weighted, three.weighted);
  assert.equal(withZeroWeight.weighted, one.weighted);
  assert.equal(withZeroWeight.bonus, one.bonus);
});
