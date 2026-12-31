import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Raycaster, Vector3 } from "three";
import { createLakesideVillage } from "../src/tycoon/art/lakesideVillage.ts";
import { createLakefront } from "../src/tycoon/art/lakefront.ts";
import { createBelvedere } from "../src/tycoon/art/belvedere.ts";
import { createRiviera } from "../src/tycoon/art/riviera.ts";
import { createShoreLife } from "../src/tycoon/art/shoreLife.ts";
import { createLake } from "../src/tycoon/art/lakeWater.ts";

const ray = new Raycaster(new Vector3(0, 20, 0), new Vector3(0, -1, 0));

function top(group, x, z) {
  const o = group.position;
  ray.ray.origin.set(o.x + x, 20, o.z + z);
  const hits = ray.intersectObject(group.children[0], false);
  assert.ok(hits.length > 0, `gap in ${group.name} at ${x},${z}`);
  return hits[0].point.y - o.y;
}

function dispose(root) {
  root.traverse((m) => {
    if (!m.isMesh) return;
    if (m.isInstancedMesh) m.dispose();
    m.geometry.dispose();
    m.material.map?.dispose();
    m.material.dispose();
  });
}

for (const [w, d] of [[48, 38.4], [76.8, 57.6]]) {
  test(`G3.4 · 6 district draws, <= 24k combined triangles, and zero extra mirror tris on ${w}×${d}`, (t) => {
    const village = createLakesideVillage(w, d);
    const pier = createLakefront(w, d);
    const plaza = createBelvedere(w, d);
    const riviera = createRiviera(w, d);
    const life = createShoreLife(w, d);
    const lake = createLake(w, d, riviera.root, riviera.ship, life.boats);
    t.after(() => [village, pier, plaza, riviera.root, life.root, lake.root].forEach(dispose));

    let draws = 0;
    let triangles = 0;
    for (const group of [village, pier, plaza]) {
      group.updateMatrixWorld(true);
      assert.equal(group.children.length, 2, `${group.name} must stay 2 draws`);
      for (const m of group.children) {
        assert.ok(!m.castShadow && !m.userData.type && !Array.isArray(m.material));
        const { attributes: a, index } = m.geometry;
        assert.equal(a.position.count, a.color.count);
        for (const attr of Object.values(a)) {
          assert.ok(attr.array.every(Number.isFinite), `${m.name} has non-finite attribute`);
        }
        if (index) assert.ok(index.array.every((idx) => idx < a.position.count));
        const bounds = new Box3().setFromObject(m);
        assert.ok(bounds.max.z < -d / 2 || bounds.min.x > w / 2 || bounds.max.x < -w / 2);
        draws++;
        triangles += (index?.count ?? a.position.count) / 3;
      }
    }
    const mirror = lake.root.getObjectByName("aurelia-riflessi");
    const mirrorTris = mirror.geometry.index.count / 3;
    assert.equal(draws, 6);
    assert.ok(triangles <= 24000, `combined district triangles ${triangles} > 24000`);
    assert.ok(mirrorTris < 5000, `lake reflection triangles ${mirrorTris} >= 5000`);
    t.diagnostic(`${draws} draws, ${triangles} district tris, ${mirrorTris} mirror tris`);
  });

  test(`G3.4 · Borgo staggered facades, sunlit alleys, clear promenade and NE bridge mouth on ${w}×${d}`, (t) => {
    const village = createLakesideVillage(w, d);
    t.after(() => dispose(village));
    village.updateMatrixWorld(true);
    const half = w / 2 - 2.22;
    const marker = top(village, -1.38, -2.87);
    assert.ok(marker > 12 && marker < 12.5);

    // Count distinct open alleys crossing z = -2.87 on both wings.
    let alleys = 0;
    let inAlley = false;
    let maxBuilt = 0;
    for (let x = -half + 0.5; x <= half - 0.5; x += 0.25) {
      if (Math.abs(x) < 4.2) {
        inAlley = false;
        continue;
      }
      const h = top(village, x, -2.87);
      assert.ok(h < marker, `roofline exceeded campanile at x=${x}`);
      if (h > 3.5) maxBuilt = Math.max(maxBuilt, h);
      // Only count interior gaps between houses (ignore open plaza outside outer anchor house)
      const isOuter = Math.abs(x) > (w > 60 ? 33.4 : 20.6);
      if (!isOuter && h < 0.25) {
        if (!inAlley) alleys++;
        inAlley = true;
      } else if (h > 2.5) {
        inAlley = false;
      }
    }
    const minAlleys = w > 60 ? 4 : 2;
    assert.ok(maxBuilt > 3.5, "expected solid house rooflines");
    assert.ok(alleys >= minAlleys, `expected >= ${minAlleys} Borgo alleys, found ${alleys}`);

    // Verify genuine depth stagger along z = 1.25 (projecting houses vs recessed facades).
    let projectingHits = 0;
    let recessedHits = 0;
    for (const sign of [-1, 1]) {
      const spanEnd = w > 60 ? 33.0 : 20.0;
      for (let dist = 5.5; dist <= spanEnd; dist += 1.0) {
        const yBack = top(village, sign * dist, -2.87);
        if (yBack < 2.5) continue;
        const yFront = top(village, sign * dist, 1.05);
        if (yFront > 2.5) projectingHits++;
        else recessedHits++;
      }
    }
    assert.ok(projectingHits >= 4 && recessedHits >= 4, `stagger check failed: projecting=${projectingHits} recessed=${recessedHits}`);

    // Clear promenade lane and NE footpath bridge arrival mouth.
    for (let i = 0; i <= 80; i++) {
      const x = ((i / 80) - 0.5) * (w - 6);
      assert.ok(top(village, x, 3.65) < 0.1, `promenade blocked at x=${x}`);
    }
    for (let x = half - 1.8; x <= half - 0.1; x += 0.34) {
      for (let z = 3.65; z <= 5.15; z += 0.3) {
        const y = top(village, x, z);
        assert.ok(y < 0.1, `NE bridge mouth blocked at ${x.toFixed(2)},${z.toFixed(2)} y=${y.toFixed(3)}`);
      }
    }
    t.diagnostic(`${alleys} sunlit alleys, projecting=${projectingHits}, recessed=${recessedHits}`);
  });

  test(`G3.4 · Lungolago walker lanes, steps, bay returns and Belvedere anchor on ${w}×${d}`, (t) => {
    const pier = createLakefront(w, d);
    const plaza = createBelvedere(w, d);
    t.after(() => [pier, plaza].forEach(dispose));
    pier.updateMatrixWorld(true);
    plaza.updateMatrixWorld(true);

    const end = d / 2 - 1.65;
    for (let i = 0; i <= 60; i++) {
      const z = ((i / 60) - 0.5) * (d - 4);
      for (const lane of [1.32, 1.9, 2.50]) {
        const y = top(pier, lane, z);
        assert.ok(y >= 0.1 && y < 0.143, `quay blocked at ${lane},${z} y=${y}`);
      }
    }
    assert.ok(top(pier, 4.68, 0) > 3, "boathouse roof missing");
    for (let step = 0; step < 10; step++) {
      const y = top(pier, -0.19 - 0.38 * step, 0);
      assert.ok(Math.abs(y - (0.105 - 0.1595 * (step + 1))) < 1e-4, `step ${step} mismatch`);
    }
    const pierBox = new Box3().setFromObject(pier.children[0]);
    assert.ok(pierBox.min.z < -end - 0.8 && pierBox.max.z > end + 0.8, "missing bay-end returns/boulders");

    assert.ok(top(plaza, 14.86, 15.2) > 2.6, "pergola missing");
    for (let i = 0; i <= 8; i++) {
      const s = 8.45 + i * 0.1625;
      const y = top(plaza, s, s);
      assert.ok(y > -0.02 && y < 0.05, `diagonal Belvedere access blocked at s=${s}`);
    }
    const plazaBox = new Box3().setFromObject(plaza.children[0]);
    assert.ok(plazaBox.max.x > w / 2 + 16.75 && plazaBox.max.z > d / 2 + 16.75, "missing Belvedere headland rocks");
    t.diagnostic(`pier Z=[${pierBox.min.z.toFixed(2)}, ${pierBox.max.z.toFixed(2)}], plaza max=[${(plazaBox.max.x - w/2).toFixed(2)}, ${(plazaBox.max.z - d/2).toFixed(2)}]`);
  });
}
