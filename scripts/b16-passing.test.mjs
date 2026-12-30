import assert from "node:assert/strict";
import test from "node:test";
import { Group, OrthographicCamera, Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { posePassing } from "../src/tycoon/art/staffPassing.ts";

await loadAsset();

async function stage(t, role = "operator", repair = false, attire = "campus") {
  const id = "Crossing-" + role, rig = createStaffRig(role, id, attire, "", repair);
  const group = new Group();
  group.position.set(1, .16, -2);
  group.rotation.y = Math.PI * .83;
  group.add(rig.root);
  const parent = new Group(), layer = new StaffGlbLayer(parent);
  t.after(() => layer.dispose());
  assert.ok(await layer.load());
  const actor = { id, rig, role, group };
  const frame = (cue, delta = 0, reduced = false, camera) => {
    posePassing(rig,cue);
    layer.update([actor],delta,reduced,delta ? 1 : 0,camera);
    parent.updateMatrixWorld(true);
    return layer.instances.get(id);
  };
  poseStaffRig(rig,"walking",.4,1,{ gesture:"walk",strength:0,gait:1 });
  return { rig, group, layer, frame };
}

const cue = (side, kind = "greet", progress = .48) => ({ kind, side, progress });
const bone = (actor,name) => actor.skeleton.getBoneByName(name);
const joint = (actor,name) => actor.clone.worldToLocal(bone(actor,name).getWorldPosition(new Vector3()));
const fallbackHand = (rig,side) => rig.body.worldToLocal(rig.arms[side > 0 ? 1 : 0].end.getWorldPosition(new Vector3()));

test("B16 · passing glance leads a compact greeting and the reply is a nod, on either side", async t => {
  const {rig,frame} = await stage(t);
  for (const side of [-1,1]) {
    const inst = frame(null), at = name => joint(inst,name);
    const hand = side > 0 ? "HandL" : "HandR", far = side > 0 ? "HandR" : "HandL";
    const start = at(hand), still = at(far), fallback = fallbackHand(rig,side);
    const head = bone(inst,"Head"), yaw = head.rotation.y, pitch = head.rotation.x;
    const pupil = rig.face.eyes[0].getObjectByName("staff-eye-pupil");
    const x = pupil.position.x, baseline = inst.gaze.position.x;
    frame(cue(side,"greet",.09));
    assert.ok((inst.gaze.position.x - baseline)*side > .001);
    assert.ok((pupil.position.x - x)*side > .02);
    assert.ok(at(hand).distanceTo(start) < 1e-6);
    frame(cue(side));
    assert.equal(inst.currentClip,"Walk");
    assert.ok((head.rotation.y - yaw)*side > .25);
    assert.ok(at(hand).y > start.y + .06 && at(hand).z > .09);
    assert.ok(Math.abs(at(hand).x) < .33 && at(hand).z < .26, "wrist stays close to the torso");
    assert.ok(at(far).distanceTo(still) < 1e-6);
    assert.ok(fallbackHand(rig,side).y > fallback.y + .1);
    frame(cue(side,"thank"));
    assert.ok(head.rotation.x > pitch + .12);
    assert.ok(at(hand).distanceTo(start) < 1e-6);
    frame(cue(side,"greet",1));
    assert.equal(rig.root.userData.passing,null);
    assert.ok(Math.abs(head.rotation.y - yaw) < 1e-6);
    assert.ok(Math.abs(inst.gaze.position.x - baseline) < 1e-6);
    assert.equal(pupil.position.x,x);
  }
});

test("B16 · loaded hands keep their case, clipboard or tools through a passing gesture", async t => {
  for (const [role,repair,held] of [["commercial",false,1],["qa",false,1],["operator",true,-1]]) {
    const {rig,frame} = await stage(t,role,repair);
    const inst = frame(null), suffix = held > 0 ? "L" : "R";
    const prop = joint(inst,"Hand"+suffix);
    const grip = bone(inst,"Fingers"+suffix).quaternion.clone();
    const fallback = fallbackHand(rig,held);
    for (const side of [held,-held]) for (const kind of ["greet","yield","thank"]) {
      assert.ok(frame(cue(side,kind)) === inst);
      assert.equal(inst.occupiedHand,suffix);
      assert.ok(joint(inst,"Hand"+suffix).distanceTo(prop) < 1e-6);
      assert.ok(grip.angleTo(bone(inst,"Fingers"+suffix).quaternion) < 1e-5);
      assert.ok(fallbackHand(rig,held).distanceTo(fallback) < 1e-6);
    }
  }
});

test("B16 · walk phase, soles and idle yield remain stable on pause, culling and reduced motion", async t => {
  const {rig,frame,group,layer} = await stage(t), control = await stage(t);
  const away = new OrthographicCamera(-3,3,3,-3,.1,100);
  away.position.set(50,5,0);
  away.lookAt(50,0,0);
  away.updateMatrixWorld(true);
  for (let i=0;i<60;i++) {
    group.position.z = control.group.position.z = -2 + i*.019;
    const actual = frame(cue(-1,"greet",i/60),1/60,false,i>8&&i<26?away:undefined);
    const expected = control.frame(null,1/60);
    assert.equal(actual.walkPhase, expected.walkPhase);
    if (i>8&&i<26) {
      assert.equal(layer.frameStats().posed,0);
      continue;
    }
    for (const foot of ["FootL","FootR"]) {
      assert.ok(joint(actual,foot).distanceTo(joint(expected,foot)) < 1e-6);
    }
  }
  poseStaffRig(rig,"idle",0,0);
  const inst = frame(null);
  const idle = bone(inst,"Head").quaternion.clone();
  frame(cue(1,"yield"));
  const stopped = bone(inst,"Head").quaternion.clone(), fallback = rig.head.quaternion.clone();
  assert.ok(stopped.angleTo(idle) > .25);
  for (let i=0;i<8;i++) {
    frame(cue(1,"yield"));
    assert.deepEqual(bone(inst,"Head").quaternion.toArray(),stopped.toArray());
    assert.deepEqual(rig.head.quaternion.toArray(),fallback.toArray());
  }
  frame(cue(1,"yield"),0,true);
  assert.ok(idle.angleTo(bone(inst,"Head").quaternion) < .001);
  assert.equal(inst.gaze.position.x,0);
  frame(null);
  assert.ok(Math.abs(rig.head.rotation.y) < .05);
});

test("B16 · appointments and interactions take priority over a late passing cue", async t => {
  const {rig,frame} = await stage(t);
  const data = rig.root.userData;
  frame(cue(1));
  poseStaffRig(rig,"working",1,0);
  const work = rig.head.quaternion.clone();
  frame(cue(-1));
  assert.equal(data.passing,null);
  assert.deepEqual(rig.head.quaternion.toArray(),work.toArray());
  for (const key of ["visitor","seatKind","counterKind","socialGesture","gestureCue","workContact"]) {
    poseStaffRig(rig,"idle",1,0);
    data[key]=true;
    posePassing(rig,cue(1));
    assert.equal(data.passing,null,key);
    delete data[key];
  }
});
