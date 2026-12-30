import test from "node:test";
import assert from "node:assert/strict";
import {Group,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig,poseStaffRig} from "../src/tycoon/art/staffRig.ts";
import {poseWorkContact,workContactApproach} from "../src/tycoon/art/staffWorkContact.ts";
import {createStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";

await loadAsset();
const cast=()=>["scientist","operator","qa","clinical","regulatory","commercial"].map((role,i)=>{
  const id=["p0","p2","p4","p6","p8","b10-op"][i];
  const rig=createStaffRig(role,id,["lab","gmp","campus"][i%3]);
  const group=new Group();
  group.add(rig.root);
  return {id,group,rig,role};
});
function station(id,level,turn){
  const {asset}=batchEquipment(id==="scrivania"||id==="accettazione"?createProductionAsset(id):createStarterAsset(id,level));
  const m=asset.root;
  m.position.set(-4,.16,8);
  m.rotation.y=-turn*Math.PI/2;
  m.scale.setScalar(EQUIPMENT_WORLD_SCALE);
  return asset;
}
const local=(root,node,offset=new Vector3())=>root.worldToLocal(node.localToWorld(offset));
test("B13 · hands follow the actual keyboard, both balance levels and the moving sash without foot slip",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const actors=cast();
  const cases=[["scrivania",1],["bilancia",1],["bilancia",2],["cappa",1]];
  for(const [index,[id,level]] of cases.entries()){
    const asset=station(id,level,index);
    const m=asset.root,stand=workContactApproach(id,m);
    const feet=new Map();
    const heights=[];
    const sash=m.getObjectByName("starter-sash");
    let worst=0;
    for(let n=0;n<84;n++){
      const time=n/24;
      // Freeze the mechanism independently of the character's clock.
      asset.pose(n>=36&&n<54?"idle":"working",time);
      for(const p of actors)assert.ok(poseWorkContact(p.rig,p.group,stand,m,id,time,false));
      layer.update(actors,1/24,false,1);
      for(const p of actors){
        const {clone,carry}=layer.instances.get(p.id);
        assert.equal(carry,null);
        const c=p.rig.root.userData.workContact;
        const bone=name=>clone.getObjectByName(name);
        for(const [side,i] of [["L",1],["R",0]]){
          const tip=local(m,bone("Fingers"+side));
          const aim=local(m,p.group,(i?c.left:c.right).clone());
          const fallback=local(m,p.rig.arms[i].end,new Vector3(0,-.048,0));
          worst=Math.max(worst,tip.distanceTo(aim),fallback.distanceTo(aim));
          assert.ok(worst<.017,[id,p.id,n,side,worst].join(" "));
          const foot=local(p.group,bone("Foot"+side));
          const key=p.id+side;
          if(!feet.has(key))feet.set(key,foot.clone());
          assert.ok(foot.distanceTo(feet.get(key))<.001,key+" slip");
          assert.ok(Math.abs(foot.y-.086)<.001,key+" height");
          const ankle=local(p.group,p.rig.legs[i].end);
          assert.ok(Math.abs(ankle.y-.07)<.001,key+" procedural sole");
          if(sash){
            assert.ok(Math.abs(tip.y-(1.239+sash.position.y))<.035);
            assert.ok(Math.abs(tip.x-(i?-.172:.172))<.017);
            assert.ok(tip.z>.534&&tip.z<.567);
          }else if(id==="scrivania"){
            assert.ok(tip.x>-.11&&tip.x<.32&&tip.z>-.03&&tip.z<.135);
            assert.ok(tip.y>.826&&tip.y<.90);
            assert.ok(local(m,bone("Forearm"+side)).y>.79,"elbow below desktop");
          }else{
            assert.ok(tip.z>.385&&tip.z<.46,"hand behind display");
            assert.ok(tip.x>(i?-.33:.1)&&tip.x<(i?-.28:.20));
            assert.ok(local(m,bone("Hand"+side)).z>.43);
          }
          if(p===actors[0]&&i===1)heights.push(tip.y);
        }
      }
    }
    if(sash){
      assert.ok(Math.max(...heights)-Math.min(...heights)>.29);
      assert.ok(Math.max(...heights.slice(36,54))-Math.min(...heights.slice(36,54))<.01);
    }
    if(id==="scrivania")assert.ok(Math.max(...heights)-Math.min(...heights)>.028);
    t.diagnostic(id+" L"+level+" max error in equipment units "+worst.toFixed(5));
    asset.dispose();
  }
});

