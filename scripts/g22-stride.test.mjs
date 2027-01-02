import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { Group, Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { turnStaff } from "../src/tycoon/art/staffLocomotion.ts";

test("G2.2 · compare twelve builds against the unchanged G2.0 sole probe at 60 Hz", () => {
  const metrics = JSON.parse(execFileSync(process.execPath, [
    "--experimental-strip-types", "scripts/g20-cast.mjs", "--reference-10s",
  ]));
  function check(speed, drift, pairs) {
    const m = metrics[speed];
    assert.ok(m, "Missing sole probe " + speed);
    assert.ok(m.intervals[0] >= pairs, speed + " too few planted intervals " + m.intervals);
    assert.ok(m.minY[0] >= -.003 && m.maxY[1] < .15, speed + " shoe excursion " + m.minY);
    assert.ok(m.driftPercent[1] < drift, speed + " contact drift " + m.driftPercent);
    assert.ok(m.lowDriftPercent[1] < drift, speed + " 0.003 threshold " + m.lowDriftPercent);
  }
  check("control-0.8", 3, 45);
  for (const [rate, drift, pairs] of [[1, 8, 9], [2, 10, 5], [4, 56, 5]]) {
    const live = Object.keys(metrics).filter(key => key.startsWith("corridor-" + rate + "x-"));
    assert.equal(live.length, 1, "Expected one live corridor probe at " + rate + "x");
    check(live[0], drift, pairs);
    check("reference-" + rate + "x-" + (5.76 * rate), drift, pairs);
  }
});

async function actor(t) {
  await loadAsset();
  const scene = new Group(), layer = new StaffGlbLayer(scene);
  t.after(() => layer.dispose());
  assert.ok(await layer.load());
  const id = "g20-16", role = "operator", group = new Group(), rig = createStaffRig(role, id, "campus");
  const cast = [{ id, role, group, rig, gait: 1 }];
  const inst = () => layer.instances.get(id);
  const bone = (name) => inst().skeleton.getBoneByName(name);
  const position = (name) => bone(name).getWorldPosition(new Vector3()).sub(group.position);
  const snapshot = () => inst().skeleton.bones.flatMap(b => b.matrix.toArray());
  let age = 0;
  function step({speed = 5.76, rate = 1, yaw = 0, pose = "walking", reduced = false, dt = 1/60} = {}) {
    if (rate && dt) {
      group.position.x += Math.sin(yaw) * speed * dt;
      group.position.z += Math.cos(yaw) * speed * dt;
      group.rotation.y = turnStaff(group.rotation.y, yaw, dt, reduced);
      age += dt;
    }
    poseStaffRig(rig, pose, age, 0);
    const original = group.position.clone();
    layer.update(cast, dt, reduced, Math.min(2, rate));
    scene.updateMatrixWorld(true);
    assert.ok(original.equals(group.position) && original.equals(inst().root.position));
  }
  step({dt: 0});
  return {inst, bone, position, step, snapshot, rig};
}

test("G2.2 · lead a corner, keep the exact paused pose and carry it through the doorway", async t => {
  const {step, position, bone, snapshot, rig, inst} = await actor(t);
  for (let i=0; i<35; i++) step();
  const start = bone("BrowL").position.y;
  for (let i=0; i<5; i++) step({yaw: Math.PI/2});
  assert.ok(bone("Gaze").position.x > .002, "eyes lead into the turn");
  assert.ok(bone("Head").rotation.y > .05 && bone("BrowL").position.y > start + .0005);
  const paused = snapshot(), phase = inst().walkPhase;
  for (let i=0; i<8; i++) step({rate: 0});
  assert.deepEqual(snapshot(), paused);
  const feet = ["FootL","FootR"].map(position);
  rig.root.userData.attire = "lab";
  step({dt: 0});
  assert.equal(phase, inst().walkPhase);
  feet.forEach((v,i) => assert.ok(v.distanceTo(position(i ? "FootR" : "FootL")) < .001));
  for (let i=0; i<28; i++) step({yaw: Math.PI/2});
  assert.ok(Math.abs(bone("Gaze").position.x) < .001);
  assert.notEqual(inst().walkPhase, phase);
  step({reduced: true});
  const reduced = snapshot();
  for (let i=0; i<8; i++) step({speed: 23.04, rate: 4, reduced: true});
  assert.deepEqual(snapshot(), reduced);
});

test("G2.2 · interrupt the transfer before and after the plant without resetting to bind pose", async t => {
  const {step, position, inst} = await actor(t);
  const joints = ["Hips", "FootL", "FootR", "HandL", "HandR", "Head"];
  let previous = joints.map(position);
  function frames(n, options, maxJump) {
    for (let f=0; f<n; f++) {
      step(options);
      const points = joints.map(position);
      for (const [i, p] of points.entries()) {
        const jump = p.distanceTo(previous[i]);
        assert.ok(jump < maxJump, joints[i] + " " + options.pose + " " + f + " jump " + jump);
      }
      previous = points;
    }
  }
  for (const n of [23, 31, 39]) {
    frames(n, {}, .13);
    frames(8, {rate: 2, speed: 11.52}, .24);
    frames(7, {rate: 4, speed: 23.04}, .24);
    frames(4, {speed: 0, pose: "waiting"}, .08);
    frames(4, {}, .13);
    frames(28, {speed: 0, pose: "working"}, .09);
    assert.equal(inst().actions.get("Walk").isScheduled(), false);
    assert.equal(inst().stride.drive, 0);
    assert.ok(["Work","Work_Inspect"].includes(inst().currentClip));
  }
});
