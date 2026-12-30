import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const { TECH, newGame, techDef } = load("src/tycoon/model.ts");
const { technologyArea } = load("src/tycoon/engine/technologyAreas.ts");
const { technologyRoute } = load("src/tycoon/engine/technologyRoute.ts");
const { technologyTrail } = load("src/tycoon/engine/technologyTrail.ts");

test("TECH.5 · every catalogue trail connects the exact prerequisite graph", () => {
  const game = newGame("Percorso", "sintesi", 2);
  assert.deepEqual(game.tech, []);
  for (const { id } of TECH) {
    const route = technologyRoute(game, id);
    const expected = route.steps.map(step => step.id);
    const trail = technologyTrail(id);
    assert.deepEqual(trail, technologyTrail(id), id);
    assert.equal(trail.target, id);
    assert.deepEqual(trail.ids, new Set(expected), id);
    assert.deepEqual(trail.layers.at(-1), [{ key: id, id }], id);
    const places = trail.layers.flat();
    const stops = places.filter(p => p.id !== null);
    assert.deepEqual(stops.map(p => p.id).sort(), expected.sort(), id);
    const rows = new Map(trail.layers.flatMap((layer, row) => layer.map(p => [p.key, row])));
    assert.equal(rows.size, places.length, id + " duplicate place");
    for (const p of stops) assert.equal(p.key, p.id, id);

    // Reconstruct each logical edge across adjacent rows. Every connector
    // slot belongs to exactly one path and cannot double as a technology.
    const empty = new Set(places.filter(p => p.id === null).map(p => p.key));
    const remaining = new Set(trail.segments);
    for (const destination of expected) for (const source of techDef(destination).need) {
      const label = id + " / " + source + " → " + destination;
      assert.ok(rows.get(source) < rows.get(destination), label);
      let key = source;
      for (let row = rows.get(source); row < rows.get(destination); row++) {
        const part = trail.segments.find(s => s.source === source && s.destination === destination && s.from === key);
        assert.ok(part && remaining.delete(part), label);
        assert.equal(part.cross, technologyArea[source] !== technologyArea[destination], label);
        key = part.to;
        assert.equal(rows.get(key), row + 1, label);
        if (key !== destination) assert.ok(empty.delete(key), label);
      }
      assert.equal(key, destination, label);
    }
    assert.equal(remaining.size, 0, id + " spurious segments");
    assert.equal(empty.size, 0, id + " unused routing slots");
  }
});

test("TECH.5 · shared GMP has one stop even on branches of different lengths", () => {
  const { layers, segments } = technologyTrail("asettico");
  assert.equal(layers.flat().filter(p => p.id === "gmp").length, 1);
  const links = segments.filter(s => s.source === "gmp");
  assert.deepEqual(links.filter(s => s.from === "gmp").map(s => s.destination).sort(), ["freddo", "reattore50"]);
  assert.ok(links.some(s => s.destination === "freddo" && s.from !== "gmp"), "long link uses a routing slot");
});

test("TECH.5 · acquired GMP stays visible without a step number or cost", () => {
  const game = newGame("Percorso", "sintesi", 2);
  const acquired = { ...game, tech: ["gmp"] };
  for (const { id } of TECH) {
    const original = technologyRoute(game, id);
    const trail = technologyTrail(id);
    const remaining = technologyRoute(acquired, id);
    const expected = original.steps.filter(s => s.id !== "gmp").map(s => s.id);
    assert.deepEqual(remaining.steps.map(s => s.id), expected, id);
    assert.equal(remaining.cash, expected.reduce((sum, step) => sum + techDef(step).cash, 0), id);
    assert.equal(remaining.science, expected.reduce((sum, step) => sum + techDef(step).sci, 0), id);
    assert.equal(trail.ids.has("gmp"), original.steps.some(s => s.id === "gmp"), id);
  }
  assert.deepEqual(technologyRoute(acquired, "scaleup").steps.map(s => s.id), ["reattore50", "analitica", "scaleup"]);
});
