import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { ISLAND_BASE_Y, coastMetrics, islandElevation } from "../src/tycoon/art/coastProfile.ts";
import { parkIsland } from "../src/tycoon/art/park.ts";
import { createLake } from "../src/tycoon/art/lakeWater.ts";
import { createRiviera } from "../src/tycoon/art/riviera.ts";
import { perimeterLayout } from "../src/tycoon/art/landscape.ts";
import { exteriorVisibility } from "../src/tycoon/art/exteriorVisibility.ts";
import { exteriorSitePlan } from "../src/tycoon/art/exteriorArchitecture.ts";
import { roadLayout } from "../src/tycoon/art/roadNetwork.ts";

const MAPS = [
  [48, 38.4],
  [76.8, 57.6],
];

function disposeGroup(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh) o.dispose();
    o.geometry.dispose();
    o.material.map?.dispose();
    o.material.dispose();
  });
}

test("G3.1 · organic shoreline has clear coves, headlands, straight west quay, and safe water channels", (t) => {
  for (const [w, d] of MAPS) {
    const cx = w / 2 + 3;
    const cz = d / 2 + 3;
    let minR = Infinity;
    let maxR = -Infinity;
    let minRock = Infinity;
    let maxRock = -Infinity;
    let maxEastShore = -Infinity;

    for (let i = 0; i < 360; i++) {
      const a = (i * 2 * Math.PI) / 360;
      const px = (cx + 20) * Math.cos(a);
      const pz = (cz + 20) * Math.sin(a);
      const m = coastMetrics(w, d, px, pz);
      minR = Math.min(minR, m.radius);
      maxR = Math.max(maxR, m.radius);
      minRock = Math.min(minRock, m.rockiness);
      maxRock = Math.max(maxRock, m.rockiness);
      if (Math.abs(pz) < d / 2 - 1 && px > w / 2) {
        maxEastShore = Math.max(maxEastShore, cx + m.radius + m.bankWidth);
      }
    }

    assert.ok(maxR - minR >= 5.5, `island too uniform on ${w}: ${minR.toFixed(2)}..${maxR.toFixed(2)}`);
    assert.ok(minRock < 0.05 && maxRock > 0.9, `missing sandy cove or rocky cape on ${w}`);
    assert.ok(maxEastShore < w / 2 + 26.0, `east shore too close to dinghy lane: ${maxEastShore.toFixed(2)}`);

    // West lakefront quay must stay flush at R = 20 along the entire promenade.
    for (let z = -d / 2 + 2; z <= d / 2 - 2; z += 1.5) {
      const q = coastMetrics(w, d, -w / 2 - 23, z);
      assert.ok(Math.abs(q.radius - 20) < 0.01, `quay radius drifted at z=${z}: ${q.radius}`);
      assert.ok(q.rockiness < 0.01, `quay rockiness non-zero at z=${z}: ${q.rockiness}`);
    }

    t.diagnostic(`${w}x${d}: R ${minR.toFixed(2)}..${maxR.toFixed(2)}, eastMaxOffset ${(maxEastShore - w / 2).toFixed(2)}`);
  }
});

test("G3.1 · micro-relief stays strictly flat across playable campus/roads/landmarks and rises on scenic capes", () => {
  for (const [w, d] of MAPS) {
    const hw = w / 2;
    const hd = d / 2;
    const site = exteriorSitePlan(w, d);

    // Playable campus tiles must stay completely flat at ISLAND_BASE_Y.
    for (let x = -hw; x <= hw; x += 4) {
      for (let z = -hd; z <= hd; z += 4) {
        assert.equal(islandElevation(w, d, x, z), ISLAND_BASE_Y);
      }
    }

    // Roads, roundabouts, parking, village plaza, utility yard, quay and belvedere stay flat.
    const net = roadLayout(w, d);
    const flatPoints = [
      [0, hd + 4.2],
      [net.sw.x, net.sw.z],
      [net.se.x, net.se.z],
      [net.ne.x, net.ne.z],
      [site.parking.x, site.parking.z],
      [site.utilities.x, site.utilities.z],
      [0, -hd - 15],
      [-hw - 21.1, 0],
      [hw + 12, hd + 12],
    ];
    for (const [x, z] of flatPoints) {
      assert.equal(islandElevation(w, d, x, z), ISLAND_BASE_Y, `built area not flat at ${x},${z}`);
    }

    // Coastal hills must rise measurably on the scenic headlands, yet stay below raycast ceiling (y <= 0.93).
    const nwPoint = coastMetrics(w, d, -hw - 16, -hd - 16);
    const maxRise = Math.max(
      islandElevation(w, d, -hw - 11, -hd - 11),
      islandElevation(w, d, -hw - 14, -hd - 14),
      islandElevation(w, d, -hw - 12, -hd - 16),
      islandElevation(w, d, -hw - 16, -hd - 12),
    );
    assert.ok(nwPoint.rockiness > 0.8);
    assert.ok(maxRise >= ISLAND_BASE_Y + 0.55, `NW cape hill too flat: ${maxRise.toFixed(3)}`);
    assert.ok(maxRise <= 0.95, `hill exceeds raycast ceiling: ${maxRise.toFixed(3)}`);
  }
});

