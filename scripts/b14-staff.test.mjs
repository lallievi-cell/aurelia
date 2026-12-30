import test from "node:test";
import assert from "node:assert/strict";
import { Group, OrthographicCamera, Raycaster, Vector3 } from "three";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { loadAsset } from "./b10-staff-fixture.mjs";

await loadAsset();

async function stage(t) {
  const parent = new Group();
  const layer = new StaffGlbLayer(parent);
  t.after(() => layer.dispose());
  assert.ok(await layer.load());
  return { layer, parent };
}

function actor(i, x = 0, z = 0) {
  const group = new Group(), root = new Group();
  group.position.set(x, 0, z);
  root.userData = { pose: "idle", attire: ["campus", "gmp", "lab"][i % 3] };
  return { id: "staff-" + i, role: ["qa", "operator", "scientist"][i % 3], group, rig: { root, seed: (i + 1) / 123 } };
}

function camera(x, halfWidth = 4) {
  const eye = new OrthographicCamera(-halfWidth, halfWidth, halfWidth, -halfWidth, .1, 100);
  eye.position.set(x, 30, 0);
  eye.up.set(0, 0, -1);
  eye.lookAt(x, 0, 0);
  eye.updateMatrixWorld(true);
  return eye;
}

for (const [columns, rows] of [[10, 6], [12, 10]]) {
  test(`B14 · ${columns * rows} live skins share the same close-up pose budget and return at full detail`, async t => {
    const { parent, layer } = await stage(t);
    const cast = Array.from({ length: columns * rows }, (_, i) =>
      actor(i, 3 * (i % columns - (columns - 1) / 2), 3 * (Math.floor(i / columns) - (rows - 1) / 2)));
    const close = camera(0), far = camera(0, 30);
    layer.update(cast, .04, false, 1, far);
    const allocated = layer.stats();
    let samples = 0;
    for (const { mixer } of layer.instances.values()) {
      const sample = mixer.update.bind(mixer);
      mixer.update = dt => { samples++; return sample(dt); };
    }
    const step = eye => {
      const restored = layer.update(cast, 1 / 60, false, 1, eye);
      parent.updateMatrixWorld(true);
      return restored;
    };
    assert.equal(step(close), false);
    const expected = cast.filter(a => Math.abs(a.group.position.x) <= 4.5 && Math.abs(a.group.position.z) <= 4.5);
    assert.equal(samples, 16);
    assert.equal(parent.children.length, samples);
    assert.deepEqual(layer.frameStats(), {
      posed: 16, culled: cast.length - 16,
      posedTriangles: expected.reduce((sum, a) => sum + layer.instances.get(a.id).triangles, 0),
    });
    assert.deepEqual(layer.stats(), allocated);
    t.diagnostic(`${samples}/${cast.length} mixers, ${layer.frameStats().posedTriangles}/${allocated.triangles} skin triangles in the active set`);
    samples = 0;
    assert.equal(step(far), true);
    assert.equal(samples, cast.length);
    assert.equal(parent.children.length, cast.length);
    assert.equal(layer.frameStats().posedTriangles, allocated.triangles);
    assert.equal(step(far), false);
    if (process.env.B14_PROFILE) {
      // Optional CPU sample for this layer only. No timing threshold in CI.
      // Interleave steady-state samples, ignoring camera transitions and
      // the initial warm-up blocks for both paths.
      const modes = [{ eye: undefined, times: [] }, { eye: close, times: [] }];
      for (let block = -6; block < 20; block++) {
        for (const { eye, times } of modes) {
          step(eye);
          for (let i = 0; i < 10; i++) {
            const start = performance.now();
            step(eye);
            if (block >= 0) times.push(performance.now() - start);
          }
        }
      }
      for (const { eye, times } of modes) {
        times.sort((a, b) => a - b);
        t.diagnostic(`${eye ? "close" : "unculled"} CPU median ${times[100].toFixed(3)} ms, p95 ${times[189].toFixed(3)} ms`);
      }
    }
  });
}

test("B14 · hidden steps, wardrobe, crossfades and blinks match a continuously sampled actor when paused", async t => {
  const { layer } = await stage(t), control = (await stage(t)).layer;
  const person = actor(0), shown = camera(0), away = camera(45);
  const state = person.rig.root.userData;
  function step(eye, rate = 1, reduced = false) {
    control.update([person], .04, reduced, rate);
    return layer.update([person], .04, reduced, rate, eye);
  }
  function samePose() {
    const inst = layer.instances.get(person.id), ref = control.instances.get(person.id);
    assert.equal(inst.currentClip, ref.currentClip);
    assert.equal(inst.walkPhase, ref.walkPhase);
    assert.equal(inst.blinkTime, ref.blinkTime);
    for (const [name, action] of ref.actions) {
      if (!action.isScheduled()) continue;
      const actual = inst.actions.get(name);
      assert.ok(Math.abs(actual.time - action.time) < 1e-8, name);
      assert.equal(actual.weight, action.weight);
    }
    for (const joint of ref.skeleton.bones) {
      const actual = inst.skeleton.getBoneByName(joint.name);
      assert.ok(actual.position.distanceTo(joint.position) < 1e-5, joint.name);
      assert.ok(actual.scale.distanceTo(joint.scale) < 1e-5, joint.name);
      assert.ok(actual.quaternion.angleTo(joint.quaternion) < .001, joint.name);
    }
  }
  step(shown);
  for (let i = 0; i < 96; i++) {
    if (i === 50) state.attire = "lab";
    if (i === 68) state.pose = "walking";
    if (i === 94) state.pose = "working";
    if (state.pose === "walking") person.group.position.x += .022;
    step(away, 1.5);
  }
  assert.equal(step(shown, 0), true);
  samePose();
  state.seatedActivity = "study";
  state.seatKind = "lesson";
  state.seatBlend = 1;
  step(away, 0, true);
  assert.equal(step(shown, 0, true), true);
  assert.ok(layer.instances.get(person.id).clone.getObjectByName("seat-pencil"));
  samePose();
});

test("B14 · an offscreen torso cannot intercept a tap and a removed actor cannot reappear", async t => {
  const { parent, layer } = await stage(t);
  const near = actor(3), edge = actor(4, 6), visitor = actor(5, 2);
  visitor.rig.root.userData.visitor = true;
  const ray = new Raycaster(new Vector3(0, .64, 3), new Vector3(0, 0, -1));
  function step(people, eye) {
    layer.update(people, 0, false, 0, eye);
    parent.updateMatrixWorld(true);
  }
  step([near, edge], camera(0));
  assert.equal(layer.frameStats().posed, 2, "overscan retains a nearby shadow caster");
  assert.equal(layer.pick(ray), near.id);
  step([near, edge], camera(40));
  assert.equal(layer.pick(ray), null);
  assert.equal(parent.children.length, 0);
  let releases = 0;
  layer.instances.get(edge.id).texture.addEventListener("dispose", () => releases++);
  step([near, visitor], undefined);
  assert.equal(releases, 1);
  assert.equal(layer.pick(ray), near.id);
  ray.ray.origin.x = 2;
  assert.equal(layer.pick(ray), null);
  assert.equal(parent.children.length, 2);
  layer.dispose();
  assert.deepEqual(layer.frameStats(), { posed: 0, culled: 0, posedTriangles: 0 });
  assert.equal(parent.children.length, 0);
});
