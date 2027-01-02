import test from "node:test";
import assert from "node:assert/strict";
import { Box3, OrthographicCamera, Vector3 } from "three";
import { cameraOffset } from "../src/tycoon/art/cameraMath.ts";
import { createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";
import { createWallDecorPreview } from "../src/tycoon/art/roomDecor.ts";
import { wallDecorDim } from "../src/tycoon/engine/decorPlan.ts";
import { EQUIPMENT_FOOTPRINTS } from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import { EQUIPMENT_WORLD_SCALE } from "../src/tycoon/engine/interiorGeometry.ts";

for (const [id, name, triangles, cycle, hold, fraction] of [
  ["stazione-specialistica", "verification-stamp", 4240, 2.8, 1.4, 1],
  ["banco-esiti", "result-folder", 3488, 4.2, 2.1, 1],
  ["selettore-linea", "order-shuttle", 3952, 3.4, 1.7, 1],
  ["console-automatica", "network-slider", 4000, 3.8, 1.9, 1],
  ["ripetitore-linea", "relay-lift", 4176, 2.7, 1.35, 1],
  ["banco-supervisione", "plotter-carriage", 3260, 4.6, 2.3, 1],
  ["console-rete", "network-slider", 4476, 3.8, .78, .5],
  ["ripartitore", "splitter-collars", 3892, 2.8, 1.24, 1],
  ["terminale-manutenzioni", "dispatch-ticket", 3604, 2.8, .30, .45],
]) {
  test("G2.4 · " + id + " holds, parks on interruption and stays inside its swept footprint", () => {
    const { asset, stats } = batchEquipment(createProductionAsset(id));
    try {
      const { root, pose } = asset;
      assert.equal(stats.drawParts, 12);
      let faces = 0;
      root.traverseVisible(o => {
        if (o.isMesh) faces += (o.geometry.index ?? o.geometry.attributes.position).count / 3 *
          (o.isInstancedMesh ? o.count : 1);
      });
      assert.equal(faces, triangles);
      const pivot = root.getObjectByName(name);
      const { origin, delta } = pivot.userData.slide;
      const home = new Vector3(...origin);
      const end = home.clone().add(new Vector3(...delta));
      const target = home.clone().lerp(end, fraction);
      for (const t of [hold, hold + .08, hold + cycle]) {
        pose("working", t);
        assert.ok(pivot.position.distanceTo(target) < 1e-6);
      }
      for (const state of ["idle", "offline"]) {
        pose("working", hold);
        pose(state, .7);
        assert.deepEqual(pivot.position, home);
      }
      root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const [limit] = EQUIPMENT_FOOTPRINTS[id];
      const bounds = new Box3();
      let full = false;
      for (let frame = 0; frame <= 128; frame++) {
        pose("working", frame * cycle / 128);
        full ||= pivot.position.distanceTo(end) < 1e-6;
        root.updateMatrixWorld(true);
        bounds.expandByObject(root);
      }
      assert.ok(full);
      assert.ok(Math.max(-bounds.min.x, bounds.max.x) * 2 <= limit.width);
      assert.ok(Math.max(-bounds.min.z, bounds.max.z) * 2 <= limit.depth);
      assert.ok(bounds.max.y <= limit.height);
    } finally { asset.dispose(); }
  });
}

// Same local projection as G2.0, using the shorter of the two playing canvases.
const camera = new OrthographicCamera(-1, 1, 1, -1, .01, 100);
camera.position.copy(cameraOffset(Math.PI / 4));
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
for (const [kind, roomType, key, samples, minWidth, minHeight] of [
  ["documentTray", "verification", "verificationWaiting", [0, 1, 2, 3], 2.1, 1.5],
  ["orderBoard", "plant", "lineSelector", [0, 1, 2], 2.1, 1.5],
  ["signalMap", "automation", "automationSignal", [0, 1, 2], 1.3, 1.5],
  ["networkMap", "energycenter", "networkKw", [0, 3, 5, 9], .80, 2],
  ["serviceKeys", "workshop", "serviceStops", [0, 1, 2], 2.7, 2.5],
]) {
  test("G2.4 · " + kind + " shows delivered results in the reserved slot at play zoom", () => {
    const slot = wallDecorDim(kind);
    for (const count of samples) {
      const preview = createWallDecorPreview(kind, {
        roomType, width: 7.2, depth: 4.8, height: 1.65, occupied: [], windows: false, [key]: count,
      }, true);
      try {
        const panel = preview.root.children[0];
        const size = new Box3().setFromObject(panel, true).getSize(new Vector3());
        assert.ok(size.x <= slot.width && size.y <= slot.height && size.z <= .12);
        assert.equal(panel.userData.signal, count);
        let lit = 0;
        panel.traverseVisible(o => {
          if (!o.isMesh || o.material.color.getHex() !== 0x6ef0ce) return;
          lit++;
          const positions = o.geometry.attributes.position;
          const box = new Box3(), point = new Vector3();
          for (let i = 0; i < positions.count; i++) {
            box.expandByPoint(point.fromBufferAttribute(positions, i)
              .applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
          }
          const px = box.getSize(point).multiplyScalar(561 / 26);
          assert.ok(px.x >= minWidth && px.y >= minHeight, JSON.stringify(px));
        });
        assert.equal(lit, count);
      } finally { preview.dispose(); }
    }
  });
}

test("R7 · the two projections separate, park and remain inside the measured screen envelope", () => {
  const id = "proiettore-comparativo";
  const { asset, stats } = batchEquipment(createProductionAsset(id));
  try {
    assert.equal(stats.drawParts, 14);
    const { root, pose } = asset;
    const upper = root.getObjectByName("forecast-high"), lower = root.getObjectByName("forecast-low");
    const spread = () => {
      root.updateMatrixWorld(true);
      return new Box3().setFromObject(upper).min.y - new Box3().setFromObject(lower).max.y;
    };
    const open = spread();
    pose("working", 0);
    const closed = spread();
    assert.ok(closed > .014 && open - closed > .15);
    for (const t of [2.2, 2.7, 6.2]) {
      pose("working", t);
      assert.equal(spread(), open);
    }
    for (const state of ["idle", "offline"]) {
      pose("working", 4);
      assert.equal(spread(), closed);
      pose(state, 3);
      assert.equal(spread(), open);
    }
    root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
    const [limit] = EQUIPMENT_FOOTPRINTS[id];
    const bounds = new Box3();
    for (let i = 0; i <= 128; i++) {
      pose("working", i / 32);
      assert.ok(spread() > 0);
      bounds.expandByObject(root);
    }
    assert.ok(Math.max(-bounds.min.x, bounds.max.x) * 2 <= limit.width);
    assert.ok(Math.max(-bounds.min.z, bounds.max.z) * 2 <= limit.depth);
    assert.ok(bounds.max.y <= limit.height);
  } finally { asset.dispose(); }
});

test("R7 · wall file shows an empty rack, an amber draft or two completed cards", () => {
  for (const [marketStudying, marketArchived, expected] of [
    [false, false, 0], [true, false, 1], [true, true, 1], [false, true, 2],
  ]) {
    const preview = createWallDecorPreview("scenarioArchive", {
      roomType: "devstudio", width: 7.2, depth: 4.8, height: 1.65, occupied: [], windows: false,
      marketStudying, marketArchived,
    }, true);
    try {
      const panel = preview.root.children[0];
      const slot = wallDecorDim("scenarioArchive");
      const size = new Box3().setFromObject(panel, true).getSize(new Vector3());
      assert.ok(size.x <= slot.width && size.y <= slot.height && size.z <= .12);
      assert.equal(panel.userData.signal, expected);
      const tabs = [];
      panel.traverseVisible(o => {
        if (o.isMesh && [0x6ef0ce, 0xffcb66].includes(o.material.color.getHex()))
          tabs.push(o.material.color.getHex());
      });
      assert.equal(tabs.length, expected);
      for (const tab of tabs) assert.equal(tab === 0x6ef0ce, expected === 2);
    } finally { preview.dispose(); }
  }
});
