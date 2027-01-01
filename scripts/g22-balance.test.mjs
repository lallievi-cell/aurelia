import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { localBend, walkBend, balanceState, updateBalance } from "../src/tycoon/art/staffBalance.ts";
import { sampleIdleRoute } from "../src/tycoon/art/staffIdleRoutes.ts";
import { sampleRoutine } from "../src/tycoon/art/staffRoutine.ts";
import { planTraffic, sampleTraffic } from "../src/tycoon/art/staffTraffic.ts";
import { turnStaff } from "../src/tycoon/art/staffLocomotion.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";

const p=(x,z)=>({x,z}),dt=1/60;
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

test("ANIM.4 · the glance leads the hips both ways around an interior corner",()=>{
  for(const sign of [-1,1]){
    const route=[p(0,-1),p(0,0),p(sign,0)];
    const visit={route,length:2,kind:"patrol"};
    const speed=.83,travel=2/speed;
    for(const direction of [1,-1]){
      const corner=1.35+travel/2+(direction===1?0:travel+2.9);
      const during=t=>sampleRoutine([visit],corner+t,0,1,86);
      assert.equal(during(-.26).bend,undefined);
      const early=during(-.15),late=during(-.015);
      const incoming=direction===1?0:-sign*Math.PI/2;
      assert.equal(early.direction,direction);
      assert.ok(Math.abs(angle(early.bend.hips,incoming))<1e-8);
      assert.ok(angle(early.bend.look,incoming)*sign*direction>.2);
      assert.ok(angle(late.bend.hips,incoming)*sign*direction>.55);
      assert.ok(angle(late.bend.look,late.bend.hips)*sign*direction>.7);
      assert.equal(during(.03).bend,undefined);
      assert.ok(direction===1?late.stop.point.x===0:late.stop.point.z===0);
    }
    const stop=sampleIdleRoute(route,1);
    assert.equal(localBend(route,stop,0,1),undefined);
    assert.equal(localBend([route[0],route[1],route[0]],stop,1,1),undefined);
  }
});

test("ANIM.4 · direction preview cannot see beyond a hold, a break or the route end",()=>{
  const plan={knots:[{t:0,x:0,z:-2},{t:1,x:0,z:0},{t:1.6,x:0,z:0},{t:2,x:2,z:0}],arrival:2};
  for(const t of [.86,1,1.3,1.59,1.95,2,2.1])assert.equal(walkBend(plan,t,0),undefined);
  const path=[p(0,-4.8),p(0,-2.4),p(0,0),p(2.4,0)];
  const turn=planTraffic([{id:"a",start:path[0],end:path.at(-1),path}]).get("a");
  const original=structuredClone(turn);
  for(const speed of [1,2,4]){
    let heading=0,previous=sampleTraffic(turn,0);
    for(let n=1;n<=Math.ceil(3/(.04*speed));n++){
      const t=n*.04*speed,s=sampleTraffic(turn,t);
      const direction=Math.atan2(s.x-previous.x,s.z-previous.z);
      const bend=walkBend(turn,t,direction);
      const yaw=turnStaff(heading,bend?.hips??direction,dt*speed);
      assert.ok(Math.abs(yaw-heading)<=7*dt*speed+1e-8);
      if(Math.abs(t-2)<1e-7)assert.ok(yaw>.40&&yaw<1.10);
      heading=yaw;previous=s;
    }
  }
  assert.deepEqual(turn,original);
});

test("ANIM.4 · smooth stops at 30, 60 and 120 Hz give one comparable weight transfer",()=>{
  const peaks=[];
  for(const hz of [30,60,120]){
    const s=balanceState(),sample=[];
    for(let i=0;i<hz;i++){
      const v=.9*Math.max(0,1-4*i/hz);
      updateBalance(s,1/hz,v,v>0,false);
      sample.push(s.flex);
    }
    const peak=Math.max(...sample),k=sample.indexOf(peak);
    assert.ok(peak>.15&&k/hz>.12&&k/hz<.35);
    assert.ok(sample.slice(1).every((v,i)=>i<k?v>=sample[i]:v<=sample[i]));
    peaks.push(peak);
  }
  assert.ok(Math.max(...peaks)-Math.min(...peaks)<.01);
});