test("B13 · blocked approaches fail safely, contact blends in and the walk releases both arms",()=>{
  const {rig,group}=cast()[2];
  const asset=station("bilancia",2,3);
  const m=asset.root,stand=workContactApproach("bilancia",m);
  const pose=(pos,w,t=1)=>poseWorkContact(rig,group,pos,m,"bilancia",t,true,w);
  assert.equal(workContactApproach("freezer",m),null);
  assert.equal(pose(stand.clone().addScalar(.5),1),false);
  assert.equal(pose(stand,0),false);
  const saved=stand.clone();
  const prop=rig.arms[1].end.children.find(n=>!n.name.startsWith("staff-hand-"));
  const scale=prop.scale.clone();
  let prev=0;
  for(const w of [.1,.3,.5,.75,1]){
    assert.ok(pose(stand,w));
    assert.ok(group.position.distanceTo(stand)>prev);
    prev=group.position.distanceTo(stand);
  }
  assert.deepEqual(stand,saved);
  assert.ok(prop.scale.length()<.001);
  const held=rig.root.userData.workContact.right.clone();
  assert.ok(pose(stand,1,7));
  assert.deepEqual(rig.root.userData.workContact.right,held);
  poseStaffRig(rig,"walking",.4,.8);
  assert.equal(rig.root.userData.workContact,undefined);
  assert.equal(rig.body.position.z,0);
  assert.deepEqual(prop.scale,scale);
  for(const a of rig.arms){
    assert.ok(a.end.children.every(n=>n.visible));
    assert.ok(a.end.quaternion.w===1);
  }
  asset.dispose();
});

test("B13 · paused GLB keeps the grip and releases it on the first frame of a walk",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const p=cast()[5],asset=station("cappa",1,3);
  t.after(()=>asset.dispose());
  const m=asset.root,stand=workContactApproach("cappa",m);
  asset.pose("working",.62);
  const pause=()=>{
    poseWorkContact(p.rig,p.group,stand,m,"cappa",.62,false);
    layer.update([p],0,false,0);
    return local(m,layer.instances.get(p.id).clone.getObjectByName("FingersL"));
  };
  const still=pause();
  for(let i=0;i<8;i++)assert.ok(still.distanceTo(pause())<1e-6);
  poseStaffRig(p.rig,"walking",.4,.8);
  layer.update([p],1/30,false,1);
  const walking=layer.instances.get(p.id);
  assert.equal(walking.currentClip,"Walk");
  assert.equal(walking.carry,"L");
  assert.ok(local(m,walking.clone.getObjectByName("FingersL")).distanceTo(still)>.08);
});

// These are the physical coordinates of the visible features in the
// installed Blender models, not the offsets from the character controller.
function checkFeatures(id,level,root,left,right){
  if(id==="reattore"){
    const rise=level-1;
    assert.ok(Math.abs(left.x+.125)<.015);
    assert.ok(Math.abs(left.z-(.345+.025*rise))<.015,"missed raised stripe");
    assert.ok(left.y>.966+.021*rise&&left.y<1.08+.021*rise);
    assert.ok(right.x>.34&&right.x<.56&&right.y>.86&&right.y<1&&right.z>.39&&right.z<.48);
  }else if(id==="hplc"){
    const tray=root.getObjectByName("starter-sampler");
    assert.ok(Math.abs(right.z-tray.position.z-.348)<.015,"lost moving pull");
    assert.ok(right.x>.352&&right.x<.46&&Math.abs(right.y-1.08)<.02);
    assert.ok(left.x>-.47&&left.x<-.27&&left.y>.946&&left.y<1.05&&left.z>.342&&left.z<.415);
  }else{
    assert.ok(left.x>-.27&&left.x<-.15&&left.y>.887&&left.y<1.035&&left.z>.38&&left.z<.449);
    assert.ok(right.y>.846&&right.y<.94&&right.x>.26&&right.x<.45&&right.z>.265&&right.z<.35);
  }
}

