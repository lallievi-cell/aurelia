import test from "node:test";
import assert from "node:assert/strict";
import { Group, Matrix4, OrthographicCamera, Raycaster, Scene, Vector3 } from "three";
import { StaffBatch } from "../src/tycoon/art/staffBatch.ts";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { loadAsset } from "./b10-staff-fixture.mjs";

await loadAsset();

function actor(i) {
  const role = ["operator", "qa", "scientist", "regulatory", "clinical", "commercial"][i % 6];
  const id = "person-" + i, group = new Group();
  const rig = createStaffRig(role, id, ["campus", "gmp", "lab"][i % 3]);
  group.add(rig.root);
  group.position.set((i % 10) * 2, .15, -Math.floor(i / 10) * 2);
  group.rotation.y = Math.sin(i);
  return { id, role, group, rig };
}

function stage(t, cast, batched = true) {
  const scene = new Scene(), source = new Group(), fallback = new Group(), people = new Group(), diamonds = new Group();
  scene.add(fallback, people, diamonds);
  // Before G2.12 the source hierarchies were also reached by each scene traversal.
  if (!batched) scene.add(source);
  for (const a of cast) source.add(a.group);
  const batch = new StaffBatch(fallback);
  batch.setRigs(cast.map(a => a.rig));
  batch.update();
  const layer = new StaffGlbLayer(people, batched ? diamonds : undefined);
  t.after(() => {
    layer.dispose();
    batch.dispose();
    const resources = new Set();
    source.traverse(o => {
      if (o.isMesh) { resources.add(o.geometry); resources.add(o.material); }
    });
    resources.forEach(asset => asset.dispose());
  });
  return {scene, source, fallback, people, diamonds, layer, batch};
}

function sameMatrix(world, expected) {
  for (let i=0; i<16; i++) assert.ok(Math.abs(world.elements[i]-expected.elements[i]) < 3e-6);
}

function markerRay(marker) {
  const target = marker.getWorldPosition(new Vector3());
  return new Raycaster(target.add(new Vector3(0,0,1.5)), new Vector3(0,0,-1));
}

test("G2.12 · role diamonds share a draw, retain exact actor hits, skip visitors and release buffers", async t => {
  const cast = Array.from({length:6}, (_, i) => actor(i));
  const {scene, source, fallback, people, diamonds, layer} = stage(t, cast);
  assert.ok(await layer.load());
  fallback.visible = false;
  people.position.set(.9, .8, -.4);
  people.scale.set(1.05, .91, 1.08);
  diamonds.rotation.y = .3;
  diamonds.position.set(1, .2, 1);
  function frame(dt=0, camera) {
    layer.update(cast, dt, false, dt ? 1 : 0, camera);
    scene.updateMatrixWorld(true);
    assert.equal(diamonds.children.length, 1);
    const mesh = diamonds.children[0];
    const visible = [...layer.instances.values()].filter(inst => !inst.visitor && inst.root.parent);
    assert.equal(mesh.count, visible.length);
    assert.equal(mesh.visible, visible.length>0);
    for (const [i,inst] of visible.entries()) {
      const expected = inst.marker, local = new Matrix4();
      mesh.getMatrixAt(i, local);
      sameMatrix(local.premultiply(mesh.matrixWorld), expected.matrixWorld);
      const color = expected.material.color.clone();
      mesh.getColorAt(i, color);
      assert.equal(color.getHex(), expected.material.color.getHex());
      assert.equal(expected.material.visible, false);
      assert.ok(layer.markerPosition(inst.id).distanceTo(new Vector3().setFromMatrixPosition(local)) < 3e-6);
      const ray = markerRay(expected);
      assert.equal(layer.pick(ray), inst.id);
      assert.equal(layer.pick(ray, 1), null);
    }
    return mesh;
  }
  const first = frame();
  const writes = () => [first.instanceMatrix.version, first.instanceColor.version];
  const start = writes();
  frame();
  assert.deepEqual(writes(), start, "no duplicate uploads on redraw");
  cast[0].group.position.x -= 2;
  frame(1/60);
  assert.deepEqual(writes(), [start[0]+1, start[1]]);
  cast[1].rig.root.userData.visitor = true;
  cast[2].rig.root.userData = {pose:"resting", attire:"campus", seatKind:"lesson", seatBlend:1};
  frame(1/60);
  assert.equal(layer.markerPosition(cast[1].id), undefined);
  assert.equal(layer.pick(markerRay(layer.instances.get(cast[1].id).marker)), null);
  const camera = new OrthographicCamera(-2,2,2,-2,.1,100);
  camera.position.set(80,0,10);
  camera.updateMatrixWorld();
  assert.equal(frame(0,camera).count, 0);
  assert.equal(layer.markerPosition(cast[0].id), undefined);
  assert.equal(frame().count, 5);
  let resized = 0, buffers = 0, material = 0, geometry = 0;
  first.addEventListener("dispose", () => resized++);
  for (let i=6; i<13; i++) {
    const member = actor(i);
    cast.push(member);
    source.add(member.group);
  }
  const grown = frame();
  assert.equal(resized, 1);
  assert.equal(grown.count, 12);
  grown.addEventListener("dispose", () => buffers++);
  grown.geometry.addEventListener("dispose", () => geometry++);
  grown.material.addEventListener("dispose", () => material++);
  cast.length = 0;
  frame();
  layer.dispose();
  layer.dispose();
  assert.equal(diamonds.children.length, 0);
  assert.deepEqual([buffers, material, geometry], [1,1,1]);
});

