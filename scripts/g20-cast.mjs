// Run from the repository root with node --experimental-strip-types scripts/g20-cast.mjs.
// Use the deployed skin and animation mixer, including the distance/cadence cap.
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { load } from "./aurelia-test-loader.mjs";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { staffIdentity, staffTorso } from "../src/tycoon/art/staffIdentity.ts";
import { ROOM_TILE_SIZE } from "../src/tycoon/engine/interiorGeometry.ts";

const { STEPS_PER_WEEK } = load("src/tycoon/engine/staffMotion.ts");
const { weekDurationMs } = load("src/tycoon/engine/session.ts");
const roles = ["operator", "scientist", "qa", "clinical", "regulatory", "commercial"];
// Fixed IDs for the 3 widths × 4 torso shapes. Keep these across revisions.
const cast = [0, 1, 2, 4, 6, 9, 11, 13, 16, 23, 24, 46].map((n, i) => {
  const id = "g20-" + n;
  return {
    id,
    role: roles[i % roles.length],
    width: staffIdentity(id).body,
    torso: staffTorso(id).length,
  };
});
assert.equal(new Set(cast.map((a) => [a.width, a.torso].join("/"))).size, 12);
const stage = new Group();
const layer = new StaffGlbLayer(stage);
await loadAsset();
assert.ok(await layer.load());

function pose(attire, walking = false) {
  layer.update([], 0, false, 0);
  const actors = cast.map(({ id, role }) => {
    const rig = createStaffRig(role, id, attire);
    poseStaffRig(rig, walking ? "walking" : "idle", 0, 0);
    return { id, role, group: new Group(), rig, gait: 1 };
  });
  layer.update(actors, 0, false, 1);
  stage.updateMatrixWorld(true);
  return actors.map((agent) => {
    const instance = layer.instances.get(agent.id);
    assert.equal(instance.currentClip, walking ? "Walk" : "Idle");
    const mesh = instance.clone.getObjectByName("Staff_Body");
    const vertex = (i) => mesh.localToWorld(mesh.getVertexPosition(i, new Vector3()));
    const bone = (name) => instance.skeleton.getBoneByName(name).getWorldPosition(new Vector3());
    // Pick the joint with greatest skin weight, preserving vertex order at ties.
    const { position, skinWeight, skinIndex } = mesh.geometry.attributes;
    const groups = new Map();
    for (let i = 0; i < position.count; i++) {
      let best = 0;
      for (let j = 1; j < 4; j++) {
        if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, best)) best = j;
      }
      const name = instance.skeleton.bones[skinIndex.getComponent(i, best)].name;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(i);
    }
    const points = (...names) => names.flatMap((k) => groups.get(k) ?? []).map(vertex);
    return { agent, instance, vertex, bone, points, groups };
  });
}

function measure(attire) {
  return pose(attire).map(({ bone, points }, i) => {
    const head = points("Head", "Jaw");
    const high = Math.max(...head.map((p) => p.y));
    const height = high - Math.min(...points("FootL", "FootR").map((p) => p.y));
    const shoulder = bone("UpperArmR"),
      elbow = bone("ForearmR"),
      wrist = bone("HandR");
    const arm = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
    const palm = points("HandR", "FingersR", "ThumbR");
    const hand = Math.max(...palm.map((p) => p.distanceTo(wrist)));
    const hipToTip = bone("Hips").y - Math.min(...palm.map((p) => p.y));
    const shoulderWidth = shoulder.distanceTo(bone("UpperArmL"));
    const chin = Math.min(...points("Jaw").map((p) => p.y));
    return {
      ...cast[i],
      height,
      shoulderY: shoulder.y,
      hipY: bone("Hips").y,
      arm,
      hand,
      hipToTip,
      shoulderWidth,
      armPercent: (arm / height) * 100,
      handToArmPercent: (hand / arm) * 100,
      ...(attire === "gmp" ? {} : { headPercent: ((high - chin) / height) * 100 }),
    };
  });
}

