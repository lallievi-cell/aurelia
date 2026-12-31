import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { campusLayout } from "../src/tycoon/engine/campusLayout.ts";
import { treeGeometry, umbrellaPine } from "../src/tycoon/art/park.ts";
import { coastMetrics } from "../src/tycoon/art/coastProfile.ts";
import { clearsRoundabouts, roadLayout } from "../src/tycoon/art/roadNetwork.ts";
import { createLandscape, fieldLayout, perimeterLayout } from "../src/tycoon/art/landscape.ts";

const BLOSSOM_COLORS = new Set(["#ee8f88", "#f4a69b", "#e8b347"]);

function disposeGroup(group) {
  for (const m of group.children) {
    if (m.isInstancedMesh) m.dispose();
    m.geometry?.dispose();
    m.material?.dispose();
  }
}

test("G3.3 · Blender canopy/cypress meshes and upgraded umbrellaPine meet bounds, axis, and budget invariants", (t) => {
  for (const kind of ["canopy", "cypress"]) {
    const g = treeGeometry(kind);
    t.after(() => g.dispose());
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.toArray().every((v) => v >= -0.501), `${kind} min out of bounds`);
    assert.ok(g.boundingBox.max.toArray().every((v) => v <= 0.501), `${kind} max out of bounds`);
    const tris = g.index.count / 3;
    assert.ok(tris > 100 && tris <= 480, `${kind} tris=${tris}`);
    assert.equal(g.attributes.color.count, g.attributes.position.count);
    assert.ok(g.attributes.normal.array.every(Number.isFinite));

    if (kind === "canopy") {
      const p = g.attributes.position;
      let minAxisY = Infinity;
      for (let i = 0; i < p.count; i++) {
        if (Math.hypot(p.getX(i), p.getZ(i)) < 0.08) minAxisY = Math.min(minAxisY, p.getY(i));
      }
      assert.ok(minAxisY <= -0.405, `canopy trunk anchor too high: ${minAxisY.toFixed(3)}`);
    }
    t.diagnostic(`${kind}: ${tris} tris`);
  }

  const pine = umbrellaPine();
  t.after(() => pine.dispose());
  const pineTris = pine.index.count / 3;
  assert.ok(pineTris > 150 && pineTris <= 280, `umbrellaPine tris=${pineTris}`);
  assert.ok(pine.attributes.position.array.every(Number.isFinite));
  assert.ok(pine.attributes.color.array.every(Number.isFinite));
  assert.ok(pine.attributes.normal.array.every(Number.isFinite));
  t.diagnostic(`umbrellaPine: ${pineTris} tris`);
});

test("G3.3 · perimeter groves are naturally clustered, predominantly evergreen, clear of coast/landmarks, and inside budgets", (t) => {
  for (const n of [1, 2]) {
    const { cols, rows, parcels } = campusLayout(n);
    const w = cols * 2.4;
    const d = rows * 2.4;
    const hw = w / 2;
    const hd = d / 2;
    const net = roadLayout(w, d);
    const pieces = perimeterLayout(w, d);
    const group = createLandscape(pieces, "perimeter");
    t.after(() => disposeGroup(group));

    // Check budgets.
    let tris = 0;
    let casters = 0;
    for (const m of group.children) {
      const cost = (m.count * m.geometry.index.count) / 3;
      tris += cost;
      if (m.castShadow) casters += cost;
    }
    assert.ok(group.children.length <= 11, `calls=${group.children.length}`);
    assert.ok(tris <= [0, 57264, 84608][n], `tris=${tris}`);
    assert.ok(casters <= [0, 44128, 64648][n], `casters=${casters}`);

    // Analyze tree spacing, clustering, palette balance, and clearance.
    const crowns = pieces.filter((p) => p.part === "canopy" || p.part === "pinus" || p.part === "cypress");
    assert.ok(crowns.length >= (n === 1 ? 40 : 55), `too few trees: ${crowns.length}`);

    const blossoms = crowns.filter((c) => BLOSSOM_COLORS.has(c.color));
    const greenRatio = (crowns.length - blossoms.length) / crowns.length;
    const blossomRatio = blossoms.length / crowns.length;
    assert.ok(greenRatio >= 0.8, `greenRatio too low: ${(greenRatio * 100).toFixed(1)}%`);
    assert.ok(blossomRatio >= 0.05 && blossomRatio <= 0.18, `blossomRatio out of range: ${(blossomRatio * 100).toFixed(1)}%`);

    let minGap = Infinity;
    let closePairs = 0;
    let wideClearings = 0;
    for (let i = 0; i < crowns.length; i++) {
      const a = crowns[i];
      // Clear of organic shoreline edge, roundabouts, roads, grid, and Belvedere terrace.
      const qx = Math.max(0, Math.abs(a.x) - (hw + 3));
      const qz = Math.max(0, Math.abs(a.z) - (hd + 3));
      const outer = Math.hypot(qx, qz);
      if (outer > 0.1) {
        const margin = coastMetrics(w, d, a.x, a.z).radius - outer;
        assert.ok(margin >= 1.5, `tree too close to shore (${a.x.toFixed(1)},${a.z.toFixed(1)}) margin=${margin.toFixed(2)}`);
      }
      assert.ok(clearsRoundabouts(w, d, a.x, a.z, 0.8), `tree near roundabout (${a.x.toFixed(1)},${a.z.toFixed(1)})`);
      assert.ok(!(a.x >= net.southDeck.x0 && a.x <= net.southDeck.x1 && Math.abs(a.z - net.roadZ) < 2.9));
      assert.ok(!(a.z >= net.eastDeck.z0 && a.z <= net.eastDeck.z1 && Math.abs(a.x - net.roadX) < 2.9));
      assert.ok(!(a.x > hw + 6.9 && a.z > hd + 6.9), "tree inside Belvedere");

      let nearest = Infinity;
      for (let j = 0; j < crowns.length; j++) {
        if (i === j) continue;
        const dist = Math.hypot(a.x - crowns[j].x, a.z - crowns[j].z);
        nearest = Math.min(nearest, dist);
        if (j > i) {
          minGap = Math.min(minGap, dist);
          if (dist < 4.8) closePairs++;
        }
      }
      if (nearest > 7.0) wideClearings++;
    }
    assert.ok(minGap >= 2.2, `crowns collide: minGap=${minGap.toFixed(2)}`);
    assert.ok(closePairs >= 16, `expected natural grove clusters, got closePairs=${closePairs}`);
    assert.ok(wideClearings >= 1 || crowns.length > 40, `expected varied spacing`);

    // Unsold meadow fieldLayout still fits original budgets.
    const fields = parcels
      .filter((p) => p.id !== "fondazione")
      .map(({ c0, c1, r0, r1 }) => ({
        x: (c0 + c1 - cols) * 1.2,
        z: (r0 + r1 - rows) * 1.2,
        width: (c1 - c0) * 2.4,
        depth: (r1 - r0) * 2.4,
      }));
    const meadow = createLandscape(fieldLayout(fields), "meadows");
    t.after(() => disposeGroup(meadow));
    let mTris = 0;
    for (const m of meadow.children) mTris += (m.count * m.geometry.index.count) / 3;
    assert.ok(meadow.children.length <= 7 && mTris <= [0, 11004, 17364][n], `meadow tris=${mTris}`);

    t.diagnostic(
      `Layout ${n}: trees=${crowns.length}, green=${(greenRatio * 100).toFixed(1)}%, closePairs=${closePairs}, minGap=${minGap.toFixed(2)}, tris=${tris}, casters=${casters}, meadowTris=${mTris}`,
    );
  }
});
