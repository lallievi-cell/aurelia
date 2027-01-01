import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { model as m, checked, campus, example } from "./ux83d2-fixture.mjs";

const { equipmentPose } = load("src/tycoon/engine/equipmentPlacement.ts");
const { campusNavigation } = load("src/tycoon/engine/navigation.ts");
const reload = (game) => m.normalize(JSON.parse(JSON.stringify(game)));
const shape = (r) => [r.w, r.h, r.slots.length];

for (const version of [1, 2]) {
  test("UX8.3d.2 · warehouse adds both rows on v" + version, () => {
    const { game, room } = example("warehouse", version);
    const before = structuredClone(game);
    const q = m.roomExpansionQuote(game, room.id);
    assert.deepEqual(shape(room), [3, 2, 3]);
    assert.deepEqual([q.w, q.h, q.stations, q.cost, q.block], [3, 4, 5, 49000, null]);
    assert.deepEqual(game, before);
    const next = checked(m.expandRoom(game, room.id));
    assert.deepEqual(shape(reload(next).rooms.at(-1)), [3, 4, 5]);
    assert.equal(next.tiles[3][7].roomId, room.id);
    assert.equal(next.cash, q.cashAfter);
    assert.equal(m.roomExpansionQuote(next, room.id), null);
    assert.equal(typeof m.expandRoom(next, room.id), "string");
    assert.deepEqual(game, before);
  });
}

test("UX8.3d.2 · extended QC adds floor space but no fifth station and preserves the scale", () => {
  const { game, room } = example("qc");
  const pose = (g) => equipmentPose(g.rooms.at(-1), 0, campusNavigation(g).doors.get(room.id));
  const q = m.roomExpansionQuote(game, room.id);
  assert.deepEqual(shape(room), [4, 3, 4]);
  assert.deepEqual([q.w, q.h, q.stations, q.cost, q.block], [5, 3, 4, 31500, null]);
  const next = reload(checked(m.expandRoom(game, room.id)));
  assert.deepEqual(shape(next.rooms.at(-1)), [5, 3, 4]);
  assert.equal(next.cash, game.cash - 31500);
  assert.equal(next.rooms.at(-1).slots[0].item.defId, "bilancia");
  assert.deepEqual(pose(next), pose(game));
});

test("UX8.3d.2 · quote and confirmation agree for each buildable size, including a blocked last corner", () => {
  const checkedCases = new Set();
  for (const version of [1, 2]) {
    const base = checked(m.placeCorridor(campus(version), 4, 1));
    for (const type of ["warehouse", "qc"]) {
      const def = m.roomDef(type);
      for (let w = 2; w <= 6; w++)
        for (let h = 2; h <= 6; h++) {
          if (!m.roomSizeAllowed(type, { w, h })) continue;
          if (version === 1 && (def.w !== w || def.h !== h)) continue;
          const placed = m.placeRoom(base, type, 5, 0, { w, h });
          if (typeof placed === "string") continue;
          const id = placed.rooms.at(-1).id;
          const candidates = [placed];
          if (type === "qc" && !m.qcCapacityQuote(placed, id).block) {
            candidates.push(checked(m.enableQcCapacity(placed, id)));
          }
          for (const g of candidates) {
            const quote = m.roomExpansionQuote(g, id);
            const result = m.expandRoom(g, id);
            if (quote.block) {
              assert.equal(result, quote.block);
              continue;
            }
            const next = reload(checked(result));
            const grown = next.rooms.at(-1);
            assert.deepEqual(shape(grown), [quote.w, quote.h, quote.stations]);
            assert.equal(next.cash, quote.cashAfter);
            const initial = g.rooms.at(-1);
            checkedCases.add([version, type, w, h, initial.slots.length].join("/"));
            const blocked = checked(
              m.placeCorridor(g, grown.c + grown.w - 1, grown.r + grown.h - 1),
            );
            const error = m.roomExpansionQuote(blocked, id).block;
            assert.ok(error);
            assert.equal(m.expandRoom(blocked, id), error);
          }
        }
    }
  }
  assert.ok(checkedCases.size >= 43, "expected the full v1/v2 shape matrix");
});

