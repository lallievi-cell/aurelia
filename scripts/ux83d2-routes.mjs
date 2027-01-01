// Extended check for C05. Use the same placement rules, with all parcels available.
import assert from "node:assert/strict";
import { model as m, campus, checked } from "./ux83d2-fixture.mjs";

function checkRoute(game, room, cells) {
  const before = structuredClone(game);
  const cost = cells.length * m.corridorCost;
  const preview = checked(m.previewCorridors(game, cells));
  assert.equal(preview.cost, cost);
  assert.ok(preview.reused.size);
  assert.ok(m.roomOnline(preview.draft, room));
  assert.equal(m.previewCorridors({ ...game, cash: cost - 1 }, cells), "Cassa insufficiente.");
  const built = checked(m.placeCorridors(game, cells));
  assert.deepEqual(game, before);
  const manual = cells.reduce((g, p) => checked(m.placeCorridor(g, p.c, p.r)), game);
  assert.deepEqual(built.tiles, manual.tiles);
  assert.equal(built.cash, manual.cash);
  assert.equal(preview.balance, built.cash);
  const saved = m.normalize(JSON.parse(JSON.stringify(built)));
  assert.equal(saved.cash, built.cash);
  assert.ok(
    m.roomOnline(
      saved,
      saved.rooms.find((r) => r.id === room.id),
    ),
  );
}

for (const version of [1, 2]) {
  const base = campus(version);
  base.owned = m.campusParcels(base).map((p) => p.id);
  const { cols, rows } = m.campusDimensions(base);
  let placements = 0,
    checkedPaths = 0;
  for (let r = 0; r < rows; r += 2) {
    for (let c = 0; c < cols; c += 2) {
      const start = m.placeRoom(base, "qc", c, r);
      if (typeof start === "string") continue;
      const room = start.rooms.at(-1);
      const path = m.connectionPlan(start, room);
      if (!path || path.length < 3) continue;
      const original = checked(m.previewCorridors(start, path));
      assert.ok(m.roomOnline(original.draft, room));
      placements++;
      const seen = new Set();
      // Leave both ends unbuilt. Insert one segment, alternate segments, or the whole middle.
      const middle = path.slice(1, -1);
      for (const existing of [middle.slice(0, 1), middle.filter((_, i) => i % 2 === 0), middle]) {
        const g = existing.reduce((v, p) => checked(m.placeCorridor(v, p.c, p.r)), start);
        const missing = m.connectionPlan(g, room);
        assert.ok(missing?.length);
        const signature = JSON.stringify(missing);
        if (seen.has(signature)) continue;
        seen.add(signature);
        checkRoute(g, room, missing);
        checkedPaths++;
      }
    }
  }
  assert.ok(checkedPaths >= (version === 1 ? 36 : 514));
  console.log({ version, placements, checkedPaths });
}
