import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { travelLeg } from "../src/tycoon/art/staffTravel.ts";

test("ANIM.4 · match the ground velocity on both sides of toe-off and heel strike", () => {
  for (const [duty, reach] of [[.5,.12],[.36,.17],[.13,.17],[.12,.182]]) {
    const z = phase => travelLeg(phase, duty, reach).z;
    const h = 1e-6, slope = -2 * reach / duty;
    for (const phase of [0,duty]) for (const dir of [-1,1]) {
      const rate = (z((phase+dir*h+1)%1)-z(phase))/(dir*h);
      assert.ok(Math.abs(rate-slope) < 1e-4);
    }
  }
});

// Track one vertex per shoe in the actual campus skin. The same point
// must stay on the floor, hold its ground and carry the hips over it.
test("ANIM.4 · both shoes take weight at a walk, at the cadence limit and in a corridor", async t => {
  const stage = new Group(), layer = new StaffGlbLayer(stage);
  await loadAsset();
  t.after(() => layer.dispose());
  assert.ok(await layer.load());
  for (const [speed, hz, minPairs] of [[.3,30,18],[.8,60,45],[1.35,60,44],[5.76,60,9]]) {
    const dt = 1/hz;
    const cast = ["g20-0","g20-2","g20-16"].map(id => {
      const role = "operator", rig = createStaffRig(role,id,"campus");
      poseStaffRig(rig,"walking",0,0);
      return {id,role,group:new Group(),rig,gait:1};
    });
    layer.update(cast,0,false,1);
    stage.updateMatrixWorld(true);
    for (const actor of cast) {
      const {skeleton,pickMeshes:[mesh]} = layer.instances.get(actor.id);
      const {position,skinWeight,skinIndex} = mesh.geometry.attributes;
      actor.hips = skeleton.getBoneByName("Hips");
      actor.feet = ["FootL","FootR"].map((name,i) => {
        const joint = skeleton.bones.indexOf(skeleton.getBoneByName(name));
        let index = -1;
        for (let j=0;j<position.count;j++) {
          if (skinIndex.getX(j) !== joint || skinWeight.getX(j) < .99) continue;
          if (index < 0 || position.getY(j) < position.getY(index)) index = j;
        }
        assert.ok(index >= 0);
        const point = () => mesh.localToWorld(mesh.getVertexPosition(index,new Vector3()));
        return {point,sign:i ? -1 : 1,pairs:0,slip:0,load:0,peak:0};
      });
    }
    for (let frame=0;frame<=hz*3;frame++) {
      for (const actor of cast) actor.group.position.z += speed*dt;
      layer.update(cast,dt,false,1);
      stage.updateMatrixWorld(true);
      if (frame<hz) continue;
      for (const actor of cast) for (const foot of actor.feet) {
        const p = foot.point();
        assert.ok(p.y >= -.003);
        foot.peak = Math.max(foot.peak,p.y);
        if (foot.last && Math.max(foot.last.y,p.y) <= .006) {
          foot.pairs++;
          foot.slip += Math.hypot(p.x-foot.last.x,p.z-foot.last.z);
          foot.load += foot.sign * actor.hips.position.x;
        }
        foot.last = p;
      }
    }
    for (const actor of cast) for (const f of actor.feet) {
      const slip = f.slip/(speed*dt*f.pairs), weight = f.load/f.pairs;
      const label = [actor.id,speed,f.sign,f.pairs,slip,weight,f.peak].join(" ");
      assert.ok(f.pairs >= minPairs && f.peak > .042, label);
      assert.ok(slip < .005 && weight > .009, label);
    }
    layer.update([],0,false,0);
  }
});
