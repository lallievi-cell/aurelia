import { DESK_SECONDS } from "../src/tycoon/art/deskSeating.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Group, Vector3 } from "three";
import { load } from "./aurelia-test-loader.mjs";
import { EQUIPMENT_WORLD_SCALE } from "../src/tycoon/engine/interiorGeometry.ts";
import { hasStarterAsset, createStarterAsset, STARTER_ASSETS } from "../src/tycoon/art/starterAssets.ts";
import { createProductionAsset, PRODUCTION_ASSETS } from "../src/tycoon/art/productionAssets.ts";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";
import { acceptsContact, stationFront, stationTravelSeconds, reachWeight, releaseWeight, REACH_SECONDS, RELEASE_SECONDS } from "../src/tycoon/art/staffStationAccess.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { turnStaff } from "../src/tycoon/art/staffLocomotion.ts";
import { workCue } from "../src/tycoon/art/staffRoutine.ts";
import { WORK_CONTACT_IDS, workContactApproach, poseWorkContact } from "../src/tycoon/art/staffWorkContact.ts";
import { isStaffStanceClear } from "../src/tycoon/art/staffStance.ts";

const { stationApproaches, interiorWalkGraph, walkSegmentClear } = load("src/tycoon/engine/interiorCirculation.ts");
const models = { ...STARTER_ASSETS, ...PRODUCTION_ASSETS };
const room = { minX: -4.8, minZ: -4.8, maxX: 4.8, maxZ: 4.8 };
const door = { x: 0, z: -3.8 };

test("G2.5 · station access rotates with the controls, including upgrades and stocked shelves", t => {
  let total = 0, exact = 0;
  for (const [id, {maxLevel}] of Object.entries(models)) {
    for (let level = 1; level <= maxLevel; level++) {
      for (const stock of id === "scaffale" ? ["api", "solvent", "eccipient"] : [undefined]) {
        const { asset } = batchEquipment(hasStarterAsset(id) ? createStarterAsset(id, level) : createProductionAsset(id, level, stock));
        const machine = asset.root;
        machine.position.set(.66, .16, -.41);
        machine.scale.setScalar(EQUIPMENT_WORLD_SCALE);
        try {
          for (let turn = 0; turn < 4; turn++) {
            machine.rotation.y = -turn * Math.PI / 2;
            const {min, max} = new Box3().setFromObject(machine);
            const bounds = { minX:min.x, minZ:min.z, maxX:max.x, maxZ:max.z };
            const obstacles = [{ id, bounds }];
            const generic = stationFront(machine, stationApproaches(bounds));
            const local = machine.worldToLocal(new Vector3(generic.x, .16, generic.z));
            const msg = [id, level, turn].join("/");
            assert.ok(local.z > .3 && local.z > Math.abs(local.x), msg);
            const grip = workContactApproach(id, machine);
            assert.equal(!!grip, WORK_CONTACT_IDS.includes(id));
            const target = grip ?? generic;
            assert.ok(isStaffStanceClear(target, room, [bounds]), msg);
            const route = interiorWalkGraph(room, obstacles, door, [target])?.route(target);
            assert.ok(route?.length >= 2, msg);
            for (let k = 1; k < route.length; k++) {
              assert.ok(walkSegmentClear(room, obstacles, route[k-1], route[k]), msg);
            }
            assert.ok(!isStaffStanceClear(target, room, [bounds], [target]), "reserved " + msg);
            if (grip) {
              const wall = {minX:grip.x-.1, maxX:grip.x+.1, minZ:grip.z-.1, maxZ:grip.z+.1};
              assert.ok(!interiorWalkGraph(room, [...obstacles,{id:"wall",bounds:wall}], door, [grip])?.route(grip), msg);
              exact++;
            }
            total++;
          }
        } finally { asset.dispose(); }
      }
    }
  }
  assert.equal(total, 145*4);
  t.diagnostic(total+" approaches, "+exact+" exact access points across levels and rotations");
});

test("G2.5 · turn first, reach smoothly and release only the fraction held", () => {
  const {asset} = batchEquipment(createStarterAsset("reattore", 2));
  try {
    const m = asset.root;
    for (let n = 0; n < 4; n++) {
      m.rotation.y = -n*Math.PI/2;
      m.updateMatrixWorld(true);
      const yaw = m.rotation.y + Math.PI;
      assert.equal(reachWeight(1, yaw+Math.PI, m), 0);
      assert.equal(reachWeight(1, yaw+2*Math.PI, m), 1);
      const weights = Array.from({length:31},(_,i)=>reachWeight(REACH_SECONDS*i/30, yaw, m));
      assert.ok(weights[1] < .01 && weights[29] > .99);
      assert.ok(weights.every((v,i)=>!i || v > weights[i-1]));
      for (const initial of weights) {
        const budget = initial*RELEASE_SECONDS;
        assert.equal(releaseWeight(initial,0), initial);
        assert.equal(releaseWeight(initial,budget),0);
        assert.equal(releaseWeight(initial,budget+.2),0);
        assert.ok(Math.abs(releaseWeight(initial,budget*.5)-initial*.5)<1e-8);
      }
    }
    for (const state of ["unpowered","blocked"]) {
      asset.pose("offline",0,state);
      assert.equal(acceptsContact(m),false);
      asset.pose("idle",0);
      assert.equal(acceptsContact(m),true);
      asset.pose("working",0);
      assert.equal(acceptsContact(m),true);
    }
    m.userData.unavailable = true;
    assert.equal(acceptsContact(m),false);
  } finally { asset.dispose(); }
});

