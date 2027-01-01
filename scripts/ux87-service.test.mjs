import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
function logistics() {
  let g = setupPilot(m.newGame("Aurora", "sintesi", 2)).game;
  g.cash = 3_000_000;
  g.tech.push("packaging", "lancio");
  g.owned.push("logistica");
  for (const [type, r, kit] of [
    ["shipping", 0, ["baia", "gdp"]],
    ["pack", 5, ["serial"]],
  ]) {
    g = m.placeRoom(g, type, 8, r);
    const room = g.rooms.at(-1);
    g = m.placeCorridors(g, m.connectionPlan(g, room));
    for (const [i, id] of kit.entries()) g = m.installGear(g, room.id, i, id);
    assert.ok(m.roomOnline(g, g.rooms.at(-1)));
  }
  g.pipeline.push({
    id: "x",
    code: "AR-100",
    indication: "Infezioni",
    stage: "approved",
    modality: "chimica",
    progress: 0,
    waiting: false,
    patented: true,
  });
  g = m.launchProduct(g, "x");
  g.products[0].stock = 90;
  return { g, operator: g.staff.find((s) => s.role === "operator").id, pack: g.rooms.at(-1).id };
}
const revenue = (g) => g.lastWeekSummary.revenue.commerce;

test("UX8.7 · serializzazione presente, poi presidiata, poi ferma", () => {
  const { g, operator, pack } = logistics();
  assert.ok(m.gearOn(g, pack, 0));
  assert.equal(m.gearOperational(g, pack, 0), false);
  assert.equal(revenue(m.tick(g)), 356400);
  const walking = m.assign(g, operator, pack);
  assert.equal(walking.staffMotion[operator].state, "walking");
  assert.equal(m.gearOperational(walking, pack, 0), false);
  const ready = m.tick(walking);
  assert.equal(ready.staffMotion[operator].state, "arrived");
  assert.ok(m.gearOperational(ready, pack, 0));
  assert.equal(revenue(ready), 396000);
  ready.rooms.find((r) => r.id === pack).halt = 3;
  assert.equal(revenue(m.tick(ready)), 356400);
});

test("UX8.7 · il fermo di Spedizioni riduce ricavi e soglia del prezzo insieme", () => {
  const { g, operator, pack } = logistics();
  const ready = m.setPrice(m.assign(g, operator, pack), g.products[0].id, 125);
  assert.equal(m.productPriceLimit(ready, ready.products[0]), 130);
  const full = m.tick(ready);
  assert.equal(revenue(full), 495000);
  assert.equal(full.playerShare, 9);
  ready.rooms.find((r) => r.type === "shipping").halt = 3;
  const stopped = m.normalize(JSON.parse(JSON.stringify(ready)));
  assert.equal(m.productPriceLimit(stopped, stopped.products[0]), 120);
  const reduced = m.tick(stopped);
  assert.equal(revenue(reduced), 371250);
  assert.equal(reduced.playerShare, 8.7);
});
