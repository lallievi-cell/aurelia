import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Group, MeshStandardMaterial, Raycaster, Vector3 } from "three";
import { DECOR_CATALOG, decorZoneBlock } from "../src/tycoon/engine/roomComfort.ts";
import { attachWallDecor, createRoomDecor, decorFloorKind, decorWallKind } from "../src/tycoon/art/roomDecor.ts";
import { moulding } from "../src/tycoon/art/decorFinish.ts";

const rooms = ["hq", "pilot", "plant", "verification", "qc", "discovery", "warehouse", "automation", "energycenter", "power", "workshop",
  "classroom", "hr", "meeting", "cafe", "arcade", "wellness", "lounge", "proto", "devstudio"];

function mount(item) {
  const roomType = rooms.find(room => !decorZoneBlock(room, item));
  const options = { roomType, width: 7.2, depth: 7.2, height: 2, windows: false, occupied: [],
    marketArchived: true, verificationWaiting: 2, lineSelector: 2, networkKw: 5, serviceStops: 2, extraDecor: [item.id] };
  const owned = group => group.userData.ownedIndex === 0;
  if (item.placement === "floor") return createRoomDecor(options).floorProps.find(owned);
  const shell = new Group();
  for (const side of ["N", "E", "S", "W"]) {
    const wall = new Group(), upper = new Group();
    wall.name = "envelope-" + side;
    upper.name = "upper";
    wall.add(upper);
    shell.add(wall);
  }
  attachWallDecor(shell, options);
  return shell.getObjectsByProperty("type", "Group").find(owned);
}

test("G2.6 · all 60 mounted reliefs carry local satin coordinates while LEDs keep the stock shader", () => {
  assert.equal(DECOR_CATALOG.length, 60);
  let emitted = 0, frames = 0;
  for (const item of DECOR_CATALOG) {
    const model = mount(item);
    const kind = item.placement === "floor" ? decorFloorKind(item.id) : decorWallKind(item.id);
    assert.ok(model?.getObjectByName("atelier-" + kind)?.isMesh, item.id);
    model.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      const mat = mesh.material;
      if (mat.emissive.getHex() || mat.transparent) {
        assert.equal(mat.onBeforeCompile, MeshStandardMaterial.prototype.onBeforeCompile, item.id);
        emitted++;
        return;
      }
      const { position, decorCoord } = mesh.geometry.attributes;
      assert.equal(decorCoord?.count, position.count, item.id);
      assert.ok(decorCoord.normalized && decorCoord.array instanceof Uint8Array);
      assert.equal(decorCoord.itemSize, 3);
      assert.equal(mat.customProgramCacheKey(), "aurelia-decor-satin-v1");
      if (mesh.name === "decor-moulding") {
        assert.ok(position.count / 3 <= 80 && mat.vertexColors);
        frames++;
      }
    });
  }
  assert.ok(emitted >= 7 && frames >= 16);
});

test("G2.6 · the bevel fits its slot and can be picked on all four rails without filling the aperture", () => {
  const frame = moulding(.46, .36, .056, .022, new MeshStandardMaterial());
  const bounds = new Box3().setFromObject(frame, true);
  assert.ok(bounds.min.distanceTo(new Vector3(-.23, -.18, 0)) < 1e-6);
  assert.ok(bounds.max.distanceTo(new Vector3(.23, .18, .056)) < 1e-6);
  const hits = (x, y) => new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(frame);
  for (const side of [1, -1]) {
    assert.ok(hits(.221 * side, 0).length);
    assert.ok(hits(0, .171 * side).length);
  }
  assert.equal(hits(0, 0).length, 0);
});
