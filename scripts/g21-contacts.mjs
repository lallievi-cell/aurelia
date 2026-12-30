// node --experimental-strip-types scripts/g21-contacts.mjs [path/to/previous.glb]
// Example: git show a26b67a:public/models/staff_character.glb > /tmp/g20-staff.glb
// Exercise the current controllers on both meshes. Compare positions in world
// units and preserve the G2.0 sample IDs, independently of vertex numbering.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Group, Triangle, Vector3 } from "three";
import { createStaffRig, poseStaffRig, poseSeatedStaff } from "../src/tycoon/art/staffRig.ts";
import { staffGlbVisibility } from "../src/tycoon/art/staffGlbConfig.ts";
import { socialActing } from "../src/tycoon/art/staffGestures.ts";
import { createCafeCup, CUP_RIM, CUP_RADIUS } from "../src/tycoon/art/cafeCup.ts";
import { poseCafe } from "../src/tycoon/art/cafeGesture.ts";
import { createStarterAsset } from "../src/tycoon/art/starterAssets.ts";
import { createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";
import { EQUIPMENT_WORLD_SCALE } from "../src/tycoon/engine/interiorGeometry.ts";
import { poseWorkContact, workContactApproach } from "../src/tycoon/art/staffWorkContact.ts";

// Separate template caches, same loader and animation optimizations as the game.
async function load(path, stage, key) {
  const { StaffGlbLayer } = await import("../src/tycoon/art/staffGlb.ts?" + key);
  const asset = URL.createObjectURL(
    new Blob([await readFile(path)], { type: "model/gltf-binary" }),
  );
  const restore = Object.getOwnPropertyDescriptors(globalThis);
  const web = {
    window: {},
    self: globalThis,
    ProgressEvent: Event,
    createImageBitmap: async () => ({ width: 16, height: 1 }),
    Request: class extends Request {
      constructor(url, options) {
        super(String(url).split("?")[0] === "/models/staff_character.glb" ? asset : url, options);
      }
    },
  };
  try {
    Object.assign(globalThis, web);
    const layer = new StaffGlbLayer(stage);
    assert.ok(await layer.load(), String(path));
    return layer;
  } finally {
    URL.revokeObjectURL(asset);
    for (const name of Object.keys(web)) {
      if (restore[name]) Object.defineProperty(globalThis, name, restore[name]);
      else delete globalThis[name];
    }
  }
}

const cache = new WeakMap();
function hand(mesh, side) {
  const geo = mesh.geometry;
  if (!cache.has(geo)) {
    const { skinWeight, skinIndex, uv } = geo.attributes;
    const groups = { L: [], R: [] };
    for (let i = 0; i < uv.count; i++) {
      if (Math.floor(uv.getX(i) * 16) !== 0) continue; // Skin or glove, excluding props.
      let k = 0;
      for (let j = 1; j < 4; j++)
        if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, k)) k = j;
      const name = mesh.skeleton.bones[skinIndex.getComponent(i, k)].name;
      const match = /^(Hand|Fingers|Thumb)(L|R)$/.exec(name);
      if (match) groups[match[2]].push(i);
    }
    cache.set(geo, groups);
  }
  const indices = cache.get(geo)[side];
  assert.ok(indices.length > 0, "missing hand " + side);
  return indices.map((i) =>
    mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld),
  );
}

// Sample hand vertices against the actual accessory triangles, including
// the handle. This detects a detached hand, not penetration or every digit.
function surfaceSampler(geometry, vertex) {
  const { index } = geometry;
  const point = (i) => vertex(index.getX(i));
  const triangles = [];
  for (let i = 0; i < index.count; i += 3)
    triangles.push(new Triangle(point(i), point(i + 1), point(i + 2)));
  const closest = new Vector3();
  return (points) => {
    let min = Infinity;
    for (const p of points) {
      for (const tri of triangles)
        min = Math.min(min, p.distanceToSquared(tri.closestPointToPoint(p, closest)));
    }
    return Math.sqrt(min);
  };
}

// assembleStaffSkin concatenates visible wardrobe pieces in their source order.
// Read their deformed positions from the actual merged mesh, including props.
function grip(layer, person, name) {
  const { id, role, rig } = person;
  const inst = layer.instances.get(id),
    mesh = body(inst);
  const { attire, repairKit } = rig.root.userData;
  const visible = staffGlbVisibility(role, id, attire, "", repairKit);
  let offset = 0;
  for (const part of layer.template.scene.getObjectByName("StaffArmature").children) {
    if (!part.isSkinnedMesh || !visible[part.name]) continue;
    if (part.name === name) {
      const probe = surfaceSampler(part.geometry, (i) =>
        mesh.getVertexPosition(i + offset, new Vector3()).applyMatrix4(mesh.matrixWorld),
      );
      return probe(hand(mesh, inst.occupiedHand));
    }
    offset += part.geometry.attributes.position.count;
  }
  assert.fail("Missing " + name);
}

