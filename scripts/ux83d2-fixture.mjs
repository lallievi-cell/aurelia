import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

export const model = load("src/tycoon/model.ts");

export function checked(result) {
  assert.equal(typeof result, "object", String(result));
  return result;
}

export function campus(version = 2) {
  const g = model.newGame("Mimosa", "sintesi", version);
  // Only fast-forward access, not placement, geometry or charging.
  g.guideHidden = true;
  g.cash = 1_000_000;
  g.tech.push("analitica", "acquisti");
  g.stats.batches = 1;
  return g;
}

export function example(kind, version = 2) {
  let g = campus(version);
  if (kind === "path") {
    g = checked(model.placeRoom(g, "qc", 7, 0));
    g = checked(model.placeCorridor(g, 5, 1));
  } else if (kind === "qc") {
    g = checked(model.placeRoom(g, "qc", 5, 0, { w: 4, h: 3 }));
    const id = g.rooms.at(-1).id;
    g = checked(model.placeCorridor(g, 4, 1));
    g = checked(model.enableQcCapacity(g, id));
    g = checked(model.installGear(g, id, 0, "bilancia"));
  } else {
    assert.equal(kind, "warehouse");
    g = checked(model.placeRoom(g, kind, 5, 0));
  }
  return { game: g, room: g.rooms.at(-1) };
}
