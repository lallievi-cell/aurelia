import assert from "node:assert/strict";
import test from "node:test";
import {Group,Raycaster,Vector3} from "three";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig,poseStaffRig,poseSeatedStaff} from "../src/tycoon/art/staffRig.ts";
import {loadAsset} from "./b10-staff-fixture.mjs";

await loadAsset();
const actor=()=>{
 const role="qa",id="B13-qa",group=new Group(),rig=createStaffRig(role,id,"campus");
 group.rotation.y=1.42;group.position.set(6,.16,-2);group.add(rig.root);
 return {role,id,group,rig};
};
const cue=(activity,side=1,phase=1.24,strength=1)=>({gesture:"rest",strength:0,task:{activity,side,phase,strength}});

test("B13 · fallback reaches on either side without stretching or leaving wrist twists on walk",()=>{
 const {rig}=actor();
 const lengths=rig.arms.flatMap(a=>[a.joint.position.length(),a.end.position.length()]);
 for(const side of [-1,1]){
  poseStaffRig(rig,"support",1,0,cue("point",side));
  const arm=rig.arms[side===1?1:0];
  const hand=rig.body.worldToLocal(arm.end.getWorldPosition(new Vector3()));
  assert.ok(hand.x*side>.15&&hand.z>.15,hand.toArray().join(","));
  for(const name of ["nod","jot","sleeves"]){
   poseStaffRig(rig,"idle",1,0,cue(name,side));
   assert.equal(rig.notes.book.scale.x>0,name==="jot");
   assert.equal(rig.notes.pencil.scale.x>0,name==="jot");
  }
  poseStaffRig(rig,"walking",1,0,cue("point",side));
  assert.equal(rig.root.userData.gestureCue,null);
  for(const a of rig.arms){
   assert.equal(a.end.quaternion.w,1);
   assert.equal(a.joint.rotation.y,0);
   assert.equal(a.joint.rotation.z,0);
  }
  assert.deepEqual(rig.arms.flatMap(a=>[a.joint.position.length(),a.end.position.length()]),lengths);
 }
});

test("B13 · GLB points, nods, adjusts cuffs and writes before sitting or returning to work",async t=>{
 const layer=new StaffGlbLayer(new Group());
 t.after(()=>layer.dispose());assert.ok(await layer.load());
 const p=actor(),rig=p.rig;
 let inst;
 function step(dt=0){
  layer.update([p],dt,false,dt?1:0);
  inst=layer.instances.get(p.id);
  inst.root.updateMatrixWorld(true);
 }
 const joint=name=>inst.clone.worldToLocal(inst.clone.getObjectByName(name).getWorldPosition(new Vector3()));
 for(const side of [-1,1]){
  poseStaffRig(rig,"working",1,0,cue("point",side));step(.04);
  const name=side===1?"FingersL":"FingersR",hand=joint(name);
  assert.ok(hand.x*side>.16&&hand.z>.18&&hand.y>.65,hand.toArray().join(","));
  for(let n=0;n<10;n++)step();
  assert.ok(hand.distanceTo(joint(name))<1e-6);
  poseStaffRig(rig,"idle",1,0,cue("sleeves",side));step(.04);
  assert.ok(joint(name).distanceTo(joint(side===1?"HandR":"HandL"))<.105);
 }
 poseStaffRig(rig,"waiting",1,0,cue("nod",1,0));step(.04);
 const head=inst.clone.getObjectByName("Head"),q=head.quaternion.clone();
 poseStaffRig(rig,"waiting",1,0,cue("nod"));step();
 assert.ok(q.angleTo(head.quaternion)>.16);
 for(let n=0;n<36;n++){
  poseStaffRig(rig,"idle",1,0,cue("jot",1,n/5));step(.04);
  assert.ok(joint("gesture-pencil").distanceTo(joint("FingersR"))<.113);
  assert.ok(joint("gesture-book").distanceTo(joint("FingersL"))<.16);
  assert.equal(inst.carry,null);
 }
 poseSeatedStaff(rig,"lesson",.24,1,1);step(.04);
 assert.equal(inst.clone.getObjectByName("gesture-pencil"),undefined);
 assert.equal(inst.clone.getObjectByName("gesture-book"),undefined);
 poseStaffRig(rig,"idle",1,0,cue("jot"));step(.04);
 assert.equal(inst.clone.getObjectByName("seat-pencil"),undefined);
 poseStaffRig(rig,"walking",1,0);step(.04);
 assert.equal(inst.clone.getObjectByName("gesture-pencil"),undefined);
});

test("B13 · pointing defaults to the free arm so the other hand keeps its load",async t=>{
 const layer=new StaffGlbLayer(new Group());
 t.after(()=>layer.dispose());assert.ok(await layer.load());
 for(const [role,repair,hand,side] of [["commercial",false,"L",-1],["operator",true,"R",1]]){
  const rig=createStaffRig(role,role,"campus","",repair),group=new Group();
  const person={role,id:role,group,rig};
  layer.update([person],.04,false,1);
  const loaded=layer.instances.get(role);
  assert.equal(loaded.carry,hand);
  poseStaffRig(rig,"idle",1,0,{gesture:"rest",strength:0,task:{activity:"point",phase:.7,strength:1}});
  layer.update([person],.04,false,1);
  assert.equal(rig.root.userData.gestureCue.side,side);
  assert.ok(layer.instances.get(role)===loaded,"reuse the actor, grip and briefcase/toolbox");
  const carried=rig.arms[repair?0:1].end.children.filter(c=>!c.name.startsWith("staff-hand-"));
  assert.ok(carried.length>0&&carried.every(c=>c.scale.length()>0));
  poseStaffRig(rig,"idle",2,0,cue("sleeves"));
  layer.update([person],.04,false,1);
  assert.equal(layer.instances.get(role).carry,null);
  poseStaffRig(rig,"walking",3,1);
  layer.update([person],.04,false,1);
  assert.equal(layer.instances.get(role).carry,hand);
  for(const child of carried)assert.ok(child.scale.length()>0);
 }
});

