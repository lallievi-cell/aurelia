import test from "node:test";
import assert from "node:assert/strict";
import {Group,Matrix4,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {staffIdentity,staffTorso} from "../src/tycoon/art/staffIdentity.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {DESK_SECONDS} from "../src/tycoon/art/deskSeating.ts";
import {poseWorkContact,workContactApproach} from "../src/tycoon/art/staffWorkContact.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";

// Finger joints sit above the pads. Check the deformed skin, including
// the thumb and palm, against the key surfaces in front_desks.py.
function handVertices(mesh,skeleton){
  const {skinIndex}=mesh.geometry.attributes;
  const hands=[[],[]];
  for(let i=0;i<skinIndex.count;i++){
    const name=skeleton.bones[skinIndex.getX(i)].name;
    if(/^(Hand|Fingers|Thumb)[LR]$/.test(name))hands[Number(name.endsWith("R"))].push(i);
  }
  for(const hand of hands)assert.ok(hand.length>100);
  return hands;
}

test("ANIM.4 · twelve builds release the backrest smoothly and tap the keys without sinking through them",async t=>{
  await loadAsset();
  const layer=new StaffGlbLayer(new Group());
  const {asset}=batchEquipment(createProductionAsset("scrivania"));
  t.after(()=>{layer.dispose();asset.dispose();});
  assert.ok(await layer.load());
  const desk=asset.root,chair=desk.getObjectByName("executive-chair");
  desk.scale.setScalar(EQUIPMENT_WORLD_SCALE);desk.position.set(-7,.16,2);
  const builds=new Map();
  for(let i=0;i<100;i++){
    const id=i?"a"+i:"p2",key=staffIdentity(id).body+staffTorso(id).waist;
    if(!builds.has(key))builds.set(key,id);
  }
  assert.equal(builds.size,12);
  const point=new Vector3(),inDesk=new Matrix4(),corner=new Vector3(.21,.839,.212);
  let largest=0,lowest=1,highest=0,turn=0;
  for(const id of builds.values()){
    const role="commercial",group=new Group(),rig=createStaffRig(role,id,"campus");
    desk.rotation.y=(turn++%4)*Math.PI/2;
    const home=workContactApproach("scrivania",desk);
    group.add(rig.root);group.rotation.y=desk.rotation.y+Math.PI;
    let last,hands;
    const taps=[1,1],lift=[0,0];
    const dt=DESK_SECONDS/100;
    for(let i=1;i<300;i++){
      const n=Math.min(i,300-i),u=Math.min(n/100,1);
      assert.ok(poseWorkContact(rig,group,home,desk,"scrivania",i*dt,false,u));
      layer.update([{id,role,group,rig}],dt,false,1);
      const {clone,skeleton}=layer.instances.get(id);
      const finger=skeleton.getBoneByName("FingersL").getWorldPosition(point);
      if(n>=23&&n<=31)assert.ok(chair.worldToLocal(finger.clone()).distanceTo(corner)<.015);
      desk.worldToLocal(finger);
      if(n>=21&&n<=56)largest=Math.max(largest,finger.distanceTo(last));
      last=finger.clone();
      if(n<86)continue;
      const mesh=clone.getObjectByName("Staff_Body");
      hands??=handVertices(mesh,skeleton);
      clone.updateMatrixWorld(true);
      inDesk.copy(desk.matrixWorld).invert().multiply(mesh.matrixWorld);
      for(const [side,vertices] of hands.entries()){
        let pad=Infinity;
        for(const v of vertices){
          mesh.getVertexPosition(v,point).applyMatrix4(inDesk);
          if(point.x>=-.1125&&point.x<=.3205&&point.z>=-.038&&point.z<=.134)
            pad=Math.min(pad,point.y-.821);
        }
        lowest=Math.min(lowest,pad);
        if(u===1){
          assert.ok(Number.isFinite(pad));
          taps[side]=Math.min(taps[side],pad);
          lift[side]=Math.max(lift[side],pad);
        }
      }
    }
    for(const side of [0,1]){
      highest=Math.max(highest,taps[side]);
      assert.ok(lift[side]-taps[side]>.022,id+" must alternate hands");
    }
  }
  t.diagnostic(JSON.stringify({largest,lowest,highest}));
  assert.ok(largest<.065,"wrist step during swivel "+largest);
  assert.ok(lowest>=0&&highest<.009,"pad clearance "+[lowest,highest]);
});
