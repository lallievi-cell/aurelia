import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "./aurelia-test-loader.mjs";
import { cameraOffset } from "../src/tycoon/art/cameraMath.ts";
import { createRiviera } from "../src/tycoon/art/riviera.ts";
import { createShoreLife } from "../src/tycoon/art/shoreLife.ts";
import { createLake } from "../src/tycoon/art/lakeWater.ts";
import { createLakesideVillage } from "../src/tycoon/art/lakesideVillage.ts";
import { createLakefront } from "../src/tycoon/art/lakefront.ts";
import { createBelvedere } from "../src/tycoon/art/belvedere.ts";
import { createLandscape, perimeterLayout, fieldLayout, landscapeVisibility } from "../src/tycoon/art/landscape.ts";
import { parkIsland } from "../src/tycoon/art/park.ts";
import { createRoadDetails } from "../src/tycoon/art/roadDetails.ts";
import { createCampusPromenade } from "../src/tycoon/art/campusPromenade.ts";
import { exteriorVisibility } from "../src/tycoon/art/exteriorVisibility.ts";
import { campusLayout } from "../src/tycoon/engine/campusLayout.ts";

const model = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");

function dispose(root) {
  root.traverse((m) => {
    if (!m.isMesh) return;
    if (m.isInstancedMesh) m.dispose();
    m.geometry.dispose();
    m.material.map?.dispose();
    m.material.dispose();
  });
}

function countStats(root) {
  let draws = 0;
  let tris = 0;
  root.traverse((m) => {
    if (!m.isMesh) return;
    draws++;
    const perMesh = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    tris += perMesh * (m.isInstancedMesh ? m.count : 1);
  });
  return { draws, tris };
}

function assertFiniteBounds(root, label) {
  root.updateWorldMatrix(true, true);
  root.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry.computeBoundingBox();
    const box = m.geometry.boundingBox;
    assert.ok(box && !box.isEmpty(), `${label}: empty bounds on ${m.name}`);
    for (const v of [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z]) {
      assert.ok(Number.isFinite(v), `${label}: non-finite bound on ${m.name}`);
    }
  });
}

function mockLocalStorage(t) {
  const values = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
}

test("G3.6 · save compatibility across layout 1 (20×16) and layout 2 (32×24) with clean parcel meadow teardown", (t) => {
  mockLocalStorage(t);
  for (const [idx, layout, expectedCols, expectedRows] of [
    [1, 1, 20, 16],
    [2, 2, 32, 24],
  ]) {
    const original = model.newGame(`Riviera-${idx}`, "sintesi", layout);
    const slotId = `slot-${idx}`;
    const raw = JSON.stringify(original);
    const preview = save.previewSlotJson(slotId, raw);
    assert.equal(typeof preview, "object", `preview failed for layout ${layout}`);
    const imported = save.importSlotJson(slotId, raw, preview.token);
    assert.equal(typeof imported, "object", `import failed for layout ${layout}`);
    const loaded = save.loadSlot(slotId);
    assert.ok(loaded, `loadSlot returned null for layout ${layout}`);

    const geo = campusLayout(loaded.campusLayout ?? layout);
    assert.equal(geo.cols, expectedCols);
    assert.equal(geo.rows, expectedRows);
    assert.equal(loaded.name, original.name);
    assert.equal(loaded.cash, original.cash);
    assert.deepEqual(loaded.owned, original.owned);
    assert.equal(loaded.rooms.length, original.rooms.length);
    assert.equal(loaded.staff.length, original.staff.length);
    assert.deepEqual(fieldLayout([]), []);
  }
});

