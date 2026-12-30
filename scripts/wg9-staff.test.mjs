import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Group, Quaternion, Raycaster, Vector3 } from "three";
import {
  StaffGlbLayer,
  createStaffGlbPortraitAsset,
  loadStaffGlbTemplate,
} from "../src/tycoon/art/staffGlb.ts";
import { walkPerformance } from "../src/tycoon/art/staffPerformance.ts";
import { staffWalkStyle } from "../src/tycoon/art/staffIdentity.ts";
import { staffGlbProportions, staffGlbVisibility } from "../src/tycoon/art/staffGlbConfig.ts";

// Route the game's request to the actual local file. Keep the loader, clip
// processing and shared portrait cache intact. Node skips decoding atlas pixels
// which the staff layer replaces with a palette texture anyway.
async function loadAsset() {
  const bytes = await readFile(new URL("../public/models/staff_character.glb", import.meta.url));
  const asset = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
  const web = {
    window: {},
    self: globalThis,
    ProgressEvent: Event,
    createImageBitmap: async () => ({ width: 16, height: 1 }),
    Request: class extends Request {
      constructor(url, init) {
        super(String(url).split("?")[0] === "/models/staff_character.glb" ? asset : url, init);
      }
    },
  };
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  try {
    Object.assign(globalThis, web);
    const template = await loadStaffGlbTemplate();
    assert.ok(template, "the deployed GLB must load");
    return template;
  } finally {
    URL.revokeObjectURL(asset);
    for (const key of Object.keys(web)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else delete globalThis[key];
    }
  }
}

const template = await loadAsset();

function operator(id, attire = "campus") {
  const root = new Group();
  root.userData = { attire, pose: "idle" };
  return { id, role: "operator", group: new Group(), rig: { root, seed: 0 } };
}

async function stage(t) {
  const parent = new Group();
  const layer = new StaffGlbLayer(parent);
  t.after(() => layer.dispose());
  assert.ok(await layer.load());
  function frame(agents, dt = 1 / 60, reduced = false, rate = 1) {
    layer.update(agents, dt, reduced, rate);
    parent.updateMatrixWorld(true);
  }
  function skins() {
    const meshes = [];
    parent.traverseVisible((obj) => {
      if (obj.isSkinnedMesh) meshes.push(obj);
    });
    return meshes;
  }
  return { layer, frame, skins };
}

