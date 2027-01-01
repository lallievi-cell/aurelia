import test from "node:test";
import assert from "node:assert/strict";
import {Group,Matrix4,Vector3} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {poseWorkContact,workContactApproach} from "../src/tycoon/art/staffWorkContact.ts";
import {deskAccessClear,DESK_SECONDS} from "../src/tycoon/art/deskSeating.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";

function office(){
  const {asset}=batchEquipment(createProductionAsset("scrivania"));
  const desk=asset.root,group=new Group(),id="p2",role="commercial";
  const rig=createStaffRig(role,id,"campus");
  group.add(rig.root);
  desk.position.set(-1.2,.16,2.4);
  desk.scale.setScalar(.82);
  return {asset,desk,chair:desk.getObjectByName("executive-chair"),actor:{id,role,group,rig}};
}
const local=(frame,node)=>frame.worldToLocal(node.getWorldPosition(new Vector3()));
const close=(a,b)=>assert.ok(a.distanceTo(b)<1e-5,JSON.stringify({a,b}));

test("Direzione · approach from the side, sit, slide and retrace even a partial visit in all four orientations",()=>{
  const {asset,desk,chair,actor:{group,rig}}=office();
  const lamps=desk.getObjectByName("aurelia-equipment-batch");
  assert.equal(lamps.count,2);
  const [front,rear]=desk.getObjectByName("scrivania-working").children;
  try{
    for(let i=0;i<4;i++){
      desk.rotation.y=i*Math.PI/2;
      group.rotation.y=desk.rotation.y+Math.PI;
      const home=workContactApproach("scrivania",desk);
      group.position.copy(home);
      const frame=(u,reduced=false)=>{
        assert.ok(poseWorkContact(rig,group,home,desk,"scrivania",u*DESK_SECONDS,reduced,u));
        const matrix=new Matrix4();
        lamps.getMatrixAt(0,matrix);
        close(chair.worldToLocal(desk.localToWorld(new Vector3().setFromMatrixPosition(matrix))),new Vector3(0,.581,.225));
        lamps.getMatrixAt(1,matrix);
        close(new Vector3().setFromMatrixPosition(matrix),new Vector3(0,.581,-.47));
        close(local(chair,front),new Vector3(0,.581,.242));
        close(local(desk,rear),new Vector3(0,.581,-.487));
        return group.position.clone();
      };
      for(const stop of [30,56,74,100]){
        const path=[home];
        for(let k=1;k<=stop;k++){
          const pos=frame(k/100);
          assert.ok(pos.distanceTo(path.at(-1))<.055,"continuous approach");
          path.push(pos);
          if(k===30){
            assert.ok(local(desk,group).x>.48&&chair.position.z>.45);
            assert.equal(rig.root.userData.seatBlend,0);
          }
          if(k===58){
            assert.ok(Math.abs(chair.rotation.y+Math.PI/2)<.01);
            assert.ok(Math.abs(rig.root.userData.seatBlend-.5)<.01);
          }
        }
        if(stop===100){
          assert.equal(rig.root.userData.seatBlend,1);
          assert.ok(chair.position.z>.325&&chair.position.z<.60);
          close(frame(1,true),path[100]);
        }
        for(let k=stop-1;k>=1;k--)close(frame(k/100),path[k]);
        assert.equal(poseWorkContact(rig,group,home,desk,"scrivania",0,false,0),false);
        assert.equal(chair.position.z,.325);
        assert.equal(Math.abs(chair.rotation.y),0);
        assert.ok(group.position.distanceTo(home)<.001);
      }
    }
  }finally{asset.dispose();}
});

test("Direzione · reserve the side step and swivel, avoiding walls and adjacent equipment",()=>{
  const {asset,desk,chair,actor:{group,rig}}=office();
  const room={minX:-6,maxX:6,minZ:-6,maxZ:6};
  const bounds=p=>({minX:p.x-.05,maxX:p.x+.05,minZ:p.z-.05,maxZ:p.z+.05});
  try{
    for(let i=0;i<4;i++){
      desk.rotation.y=i*Math.PI/2;
      desk.userData.deskBlocked=false;
      const home=workContactApproach("scrivania",desk);
      const own=bounds(desk.localToWorld(new Vector3(0,0,.4)));
      const neighbour=bounds(desk.localToWorld(new Vector3(.65,0,.7)));
      assert.ok(deskAccessClear(desk,room,own,[own]));
      assert.equal(deskAccessClear(desk,bounds(home),own,[own]),false);
      desk.userData.deskBlocked=!deskAccessClear(desk,room,own,[own,neighbour]);
      assert.equal(workContactApproach("scrivania",desk),null);
      assert.equal(poseWorkContact(rig,group,home,desk,"scrivania",1,false,1),false);
      assert.equal(chair.position.z,.325);
    }
  }finally{asset.dispose();}
});

test("Direzione · skinned coat clears the backrest and hands stay above the desktop through entry and exit",async()=>{
  await loadAsset();
  const layer=new StaffGlbLayer(new Group());
  const {asset,desk,chair,actor}=office();
  const home=workContactApproach("scrivania",desk);
  const point=new Vector3(),inDesk=new Vector3();
  actor.group.rotation.y=Math.PI;
  try{
    await layer.load();
    const frames=Math.ceil(DESK_SECONDS*30);
    let sampled=0;
    for(let i=1;i<2*frames;i++){
      const u=Math.min(i,2*frames-i)/frames;
      assert.ok(poseWorkContact(actor.rig,actor.group,home,desk,"scrivania",i/30,false,u));
      layer.update([actor],1/30,false,1);
      const {clone,skeleton}=layer.instances.get(actor.id);
      desk.updateMatrixWorld(true);
      clone.updateMatrixWorld(true);
      const mesh=clone.getObjectByName("Staff_Body");
      const toChair=chair.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      const toDesk=desk.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      const {position,skinIndex}=mesh.geometry.attributes;
      for(let k=0;k<position.count;k++){
        mesh.getVertexPosition(k,point);
        inDesk.copy(point).applyMatrix4(toDesk);
        const {x,y,z}=point.applyMatrix4(toChair);
        // The hand may touch the upper corner to move the chair.
        if(Math.abs(x)<.245&&y>.398&&y<.784&&z>.072&&z<.20){
          const bone=skeleton.bones[skinIndex.getX(k)].name;
          assert.match(bone,/Hand|Finger/,"backrest at frame "+i+" · "+bone);
        }
        if(Math.abs(inDesk.x)<.75&&inDesk.z<.204&&inDesk.y>.65&&inDesk.y<.78)
          assert.fail("desktop at frame "+i);
        if(Math.abs(x)<.23&&Math.abs(z)<.16&&y>.30&&y<.364)
          assert.fail("cushion at frame "+i);
        sampled++;
      }
    }
    assert.ok(sampled>100000);
  }finally{layer.dispose();asset.dispose();}
});
