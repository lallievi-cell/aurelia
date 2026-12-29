import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createRoomEnvelope, SHELL_SIDES, WALL_THICKNESS } from "../src/tycoon/art/roomEnvelope.ts";
import { floorMarks, roomFloorFinish } from "../src/tycoon/art/floorCharacter.ts";
import { wallDecorCandidates } from "../src/tycoon/engine/decorPlan.ts";

test("B1 · insulated seams are unique to normal cold-room floors", () => {
  const finish = roomFloorFinish("cold", true);
  assert.equal(finish.finish, "resin");
  assert.equal(finish.surface, "insulated");
  assert.equal(roomFloorFinish("cold", false).surface, undefined);
  assert.equal(roomFloorFinish("sterile", true).surface, undefined);
  const marks = floorMarks(finish.surface);
  assert.ok(marks.length && marks.length < 50);
  for (const {x, y, w, h, gray} of marks) {
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1 && y + h <= 1);
    assert.ok(gray >= 200 && gray <= 255);
  }
});

test("B1 · fan cassettes share the cutaway wall batch and leave every picture mount clear", () => {
  const ray = new THREE.Raycaster();
  for (const level of [1, 2, 3]) for (const side of SHELL_SIDES) {
    const plan = {
      roomType: "cold", level, width: 7.2, depth: 4.8, height: 1.65 + .32 * (level - 1),
      windows: true, online: true, accent: "#2C8CC4", occupied: [], door: {side, offset: -1.2},
    };
    const shell = createRoomEnvelope(plan);
    const materials = new Set();
    try {
      assert.deepEqual(shell.glazing, []);
      const spots = wallDecorCandidates(plan, "stampa-stratificata");
      for (const s of SHELL_SIDES) {
        const wall = shell.root.getObjectByName("envelope-" + s);
        const upper = wall.getObjectByName("upper");
        assert.equal(upper.children.length, 1);
        const inside = s === "N" || s === "E" ? 1 : -1;
        // Test in wall-local coordinates before the first scene transform.
        function depth(x, y) {
          ray.set(new THREE.Vector3(x, y, inside * .3), new THREE.Vector3(0, 0, -inside));
          return ray.intersectObjects(upper.children, false)[0]?.point.z * inside;
        }
        if (s === side) {
          assert.ok(Number.isNaN(depth(plan.door.offset, .965)));
          continue;
        }
        const mounts = spots.filter(p => p.side === s).sort((a, b) => a.x - b.x);
        assert.ok(mounts.length >= 2);
        // The boss of the Blender insert protrudes from both mirrored walls.
        assert.ok(depth(mounts[0].x + .61, .965) > WALL_THICKNESS / 2 + .04);
        for (const p of mounts) for (const dx of [-.29, 0, .29]) for (const dy of [-.2, 0, .2]) {
          assert.ok(Math.abs(depth(p.x + dx, p.y + dy) - WALL_THICKNESS / 2) < 1e-5);
        }
      }
      for (const i of [1, 3, 5, 7]) {
        shell.setViewAngle(i * Math.PI / 4);
        const visible = [];
        shell.root.traverseVisible(o => {if (o.isMesh) visible.push(o)});
        assert.equal(visible.length, 6);
      }
    } finally {
      shell.root.traverse(o => {if (o.isMesh) {o.geometry.dispose(); materials.add(o.material)}});
      materials.forEach(m => m.dispose());
    }
  }
});
