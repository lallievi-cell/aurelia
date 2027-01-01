import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { firstRoomQuote, buildFirstRoomWithGear } = load(
  "src/tycoon/engine/firstRoomQuote.ts",
);
const { clearFloating, getActiveFloating } = load("src/tycoon/floating.ts");

for (const version of [1, 2]) {
  for (const [type, gear, role] of [
    ["pilot", "reattore", "operator"],
    ["qc", "bilancia", "qa"],
  ]) {
    test(`UX8.5 · ${type}, mappa ${version} · stessi importi e stessa partita dei due acquisti manuali`, () => {
      const first = type === "pilot";
      const game = m.newGame(
        "Aster",
        first ? "sintesi" : "biologici",
        version,
        first ? "standard" : "sfida",
      );
      const size = !first && version === 2 ? { w: 3, h: 3 } : undefined;
      const site = m.roomBuildQuote(game, type, 4, first ? 0 : 3, size);
      const old = structuredClone(game);
      clearFloating();
      const quote = firstRoomQuote(game, site, true);
      assert.ok(quote.kit);
      assert.deepEqual(firstRoomQuote(game, site, true), quote);
      assert.deepEqual(getActiveFloating(0), []);
      assert.deepEqual(game, old);
      assert.equal(firstRoomQuote(game, site).kit, null);
      const shell = m.placeRoom(game, type, site.c, site.r, size);
      const room = shell.rooms.at(-1);
      const expected = m.installGear(shell, room.id, quote.kit.index, gear);
      const awards = getActiveFloating(0).map((e) => e.item.text);
      clearFloating();
      const result = buildFirstRoomWithGear(game, site);
      assert.deepEqual(result, expected);
      assert.deepEqual(game, old);
      assert.deepEqual(
        getActiveFloating(0).map((e) => e.item.text),
        awards,
      );
      assert.equal(result.cash, quote.kit.balance);
      assert.equal(
        result.cash,
        game.cash -
          site.cost -
          m.gearDef(gear).cost +
          quote.reward +
          quote.kit.reward,
      );
      assert.equal(
        m.weeklyFixedCost(result).total - m.weeklyFixedCost(old).total,
        site.upkeep + quote.gear.upkeep,
      );
      assert.deepEqual(result.staff, game.staff);
      assert.equal(
        result.staff.some((s) => s.role === role && s.roomId === room.id),
        false,
      );
      const saved = m.normalize(JSON.parse(JSON.stringify(result)));
      assert.equal(saved.cash, result.cash);
      assert.equal(saved.rooms.at(-1).slots[quote.kit.index].item.defId, gear);
      assert.equal(saved.rooms.at(-1).slots.filter((s) => s.item).length, 1);
      const before = structuredClone(saved);
      clearFloating();
      assert.equal(typeof buildFirstRoomWithGear(saved, site), "string");
      assert.deepEqual(saved, before);
      assert.deepEqual(getActiveFloating(0), []);
    });
  }
}

test("UX8.5 · se la prima attrezzatura costa troppo non si compra neanche la stanza", () => {
  const game = m.newGame("Aster", "sintesi", 2);
  const site = m.roomBuildQuote(game, "pilot", 4, 0);
  const plan = firstRoomQuote(game, site, true);
  // Only money already earned on placement can go towards the equipment.
  const minimum = site.cost + plan.gear.cost - plan.reward;
  const short = { ...game, cash: minimum - 1 };
  const before = structuredClone(short);
  clearFloating();
  const offer = firstRoomQuote(short, site, true);
  assert.ok(offer);
  assert.equal(offer.kit, null);
  assert.equal(typeof buildFirstRoomWithGear(short, site), "string");
  assert.deepEqual(short, before);
  assert.deepEqual(getActiveFloating(0), []);
  assert.equal(
    buildFirstRoomWithGear({ ...game, cash: minimum }, site).cash,
    plan.kit.reward,
  );
});

test("UX8.5 · posizione occupata, scollegata, secondo reparto e gioco avanzato restano fuori dalla scorciatoia", () => {
  const game = m.newGame("Aster", "sintesi", 2);
  const site = m.roomBuildQuote(game, "pilot", 4, 0);
  const occupied = m.placeRoom(game, "qc", 4, 0);
  const later = { ...game, stats: { ...game.stats, batches: 1 } };
  const existing = m.placeRoom(game, "pilot", 4, 3);
  assert.equal(typeof existing, "object");
  assert.equal(typeof occupied, "object");
  const disconnected = game.tiles
    .flatMap((row, r) =>
      row.map((_, c) => m.roomBuildQuote(game, "pilot", c, r)),
    )
    .find((q) => !q.block && !q.connected);
  assert.ok(disconnected);
  clearFloating();
  for (const [state, target] of [
    [occupied, site],
    [game, disconnected],
    [later, site],
    [existing, site],
  ]) {
    const old = structuredClone(state);
    assert.equal(typeof buildFirstRoomWithGear(state, target), "string");
    assert.deepEqual(state, old);
    assert.deepEqual(getActiveFloating(0), []);
  }
});

test("UX8.5 · evitare un acquisto congiunto che lascerebbe una macchina senza corrente", () => {
  let game = m.newGame("Aster", "sintesi", 2);
  game.tech.push("analitica");
  for (const c of [4, 1]) {
    game = m.placeRoom(game, "qc", c, 3);
    game = m.installGear(game, game.rooms.at(-1).id, 0, "hplc");
  }
  assert.equal(m.powerReport(game).demand, 4);
  const target = m.roomBuildQuote(game, "pilot", 4, 0);
  assert.equal(target.block, null);
  const before = structuredClone(game);
  clearFloating();
  assert.equal(firstRoomQuote(game, target, true).kit, null);
  assert.equal(typeof buildFirstRoomWithGear(game,target), "string");
  assert.deepEqual(game, before);
  assert.deepEqual(getActiveFloating(0), []);
});