test("UX8.3d.2 · a preview never grants missing funds or technology", () => {
  const { game, room } = example("warehouse");
  const exact = { ...game, cash: 49000 };
  assert.equal(checked(m.expandRoom(exact, room.id)).cash, 0);
  for (const g of [
    { ...exact, cash: 48999 },
    { ...exact, tech: [] },
  ]) {
    const before = structuredClone(g);
    const block = m.roomExpansionQuote(g, room.id).block;
    assert.ok(block);
    assert.equal(m.canExpand(g, room.id), block);
    assert.equal(m.expandRoom(g, room.id), block);
    assert.deepEqual(g, before);
  }
  assert.equal(m.roomExpansionQuote(game, "missing"), null);
});

test("UX8.3d.2 · only two missing tiles are billed across a built segment", () => {
  const { game, room } = example("path");
  const before = structuredClone(game);
  const missing = m.connectionPlan(game, room);
  assert.deepEqual(missing, [
    { c: 4, r: 1 },
    { c: 6, r: 1 },
  ]);
  const plan = checked(m.previewCorridors(game, missing));
  assert.deepEqual([...plan.reused], ["5,1"]);
  assert.equal(plan.cost, 16000);
  assert.equal(m.roomOnline(plan.draft, room), true);
  assert.deepEqual(game, before);
  const next = checked(m.placeCorridors(game, missing));
  assert.equal(plan.balance, next.cash);
  assert.equal(next.cash, game.cash - 16000 + plan.reward);
  const entries = next.pendingCash.slice(game.pendingCash.length).filter((e) => e.kind === "capex");
  assert.deepEqual(
    entries.map((e) => e.amount),
    [-16000],
  );
  assert.equal(typeof m.placeCorridors(next, missing), "string");
  const saved = reload(next);
  assert.equal(m.roomOnline(saved, saved.rooms.at(-1)), true);
  assert.equal(saved.cash, next.cash);
  assert.ok([4, 5, 6].every((c) => saved.tiles[1][c].corridor));
  assert.deepEqual(game, before);
});

test("UX8.3d.2 · exact budget, one euro short and a bridge removed before confirmation", () => {
  const { game, room } = example("path");
  const path = m.connectionPlan(game, room);
  const poor = { ...game, cash: 15999 };
  assert.equal(m.previewCorridors(poor, path), "Cassa insufficiente.");
  assert.equal(m.placeCorridors(poor, path), "Cassa insufficiente.");
  assert.equal(poor.cash, 15999);
  const exact = { ...game, cash: 16000 };
  assert.equal(m.placeCorridors(exact, path).cash, m.previewCorridors(exact, path).reward);
  const empty = checked(m.removeCorridor(game, 5, 1));
  const before = structuredClone(empty);
  assert.equal(typeof m.placeCorridors(empty, path), "string");
  assert.equal(typeof m.previewCorridors(empty, path), "string");
  assert.deepEqual(empty, before);
});

test("UX8.3d.2 · bends and separate bridges use real cardinal roads, never diagonal shortcuts", () => {
  let g = campus();
  const path = [
    { c: 4, r: 0 },
    { c: 6, r: 0 },
    { c: 8, r: 0 },
  ];
  for (const [c, r] of [
    [4, 1],
    [6, 1],
    [7, 0],
  ])
    g = checked(m.placeCorridor(g, c, r));
  assert.equal(typeof m.previewCorridors(g, path), "string");
  g = checked(m.placeCorridor(g, 5, 1));
  const plan = checked(m.previewCorridors(g, path));
  assert.equal(plan.cost, 24000);
  assert.deepEqual([...plan.reused], ["4,1", "5,1", "6,1", "7,0"]);
  assert.equal(m.placeCorridors(g, path).cash, plan.balance);
  for (const bad of [
    [...path, path[0]],
    [...path, { c: 7, r: 0 }],
    [path[0], path[0]],
  ]) {
    assert.equal(typeof m.placeCorridors(g, bad), "string");
  }
});

test("UX8.3d.2 · empty, free and already refunded cells pay nothing", () => {
  const { game } = example("path");
  assert.equal(m.corridorRefund(game, 4, 1), 0);
  assert.equal(m.corridorRefund(game, 5, 1), 4000);
  const next = checked(m.removeCorridor(game, 5, 1));
  assert.equal(next.cash, game.cash + 4000);
  assert.equal(m.corridorRefund(next, 5, 1), 0);
  assert.equal(m.removeCorridor(next, 5, 1), next);
  const free = { ...game, freeConnectionTiles: ["5,1"] };
  assert.equal(m.corridorRefund(free, 5, 1), 0);
  assert.equal(m.removeCorridor(free, 5, 1).cash, free.cash);
});
