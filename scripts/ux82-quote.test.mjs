import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { firstRoomQuote } = load("src/tycoon/engine/firstRoomQuote.ts");
const { clearFloating, getActiveFloating } = load("src/tycoon/floating.ts");
const { hireForRoom } = load("src/tycoon/engine/roomHire.ts");

test("UX8.2 · the room price includes no gear, only the actual placement awards reach the balance", () => {
  for (const version of [1, 2]) {
    const game = m.newGame("Alba", "sintesi", version);
    const site = m.roomBuildQuote(game, "pilot", 4, 0);
    const before = structuredClone(game);
    clearFloating();
    const estimate = firstRoomQuote(game, site);
    assert.deepEqual(firstRoomQuote(game, site), estimate);
    assert.deepEqual(game, before);
    assert.deepEqual(getActiveFloating(), []);
    assert.ok(estimate.reward > 0);
    assert.equal(estimate.balance, game.cash - site.cost + estimate.reward);
    assert.equal(estimate.gear.id, "reattore");
    assert.equal(estimate.hire, null);
    assert.equal(estimate.remaining, m.gearDef("reattore").cost);
    assert.equal(estimate.free, game.staff.find((s) => s.role === "operator").id);

    const placed = m.placeRoom(game, "pilot", site.c, site.r);
    const restored = m.normalize(JSON.parse(JSON.stringify(placed)));
    assert.equal(restored.cash, estimate.balance);
    const room = restored.rooms.find((r) => r.type === "pilot");
    assert.ok(room.slots.length && room.slots.every((s) => s.item === null));
    assert.equal(m.weeklyFixedCost(restored).total - m.weeklyFixedCost(game).total, site.upkeep);
    const qc = firstRoomQuote(restored, m.roomBuildQuote(restored, "qc", 4, 3));
    assert.equal(qc.reward, 0, "the second room must not promise a repeated award");
  }
});

test("UX8.2 · a resized QC lab built first separates wages, equipment and the one-time hire", () => {
  const game = m.newGame("Alba", "biologici", 2, "sfida");
  const site = m.roomBuildQuote(game, "qc", 4, 3, { w: 3, h: 3 });
  const estimate = firstRoomQuote(game, site);
  const placed = m.placeRoom(game, "qc", site.c, site.r, { w: site.w, h: site.h });
  const room = placed.rooms.find((r) => r.type === "qc");
  assert.equal(estimate.balance, placed.cash);
  assert.equal(estimate.balance, game.cash - site.cost + estimate.reward);
  assert.equal(site.cost, m.roomShellCost(room));
  assert.equal(site.upkeep, m.roomBaseUpkeep(room));
  assert.equal(estimate.gear.id, "bilancia");
  assert.equal(estimate.remaining, m.gearDef("bilancia").cost + estimate.hire.cost);

  const installed = m.installGear(placed, room.id, 0, estimate.gear.id);
  const started = hireForRoom(installed, estimate.hire.id, room.id);
  assert.equal(m.payroll(started) - m.payroll(game), estimate.hire.salary);
  const extra = started.pendingCash
    .slice(placed.pendingCash.length)
    .filter((e) => e.kind === "capex" || e.kind === "staff");
  assert.equal(-extra.reduce((sum, e) => sum + e.amount, 0), estimate.remaining);
});

test("UX8.2 · no estimate for a blocked site, no invented price for missing staff or a full office", () => {
  const game = m.newGame("Alba", "sintesi", 1);
  const site = m.roomBuildQuote(game, "qc", 4, 3);
  assert.equal(firstRoomQuote(game, m.roomBuildQuote(game, "qc", 4, 3, { w: 3, h: 3 })), null);
  assert.equal(firstRoomQuote(game, m.roomBuildQuote(game, "qc", 1, 1)), null);
  assert.equal(firstRoomQuote(game, m.roomBuildQuote(game, "warehouse", 4, 3)), null);
  assert.equal(firstRoomQuote({ ...game, cash: site.cost - 1 }, site), null);
  const empty = firstRoomQuote({ ...game, candidates: [] }, site);
  assert.equal(empty.hire, null);
  assert.equal(empty.remaining, null);
  while (game.staff.length < m.headroom(game))
    game.staff.push({ ...game.staff[0], id: "staff-" + game.staff.length });
  const full = firstRoomQuote(game, site);
  assert.equal(full.officeFull, true);
  assert.equal(full.remaining, null);
});
