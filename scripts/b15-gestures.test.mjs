import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { socialActing } from "../src/tycoon/art/staffGestures.ts";
import { staffMotionStyle } from "../src/tycoon/art/staffLocomotion.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { pairedCue } from "../src/tycoon/art/staffRoutine.ts";

await loadAsset();

async function stage(t, role = "commercial", repair = false) {
  const id = "Stella", group = new Group();
  const rig = createStaffRig(role, id, "campus", "", repair);
  group.add(rig.root);
  group.rotation.y = .79;
  group.position.set(1, .16, -3);
  const layer = new StaffGlbLayer(new Group());
  assert.ok(await layer.load());
  t.after(() => layer.dispose());
  const person = { role, id, group, rig };
  function sample(dt = .025, reduced = false) {
    layer.update([person], dt, reduced, dt ? 1 : 0);
    const inst = layer.instances.get(id);
    inst.root.updateMatrixWorld(true);
    return inst;
  }
  function beat(kind, progress) {
    const strength = Math.min(1, 6 * progress, 6 * (1 - progress));
    const duration = kind === "greet" ? 1.35 : kind === "farewell" ? .70 : 1.5;
    const time = progress * duration, phase = time * (kind === "speak" || kind === "listen" ? 5 : 6);
    const social = { kind, strength, phase, progress, partnerId: "partner" };
    const task = pairedCue(kind, strength, phase, "hq");
    poseStaffRig(rig, "idle", time, 0, { gesture: "rest", strength: 0, social, task });
    socialActing(rig, social);
    return sample(duration / 60);
  }
  return { rig, sample, beat };
}

const bone = (a, name) => a.skeleton.getBoneByName(name);
const joint = (a, name) => a.clone.worldToLocal(bone(a, name).getWorldPosition(new Vector3()));

test("B15 · the speaking hand opens gradually, settles and follows the wearer's condition", async t => {
  async function point(trait, energy, morale) {
    const { rig, beat } = await stage(t);
    rig.motionStyle = staffMotionStyle(trait, energy, morale);
    const heights = [];
    let last;
    for (let i = 0; i <= 60; i++) {
      const inst = beat("speak", i / 60);
      const hand = joint(inst, "HandR");
      if (last) assert.ok(last.distanceTo(hand) < .055, "no wrist snap at contact or release");
      heights.push(hand.y);
      last = hand;
    }
    const peak = Math.max(...heights);
    assert.ok(peak > heights[10] + .05 && peak > heights[40] + .04);
    assert.ok(heights[60] < .54);
    return peak;
  }
  const energetic = await point("negoziatore", 95, 95);
  assert.ok(energetic > await point("calmo", 95, 95) + .05);
  assert.ok(energetic > await point("negoziatore", 10, 95) + .018);
  assert.ok(energetic > await point("negoziatore", 95, 50) + .006);
});

test("B15 · listener leans in, acknowledges, recovers and freezes during a paused redraw", async t => {
  const { rig, beat, sample } = await stage(t);
  rig.motionStyle = staffMotionStyle("curioso", 84, 95);
  const angles = [];
  for (let i = 0; i <= 60; i++) {
    const inst = beat("listen", i / 60);
    assert.equal(inst.currentClip, "Listen");
    assert.equal(inst.carry, "L");
    const head = bone(inst, "Head");
    angles.push(head.rotation.x);
    if (i === 30) {
      const q = head.quaternion.clone();
      for (let n = 0; n < 8; n++) sample(0);
      assert.deepEqual(head.quaternion.toArray(), q.toArray());
    }
  }
  assert.ok(angles[30] > angles[10] + .17);
  assert.ok(angles[30] > angles[50] + .08);
  assert.ok(Math.abs(angles[0] - angles[60]) < .02);
});

test("B15 · the wave and goodbye keep the case or toolbox in the other hand", async t => {
  for (const [role, repair, held, free] of [["commercial", false, "L", "R"], ["operator", true, "R", "L"]]) {
    const { rig, beat, sample } = await stage(t, role, repair);
    const inst = sample();
    const grip = bone(inst, "Fingers" + held).quaternion.clone();
    for (const kind of ["greet", "farewell"]) {
      let high = 0;
      for (let i = 0; i < 60; i++) {
        const pose = beat(kind, i / 60);
        assert.equal(pose.currentClip, "Wave");
        assert.ok(pose === inst, "no wardrobe change during the wave");
        assert.equal(pose.carry, held);
        assert.ok(grip.angleTo(bone(inst, "Fingers" + held).quaternion) < 1e-5);
        high = Math.max(high, joint(inst, "Hand" + free).y);
        if (i === 24) assert.equal(rig.root.userData.gestureCue.side, repair ? 1 : -1);
      }
      assert.ok(high > .90);
      poseStaffRig(rig, "walking", 1, 1);
      sample(0);
      assert.equal(rig.root.userData.gestureCue, null);
      assert.equal(inst.currentClip, "Walk");
    }
  }
});

test("B15 · a late social turn cannot interrupt work, a seat, a counter or a walk", async t => {
  const { rig } = await stage(t);
  const social = { kind: "greet", strength: 1, phase: 3, progress: .5, partnerId: "other" };
  const data = rig.root.userData;
  for (const pose of ["working", "walking", "support", "resting"]) {
    poseStaffRig(rig, pose, 0, 0);
    data.socialGesture = "greet";
    socialActing(rig, social);
    assert.equal(data.gestureCue, null);
  }
  for (const key of ["workContact", "counterKind", "seatKind"]) {
    poseStaffRig(rig, "idle", 0, 0);
    data[key] = "reserved";
    data.socialGesture = "greet";
    socialActing(rig, social);
    assert.equal(data.gestureCue, null);
    delete data[key];
  }
});