test("B13.2 · both rigs track the pilot, HPLC and receiving fixtures through upgrades and turns",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const actors=cast();
  for(const [id,max] of [["reattore",3],["hplc",3],["accettazione",1]]){
    let worst=0;
    for(let level=1;level<=max;level++)for(let turn=0;turn<4;turn++){
      const asset=station(id,level,turn);
      const m=asset.root,stand=workContactApproach(id,m);
      const feet=new Map(),moving=[];
      const pair=[actors[turn],actors[(turn+3)%actors.length]];
      const reader=m.getObjectByName("receiving-reader");
      const sampler=m.getObjectByName("starter-sampler");
      for(let n=0;n<68;n++){
        const time=n/24;
        asset.pose(n>=29&&n<=39?"idle":"working",time);
        for(const actor of pair){
          assert.ok(poseWorkContact(actor.rig,actor.group,stand,m,id,time,false));
          const {workContact:c,workMotion}=actor.rig.root.userData;
          assert.equal(workMotion,{reattore:"reactor",hplc:"analysis",accettazione:"console"}[id]);
          if(reader)assert.ok(Math.abs(c.yaw-(.95*(reader.position.z+.131)/.49-.424))<1e-5);
        }
        layer.update(pair,1/24,false,1);
        for(const actor of pair){
          const c=actor.rig.root.userData.workContact;
          const {clone,carry}=layer.instances.get(actor.id);
          assert.equal(carry,null);
          const joint=name=>clone.getObjectByName(name);
          const left=local(m,joint("FingersL")),right=local(m,joint("FingersR"));
          checkFeatures(id,level,m,left,right);
          for(const [s,i,p] of [["L",1,left],["R",0,right]]){
            const aim=local(m,actor.group,(i?c.left:c.right).clone());
            const arm=actor.rig.arms[i];
            const proc=local(m,arm.end,new Vector3(0,-.048,0));
            worst=Math.max(worst,p.distanceTo(aim),proc.distanceTo(aim));
            assert.ok(worst<.017,[id,level,turn,actor.id,s,n,worst].join(" "));
            const leg=joint("Foot"+s),foot=local(actor.group,leg);
            if(!feet.has(leg))feet.set(leg,foot);
            assert.ok(foot.distanceTo(feet.get(leg))<.001);
            // B8 arm segment lengths are invariant, even at full extension.
            const length=joint("Hand"+s).position.length()+joint("Forearm"+s).position.length();
            assert.ok(Math.abs(length-.26605)<.001);
            assert.ok(Math.abs(arm.joint.position.length()+arm.end.position.length()-.302)<1e-6);
          }
          if(actor===pair[0])moving.push(sampler?right.z:reader?right.x:left.y);
        }
      }
      assert.ok(Math.max(...moving)-Math.min(...moving)>(sampler?.13:.056),id+" stiff hands");
      if(sampler)assert.ok(Math.max(...moving.slice(29,40))-Math.min(...moving.slice(29,40))<.01);
      asset.dispose();
    }
    t.diagnostic(id+" max error in equipment units "+worst.toFixed(5));
  }
});

test("B13.2 · a signed handoff turns the head while preserving hand contacts",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const actor=cast()[0];
  for(const id of ["reattore","hplc","accettazione"]){
    const asset=station(id,1,1);
    const m=asset.root,stand=workContactApproach(id,m);
    const sample=(cue,reduced=false)=>{
      assert.ok(poseWorkContact(actor.rig,actor.group,stand,m,id,.67,reduced,1,cue));
      layer.update([actor],0,reduced,0);
      const {clone}=layer.instances.get(actor.id);
      const pose=actor.rig.root.userData.workContact;
      return {yaw:actor.rig.head.rotation.y,eye:clone.getObjectByName("Gaze").position.x,
        pitch:pose.pitch,hands:["FingersL","FingersR"].map(key=>local(m,clone.getObjectByName(key)))};
    };
    const left=sample(1),right=sample(-1);
    assert.ok(left.yaw>.5&&right.yaw<-.5&&left.eye>0&&right.eye<0);
    for(const i of [0,1])assert.ok(left.hands[i].distanceTo(right.hands[i])<1e-5);
    assert.deepEqual(sample(-1,true),sample(1,true));
    asset.dispose();
  }
});
