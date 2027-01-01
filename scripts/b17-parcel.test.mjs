import test from "node:test";
import assert from "node:assert/strict";
import {Group,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {GuestVisit} from "../src/tycoon/art/guestVisit.ts";
import {receiptVisitor} from "../src/tycoon/art/receiptVisitor.ts";
import {workContactApproach} from "../src/tycoon/art/staffWorkContact.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";

await loadAsset();

function scene(t,turn=0){
  const {asset}=batchEquipment(createProductionAsset("accettazione"));
  t.after(()=>asset.dispose());
  const desk=asset.root;
  desk.position.set(1,.16,-2);
  desk.rotation.y=turn*Math.PI/2;
  desk.scale.setScalar(EQUIPMENT_WORLD_SCALE);
  const p=(x,z)=>desk.localToWorld(new Vector3(x,0,z));
  const stand=workContactApproach("accettazione",desk);
  const wait=p(-1.35,.943);
  const floor={path:[p(-2.4,1.3),wait,stand],stand,wait,waitIndex:1};
  const street=[p(-7.2,0),p(-4.8,0)];
  const spawn=previous=>{
    const courier=receiptVisitor({id:"A",type:"warehouse",receipt:{week:3},halt:0},3,desk);
    return new GuestVisit("A",1,courier,desk,floor,street,[],false,previous);
  };
  return {asset,desk,spawn,box:desk.getObjectByName("receiving-parcel"),reader:desk.getObjectByName("receiving-reader")};
}

const tick=(g,dt=1/30,reduced=false)=>g.update(dt,2.4,reduced,undefined,()=>[]);
const local=(parent,node)=>parent.worldToLocal(node.getWorldPosition(new Vector3()));
test("ANIM.2 · the courier carries the desk parcel in both hands and leaves it for one scan",async t=>{
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  for(let turn=0;turn<4;turn++){
    const {asset,desk,spawn,box,reader}=scene(t,turn),g=spawn();
    const home=box.position.clone();
    let error=0,jump=0,scans=0,held=0;
    for(let i=0;i<420&&g.phase!=="done";i++){
      const prior=box.position.clone();
      const last=reader.position.z;
      tick(g);
      asset.pose("working",i/30);
      if(i)jump=Math.max(jump,prior.distanceTo(box.position));
      if(last<.3&&reader.position.z>=.3)scans++;
      if(g.phase==="leave")assert.deepEqual(box.position,home);
      if(g.phase==="done")break;
      layer.update([g],1/30,false,1);
      const skeleton=layer.instances.get(g.id).skeleton;
      if(g.rig.root.userData.workContact?.grasp===1){
        held++;
        assert.equal(reader.position.z,-.131);
        for(const [suffix,x] of [["L",-.217],["R",.217]]){
          const finger=local(box,skeleton.getBoneByName("Fingers"+suffix));
          const d=finger.distanceTo(new Vector3(x,.093,.159));
          error=Math.max(error,d);
        }
      }
    }
    assert.ok(held>80);
    assert.ok(error<.02,"fingers stay on opposite side panels");
    assert.ok(jump<.31,"no jump from the hands to the roller bed");
    assert.equal(scans,1);
    assert.equal(desk.getObjectsByProperty("name","receiving-parcel").length,1);
    assert.equal(g.phase,"done");
    assert.equal(box.parent,desk);
    assert.deepEqual(box.position,home);
  }
});


test("ANIM.2 · the parcel and reader survive a pause, rebuilding mid-transfer and motion reduction",t=>{
  const {spawn,box,reader,asset}=scene(t,3);
  const home=box.position.clone();
  let g=spawn();
  for(let i=0;i<270;i++){
    tick(g);
    if(g.phase!=="service"||g.elapsed<.27||g.elapsed>3.64)continue;
    const pos=box.position.clone(),scan=reader.position.z,rot=box.quaternion.clone();
    if(g.elapsed<.79)assert.ok(box.position.y>=home.y);
    if(g.elapsed>1.31)assert.deepEqual(box.position,home);
    g=spawn(g);
    tick(g,0);
    asset.pose("working",i+4);
    assert.ok(pos.distanceTo(box.position)<1e-6);
    assert.ok(rot.angleTo(box.quaternion)<1e-6);
    assert.equal(reader.position.z,scan);
  }
  g=spawn();
  tick(g);
  assert.ok(home.distanceTo(box.position)>1);
  tick(g,0,true);
  tick(g,0);
  assert.deepEqual(box.position,home);
  assert.equal(reader.position.z,-.131);
  assert.equal(g.rig.root.userData.workContact.grasp,0);
  g=spawn();
  tick(g);
  tick(g,60);
  assert.equal(g.phase,"done");
  assert.ok(box.visible);
  assert.deepEqual(box.position,home);
});