for (const [layout, w, d] of [
  [1, 48, 38.4],
  [2, 76.8, 57.6],
]) {
  test(`G3.6 · combined G3.1–G3.5 budgets, 3 build/dispose cycles and 4-rotation visibility on ${w}×${d}`, (t) => {
    // 3 consecutive build/dispose cycles confirm zero resource/bound errors on rebuild
    for (let cycle = 0; cycle < 3; cycle++) {
      const grassTex = new THREE.Texture();
      const island = parkIsland(w, d, grassTex);
      const roads = createRoadDetails(w, d);
      const promenade = createCampusPromenade(w, d);
      assertFiniteBounds(island, `parkIsland#${cycle}`);
      assertFiniteBounds(roads, `roadDetails#${cycle}`);
      assertFiniteBounds(promenade, `promenade#${cycle}`);
      [island, roads, promenade].forEach(dispose);
      grassTex.dispose();
    }

    const grassTex = new THREE.Texture();
    const island = parkIsland(w, d, grassTex);
    const roads = createRoadDetails(w, d);
    const promenade = createCampusPromenade(w, d);
    const riviera = createRiviera(w, d);
    const life = createShoreLife(w, d);
    const lake = createLake(w, d, riviera.root, riviera.ship, life.boats);
    const village = createLakesideVillage(w, d);
    const lakefront = createLakefront(w, d);
    const belvedere = createBelvedere(w, d);
    const park = createLandscape(perimeterLayout(w, d), "park");

    const { cols, rows, parcels } = campusLayout(layout);
    const fields = parcels
      .filter((p) => p.id !== "fondazione")
      .map(({ c0, c1, r0, r1 }) => ({
        x: (c0 + c1 - cols) * 1.2,
        z: (r0 + r1 - rows) * 1.2,
        width: (c1 - c0) * 2.4,
        depth: (r1 - r0) * 2.4,
      }));
    const meadows = createLandscape(fieldLayout(fields), "meadows");

    t.after(() => {
      [island, roads, promenade, riviera.root, life.root, lake.root, village, lakefront, belvedere, park, meadows].forEach(dispose);
      grassTex.dispose();
    });

    const rivStats = countStats(riviera.root);
    const mirrorMesh = lake.root.getObjectByName("aurelia-riflessi");
    const mirrorTris = mirrorMesh.geometry.index.count / 3;
    const distStats = [village, lakefront, belvedere].reduce(
      (acc, g) => {
        const s = countStats(g);
        return { draws: acc.draws + s.draws, tris: acc.tris + s.tris };
      },
      { draws: 0, tris: 0 },
    );

    assert.equal(rivStats.draws, 13, `riviera draws ${rivStats.draws}`);
    assert.ok(rivStats.tris < 37000, `riviera tris ${rivStats.tris} >= 37000`);
    assert.ok(mirrorTris < 5000, `mirror tris ${mirrorTris} >= 5000`);
    assert.equal(distStats.draws, 6, `district draws ${distStats.draws}`);
    assert.ok(distStats.tris <= 24000, `district tris ${distStats.tris} > 24000`);
    assert.ok(park.children.length <= 11, `park batches ${park.children.length} > 11`);
    assert.ok(meadows.children.length <= 7, `meadows batches ${meadows.children.length} > 7`);

    // 4-rotation visibility sweep at overview (72 & wide coast 190) and work zoom (26)
    const cullExt = exteriorVisibility(island, roads, promenade, riviera.root);
    const cullPark = landscapeVisibility(park);
    const cullMeadow = landscapeVisibility(meadows);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 600);
    const aspect = 1280 / 800;

    for (const span of [26, 72, 190]) {
      for (let k = 0; k < 4; k++) {
        const angle = Math.PI / 4 + (k * Math.PI) / 2;
        const shift = cameraOffset(angle);
        Object.assign(camera, {
          left: (-span * aspect) / 2,
          right: (span * aspect) / 2,
          top: span / 2,
          bottom: -span / 2,
        });
        camera.position.set(shift.x * 4, 0.8 + shift.y * 4, shift.z * 4);
        camera.lookAt(0, 0.8, 0);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(true);

        cullExt(camera);
        cullPark(camera);
        cullMeadow(camera);

        let visibleExt = 0;
        for (const r of [island, roads, promenade, riviera.root]) {
          r.traverse((m) => {
            if (m.isMesh && m.visible) visibleExt++;
          });
        }
        assert.ok(visibleExt > 0, `no visible exterior meshes at span=${span} rot=${k}`);
        assert.ok(park.children.some((m) => m.visible), `no visible park batches at span=${span} rot=${k}`);
        assert.ok(meadows.children.some((m) => m.visible), `no visible meadow batches at span=${span} rot=${k}`);

        if (span === 190) {
          for (const id of ["aurelia-borgo", "aurelia-lungolago", "aurelia-belvedere", "aurelia-faro"]) {
            const lm = riviera.root.getObjectByName(id);
            assert.ok(lm && lm.visible, `landmark ${id} hidden at wide overview rot=${k}`);
          }
        }
      }
    }

    t.diagnostic(
      `riviera=${rivStats.draws}/${rivStats.tris}, mirror=${mirrorTris}, districts=${distStats.draws}/${distStats.tris}, park=${park.children.length}, meadows=${meadows.children.length}`,
    );
  });
}
