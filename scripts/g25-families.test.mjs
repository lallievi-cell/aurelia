import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { Group, Vector3 } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { STARTER_ASSETS } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS } from "../src/tycoon/art/productionAssets.ts";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { STATION_FAMILIES, sampleWorkMotion, staffWorkMotion } from "../src/tycoon/art/staffWorkMotion.ts";
import { WORK_CONTACT_IDS } from "../src/tycoon/art/staffWorkContact.ts";

const models = Object.keys({...STARTER_ASSETS,...PRODUCTION_ASSETS});
const groups = Object.entries(STATION_FAMILIES);
const families = [...new Set(models.map(id=>staffWorkMotion("working",id)).filter(Boolean)), "support"];
const other = new Set(["seat","counter","passive","lesson"]);

test("G2.5 · every model has a single documented family, never an implicit work assignment",async ()=>{
  const doc = await readFile(new URL("../docs/implementation/G2.5-famiglie.md",import.meta.url),"utf8");
  assert.equal(models.length,102);
  assert.deepEqual(groups.flatMap(([,ids])=>ids).sort(),models.slice().sort());
  assert.equal(families.length,13);
  for(const [family,ids] of groups){
    const row=doc.split("\n").find(line=>line.startsWith("| `"+family+"` |"));
    assert.ok(row,family);
    assert.deepEqual([...row.matchAll(/`([a-z0-9-]+)`/g)].slice(1).map(m=>m[1]).sort(),ids.slice().sort());
    for(const id of ids){
      assert.equal(staffWorkMotion("working",id),other.has(family)?null:family);
      for(const pose of ["waiting","walking","idle","blocked","resting","ready"])assert.equal(staffWorkMotion(pose,id),null);
      assert.equal(staffWorkMotion("support",id),"support");
    }
  }
  assert.equal(WORK_CONTACT_IDS.length,11);
  for(const id of WORK_CONTACT_IDS)assert.ok(staffWorkMotion("working",id),id);
  for(const id of ["unknown","constructor","__proto__","",null])assert.equal(staffWorkMotion("working",id),null);
});

test("G2.5 · family beats loop without a snap, lead with eyes, hold, release and vary tempo",()=>{
  const rates=new Set(),poses=new Set();
  for(const kind of families){
    const pose=sampleWorkMotion(kind,0,0);
    rates.add(pose.speed);
    const at=p=>sampleWorkMotion(kind,p*2.85/pose.speed,0);
    assert.deepEqual(at(0),at(1));
    assert.ok(at(.14).gaze<-.98);
    assert.equal(at(.14).press,0);
    assert.ok(at(.365).press>.98&&at(.72).press===0);
    let last;
    const steps=[];
    for(let i=0;i<=120;i++){
      const m=at(i/120);
      const row=[...m.shoulder,...m.elbow,...m.spread,m.headPitch,m.headYaw,m.lean];
      assert.ok(row.every(x=>Number.isFinite(x)&&Math.abs(x)<1.4));
      if(last)assert.ok(row.every((x,j)=>Math.abs(x-last[j])<.1));
      last=row;
      steps.push(row);
    }
    poses.add(JSON.stringify(steps));
  }
  assert.equal(poses.size,families.length);
  assert.equal(rates.size,families.length);
});

function person(role,id,kit=false,attire="campus"){
  const rig=createStaffRig(role,id,attire,"",kit);
  const group=new Group();
  group.add(rig.root);
  return {role,id,group,rig};
}
function work(actor,kind,time,task=null){
  poseStaffRig(actor.rig,kind==="support"?"support":"working",time,0,{gesture:"rest",strength:0,work:kind,task});
}
function capture(instance){
  return instance.skeleton.bones.flatMap(bone=>[...bone.quaternion.toArray(),...bone.position.toArray(),...bone.scale.toArray()]);
}
function same(before,after,label){
  assert.equal(before.length,after.length);
  const gap=Math.max(...before.map((v,i)=>Math.abs(v-after[i])));
  assert.ok(gap<1e-6,label+" drift "+gap);
}
function release(actor){
  actor.rig.root.traverse(node=>{node.geometry?.dispose();node.material?.dispose();});
}