test("B13.2 · two wrist taps, then eyes up, with fixed arm lengths on both rigs",async t=>{
 const layer=new StaffGlbLayer(new Group());
 t.after(()=>layer.dispose());assert.ok(await layer.load());
 const p=actor(),rig=p.rig;
 const pose=phase=>{
  poseStaffRig(rig,"waiting",.4,0,cue("wrist",1,phase));
  layer.update([p],1/24,false,1);
  const a=layer.instances.get(p.id);
  a.root.updateMatrixWorld(true);
  const at=name=>a.clone.worldToLocal(a.clone.getObjectByName(name).getWorldPosition(new Vector3()));
  const fallback=rig.arms.map(arm=>rig.body.worldToLocal(arm.end.getWorldPosition(new Vector3())));
  for(const [i,s] of ["R","L"].entries()){
   const arm=rig.arms[i];
   const segment=arm.end.getWorldPosition(new Vector3()).distanceTo(arm.joint.getWorldPosition(new Vector3()));
   assert.ok(Math.abs(segment-arm.end.position.length())<1e-6);
   // Measure inside the shoulder frame, removing the wearer's non-uniform torso scale.
   const shoulder=a.skeleton.getBoneByName("UpperArm"+s).parent;
   const local=name=>shoulder.worldToLocal(a.skeleton.getBoneByName(name+s).getWorldPosition(new Vector3()));
   const length=local("Hand").distanceTo(local("Forearm"));
   assert.ok(Math.abs(length-a.skeleton.getBoneByName("Hand"+s).position.length())<1e-6);
  }
  return {d:at("HandL").distanceTo(at("FingersR")),fallback:fallback[0].distanceTo(fallback[1]),pitch:a.skeleton.getBoneByName("Head").rotation.x};
 };
 const before=pose(.6),first=pose(2),away=pose(2.6),second=pose(2+2*Math.PI/5),after=pose(5.4);
 for(const tap of [first,second]){
  assert.ok(tap.d<.08&&tap.d+.02<away.d);
  assert.ok(tap.fallback<.15&&tap.fallback<away.fallback);
  assert.ok(tap.pitch>before.pitch+.21&&tap.pitch>after.pitch+.21);
 }
});

test("B13.2 · asks for assistance with a scan and open palms, freezes and clears on departure",async t=>{
 const layer=new StaffGlbLayer(new Group());
 t.after(()=>layer.dispose());assert.ok(await layer.load());
 for(const attire of ["campus","gmp"]){
  const rig=createStaffRig("operator","visitor-"+attire,attire),group=new Group();
  const p={role:"operator",id:"visitor-"+attire,group,rig};
  group.rotation.y=.83;group.add(rig.root);
  const sample=(phase,dt=1/24)=>{
   poseStaffRig(rig,"blocked",.7,0,cue("seek",1,phase));
   layer.update([p],dt,false,dt?1:0);
   const a=layer.instances.get(p.id);a.root.updateMatrixWorld(true);
   const at=name=>a.clone.worldToLocal(a.clone.getObjectByName(name).getWorldPosition(new Vector3()));
   if(attire==="gmp"){
    assert.equal(rig.root.getObjectByName("staff-watch-face"),undefined);
    assert.equal(a.carry,null);
    assert.equal(a.clone.getObjectByName("gesture-pencil"),undefined);
   }
   return {x:at("HandL").x-at("HandR").x,yaw:a.skeleton.getBoneByName("Head").rotation.y,
    fallback:rig.head.rotation.y,hand:a.skeleton.getBoneByName("HandR").quaternion.clone()};
  };
  const first=sample(1.42),wide=sample(Math.PI);
  assert.ok(wide.x>.58&&rig.root.userData.socialSpeech>0);
  for(let i=0;i<6;i++)assert.deepEqual(sample(Math.PI,0).hand.toArray(),wide.hand.toArray());
  const last=sample(4.65);
  assert.ok(first.yaw-last.yaw>.75&&first.fallback-last.fallback>.75);
  poseStaffRig(rig,"walking",.8,1);
  assert.equal(rig.root.userData.gestureCue,null);
  assert.equal(rig.root.userData.socialSpeech,0);
 }
});

test("B13.2 · visitors are rendered but neither body nor role diamond intercepts selection",async t=>{
 const stage=new Group(),layer=new StaffGlbLayer(stage);
 t.after(()=>layer.dispose());assert.ok(await layer.load());
 const make=id=>({id,group:new Group(),role:"operator",rig:createStaffRig("operator",id,"campus")});
 const front=make("courier"),back=make("permanent");
 back.group.position.z=-2;
 const ray=new Raycaster(new Vector3(0,.64,3),new Vector3(0,0,-1));
 for(const visitor of [false,true,false]){
  front.rig.root.userData.visitor=visitor;
  layer.update([front,back],1/24,false,1);
  stage.updateMatrixWorld(true);
  const a=layer.instances.get(front.id);
  assert.equal(a.root.visible,true);
  assert.equal(a.marker.visible,!visitor);
  for(const y of [.64,a.marker.position.y]){
   ray.ray.origin.y=y;
   assert.equal(layer.pick(ray),visitor?back.id:front.id);
  }
 }
});