test("ANIM.4 · torso follows a step into a bend, then settles once without shifting the root",async t=>{
  await loadAsset();
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const id="g20-16",role="operator",group=new Group(),rig=createStaffRig(role,id,"campus");
  const cast=[{id,role,group,rig,gait:1}];
  const frame=(moving,focus,rate=1,reduced=false)=>{
    if(rate&&moving)group.position.z+=.8*dt;
    rig.walkFocus=focus;
    if(rate)poseStaffRig(rig,moving?"walking":"idle",0,0);
    const pos=group.position.clone();
    layer.update(cast,dt,reduced,rate);
    const actor=layer.instances.get(id);
    assert.deepEqual(group.position,pos);
    assert.ok(actor.root.position.equals(pos));
    return actor;
  };
  const bones=actor=>actor.skeleton.bones.flatMap(b=>[...b.position,...b.quaternion,...b.scale]);
  for(let n=0;n<28;n++)frame(true);
  for(let i=1;i<=8;i++)frame(true,i*.13);
  const actor=layer.instances.get(id);
  assert.ok(actor.stride.lean>.35&&actor.gaze.position.x>.002);
  const chest=actor.skeleton.getBoneByName("Chest");
  const head=actor.skeleton.getBoneByName("Head");
  assert.ok(head.rotation.y>.075&&chest.rotation.y>.03);
  const before=bones(actor);
  for(let n=0;n<12;n++)assert.deepEqual(bones(frame(true,undefined,0)),before);
  for(let n=0;n<30;n++)frame(true);
  for(let n=0;n<5;n++)frame(false);
  assert.ok(Math.E*actor.balance.flex>.45);
  const paused=bones(actor),base=chest.quaternion.clone(),position=new Vector3();
  actor.torso.reset();
  assert.ok(chest.quaternion.angleTo(base)>.04);
  for(let i=0;i<9;i++)assert.deepEqual(bones(frame(false,undefined,0)),paused);
  for(let i=0;i<64;i++)frame(false);
  assert.equal(actor.balance.impulse,0);
  assert.ok(chest.getWorldPosition(position).toArray().every(Number.isFinite));
  frame(true);frame(false,undefined,1,true);
  assert.equal(actor.balance.impulse,0);
});

test("ANIM.4 · supporting sole pivots under the hip on mirrored turns without crossing the ankles",async t=>{
  await loadAsset();
  for(const sign of [-1,1]){
    const layer=new StaffGlbLayer(new Group());
    t.after(()=>layer.dispose());
    assert.ok(await layer.load());
    const id="g20-16",role="qa",group=new Group(),rig=createStaffRig(role,id,"campus");
    const cast=[{id,role,group,rig,gait:1}];
    const route=[p(0,-.808),p(0,0),p(.808*sign,0)];
    const visit={route,length:1.616,kind:"patrol"};
    let last,total=0,pairs=0,worst=0;
    for(let i=-8;i<=72;i++){
      const time=1.35+rig.seed*1.95+i*dt;
      const {stop,direction,bend}=sampleRoutine([visit],time,rig.seed,1,86);
      group.position.set(stop.point.x,0,stop.point.z);
      rig.walkFocus=bend?.look;
      group.rotation.y=turnStaff(group.rotation.y,bend?.hips??stop.angle,dt);
      poseStaffRig(rig,direction?"walking":"idle",time,0);
      layer.update(cast,dt,false,1);
      if(i<42||i%2)continue;
      const feet=layer.soleContact(id,0).map(v=>({
        x:group.position.x+v.x,z:group.position.z+v.y,down:Math.hypot(v.z,v.w)>.9999,
      }));
      const [left,right]=feet;
      const lateral=(left.x-right.x)*Math.cos(group.rotation.y)-(left.z-right.z)*Math.sin(group.rotation.y);
      assert.ok(lateral>.10,"feet crossed during pivot");
      if(last)for(let k=0;k<2;k++){
        if(!feet[k].down||!last[k].down)continue;
        const slip=Math.hypot(feet[k].x-last[k].x,feet[k].z-last[k].z);
        pairs++;total+=slip;worst=Math.max(worst,slip);
      }
      last=feet;
    }
    assert.ok(pairs>=12&&total<.13&&worst<.045,JSON.stringify({sign,pairs,total,worst}));
  }
});