function actor(n, role, attire, repair = false) {
  const id = "g20-" + n,
    group = new Group(),
    rig = createStaffRig(role, id, attire, "", repair);
  group.add(rig.root);
  return { id, group, rig, role };
}
const joint = (inst, key) => inst.skeleton.getBoneByName(key).getWorldPosition(new Vector3());
const body = (inst) => inst.clone.getObjectByName("Staff_Body");
const cast = () => [
  actor(2, "qa", "campus"),
  actor(16, "qa", "campus"),
  actor(1, "scientist", "lab"),
  actor(11, "operator", "gmp"),
  actor(46, "commercial", "campus"),
];

async function probe(path, key) {
  const stage = new Group(),
    layer = await load(path, stage, key),
    samples = [],
    maxima = {};
  const record = (name, value) => {
    assert.ok(Number.isFinite(value), name);
    maxima[name] = Math.max(maxima[name] ?? 0, value);
  };
  function sample(people, dt = 0) {
    layer.update(people, dt, false, dt ? 1 : 0);
    stage.updateMatrixWorld(true);
    for (const person of people) {
      const inst = layer.instances.get(person.id);
      for (const bone of [
        "Hips",
        "FootL",
        "FootR",
        "HandL",
        "HandR",
        "FingersL",
        "FingersR",
        "ThumbL",
        "ThumbR",
      ])
        samples.push(joint(inst, bone));
    }
  }
  const people = cast();
  for (const p of people) poseStaffRig(p.rig, "idle", 0, 0);
  sample(people);
  const reach = people.map((p) => {
    const inst = layer.instances.get(p.id),
      wrist = joint(inst, "HandR");
    const length =
      joint(inst, "UpperArmR").distanceTo(joint(inst, "ForearmR")) +
      joint(inst, "ForearmR").distanceTo(wrist);
    return Math.max(...hand(body(inst), "R").map((v) => v.distanceTo(wrist))) / length;
  });
  assert.ok(
    reach.every((value) => value > 0.25 && value < 0.5),
    "hand reach outside expected range",
  );
  const waving = new Map();
  for (const [id, level] of [
    ["scrivania", 1],
    ["accettazione", 1],
    ["bilancia", 2],
    ["cappa", 1],
    ["reattore", 3],
    ["hplc", 3],
  ]) {
    const { asset } = batchEquipment(
      id === "scrivania" || id === "accettazione"
        ? createProductionAsset(id)
        : createStarterAsset(id, level),
    );
    const machine = asset.root;
    machine.scale.setScalar(EQUIPMENT_WORLD_SCALE);
    const stand = workContactApproach(id, machine);
    for (const time of [0, 0.38, 0.9, 1.52, 2.1]) {
      asset.pose("working", time);
      for (const p of people)
        assert.ok(poseWorkContact(p.rig, p.group, stand, machine, id, time, false));
      sample(people);
      for (const p of people) {
        const inst = layer.instances.get(p.id),
          target = p.rig.root.userData.workContact;
        for (const side of ["L", "R"]) {
          const aim = p.group.localToWorld((side === "L" ? target.left : target.right).clone());
          const error = joint(inst, "Fingers" + side).distanceTo(aim) / EQUIPMENT_WORLD_SCALE;
          assert.ok(error < 0.017, [p.id, id, side, time, error].join(" "));
          record("fingerToTargetEquipmentUnits", error);
          const skin = Math.min(...hand(body(inst), side).map((v) => v.distanceTo(aim)));
          record("handToTarget", skin);
        }
      }
    }
    asset.dispose();
  }
  layer.update([], 0, false, 0);
  const party = cast();
  for (let i = 0; i < 30; i++) {
    const t = i / 30;
    for (const p of party) {
      const social = {
        kind: "greet",
        strength: Math.min(1, 6 * t, 6 * (1 - t)),
        phase: 8.1 * t,
        progress: t,
        partnerId: "partner",
      };
      poseStaffRig(p.rig, "idle", 1.35 * t, 0, { gesture: "rest", strength: 0, social });
      socialActing(p.rig, social);
    }
    sample(party, 1.35 / 30);
    for (const p of party) {
      const inst = layer.instances.get(p.id);
      assert.equal(inst.currentClip, "Wave");
      const height = Math.max(...hand(body(inst), "R").map((v) => v.y));
      waving.set(p.id, Math.max(waving.get(p.id) ?? 0, height));
    }
  }
  for (const [id, height] of waving) assert.ok(height > 0.9, id + " failed to raise the hand");
  for (let i = 0; i < 24; i++) {
    for (const p of party) {
      p.group.position.z = i / 30;
      poseStaffRig(p.rig, "walking", i / 24, i / 24);
    }
    sample(party, 1 / 24);
    for (const p of party) assert.equal(layer.instances.get(p.id).currentClip, "Walk");
  }
  const technician = actor(0, "operator", "campus", true);
  poseStaffRig(technician.rig, "walking", 0.4, 0.4);
  sample([...party, technician], 1 / 24);
  for (const [person, name] of [
    [party[0], "Prop_Clipboard"],
    [party[4], "Prop_Briefcase"],
    [technician, "Prop_RepairKit"],
  ]) {
    record(name, grip(layer, person, name));
    assert.ok(maxima[name] < 0.006, "hand detached from " + name);
  }
  layer.update([], 0, false, 0);
  const cup = createCafeCup();
  const distance = surfaceSampler(cup.geometry, (i) =>
    new Vector3().fromBufferAttribute(cup.geometry.attributes.position, i),
  );
  stage.add(cup);
  const guest = actor(16, "qa", "campus"),
    bar = actor(11, "operator", "campus");
  guest.group.position.set(0.35, 0.16, 0);
  guest.group.rotation.y = -Math.PI / 2;
  bar.group.position.set(-0.35, 0.16, 0);
  bar.group.rotation.y = Math.PI / 2;
  for (const side of [-1, 1])
    for (const kind of ["handoff", "drink"]) {
      const actors = kind === "handoff" ? [bar, guest] : [guest];
      for (const progress of [0.44, 0.5, 0.56]) {
        for (const p of actors) {
          poseCafe(p.rig, p.group, null);
          poseStaffRig(p.rig, "idle", 1, 0);
          if (kind === "drink") poseSeatedStaff(p.rig, "poltrona", 0.231, 1, 0.5);
          const target = kind === "drink" ? new Vector3(-0.19, 0.67, 0) : new Vector3(0, 0.86, 0);
          poseCafe(p.rig, p.group, {
            kind,
            role: p === bar ? "barista" : "guest",
            progress,
            cup,
            target,
            side,
          });
        }
        sample(actors);
        assert.ok(cup.visible);
        for (const p of actors) {
          const inst = layer.instances.get(p.id),
            s = side > 0 ? "L" : "R";
          if (kind === "drink") {
            assert.equal(inst.currentClip, "Sit");
            const rim = cup.localToWorld(new Vector3(0, CUP_RIM, -CUP_RADIUS * side));
            const mouth = joint(inst, "Mouth").distanceTo(rim);
            assert.ok(mouth < 0.015);
            record("mouthToRim", mouth);
          }
          record(
            kind + "SurfaceGap",
            distance(hand(body(inst), s).map((point) => cup.worldToLocal(point))),
          );
        }
      }
    }
  layer.dispose();
  cup.geometry.dispose();
  cup.material.dispose();
  // G2.0: the worst vertex-to-target distance is .02494. Leave one
  // .005 world-unit margin for a different tessellation of the fingertips.
  assert.ok(maxima.handToTarget < 0.03, "hand missed a control");
  assert.ok(maxima.handoffSurfaceGap < 0.006 && maxima.drinkSurfaceGap < 0.006, "lost the cup");
  const range = (values) => [Math.min(...values), Math.max(...values)];
  console.log(key, {
    ...maxima,
    handToArmRatio: range(reach),
    waveHeight: range([...waving.values()]),
  });
  return { samples, maxima };
}

const current = await probe("public/models/staff_character.glb", "current");
if (process.argv[2]) {
  const old = await probe(process.argv[2], "reference");
  assert.equal(current.samples.length, old.samples.length);
  const drift = Math.max(...current.samples.map((v, i) => v.distanceTo(old.samples[i])));
  console.log({ jointPositions: current.samples.length, drift });
  assert.ok(drift < 0.001, "Rig contact trajectories changed");
  for (const name of [
    "handToTarget",
    "handoffSurfaceGap",
    "drinkSurfaceGap",
    "Prop_Clipboard",
    "Prop_Briefcase",
    "Prop_RepairKit",
  ])
    assert.ok(current.maxima[name] <= old.maxima[name] + 0.005, name + " grew by more than .005");
}