// These are visual station fixtures. Some machines are inspection-only in
// the game. Sampling them here must never add a reservation to the simulation.
test("G2.5 · face, grip, acknowledge a colleague, interrupt and leave on all four sides", t => {
  let count = 0;
  const rig = createStaffRig("operator", "p3", "lab");
  const group = new Group();
  group.add(rig.root);
  const partner = workCue(2.6, 0, true, true, true);
  assert.equal(partner.exchange, "show");
  for (const id of WORK_CONTACT_IDS) {
    const {asset} = batchEquipment(hasStarterAsset(id) ? createStarterAsset(id, 1) : createProductionAsset(id));
    const machine = asset.root;
    machine.position.set(1.2, .16, 2.4);
    machine.scale.setScalar(EQUIPMENT_WORLD_SCALE);
    try {
      for (let turn = 0; turn < 4; turn++) {
        machine.rotation.y = -turn*Math.PI/2;
        const start = workContactApproach(id, machine);
        const facing = machine.rotation.y + Math.PI;
        group.rotation.y = facing - Math.PI;
        group.position.copy(start);
        poseStaffRig(rig, "walking", 0, .4);
        const dt = 1/30;
        let last = 0;
        for (let i=1; i<=20; i++){
          const now = i*dt;
          asset.pose("working", now);
          group.rotation.y = turnStaff(group.rotation.y, facing, dt);
          const weight = reachWeight(now, group.rotation.y, machine);
          assert.ok(weight >= last && weight <= 1);
          const held = poseWorkContact(rig, group, start, machine, id, now, false, weight);
          assert.equal(held, weight > 0);
          if(i===1)assert.equal(held, false, "still facing away from "+id);
          last = weight;
        }
        assert.equal(last,1);
        const {workContact:c} = rig.root.userData;
        const target = c.left.clone(), before = group.position.clone();
        assert.ok(poseWorkContact(rig, group, start, machine, id, 20*dt, false, 1, partner.strength));
        assert.ok(c.left.distanceTo(target)<1e-8 && c.yaw>.5 && group.position.distanceTo(before)<1e-8);
        let distance = group.position.distanceTo(start);
        // A swivel chair requires a lateral detour. In that case check
        // continuity, clearance and return to the exact access point.
        const desk=id==="scrivania";
        const steps=desk?Math.ceil(DESK_SECONDS/dt):12;
        let sideways=false;
        for (let i=1; i<steps; i++) {
          const prior=group.position.clone();
          const weight = desk?1-i/steps:releaseWeight(1,i*RELEASE_SECONDS/steps);
          assert.ok(poseWorkContact(rig, group, start, machine, id, 20*dt, false, weight));
          if(desk){
            assert.ok(prior.distanceTo(group.position)<.09);
            const seat=machine.getObjectByName("executive-chair");
            if(Math.abs(seat.rotation.y)>1.5 && rig.root.userData.seatBlend===0){
              assert.ok(seat.worldToLocal(group.position.clone()).z<-.4,"standing clear of the front lip");
              sideways=true;
            }
          }else assert.ok(group.position.distanceTo(start)<distance);
          distance = group.position.distanceTo(start);
        }
        if(desk)assert.ok(sideways);
        assert.ok(distance<.012);
        group.position.copy(start);
        poseStaffRig(rig, "walking", 1, .2);
        assert.equal(rig.root.userData.workContact, undefined);
        assert.equal(rig.root.userData.workMotion, null);
        assert.equal(rig.root.userData.seatBlend, 0);
        count++;
      }
    } finally {asset.dispose();}
  }
  assert.equal(count,48);
  t.diagnostic(count+" complete approach and release sequences");
});

test("G2.5 · a busy frame must not strand the operator on the route to a manual bench", () => {
  const { advanceStaffPlayback } = load("src/tycoon/engine/staffPlayback.ts");
  const { STEPS_PER_WEEK } = load("src/tycoon/engine/staffMotion.ts");
  const { weekDurationMs } = load("src/tycoon/engine/session.ts");
  const tileTime = weekDurationMs(1) / 1000 / STEPS_PER_WEEK;
  const path = Array.from({length: 12}, (_,i)=>({c:i+1,r:4}));
  let state = {cell:{c:0,r:4},pending:path};
  const elapsed = .2;
  const arrivalFrame = Math.ceil(path.length*tileTime/elapsed);
  for(let i=0;i<arrivalFrame;i++){
    const dt = stationTravelSeconds(.1,elapsed,tileTime);
    if(i===arrivalFrame-1){
      assert.equal(state.pending.length,1);
      assert.ok(Math.abs(state.cell.c - (arrivalFrame-1)*elapsed/tileTime)<1e-8);
    }
    state = advanceStaffPlayback(state,1000*dt,true,1);
  }
  assert.equal(state.pending.length,0);
  assert.deepEqual(state.cell,path.at(-1));
  assert.equal(stationTravelSeconds(1/60,1/60,tileTime),1/60);
  assert.equal(stationTravelSeconds(.1,10,tileTime),tileTime/2);
  assert.equal(stationTravelSeconds(.1,.5,tileTime/4),.1);
  assert.equal(advanceStaffPlayback(state,1000,false,1),state);
});
