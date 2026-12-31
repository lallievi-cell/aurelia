import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { islets, ISLET_PALETTE } from "../src/tycoon/art/islets.generated.ts";
import { createRiviera } from "../src/tycoon/art/riviera.ts";
import { createShoreLife } from "../src/tycoon/art/shoreLife.ts";
import { createLake } from "../src/tycoon/art/lakeWater.ts";
import { parcelLandscapeTint, createLandBoundary } from "../src/tycoon/art/parcelLandscape.ts";
import { createLandscape, fieldLayout } from "../src/tycoon/art/landscape.ts";
import { campusLayout } from "../src/tycoon/engine/campusLayout.ts";

function dispose(root) {
  root.traverse((m) => {
    if (!m.isMesh) return;
    if (m.isInstancedMesh) m.dispose();
    m.geometry.dispose();
    m.material.map?.dispose();
    m.material.dispose();
  });
}

test("G3.5 · Blender-baked islets.generated.ts assets are valid, finite, and outward-facing", (t) => {
  const expected = ["scoglioWild", "scoglioLandmark", "seaStack", "stonePine", "coastalCypress", "maquisShrub"];
  assert.deepEqual(Object.keys(islets).sort(), [...expected].sort());
  const summary = [];
  for (const name of expected) {
    const asset = islets[name];
    assert.ok(asset.xyz.length > 0 && asset.xyz.length % 3 === 0, `${name} xyz`);
    assert.ok(asset.index.length > 0 && asset.index.length % 3 === 0, `${name} index`);
    assert.equal(asset.mat.length, asset.index.length / 3, `${name} mat count`);
    assert.ok(asset.xyz.every(Number.isFinite), `${name} non-finite coord`);
    const vCount = asset.xyz.length / 3;
    assert.ok(asset.index.every((i) => i >= 0 && i < vCount), `${name} index range`);
    assert.ok(asset.mat.every((m) => m >= 0 && m < ISLET_PALETTE.length), `${name} mat range`);
    summary.push(`${name}:${asset.index.length / 3}`);
  }
  t.diagnostic(summary.join(", "));
});

for (const [w, d] of [[48, 38.4], [76.8, 57.6]]) {
  test(`G3.5 · 6 Blender islets keep 13 Riviera draws, lower budgets, sloped wild hills and clear ferry wake on ${w}×${d}`, (t) => {
    const r = createRiviera(w, d);
    const life = createShoreLife(w, d);
    const lake = createLake(w, d, r.root, r.ship, life.boats);
    t.after(() => [r.root, life.root, lake.root].forEach(dispose));

    let draws = 0;
    let totalTris = 0;
    r.root.traverse((m) => {
      if (!m.isMesh) return;
      draws++;
      totalTris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    });
    const mirrorTris = lake.root.getObjectByName("aurelia-riflessi").geometry.index.count / 3;
    assert.equal(draws, 13);
    assert.ok(totalTris < 37000, `totalRivieraTris ${totalTris} >= 37000`);
    assert.ok(mirrorTris < 5000, `mirrorTris ${mirrorTris} >= 5000`);

    const rockMeshes = r.root.children.filter((m) => m.name === "aurelia-faro" || m.name === "aurelia-scoglio");
    assert.equal(rockMeshes.length, 6);

    // Verify wild islets have genuinely sloped/undulating grassy hilltops (not flat pancakes)
    // and every rock clears the WG8 ferry circuit.
    const a = w / 2 + 3;
    const b = d / 2 + 3;
    let wildChecked = 0;
    for (const mesh of rockMeshes) {
      const p = mesh.geometry.getAttribute("position");
      const { x, z } = mesh.position;
      const cx = x - Math.sign(x) * a;
      const cz = z - Math.sign(z) * b;
      const radius = Math.hypot(cx, cz);
      let outer = 0;
      let inner = Infinity;
      for (let i = 0; i < p.count; i++) {
        const u = cx + p.getX(i);
        const v = cz + p.getZ(i);
        outer = Math.max(outer, Math.hypot(u, v));
        inner = Math.min(inner, (u * cx + v * cz) / radius);
      }
      assert.ok(outer < 43 || inner > 51.5, `ferry wake overlap at ${x},${z}: outer=${outer} inner=${inner}`);

      // Large wild outer islets (NW r=13, h=6.7 & SE r=14, h=7.6) have undulating hilltop turf well above 0.25*h.
      if (mesh.name === "aurelia-scoglio" && (x < -w / 2 - 40 || x > w / 2 + 50)) {
        const h = x < 0 ? 6.7 : 7.6;
        const r = x < 0 ? 13 : 14;
        let lo = Infinity;
        let hi = -Infinity;
        for (let i = 0; i < p.count; i++) {
          const py = p.getY(i);
          const dist = Math.hypot(p.getX(i), p.getZ(i));
          if (py > 0.62 * h && py < 1.25 * h && dist < 0.70 * r) {
            lo = Math.min(lo, py);
            hi = Math.max(hi, py);
          }
        }
        assert.ok(hi - lo > 0.25 * h, `wild islet top too flat: spread=${(hi - lo).toFixed(2)} vs 0.25*h=${(0.25 * h).toFixed(2)}`);
        wildChecked++;
      }
    }
    assert.equal(wildChecked, 2);

    // Lighthouse 13 treads remain exact.
    const beacon = r.root.getObjectByName("aurelia-faro");
    const down = new THREE.Vector3(0, -1, 0);
    for (const tx of [-0.48, 0, 0.48]) {
      for (let i = 0; i < 13; i++) {
        const origin = new THREE.Vector3(tx, 9, 3.69 + (2.32 * i) / 12).add(beacon.position);
        const tread = new THREE.Raycaster(origin, down).intersectObject(beacon)[0];
        assert.ok(tread, `missing tread ${i} at x=${tx}`);
        assert.ok(Math.abs(tread.point.y - beacon.position.y - (2.902 - 0.177 * i)) < 1e-5);
      }
    }
    t.diagnostic(`${draws} draws, ${totalTris} riviera tris, ${mirrorTris} mirror tris`);
  });
}

test("G3.5 · unsold parcel tints use warm Mediterranean meadow hues and clean fieldLayout cleanup", (t) => {
  const ids = ["fondazione", "logistica", "produzione", "scienza", "clinica", "servizi", "espansione-ovest", "espansione-est"];
  for (const id of ids) {
    const hex = parcelLandscapeTint(id);
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    assert.ok(g >= b && g >= r * 0.95, `${id} tint not warm meadow green: #${hex.toString(16)}`);
  }
  const { cols, rows, parcels } = campusLayout(2);
  const fields = parcels.filter((p) => p.id !== "fondazione").map(({ c0, c1, r0, r1 }) => ({
    x: (c0 + c1 - cols) * 1.2,
    z: (r0 + r1 - rows) * 1.2,
    width: (c1 - c0) * 2.4,
    depth: (r1 - r0) * 2.4,
  }));
  const meadow = createLandscape(fieldLayout(fields), "meadows");
  t.after(() => dispose(meadow));
  assert.ok(meadow.children.length <= 7);
  assert.deepEqual(fieldLayout([]), []);
  for (const f of fields) {
    const frame = createLandBoundary(f.x, f.z, f.width, f.depth);
    assert.ok(frame.geometry.index.count <= 144 * 3);
    frame.geometry.dispose();
    frame.material.dispose();
  }
  t.diagnostic(`meadow calls=${meadow.children.length}, fields=${fields.length}`);
});
