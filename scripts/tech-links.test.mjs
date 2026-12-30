import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const { technologyAtlasLayout } = load("src/tycoon/engine/technologyOverview.ts");
const { technologyLinks } = load("src/tycoon/engine/technologyLinks.ts");

function checkPath(link, layout) {
  const name = link.from + " → " + link.to;
  const from = layout.nodes.find(n => n.id === link.from);
  const to = layout.nodes.find(n => n.id === link.to);
  const tokens = link.path.split(" ");
  const point = () => ({ x: Number(tokens.shift()), y: Number(tokens.shift()) });
  assert.equal(tokens.shift(), "M", name);
  const start = point();
  assert.equal(start.x, from.x + from.width, name);
  assert.ok(start.y >= from.y + 20 && start.y <= from.y + from.height - 20, name);
  let p = start;
  while (tokens.length) {
    const command = tokens.shift();
    assert.ok(command === "L" || command === "Q", name + " continuous stroke");
    const control = command === "Q" ? point() : p;
    const q = point();
    if (command === "Q") {
      assert.notDeepEqual(control, p, name + " rounded turn");
      assert.notDeepEqual(control, q, name + " rounded turn");
    }
    const left = Math.min(p.x, control.x, q.x), top = Math.min(p.y, control.y, q.y);
    const right = Math.max(p.x, control.x, q.x), bottom = Math.max(p.y, control.y, q.y);
    // Each quadratic lies inside the convex hull of its three points.
    // Test the whole corner bounds, not a few samples along the curve.
    assert.ok(left >= 0 && top >= 0 && right <= layout.width && bottom <= layout.height, name);
    for (const card of layout.nodes) {
      const pad = card === from || card === to ? 0 : 5;
      assert.ok(right <= card.x - pad || left >= card.x + card.width + pad ||
        bottom <= card.y - pad || top >= card.y + card.height + pad,
        name + " overlaps " + card.id);
    }
    if (!tokens.length) {
      assert.equal(command, "L", name);
      assert.equal(p.y, q.y, name);
      assert.ok(q.x - p.x >= 9, name + " room for arrow");
    }
    p = q;
  }
  assert.equal(p.x, to.x, name);
  assert.ok(p.y >= to.y + 20 && p.y <= to.y + to.height - 20, name);
  return [start.y, p.y];
}

for (const [label, compact, landscape] of [
  ["portrait", true, false], ["regular", false, false],
  ["wide", false, "wide"], ["short", false, true],
]) {
  test("TECH.5 · unobstructed arrows and separate ports — " + label, () => {
    const layout = technologyAtlasLayout(undefined, compact, landscape);
    const snapshot = structuredClone(layout);
    const links = technologyLinks(layout);
    assert.deepEqual(links, technologyLinks(layout));
    assert.deepEqual(layout, snapshot);
    assert.equal(links.length, layout.edges.length);
    const ports = new Map();
    for (const [i, link] of links.entries()) {
      const { from, to, crossBranch } = layout.edges[i];
      assert.deepEqual([link.from, link.to, link.crossBranch], [from, to, crossBranch]);
      const [exit, entry] = checkPath(link, layout);
      for (const [key, y] of [[from + ":out", exit], [to + ":in", entry]]) {
        const used = ports.get(key) ?? [];
        assert.ok(used.every(pos => Math.abs(pos - y) >= 12), key);
        ports.set(key, [...used, y]);
      }
    }
    assert.ok(ports.get("gmp:out").length >= 2, "shared prerequisite");
    assert.ok(ports.get("asettico:in").length >= 2, "multiple requirements");
  });
}