function locomotion(speed, rate) {
  const fps = 60,
    dt = 1 / fps;
  // Follow the same sole vertex for the entire trial. A new lowest point
  // every frame would confuse the rolling of the shoe with sliding.
  const soles = pose("campus").map(({ vertex, groups }) =>
    groups.get("FootL").reduce((best, i) => (vertex(i).y < vertex(best).y ? i : best)),
  );
  const samples = pose("campus", true).map(({ agent, instance, vertex, groups, bone }, i) => {
    assert.ok(groups.get("FootL").includes(soles[i]), "The shoe vertex moved to another joint");
    const foot = () => vertex(soles[i]);
    return {
      agent,
      instance,
      foot,
      bone,
      previous: null,
      drift: 0,
      lowDrift: 0,
      lowTravel: 0,
      travel: 0,
      intervals: 0,
      heights: [],
      hips: [],
      armSwing: [],
    };
  });
  const agents = samples.map((s) => s.agent);
  for (let n = 0; n <= fps * 2; n++) {
    for (const a of agents) a.group.position.z = n * dt * speed;
    layer.update(agents, dt, false, rate);
    stage.updateMatrixWorld(true);
    for (const s of samples) {
      const current = s.foot();
      s.heights.push(current.y);
      s.hips.push(s.bone("Hips").y);
      s.armSwing.push(s.bone("HandR").z - s.bone("UpperArmR").z);
      if (s.previous && Math.max(current.y, s.previous.y) <= 0.006) {
        s.intervals++;
        const delta = Math.hypot(current.x - s.previous.x, current.z - s.previous.z);
        s.drift += delta;
        // Repeat closer to the floor to test sensitivity to the contact threshold.
        if (Math.max(current.y, s.previous.y) <= 0.003) {
          s.lowDrift += delta;
          s.lowTravel += dt * speed;
        }
        s.travel += dt * speed;
      }
      s.previous = current;
    }
  }
  return samples.map((s, i) => {
    assert.ok(s.intervals > 0, "No contact " + s.agent.id + " " + Math.min(...s.heights));
    return {
      id: cast[i].id,
      style: s.instance.walkStyle,
      cycle: s.instance.stepLength,
      hipExcursion: Math.max(...s.hips) - Math.min(...s.hips),
      wristExcursion: Math.max(...s.armSwing) - Math.min(...s.armSwing),
      intervals: s.intervals,
      driftPerSecond: (s.drift * fps) / s.intervals,
      driftPercent: (100 * s.drift) / s.travel,
      lowDriftPercent: (100 * s.lowDrift) / s.lowTravel,
      minY: Math.min(...s.heights),
      maxY: Math.max(...s.heights),
    };
  });
}

const report = {};
const round = (value) => Number(value.toFixed(5));
function collect(key, rows) {
  report[key] = Object.fromEntries(
    Object.keys(rows[0])
      .filter((k) => typeof rows[0][k] === "number")
      .map((k) => {
        const values = rows.map((r) => r[k]);
        assert.ok(values.every(Number.isFinite), key + " " + k);
        return [k, [round(Math.min(...values)), round(Math.max(...values))]];
      }),
  );
  if (process.argv.includes("--rows")) report[key].rows = rows;
}
try {
  for (const attire of ["campus", "lab", "gmp"]) collect(attire, measure(attire));
  collect("control-0.8", locomotion(0.8, 1));
  for (const rate of [1, 2, 4]) {
    const speed = (ROOM_TILE_SIZE * STEPS_PER_WEEK * 1000) / weekDurationMs(rate);
    collect("corridor-" + rate + "x-" + round(speed), locomotion(speed, rate));
    if (process.argv.includes("--reference-10s")) {
      // Keep the original G2.2 stress speeds alongside the live clock.
      const reference = 5.76 * rate;
      collect("reference-" + rate + "x-" + round(reference), locomotion(reference, rate));
    }
  }
  console.log(JSON.stringify(report, null, process.argv.includes("--rows") ? 2 : 0));
} finally {
  layer.dispose();
}
