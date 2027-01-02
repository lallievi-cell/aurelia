import test from "node:test";
import assert from "node:assert/strict";
import {Group,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig,poseStaffRig} from "../src/tycoon/art/staffRig.ts";
import {poseWorkContact,workContactApproach,WORK_CONTACT_IDS} from "../src/tycoon/art/staffWorkContact.ts";
import {createStarterAsset,hasStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";

await loadAsset();
// Cover each build in all three silhouettes across the crew styles.
const cast=()=>[0,1,2,3,5,6,9,10,12,18,29,33].map((n,i)=>{
  const id="p"+n;
  const role=["scientist","operator","qa","clinical","regulatory","commercial"][i%6];
  const rig=createStaffRig(role,id,["lab","gmp","campus"][i%3]);
  const group=new Group();
  group.add(rig.root);
  return {id,group,rig,role};
});
function station(id,turn){
  const {asset}=batchEquipment(hasStarterAsset(id)?createStarterAsset(id,1):createProductionAsset(id));
  const m=asset.root;
  m.position.set(-4,.16,8);
  m.rotation.y=-turn*Math.PI/2;
  m.scale.setScalar(EQUIPMENT_WORLD_SCALE);
  return asset;
}
const local=(root,node,offset=new Vector3())=>root.worldToLocal(node.localToWorld(offset));

// Sample the installed models after batching. Contact checks use the physical
// dimensions of the controls in first_benches.py, campus_network.py and automation.py.
const fixtures={
  "filtro-pilota":["starter-manifold",Math.PI*2/2.9,"x",.53],
  portacampioni:["starter-bin",Math.PI*2/2.9,"z",.151],
  "console-automatica":["network-slider",3.8,"x",.65],
  "console-rete":["network-slider",3.8,"x",.65],
  ripartitore:["splitter-collars",2.8,"y",.488],
  "terminale-manutenzioni":["dispatch-ticket",2.8,"z",.191],
};

function checkFixture(id,p,left,right){
  if(id==="filtro-pilota"){
    assert.ok(Math.abs(left.x-(p.x-.493))<.063&&Math.abs(left.y-.855)<.02&&Math.abs(left.z-.444)<.03,"index");
    assert.ok(Math.hypot(right.x-.36,right.y-.79)<.087&&Math.abs(right.z-.274)<.053,"dial");
  }else if(id==="portacampioni"){
    for(const [tip,x] of [[left,-.267],[right,.267]]){
      assert.ok(Math.abs(tip.x-x)<.027&&Math.abs(tip.y-.685)<.025,"tray ear");
      assert.ok(Math.abs(tip.z-p.z-.334)<.039,"lost sliding tray");
    }
  }else if(id==="console-rete"||id==="console-automatica"){
    const onSlide=tip=>Math.abs(tip.x-p.x)<.099&&Math.abs(tip.z-p.z)<.043&&Math.abs(tip.y-p.y-.07)<.025;
    assert.ok(onSlide(p.x<=0?left:right),"no hand on fader");
    if(Math.abs(p.x)<.001)assert.ok(onSlide(left)&&onSlide(right),"missed centre handoff");
    assert.ok(right.x-left.x>.09,"crossed wrists");
    if(Math.abs(p.x)>.16){
      const onKey=p.x>0?left:right;
      assert.ok(Math.abs(Math.abs(onKey.x)-.149)<.044&&Math.abs(onKey.z-.326)<.04&&Math.abs(onKey.y-1.022)<.05,"front keys");
    }
  }else if(id==="ripartitore"){
    for(const [tip,x] of [[left,-.48],[right,0]]){
      assert.ok(Math.abs(tip.x-x)<.025&&Math.abs(tip.y-p.y)<.055&&Math.abs(tip.z-.214)<.052,"collar");
    }
  }else{
    assert.ok(Math.abs(left.z-p.z-.1125)<.043&&Math.abs(left.y-p.y)<.016&&left.x>-.39&&left.x<.057,"ticket");
    assert.ok(Math.hypot(right.x-.455,right.y-.876)<.048&&right.z>.54&&right.z<.63,"call button");
  }
}

test("G2.5 · hands follow the six mechanisms in all turns with planted feet and invariant arms",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const actors=cast();
  for(const [id,[pivot,period,axis,travel]] of Object.entries(fixtures)){
    assert.ok(WORK_CONTACT_IDS.includes(id));
    let worst=0;
    for(let turn=0;turn<4;turn++){
      const asset=station(id,turn),m=asset.root,stand=workContactApproach(id,m);
      const control=m.getObjectByName(pivot),feet=new Map(),positions=[];
      assert.ok(control&&stand);
      // The character clock differs deliberately from the machine. A
      // stopped mechanism must stay under the fingertips in either rig.
      for(let n=0;n<=16;n++){
        const time=period*n/16;
        asset.pose("working",time);
        positions.push(control.position[axis]);
        for(const actor of actors)assert.ok(poseWorkContact(actor.rig,actor.group,stand,m,id,1.3*time+.6,false));
        layer.update(actors,1/24,false,1);
        for(const actor of actors){
          const c=actor.rig.root.userData.workContact;
          assert.ok(actor.rig.root.userData.workMotion,id);
          const {clone,carry}=layer.instances.get(actor.id);
          assert.equal(carry,null);
          const joint=name=>clone.getObjectByName(name);
          const tips=[],fallback=[];
          for(const [side,i,target] of [["L",1,c.left],["R",0,c.right]]){
            const aim=local(m,actor.group,target.clone());
            const arm=actor.rig.arms[i];
            const tip=local(m,joint("Fingers"+side));
            const proc=local(m,arm.end,new Vector3(0,-.048,0));
            tips.push(tip);fallback.push(proc);
            worst=Math.max(worst,tip.distanceTo(aim),proc.distanceTo(aim));
            assert.ok(worst<.017,[id,turn,n,actor.id,side,worst].join(" "));
            const leg=joint("Foot"+side),foot=local(actor.group,leg);
            if(!feet.has(leg))feet.set(leg,foot);
            assert.ok(foot.distanceTo(feet.get(leg))<.001,"foot moved during grip");
            const length=joint("Hand"+side).position.length()+joint("Forearm"+side).position.length();
            assert.ok(Math.abs(length-.26605)<.001);
            assert.ok(Math.abs(arm.joint.position.length()+arm.end.position.length()-.302)<1e-6);
          }
          checkFixture(id,control.position,...tips);
          checkFixture(id,control.position,...fallback);
        }
      }
      assert.ok(Math.abs(Math.max(...positions)-Math.min(...positions)-travel)<.002,id);
      asset.dispose();
    }
    t.diagnostic(id+" max error in equipment units "+worst.toFixed(5));
  }
});

