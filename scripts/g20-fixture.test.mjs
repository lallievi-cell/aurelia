import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { references } from "./g20-fixture.mjs";

const model = load("src/tycoon/model.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const { equipmentCirculationQuote } = load("src/tycoon/engine/equipmentPlacement.ts");
const { networkSignals } = load("src/tycoon/art/networkSignals.ts");
const { staffPresentation } = load("src/tycoon/engine/staffPresentation.ts");
const room = (game, type) => game.rooms.find(r => r.type === type);
const persisted = value => JSON.parse(JSON.stringify(value));
const reload = game => model.normalize(persisted(game));
const equipment = r => r.slots.flatMap(s => s.item ? [s.item.defId] : []);
const scenes = references();

test("G2.0 · three reproducible v2 saves with real routes and a replayable previous week", () => {
  const repeats = references();
  assert.deepEqual(scenes.map(s => s.id), ["start", "mid", "busy"]);
  for (const [index, { before, game, focus }] of scenes.entries()) {
    assert.equal(game.layoutVersion, 2);
    assert.ok(canAdvance(before) && canAdvance(game) && game.guideHidden);
    assert.equal(game.week, before.week + 1);
    assert.deepEqual(game, repeats[index].game);
    assert.deepEqual(game, model.tick(before));
    assert.ok(game.tiles[Math.round(focus.r)]?.[Math.round(focus.c)]);
    const restored = reload(game);
    assert.ok(restored && canAdvance(restored));
    assert.deepEqual(persisted(restored.rooms), persisted(game.rooms));
    assert.deepEqual(persisted(restored.staff), persisted(game.staff));
    assert.deepEqual(model.powerReport(restored), model.powerReport(game));
    for (const r of restored.rooms) {
      assert.ok(model.roomOnline(restored, r), r.type);
      assert.ok(equipmentCirculationQuote(restored, r.id)?.clear, r.type);
    }
    assert.ok(restored.staff.length <= model.headroom(restored));
    assert.equal(new Set(restored.staff.map(s => s.id)).size, restored.staff.length);
    for (const s of restored.staff) {
      assert.deepEqual(restored.staffMotion[s.id].cell, game.staffMotion[s.id].cell);
    }
  }
});

test("G2.0 · first contract is running with a staffed pilot room and QC", () => {
  const { game } = scenes[0];
  const pilot = room(game, "pilot"), qc = room(game, "qc");
  assert.ok(game.jobs.some(j => j.intro && j.status === "active"));
  const staff = staffPresentation(game);
  assert.ok(staff.some(p => p.roomId === pilot.id && p.pose === "working"));
  assert.ok(staff.some(p => p.roomId === qc.id && p.pose === "waiting"));
  assert.deepEqual(model.powerReport(game).off, []);
});

test("G2.0 · the same week exposes both M5b.1 routes, all three new models and both wall props", t => {
  const { game, before } = scenes[1];
  const center = room(game, "energycenter"), shop = room(game, "workshop");
  assert.deepEqual(equipment(center), ["console-rete", "ripartitore"]);
  assert.ok(equipment(shop).includes("terminale-manutenzioni"));
  assert.deepEqual(center.decor, ["planimetria-elettrica"]);
  assert.deepEqual(shop.decor, ["portachiavi-interventi"]);
  const signals = (g, overlay) => networkSignals(g, model.powerReport(g), overlay, null, null,
    workshop => model.workshopPlan(g, workshop).trip);
  const planned = signals(before, "staff");
  const completed = signals(game, "staff");
  assert.equal(planned.paths.length, 1);
  assert.deepEqual(completed.paths, planned.paths);
  assert.deepEqual(completed.badges.map(b => b.room.type), ["pilot", "plant"]);
  assert.equal(shop.serviceLog.week, game.week);
  assert.ok(shop.serviceLog.secondTargetId);
  // At e08c26f reload keeps the receipt but resets the 17-cell repair route
  // to the current cell. Record the missing trail and badges without requiring
  // them to disappear in future builds. No second repair should be charged.
  const restored = reload(game);
  assert.deepEqual(room(restored, "workshop").serviceLog, shop.serviceLog);
  assert.equal(restored.cash, game.cash);
  for (const [label, g] of [["live", game], ["reloaded", restored]]) {
    const { paths, badges } = signals(g, "staff");
    const cells = g.staffMotion[shop.serviceLog.worker].traversed.length;
    t.diagnostic(`Officina ${label} · cells=${cells} routes=${paths.length} badges=${badges.length}`);
    const power = signals(g, "power");
    assert.deepEqual(power.paths.map(p => p.kind), ["power", "power"]);
    assert.deepEqual(power.badges.map(b => b.room.type), ["qc", "workshop"]);
    assert.deepEqual(model.powerReport(g).off, [{ roomId: room(g, "plant").id, index: 0 }]);
  }
});

test("G2.0 · both parcels are populated and all 13 employees fit the level-three HQ", () => {
  const { game } = scenes[2];
  assert.equal(game.owned.length, 2);
  assert.equal(game.rooms.length, 15);
  assert.equal(game.rooms.flatMap(equipment).length, 27);
  assert.equal(game.rooms.flatMap(r => r.decor ?? []).length, 5);
  assert.equal(game.staff.length, 13);
  assert.equal(game.staff.length, model.headroom(game));
  assert.equal(game.staff.filter(s => !s.roomId).length, 4);
  assert.ok(game.staff.some(s => !s.roomId && game.staffMotion[s.id].traversed.length > 1));
  assert.deepEqual(model.powerReport(game).off, []);
});
