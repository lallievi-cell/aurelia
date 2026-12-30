import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { gaitEnvelope, staffWalkPhase, turnStaff } from "../src/tycoon/art/staffLocomotion.ts";
import { blendStaffPose, captureStaffPose, createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";

// Use the same order as the campus. Sample the shoe meshes drawn by StaffBatch,
// including any pitch, instead of trusting a theoretical foot target.
function actor(role = "operator", repair = false) {
  const rig = createStaffRig(role, "g22-" + role, "campus", "", repair);
  const group = new Group();
  group.add(rig.root);
  const shoes = rig.legs.map(leg => leg.end.getObjectByName("staff-shoe-sole"));
  let time = 0, cycle = 0, gait = 0;
  function frame(speed, heading = 0, reduced = false, dt = 1 / 60) {
    const previous = captureStaffPose(rig);
    const distance = speed * dt;
    time += dt;
    if (speed) {
      group.position.x += Math.sin(heading) * distance;
      group.position.z += Math.cos(heading) * distance;
      group.rotation.y = turnStaff(group.rotation.y, heading, dt, reduced);
    }
    gait = gaitEnvelope(gait, distance, dt, reduced);
    cycle += staffWalkPhase(distance, rig.motionStyle, gait);
    poseStaffRig(rig, speed ? "walking" : "waiting", time, cycle, { gesture: speed ? "walk" : "rest", strength: 0, gait });
    const target = group.position.clone();
    blendStaffPose(rig, previous, dt, reduced);
    assert.ok(group.position.equals(target), "animation must not move the employee");
    group.updateMatrixWorld(true);
    return shoes.map(shoe => {
      const bounds = new Box3().setFromObject(shoe, true);
      assert.ok(bounds.min.y >= -.0001, "sole below floor " + bounds.min.y);
      return shoe.localToWorld(new Vector3(0, -.5, 0));
    });
  }
  return { rig, group, frame };
}

test("G2.2 · the fallback plants both soles without a flurry of steps at corridor speed", () => {
  for (const speed of [.8, 5.76, 11.52, 23.04]) {
    const { frame } = actor();
    let previous = frame(speed);
    const contacts = [0, 0], pairs = [0, 0];
    for (let i = 0; i < 180; i++) {
      const current = frame(speed);
      if (i >= 60) current.forEach((point, side) => {
        if (point.y > 1e-5) return;
        if (previous[side].y > 1e-5) contacts[side]++;
        else {
          pairs[side]++;
          // At 4× the route travels farther in a frame than an entire stance.
          const limit = speed === 23.04 ? .5 * speed / 60 : .001;
          assert.ok(point.distanceTo(previous[side]) < limit, "planted shoe drift");
        }
      });
      previous = current;
    }
    for (const n of contacts) assert.ok(speed <= 5.76 ? n >= 3 && n <= 5 : n >= 7 && n <= 10,
      "contacts per shoe in two seconds " + n);
    for (const n of pairs) assert.ok(n >= 5, "sustained plant missing");
  }
});

test("G2.2 · the fallback looks into a turn, releases the stride and restarts with a loaded hand", () => {
  const { rig, frame } = actor("operator", true);
  for (let i = 0; i < 60; i++) frame(5.76);
  for (let i = 0; i < 4; i++) frame(5.76, Math.PI / 2);
  assert.ok(rig.head.rotation.y > .14, "eyes and chin lead the turn");
  const ranges = rig.arms.map(() => []);
  for (let i = 0; i < 60; i++) {
    frame(5.76, Math.PI / 2);
    rig.arms.forEach((arm, side) => ranges[side].push(arm.pivot.rotation.x));
  }
  const spread = ranges.map(a => Math.max(...a) - Math.min(...a));
  assert.ok(spread[0] < .1 && spread[1] > .25, "only the free arm swings");
  const hip = rig.legs[0].pivot.rotation.x;
  frame(0);
  assert.ok(Math.abs(rig.legs[0].pivot.rotation.x - hip) < .5, "no snap to standing");
  for (let i = 0; i < 40; i++) frame(0);
  assert.ok(Math.abs(rig.legs[0].pivot.rotation.x) < .001);
  for (const speed of [5.76, 11.52, 23.04, 5.76]) {
    for (let i = 0; i < 30; i++) frame(speed, Math.PI / 2, false, 1 / 24);
  }
});

test("G2.2 · reduced fallback keeps the same joints while following the route", () => {
  const { rig, group, frame } = actor("scientist");
  const pose = () => [rig.body, rig.head, ...rig.arms.flatMap(Object.values), ...rig.legs.flatMap(Object.values)]
    .map(node => node.matrix.toArray());
  frame(.8, 0, true);
  const still = pose();
  for (let i = 0; i < 12; i++) {
    frame(i < 6 ? 5.76 : 11.52, Math.PI / 2, true);
    assert.deepEqual(pose(), still);
  }
  assert.ok(group.position.x > 1);
});

test("G2.2 · a zero-time redraw leaves the next footfall unchanged", () => {
  const a = actor(), b = actor();
  for (let i = 0; i < 13; i++) {
    a.frame(5.76);
    b.frame(5.76);
  }
  const before = a.rig.legs.map(l => l.end.matrixWorld.clone());
  for (let i = 0; i < 10; i++) {
    a.frame(5.76, 0, false, 0);
    a.rig.legs.forEach((leg, side) => assert.ok(leg.end.matrixWorld.equals(before[side])));
  }
  assert.deepEqual(a.frame(5.76), b.frame(5.76));
});