test("G2.5 · visible GLB and fallback share direction and rhythm, with pause and reduced-motion stability",async t=>{
  await loadAsset();
  const layer=new StaffGlbLayer(new Group());
  const actor=person("operator","p0");
  t.after(()=>{layer.dispose();release(actor);});
  assert.ok(await layer.load());
  const seen=new Set(),bodies=new Set();
  for(const kind of families){
    const path=[];
    for(let i=0;i<120;i++){
      work(actor,kind,i/24);
      layer.update([actor],1/24,false,1);
      const wrist=layer.instances.get(actor.id).skeleton.getBoneByName("HandR");
      path.push(wrist.getWorldPosition(new Vector3()).toArray());
    }
    const inst=layer.instances.get(actor.id);
    const current=inst.actions.get(inst.currentClip);
    const sample=actor.rig.root.userData.workSample;
    assert.equal(current.timeScale,sample.speed);
    assert.equal(actor.rig.head.rotation.y,sample.headYaw);
    assert.ok(inst.acting);
    bodies.add(inst.pickMeshes[0]);
    const frozen=capture(inst);
    for(let frame=0;frame<6;frame++)layer.update([actor],.06,false,0);
    same(frozen,capture(inst),"paused "+kind);
    const wrist=inst.skeleton.getBoneByName("HandR");
    assert.ok(wrist.getWorldPosition(new Vector3()).toArray().every(Number.isFinite));
    assert.ok(path.flat().every(Number.isFinite));
    seen.add(path.flat().map(n=>n.toFixed(3)).join(","));
    layer.update([actor],1/30,true,1);
    const still=capture(inst);
    for(let frame=0;frame<4;frame++)layer.update([actor],1/30,true,4);
    same(still,capture(inst),"reduced "+kind);
    poseStaffRig(actor.rig,"walking",0,0);
    layer.update([actor],0,true,1);
    assert.equal(actor.rig.root.userData.workSample,undefined);
    assert.equal(inst.currentClip,"Walk");
  }
  assert.equal(bodies.size,1);
  assert.equal(seen.size,families.length);
});

test("G2.5 · an occupied arm keeps its native clip, the other works and explicit gestures take priority",async t=>{
  await loadAsset();
  const layer=new StaffGlbLayer(new Group());
  const cast=[person("operator","p4",true),person("commercial","p6"),person("qa","p2")];
  t.after(()=>{layer.dispose();cast.forEach(release);});
  assert.ok(await layer.load());
  for(const actor of cast)work(actor,"bench",.93);
  layer.update(cast,1/24,false,1);
  for(const actor of cast){
    const inst=layer.instances.get(actor.id);
    const side=actor.role==="operator"?"R":"L";
    assert.equal(inst.occupiedHand,side);
    const chain=which=>["UpperArm","Forearm","Hand","Fingers"].flatMap(name=>inst.skeleton.getBoneByName(name+which).quaternion.toArray());
    const loaded=chain(side),free=chain(side==="R"?"L":"R");
    inst.acting.reset();
    same(loaded,chain(side),actor.role+" hold");
    assert.notDeepEqual(free,chain(side==="R"?"L":"R"));
    if(actor.role!=="qa"){
      const arm=actor.rig.arms[side==="R"?0:1];
      assert.ok(Math.abs(arm.pivot.rotation.x+arm.joint.rotation.x)<.12);
      assert.ok(Math.abs(actor.rig.arms[side==="R"?1:0].pivot.rotation.x)>.25);
    }
    work(actor,"bench",.93,{activity:"nod",phase:1,strength:.8});
    assert.equal(actor.rig.root.userData.workSample,undefined);
    assert.equal(actor.rig.root.userData.gestureCue.activity,"nod");
  }
  layer.update(cast,.04,false,1);
  for(const actor of cast){
    const inst=layer.instances.get(actor.id);
    const frozen=capture(inst);
    inst.acting.reset();
    same(frozen,capture(inst),"gesture owns both arms");
  }
});