test("G3.1 · parkIsland keeps 2 meshes, upward normals, safe budgets, east/ferry clearances and culling", (t) => {
  for (const [w, d] of MAPS) {
    const grass = new THREE.Texture();
    const park = parkIsland(w, d, grass);
    t.after(() => {
      disposeGroup(park);
      grass.dispose();
    });

    assert.equal(park.children.length, 2);
    const [lawn, bank] = park.children;
    const lawnTri = lawn.geometry.index.count / 3;
    const bankTri = bank.geometry.index.count / 3;
    const totalTri = lawnTri + bankTri;
    assert.ok(totalTri <= 14000, `parkIsland triangles over budget: ${totalTri}`);

    // All lawn normals must face upward (+Y), and every attribute finite.
    const ln = lawn.geometry.getAttribute("normal");
    for (let i = 0; i < ln.count; i++) {
      assert.ok(ln.getY(i) > 0.4, `inverted or vertical lawn normal at vertex ${i}`);
    }
    for (const mesh of [lawn, bank]) {
      for (const attr of Object.values(mesh.geometry.attributes)) {
        assert.ok(attr.array.every(Number.isFinite));
      }
    }

    // Check bank outer vertices keep clear of east sailing dinghy lane.
    const bp = bank.geometry.getAttribute("position");
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i);
      const z = bp.getZ(i);
      if (x > w / 2 + 10 && Math.abs(z) < d / 2 - 1.5) {
        assert.ok(x < w / 2 + 26.2, `east bank encroaches on dinghy lane: x=${x.toFixed(2)}, z=${z.toFixed(2)}`);
      }
    }

    // Every perimeter piece sits on top of lawn.
    const ray = new THREE.Raycaster();
    park.updateMatrixWorld(true);
    for (const p of perimeterLayout(w, d)) {
      ray.set(new THREE.Vector3(p.x, 2, p.z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(lawn);
      assert.ok(hit.length > 0, `perimeter piece unsupported: ${p.part} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
      if (p.part === "bed") {
        const delta = p.y - hit[0].point.y;
        assert.ok(delta <= 0.06 && delta >= -0.10, `tree bed misaligned at ${p.x.toFixed(1)},${p.z.toFixed(1)}: lawn=${hit[0].point.y.toFixed(3)} bed=${p.y.toFixed(3)}`);
      } else if (p.part === "trunk" && p.sx > 0.15) {
        const delta = p.y - p.sy / 2 - hit[0].point.y;
        assert.ok(delta <= 0.06 && delta >= -0.10, `trunk base misaligned at ${p.x.toFixed(1)},${p.z.toFixed(1)}: lawn=${hit[0].point.y.toFixed(3)} base=${(p.y - p.sy / 2).toFixed(3)}`);
      }
    }

    // Tight interior camera culls bank via exteriorVisibility.
    const cull = exteriorVisibility(park);
    const cam = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 500);
    cam.position.set(10, 14, 10);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    cull(cam);
    assert.equal(bank.visible, false);

    t.diagnostic(`${w}x${d}: lawn ${lawnTri} tri, bank ${bankTri} tri, total ${totalTri} tri`);
  }
});

test("G3.1 · lakeWater exposes campus uniform, keeps 2 draws, honors low tier and inland culling", () => {
  for (const [w, d] of MAPS) {
    const r = createRiviera(w, d);
    const lake = createLake(w, d, r.root, r.ship);
    try {
      assert.equal(lake.root.children.length, 2);
      const surface = lake.root.children[1];
      assert.equal(surface.name, "aurelia-superficie");
      assert.deepEqual(surface.material.uniforms.campus.value.toArray(), [w, d]);
      assert.match(surface.material.fragmentShader, /coastProfile/);

      const inland = new THREE.OrthographicCamera(-8, 8, 8, -8, 0.1, 500);
      inland.position.set(20, 26, 20);
      inland.lookAt(0, 0, 0);
      inland.updateMatrixWorld(true);
      lake.prepare(inland, "balanced");
      assert.equal(lake.root.visible, false);

      const wide = new THREE.OrthographicCamera(-120, 120, 90, -90, 0.1, 500);
      wide.position.set(80, 96, 80);
      wide.lookAt(0, 0, 0);
      wide.updateMatrixWorld(true);
      lake.prepare(wide, "low");
      assert.equal(lake.root.visible, true);
      assert.equal(lake.evidence().reflections, false);
      assert.equal(surface.material.uniforms.detail.value, false);
    } finally {
      disposeGroup(r.root);
      disposeGroup(lake.root);
    }
  }
});