test("G2.5 · assist, pause, obstruction and release preserve the station contract",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const actor=cast()[2],{rig,group}=actor;
  for(const id of Object.keys(fixtures)){
    const asset=station(id,3),m=asset.root,stand=workContactApproach(id,m);
    assert.equal(poseWorkContact(rig,group,stand.clone().addScalar(.16),m,id,1,false),false);
    assert.equal(poseWorkContact(rig,group,stand,m,id,1,false,0),false);
    asset.pose("working",.632);
    const pose=(time,cue,reduced=false)=>{
      assert.ok(poseWorkContact(rig,group,stand,m,id,time,reduced,1,cue));
      layer.update([actor],0,reduced,0);
      const {clone}=layer.instances.get(actor.id);
      return {yaw:rig.head.rotation.y,gaze:clone.getObjectByName("Gaze").position.x,
        points:["FingersL","FingersR"].map(key=>local(m,clone.getObjectByName(key)))};
    };
    const a=pose(.7,1),b=pose(.7,-1);
    assert.ok(a.yaw>.5&&a.gaze>0&&b.yaw<-.5&&b.gaze<0);
    for(const i of [0,1])assert.ok(a.points[i].distanceTo(b.points[i])<1e-5);
    const stationary=(first,next)=>{
      assert.equal(first.yaw,next.yaw);
      assert.equal(first.gaze,next.gaze);
      for(const i of [0,1])assert.ok(first.points[i].distanceTo(next.points[i])<1e-8);
    };
    stationary(b,pose(.7,-1));
    stationary(pose(.7,-1,true),pose(31,1,true));
    poseStaffRig(rig,"walking",.4,.8);
    layer.update([actor],1/30,false,1);
    assert.equal(rig.root.userData.workContact,undefined);
    assert.equal(layer.instances.get(actor.id).currentClip,"Walk");
    asset.dispose();
  }
});

// Regress the moving hairline on the QA uniform against the ten visible
// caps. Use the actual deformed vertices rather than the head pivot.
function capClearance(mesh,machine){
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  const point=new Vector3();
  let closest=Infinity;
  for(let i=0;i<skinIndex.count;i++){
    let main=0;
    for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,main))main=j;
    const bone=mesh.skeleton.bones[skinIndex.getComponent(i,main)];
    if(!/Head|Gaze|Eyelid/i.test(bone.name))continue;
    mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);
    machine.worldToLocal(point);
    // Signed cylinder clearance in the local coordinates of sampleTrolley.
    const vertical=Math.abs(point.y-1.236)-.0305;
    if(vertical>=closest)continue;
    for(const z of [-.145,.145])for(let n=0;n<5;n++){
      const radius=Math.hypot(point.x+.39-.16*n,point.z-z)-.065;
      closest=Math.min(closest,Math.max(radius,vertical));
    }
  }
  assert.ok(Number.isFinite(closest));
  return closest;
}

test("G2.5 · face clears both rows of caps even with the sample drawer fully closed",async t=>{
  const stage=new Group(),layer=new StaffGlbLayer(stage);
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const id="g20-16",role="qa",group=new Group(),rig=createStaffRig(role,id,"lab");
  group.add(rig.root);
  const actors=[{id,role,group,rig},...cast()];
  const asset=station("portacampioni",0),m=asset.root;
  t.after(()=>asset.dispose());
  const stand=workContactApproach("portacampioni",m);
  let min=Infinity;
  for(const time of [0,.5,1,1.5,2]){
    asset.pose("working",time);
    for(const actor of actors)assert.ok(poseWorkContact(actor.rig,actor.group,stand,m,"portacampioni",time,false));
    layer.update(actors,1/60,false,1);
    stage.updateMatrixWorld(true);
    for(const actor of actors){
      const inst=layer.instances.get(actor.id);
      let body;
      inst.root.traverse(n=>{if(n.isSkinnedMesh&&n.skeleton===inst.skeleton)body=n;});
      assert.ok(body);
      const gap=capClearance(body,m);
      assert.ok(gap>.01,[actor.id,time,gap].join(" "));
      min=Math.min(min,gap);
    }
  }
  t.diagnostic("minimum cap clearance in equipment units "+min.toFixed(5));
});