test("G2.12 · detached source rigs drive the fallback and stale poses cannot intercept selection", t => {
  const person = actor(0);
  const {source, scene, batch, fallback} = stage(t, [person]);
  const marker = fallback.children.find(m => m.geometry.type === "OctahedronGeometry");
  assert.equal(source.parent, null);
  function compare() {
    scene.updateMatrixWorld(true);
    const world = new Matrix4();
    marker.getMatrixAt(0,world);
    person.rig.marker.updateWorldMatrix(true,false);
    sameMatrix(world.premultiply(marker.matrixWorld), person.rig.marker.matrixWorld);
    assert.equal(batch.pick(markerRay(person.rig.marker)), person.id);
  }
  compare();
  person.group.position.x += 3;
  poseStaffRig(person.rig, "walking", .27, .33);
  batch.update(true);
  compare();
  const ray = markerRay(person.rig.marker);
  fallback.visible = false;
  person.group.position.x += 3;
  batch.setRigs([person.rig]);
  batch.update(true);
  assert.equal(batch.stats().matrixChecks,0);
  assert.equal(batch.pick(ray),null);
  fallback.visible = true;
  batch.update();
  compare();
  assert.equal(batch.pick(ray),null);
});

test("G2.12 · a campus retains its skin matrices and marker counts without traversing the hidden rigs", async t => {
  const size = process.env.G212_STAFF_PROFILE ? 60 : 13;
  const make = async optimized => {
    const cast = Array.from({length:size}, (_,i) => actor(i));
    const {scene, source, layer, fallback} = stage(t,cast,optimized);
    await layer.load();
    fallback.visible = false;
    const frame = () => {
      layer.update(cast, 1/60, false, 1);
      scene.updateMatrixWorld(true);
    };
    frame();
    const meshes = [];
    scene.traverseVisible(o => { if(o.isMesh && o.material.visible) meshes.push(o); });
    let count = 0;
    source.traverse(o => {count += Number(o!==source);});
    return {frame,layer,source,scene,count,meshes};
  };
  const old = await make(false), next = await make(true);
  assert.equal(old.meshes.length,size*2);
  assert.equal(next.meshes.length,size+1);
  assert.ok(old.count > size*40);
  assert.equal(next.source.parent,null);
  assert.equal(old.source.parent,old.scene);
  assert.deepEqual(next.layer.stats(),old.layer.stats());
  t.diagnostic(size+" people, "+old.count+" off-scene transforms, "+old.meshes.length+" → "+next.meshes.length+" visible meshes");
  if (process.env.G212_STAFF_PROFILE) {
    // Layer and scene matrix update only. Compare the same GLB, clocks and
    // poses on each side. Exclude first-use setup and use no CI time limit.
    const timings = new Map([[old,[]],[next,[]]]);
    for (let block=-8; block<30; block++) {
      for (const stage of block%2 ? [old,next] : [next,old]) {
        for (let n=0;n<10;n++) {
          const start = performance.now();
          stage.frame();
          if (block>=0) timings.get(stage).push(performance.now()-start);
        }
      }
    }
    for (const [view,times] of timings) {
      times.sort((a,b)=>a-b);
      t.diagnostic((view===old ? "previous":"batched")+" · "+times.length+" frames, median "+times[149].toFixed(3)+" ms, p95 "+times[284].toFixed(3)+" ms");
    }
  }
  for(const [id,actor] of old.layer.instances) {
    const expected = actor.skeleton.bones;
    const actual = next.layer.instances.get(id).skeleton.bones;
    for (const [i,bone] of expected.entries()) sameMatrix(actual[i].matrixWorld, bone.matrixWorld);
  }
});