function triangles(agent) {
  const visible = staffGlbVisibility(agent.role, agent.id, agent.rig.root.userData.attire);
  let count = 0;
  template.scene.traverse((obj) => {
    if (obj.isSkinnedMesh && visible[obj.name]) {
      count += (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3;
    }
  });
  return count;
}

test("WG9 · GMP operators share one skin, pose independently and release it on last use", async (t) => {
  const { layer, frame, skins } = await stage(t);
  const a = operator("op-0", "gmp");
  const b = operator("op-1", "gmp");
  b.rig.root.userData.seatBlend = 1;
  frame([a, b]);
  const meshes = skins();
  assert.equal(meshes.length, 2);
  assert.equal(layer.stats().activeMeshes, 2);
  const [first, second] = meshes;
  assert.ok(first.geometry === second.geometry);
  assert.ok(first.material !== second.material && !Array.isArray(first.material));
  assert.equal(layer.stats().triangles, 2 * triangles(a));
  const leg = (mesh) => mesh.skeleton.getBoneByName("ThighL").quaternion;
  assert.ok(leg(first).angleTo(leg(second)) > 0.6, "only one operator is sitting");

  let releases = 0;
  first.geometry.addEventListener("dispose", () => releases++);
  a.rig.root.userData.attire = "lab";
  frame([a, b]);
  assert.equal(releases, 0, "second operator still uses GMP");
  assert.equal(skins().length, 2);
  assert.equal(layer.stats().triangles, triangles(a) + triangles(b));
  assert.equal(skins().filter((mesh) => mesh.geometry === first.geometry).length, 1);
  frame([a]);
  assert.equal(releases, 1);
  assert.equal(layer.stats().triangles, triangles(a));
  frame([]);
  assert.equal(releases, 1);
  assert.equal(skins().length, 0);
  assert.equal(layer.stats().instances, 0);
});

test("WG9 · portraits keep the live outfit and enlarged head without inheriting the work pose", async (t) => {
  const { frame, skins } = await stage(t);
  const agent = operator("portrait", "lab");
  agent.rig.root.userData.pose = "working";
  frame([agent]);
  const [live] = skins();
  const portrait = await createStaffGlbPortraitAsset({
    id: agent.id,
    role: agent.role,
    attire: "lab",
  });
  assert.ok(portrait);
  t.after(() => portrait.dispose());
  const preview = portrait.root.getObjectByProperty("isSkinnedMesh", true);
  assert.ok(preview.geometry === live.geometry);
  const head = preview.skeleton.getBoneByName("Head");
  assert.ok(head.scale.y > 1);
  assert.ok(head.scale.equals(live.skeleton.getBoneByName("Head").scale));
  const still = preview.skeleton.bones.map((bone) => bone.matrix.toArray());
  for (let i = 0; i < 16; i++) frame([agent]);
  portrait.root.updateMatrixWorld(true);
  assert.deepEqual(
    preview.skeleton.bones.map((bone) => bone.matrix.toArray()),
    still,
  );
  assert.notDeepEqual(
    live.skeleton.bones.map((bone) => bone.matrix.toArray()),
    still,
  );
});

test("WG9 · picking respects the nearest visible torso, occluder distance and staff movement", async (t) => {
  const { layer, frame } = await stage(t);
  const front = operator("front");
  const back = operator("back", "gmp");
  back.group.position.z = -3;
  const ray = new Raycaster(new Vector3(0, 0.64, 3), new Vector3(0, 0, -1));
  frame([back, front]);
  assert.equal(layer.pick(ray), front.id);
  assert.equal(layer.pick(ray, 2), null);
  front.group.position.x = 2;
  front.group.rotation.y = Math.PI / 2;
  front.rig.root.userData.attire = "lab";
  frame([back, front]);
  assert.equal(layer.pick(ray, 4), null);
  assert.equal(layer.pick(ray), back.id);
  ray.ray.origin.x = 2;
  assert.equal(layer.pick(ray), front.id);
  frame([back]);
  assert.equal(layer.pick(ray), null);
});

test("WG9 · Walk follows distance around a corner with each planted foot fixed in world space", async (t) => {
  const { frame, skins } = await stage(t);
  const cast = [operator("op-0"), operator("op-1")];
  const stride = cast.map(({ id }) => 0.48 * staffGlbProportions(id).bodyScaleZ);
  assert.notEqual(stride[0], stride[1]);
  for (const agent of cast) agent.rig.root.userData.pose = "walking";
  frame(cast, 0);
  const rigs = skins().map((mesh) => mesh.skeleton);
  assert.equal(rigs.length, cast.length);
  const contact = (side) =>
    rigs.map((rig) => rig.getBoneByName(side).getWorldPosition(new Vector3()));
  const walk = template.clips.get("Walk");
  const track = walk.tracks.find((track) => track.name === "ThighL.quaternion").createInterpolant();
  function checkPhase(fraction) {
    const target = new Quaternion().fromArray(track.evaluate(walk.duration * fraction)).normalize();
    for (const rig of rigs) {
      const leg = rig.getBoneByName("ThighL");
      assert.ok(leg.quaternion.angleTo(target) < 0.002, `expected Walk cycle at ${fraction}`);
    }
  }
  checkPhase(0);
  let planted = contact("FootL");
  for (let i = 0; i < 16; i++) {
    cast.forEach(({ group }, j) => {
      if (i < 8) group.position.z += stride[j] / 16;
      else group.position.x += stride[j] / 16;
    });
    frame(cast, i < 8 ? 0.03 : 0.015, false, i < 8 ? 1 : 2);
    checkPhase(((i + 1) % 16) / 16);
    const stance = i < 8 ? "FootL" : "FootR";
    contact(stance).forEach((foot, j) => {
      const drift = foot.distanceTo(planted[j]);
      assert.ok(drift < 0.002, `${stance} slid ${drift} on step ${i + 1}`);
    });
    if (i === 7) {
      for (const { group } of cast) group.rotation.y += Math.PI / 2;
      frame(cast, 0.06);
      checkPhase(0.5);
      planted = contact("FootR");
    }
  }
});

test("WG9 · pausing preserves a blink and work pose, reduced motion keeps eyes open and limbs still", async (t) => {
  const { frame, skins } = await stage(t);
  const agent = operator("work", "lab");
  agent.rig.root.userData.pose = "working";
  frame([agent]);
  const { skeleton } = skins()[0];
  const eyes = skeleton.getBoneByName("Eyes");
  const pose = () => skeleton.bones.map((bone) => bone.matrix.toArray());
  for (let i = 0; i < 330 && eyes.scale.y > 0.8; i++) frame([agent]);
  assert.ok(eyes.scale.y <= 0.8, "visible blink");
  const paused = pose();
  for (let i = 0; i < 20; i++) frame([agent], 0.05, false, 0);
  assert.deepEqual(pose(), paused);
  frame([agent], 0.05, true);
  assert.equal(eyes.scale.y, 1);
  const reduced = pose();
  for (let i = 0; i < 20; i++) frame([agent], 0.05, true);
  assert.deepEqual(pose(), reduced);
  for (let i = 0; i < 10; i++) frame([agent]);
  assert.notDeepEqual(pose(), reduced);
});

test("WG9 · interrupted gestures settle into seated work, then stand immediately in reduced motion", async (t) => {
  const { frame, skins } = await stage(t);
  const agent = operator("seat");
  frame([agent]);
  const leg = skins()[0].skeleton.getBoneByName("ThighL");
  const standing = leg.quaternion.clone();
  const data = agent.rig.root.userData;
  for (const pose of ["working", "walking", "idle", "working"]) {
    data.pose = pose;
    frame([agent], 0.04);
  }
  data.seatBlend = 1;
  data.seatedActivity = "study";
  frame([agent], 0.04);
  const midway = leg.quaternion.clone();
  assert.ok(midway.angleTo(standing) > 0.02);
  frame([agent], 0.06, false, 0);
  assert.ok(leg.quaternion.angleTo(midway) < 0.002);
  for (let i = 0; i < 16; i++) frame([agent], 0.04);
  assert.ok(leg.quaternion.angleTo(standing) > 1.1);
  assert.ok(leg.quaternion.angleTo(midway) > 0.2, "seat transition was blended");
  data.seatBlend = 0;
  data.pose = "idle";
  frame([agent], 0.04, true);
  assert.ok(leg.quaternion.angleTo(standing) < 0.002);
});

test("WG9 · a conversation has an open greeting, a speaking mouth and an independent listener", async (t) => {
  const { frame, skins } = await stage(t);
  const a = operator("office");
  a.role = "commercial";
  const data = a.rig.root.userData;
  data.socialGesture = "greet";
  frame([a], 0);
  const rig = skins()[0].skeleton;
  const hand = (side) => rig.getBoneByName("Hand" + side).getWorldPosition(new Vector3());
  const mouth = rig.getBoneByName("Mouth");
  const heights = [];
  for (let i = 0; i < 32; i++) {
    frame([a], 1/24);
    heights.push(hand("R").y);
    assert.ok(hand("L").y < .53, "briefcase stays at hip height");
  }
  assert.ok(Math.max(...heights) > .72 && Math.min(...heights) < .55);
  const closed = mouth.scale.y;
  data.socialGesture = "speak";
  data.socialSpeech = .88;
  for (let i = 0; i < 24; i++) {
    frame([a], 1/24);
    assert.ok(hand("L").y < .53, "speaking with free hand");
  }
  assert.ok(mouth.scale.y > closed);
  const talking = mouth.scale.y;
  data.socialSpeech = 0;
  frame([a], .07, false, 0);
  assert.equal(mouth.scale.y, talking, "paused during speech");
  data.socialGesture = "listen";
  for (let i = 0; i < 8; i++) frame([a], 1/24);
  const head = rig.getBoneByName("Head");
  const start = head.quaternion.clone();
  for (let i = 0; i < 6; i++) frame([a], 1/24);
  assert.ok(head.quaternion.angleTo(start) > .1, "listener nods");
  assert.equal(mouth.scale.y, closed);
  data.socialGesture = "speak";
  data.socialSpeech = .9;
  frame([a], 1/24, true);
  assert.equal(mouth.scale.y, closed);
});

test("WG9 · all exported clips start at zero and return to the same pose", () => {
  for (const clip of template.clips.values()) {
    for (const track of clip.tracks) {
      const label = clip.name + " " + track.name;
      assert.equal(track.times[0], 0, label);
      const n = track.getValueSize();
      const last = track.values.length - n;
      if (track.name.endsWith(".quaternion")) {
        const firstPose = new Quaternion().fromArray(track.values).normalize();
        const finalPose = new Quaternion().fromArray(track.values, last).normalize();
        assert.ok(firstPose.angleTo(finalPose) < .001, label);
      } else {
        for (let i = 0; i < n; i++) {
          assert.ok(Math.abs(track.values[i] - track.values[i + last]) < .001, label);
        }
      }
    }
  }
});

test("WG9 · accelerated transfers cannot alias into a frozen or backward stride", async (t) => {
  const { frame, skins } = await stage(t);
  const a = operator("express");
  a.rig.root.userData.pose = "walking";
  frame([a], 0);
  const mesh = skins()[0];
  const leg = mesh.skeleton.getBoneByName("ThighL");
  const hips = mesh.skeleton.getBoneByName("Hips");
  const walk = template.clips.get("Walk");
  // G2.2 solves the thigh for a shorter ground contact. Verify the exact
  // authored phase on the pelvis, then check the rendered leg also advances.
  const track = walk.tracks.find((track) => track.name === "Hips.quaternion").createInterpolant();
  const previous = leg.quaternion.clone();
  let time = 0;
  for (const speed of [1, 2, 4]) {
    const dt = 1 / 24;
    a.group.position.z += 5.76 * speed * dt;
    frame([a], dt, false, Math.min(2, speed));
    time += 2.15 * dt * Math.min(2, speed);
    const target = new Quaternion().fromArray(track.evaluate(walk.duration * time)).normalize();
    assert.ok(hips.quaternion.angleTo(target) < .002);
    assert.ok(leg.quaternion.angleTo(previous) > .02, "frozen thigh");
    previous.copy(leg.quaternion);
    assert.ok(Math.abs(mesh.getWorldPosition(new Vector3()).z - a.group.position.z) < .001);
  }
});

test("B1-P · cuts change torso proportions without moving the hips or duplicating a uniform", async (t) => {
  const { frame, skins } = await stage(t);
  const actors = [13,16,19,8].map(n => operator("cast" + n,"gmp"));
  frame(actors,0);
  const meshes = skins();
  assert.equal(new Set(meshes.map(m=>m.geometry)).size,1);
  const ratios = new Set();
  for (const mesh of meshes) {
    const skeleton = mesh.skeleton;
    assert.equal(skeleton.bones.length,35);
    for(const name of ["Gaze","HemL","HemR","Jaw","BrowL","BrowR","CornerL","CornerR","Teeth","ThumbL","ThumbR"])assert.ok(skeleton.getBoneByName(name),name);
    const chest = skeleton.getBoneByName("Chest");
    const spine = skeleton.getBoneByName("Spine");
    const neck = skeleton.getBoneByName("Neck");
    const cut = staffGlbProportions(mesh.userData.staffPickId).torso;
    assert.equal(chest.scale.x, cut.shoulders / cut.waist);
    assert.equal(chest.scale.z, cut.chest / cut.depth);
    assert.equal(spine.scale.y, cut.length);
    ratios.add([chest.scale.x, chest.scale.z, spine.scale.y].map(n => n.toFixed(2)).join("/"));
    for (const axis of ["x","y","z"]) {
      assert.ok(Math.abs(spine.scale[axis]*chest.scale[axis]*neck.scale[axis]-1)<1e-6);
      assert.equal(skeleton.getBoneByName("Hips").scale[axis],1);
    }
  }
  assert.equal(ratios.size,4);
});

test("B1-P · free fingers open gradually in a wave, grips stay fixed across interruptions", async (t) => {
  const { frame, skins } = await stage(t);
  const workers = [operator("case"),operator("repairs"),operator("notes")];
  workers[0].role = "commercial";
  workers[1].rig.root.userData.repairKit = true;
  workers[2].role = "qa";
  frame(workers,0);
  const hands = skins().map(m=>["L","R"].map(side=>m.skeleton.getBoneByName("Fingers"+side)));
  const grip = () => [hands[0][0], hands[1][1], hands[2][0]].map(b=>b.rotation.z);
  const closed = grip();
  assert.ok(closed.every(r=>Math.abs(r)>.5));
  const free = hands[0][1];
  const rest = free.rotation.z;
  workers.forEach(a=>a.rig.root.userData.socialGesture="greet");
  frame(workers,1/24);
  const first = free.rotation.z;
  for(let i=0;i<12;i++) frame(workers,1/24);
  assert.ok(rest>first && first>free.rotation.z && free.rotation.z<0);
  const stop = free.rotation.z;
  frame(workers,0);
  assert.equal(stop,free.rotation.z);
  workers.forEach(a=>a.rig.root.userData.socialGesture="listen");
  frame(workers,1/24);
  assert.ok(free.rotation.z>stop);
  assert.deepEqual(grip(),closed);
});

test("B1-P2 · three upper-body performances share the same looping foot contacts", async (t) => {
  const { frame, skins } = await stage(t);
  const crew = ["cast16", "cast3", "cast29"].map(id => operator(id));
  assert.deepEqual(crew.map(a => staffWalkStyle(a.id)), ["brisk", "steady", "easy"]);
  for (const a of crew) a.rig.root.userData.pose = "walking";
  frame(crew);
  const rigs = skins().map(mesh => mesh.skeleton);
  const walk = template.clips.get("Walk");
  const track = (clip, name) => clip.tracks.find(t => t.name === name + ".quaternion");
  for (const style of ["brisk", "steady", "easy"]) {
    const free = walkPerformance(walk, rigs[0], style, null);
    for (const carry of [null, "L", "R"]) {
      const clip = walkPerformance(walk, rigs[0], style, carry);
      assert.equal(clip, walkPerformance(walk, rigs[1], style, carry), "shared clip");
      assert.equal(clip.duration, walk.duration);
      for (const source of walk.tracks) {
        const result = clip.tracks.find(t => t.name === source.name);
        if (/^(Hips|Thigh|Shin|Foot)/.test(source.name)) assert.equal(result, source);
        if (result === source) continue;
        const q = new Quaternion();
        for (let i = 0; i < result.values.length; i += 4) {
          assert.ok(Math.abs(q.fromArray(result.values, i).length() - 1) < 1e-5);
        }
        assert.ok(q.angleTo(new Quaternion().fromArray(result.values)) < .002, "no seam");
      }
      if (carry) {
        const other = carry === "L" ? "R" : "L";
        assert.notDeepEqual(track(clip, "UpperArm"+carry).values, track(free, "UpperArm"+carry).values);
        assert.deepEqual(track(clip, "UpperArm"+other).values, track(free, "UpperArm"+other).values);
      }
    }
  }
  for (let i = 0; i < 24; i++) {
    for (const a of crew) a.group.position.z += .48 * staffGlbProportions(a.id).bodyScaleZ / 24;
    frame(crew, 1/30);
    for (const rig of [rigs[0], rigs[2]]) {
      const difference = name => rig.getBoneByName(name).quaternion.angleTo(rigs[1].getBoneByName(name).quaternion);
      assert.ok(difference("Spine") > .04);
      for (const bone of ["ThighL", "ShinR", "FootL", "FootR"]) assert.ok(difference(bone) < .002);
    }
  }
});

test("B1-P2 · coat follows the stride, reading lowers the gaze and pause freezes both", async (t) => {
  const { frame, skins } = await stage(t);
  const a = operator("cast16", "lab");
  const data = a.rig.root.userData;
  data.pose = "walking";
  frame([a]);
  const rig = skins()[0].skeleton;
  const left = rig.getBoneByName("HemL"), right = rig.getBoneByName("HemR");
  const eyes = rig.getBoneByName("Gaze");
  assert.equal(eyes.parent.name, "Eyes");
  assert.ok(Math.abs(left.rotation.x) > .08);
  const start = left.rotation.x;
  for (let i = 0; i < 12; i++) {
    a.group.position.z += .48 * staffGlbProportions(a.id).bodyScaleZ / 24;
    frame([a], 1/30);
  }
  assert.ok(Math.abs(left.rotation.x + start) < .001);
  assert.equal(left.rotation.x, -right.rotation.x);
  const pose = () => [...eyes.position.toArray(), ...left.quaternion.toArray(), ...right.quaternion.toArray()];
  const walking = pose();
  frame([a], 0);
  assert.deepEqual(pose(), walking);
  data.pose = "working";
  data.workMotion = "inspect";
  for (let i = 0; i < 20; i++) frame([a]);
  assert.ok(eyes.position.y < -.003);
  assert.ok(left.quaternion.angleTo(new Quaternion()) < .001);
  const reading = pose();
  frame([a], 0);
  assert.deepEqual(pose(), reading);
  data.pose = "walking";
  frame([a], 0, true);
  assert.equal(eyes.position.length(), 0);
  assert.equal(right.quaternion.angleTo(new Quaternion()), 0);
});

test("B1-P2 · crossing a doorway preserves the planted foot, blink, stride and active fades", async t => {
  const { frame, skins } = await stage(t);
  const a = operator("cast16");
  const data = a.rig.root.userData;
  data.pose = "walking";
  const step = .48 * staffGlbProportions(a.id).bodyScaleZ / 24;
  const bone = name => skins()[0].skeleton.getBoneByName(name);
  const foot = side => bone(side).getWorldPosition(new Vector3());
  frame([a], 0);
  for (let i = 0; i < 12; i++) {
    a.group.position.z += step;
    frame([a], 1/30);
  }
  const left = foot("FootL"), right = foot("FootR"), blink = bone("Eyes").scale.y;
  data.attire = "lab";
  frame([a], 0);
  assert.ok(left.distanceTo(foot("FootL")) < .001, "left foot jumped at the threshold");
  assert.ok(right.distanceTo(foot("FootR")) < .001, "right foot jumped at the threshold");
  assert.equal(bone("Eyes").scale.y, blink);
  for (const attire of ["gmp", "lab", "campus"]) {
    a.group.position.z += step;
    data.attire = attire;
    frame([a], 1/30);
    assert.ok(right.distanceTo(foot("FootR")) < .002, "retain the distance travelled during a swap");
  }
  data.pose = "idle";
  frame([a], 1/24);
  const pose = () => ["ThighL", "FootR", "Spine", "Head", "Gaze"].map(n => bone(n).matrix.toArray());
  const blending = pose();
  data.attire = "lab";
  frame([a], 0);
  assert.deepEqual(pose(), blending, "interrupted step must not snap to the idle pose");
  frame([a], 1/24);
  assert.notDeepEqual(pose(), blending);
});

test("B1-P3 · greeting turns the open palm outward and keeps the loaded thumb against the handle", async t => {
  const { frame, skins } = await stage(t);
  const crew = [operator("case"), operator("tools"), operator("page", "lab")];
  crew[0].role = "commercial";
  crew[1].rig.root.userData.repairKit = true;
  crew[2].role = "qa";
  frame(crew, 0);
  const rigs = skins().map(m => m.skeleton);
  const thumbs = rigs.map((r, i) => r.getBoneByName(i === 1 ? "ThumbR" : "ThumbL"));
  const loads = thumbs.map(pad => pad.quaternion.toArray());
  const right = rigs[0].getBoneByName("ThumbR");
  const rest = right.quaternion.clone();
  const hand = rigs[0].getBoneByName("HandR");
  const x = [];
  crew.forEach(a => a.rig.root.userData.socialGesture = "greet");
  for (let tick = 1; tick <= 32; tick++) {
    frame(crew, 1/24);
    if (tick >= 9 && tick <= 19) {
      const normal = new Vector3(1,0,0).applyQuaternion(hand.getWorldQuaternion(new Quaternion()));
      assert.ok(normal.z > .9, "open palm faces the other person");
      assert.ok(right.quaternion.angleTo(rest) > .3, "thumb opens away from the curled fingers");
      const free = rigs[1].getBoneByName("HandL");
      const loaded = rigs[1].getBoneByName("HandR");
      assert.ok(free.getWorldPosition(new Vector3()).y > .74, "greet left-handed when carrying the repair kit");
      assert.ok(loaded.getWorldPosition(new Vector3()).y < .53, "tool bag stays at the hip");
      assert.ok(new Vector3(-1,0,0).applyQuaternion(free.getWorldQuaternion(new Quaternion())).z > .9);
      x.push(hand.getWorldPosition(new Vector3()).x);
    }
    assert.deepEqual(thumbs.map(pad => pad.quaternion.toArray()), loads);
  }
  assert.ok(Math.max(...x) - Math.min(...x) > .03, "wrist arcs across the greeting");
  for (const gesture of ["speak", "listen", null]) {
    crew.forEach(a => a.rig.root.userData.socialGesture = gesture);
    frame(crew, 1/24);
    assert.deepEqual(thumbs.map(pad => pad.quaternion.toArray()), loads);
  }
});

test("B1-P3 · the eyebrows, jaw and two corners respond independently and freeze with the game", async t => {
  const { frame, skins } = await stage(t);
  const a = operator("cast9");
  const data = a.rig.root.userData;
  frame([a], 0);
  const bone = name => skins()[0].skeleton.getBoneByName(name);
  const face = () => ["BrowL","BrowR","Jaw","Mouth","CornerL","CornerR","Teeth"].map(n => bone(n).matrix.toArray());
  const base = bone("Jaw").position.y;
  data.socialGesture = "speak";
  data.socialSpeech = .86;
  frame([a], 1/24);
  assert.ok(bone("Jaw").position.y < base - .002);
  assert.ok(bone("Teeth").scale.x > .8);
  const phrase = face();
  data.socialSpeech = 0;
  frame([a], .04, false, 0);
  assert.deepEqual(face(), phrase);
  data.qualification = "qc";
  frame([a], 0);
  assert.deepEqual(face(), phrase, "changing a badge mid-syllable must not reset the speaker");
  data.socialGesture = "listen";
  for (let i=0; i<10; i++) frame([a], 1/24);
  assert.ok(bone("BrowL").position.y > bone("BrowR").position.y + .004);
  assert.equal(bone("Jaw").position.y, base);
  data.socialGesture = null;
  data.expression = "tired";
  for (let i=0; i<14; i++) frame([a], 1/24);
  assert.ok(bone("CornerL").position.y < bone("Mouth").position.y);
  assert.ok(bone("CornerR").position.y < bone("Mouth").position.y);
  data.expression = null;
  data.reaction = "satisfaction";
  for (let i=0; i<14; i++) frame([a], 1/24);
  assert.ok(bone("CornerL").position.y > bone("Mouth").position.y + .01);
  assert.ok(bone("CornerR").position.y > bone("Mouth").position.y + .01);
  frame([a], 1/24, true);
  const quiet = face();
  assert.equal(bone("Mouth").scale.y, .2);
  assert.equal(bone("Eyes").scale.y, 1);
  data.reaction = null;
  data.socialGesture = "speak";
  data.socialSpeech = 1;
  frame([a], 1/24, true);
  assert.deepEqual(face(), quiet);
});

test("B1-P3 · a mask covers the mouth while the brows still react and facial shapes share one skin", async t => {
  const { frame, skins } = await stage(t);
  const people = [3,5,13,16].map(n => operator("cast"+n));
  frame(people,0);
  const jawWidths = () => skins().map(m=>m.skeleton.getBoneByName("Jaw").scale.x);
  const widths = jawWidths();
  assert.equal(new Set(widths).size,4);
  people.forEach(a=>a.rig.root.userData.attire="lab");
  frame(people,0);
  const rig = skins()[0].skeleton;
  const brow = rig.getBoneByName("BrowR").position.y;
  for (const a of people) Object.assign(a.rig.root.userData, {socialGesture:"speak",socialSpeech:1});
  for (let i=0; i<6; i++) frame(people,1/24);
  assert.notEqual(rig.getBoneByName("BrowR").position.y,brow);
  assert.equal(rig.getBoneByName("Mouth").scale.y,.2);
  assert.equal(rig.getBoneByName("Teeth").scale.x,0);
  people.forEach(a=>a.rig.root.userData.attire="campus");
  frame(people,1/24);
  assert.deepEqual(jawWidths(), widths);
  frame([operator("cast0"), operator("cast7")],0);
  const [round, oval] = skins();
  assert.equal(round.geometry, oval.geometry, "same hair and outfit share their mesh");
  assert.notEqual(round.skeleton.getBoneByName("Jaw").scale.x, oval.skeleton.getBoneByName("Jaw").scale.x);
});
