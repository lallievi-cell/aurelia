import test from "node:test";
import assert from "node:assert/strict";
import {Box3,Group,Vector3,Matrix4} from "three";
import {loadAsset} from "./b10-staff-fixture.mjs";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {poseLeisure,leisureSpots,leisureClear,rebindLeisure,positionLeisureChair} from "../src/tycoon/art/staffLeisure.ts";
import {fitDiningChairs,finishDiningFrame,diningTravel} from "../src/tycoon/art/diningChair.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";

const bounds=({min,max})=>({minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z});
function setup(t,turn=0){
  const {asset,stats}=batchEquipment(createProductionAsset("tavolo-mensa"));
  t.after(()=>asset.dispose());
  const table=asset.root;
  table.scale.setScalar(.82);
  table.position.set(-1.3,.16,2.4);
  table.rotation.y=turn*Math.PI/2;
  const box=bounds(new Box3().setFromObject(table));
  const seats=table.children.find(x=>x.isInstancedMesh&&x.count===4);
  assert.ok(seats&&stats.drawParts<=4);
  const spots=leisureSpots("tavolo-mensa",table,box);
  function centre(i){
    const matrix=new Matrix4();
    seats.getMatrixAt(i,matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  }
  return {table,box,spots,centre};
}
test("Mensa · a paused grip belongs to the same seat only, even when its slot is reused",t=>{
  for(let turn=0;turn<4;turn++){
    const old=setup(t,turn),live=setup(t,turn);
    const {table,box,centre}=live;
    table.userData.stationDefId="tavolo-mensa";
    const original=old.spots[0],seat=rebindLeisure(original,table,box);
    assert.equal(seat.model,table);
    positionLeisureChair(seat,.5);
    finishDiningFrame(table);
    assert.ok(centre(0).distanceTo(old.centre(0))>.31);
    assert.ok(centre(1).distanceTo(old.centre(1))<1e-6);
    assert.equal(rebindLeisure(original,undefined,box),undefined);
    table.userData.stationDefId="divano";
    assert.equal(rebindLeisure(original,table,box),undefined);
    table.userData.stationDefId="tavolo-mensa";
    table.position.x+=1;
    assert.equal(rebindLeisure(original,table,box),undefined);
    table.position.x-=1;
    const wall=bounds(new Box3().setFromCenterAndSize(table.localToWorld(new Vector3(-.36,0,-1.03)),new Vector3(.1,1,.1)));
    fitDiningChairs(table,{minX:-6,minZ:-6,maxX:6,maxZ:6},box,[box,wall]);
    assert.equal(rebindLeisure(original,table,box),undefined);
    assert.equal(rebindLeisure(old.spots[1],table,box).index,1);
  }
});

function guest(id){
  const role="commercial",group=new Group(),rig=createStaffRig(role,id,"campus");
  group.add(rig.root);
  return {id,group,rig,role};
}
test("Mensa · four independent chairs, interrupted return, neighbours and a blocked rail",t=>{
  for(let turn=0;turn<4;turn++){
    const {table,box,spots,centre}=setup(t,turn);
    const rest=spots.map((_,i)=>centre(i));
    const a=guest("p2"),b=guest("p3");
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      for(const u of [.31,.59,.79,1,.84,.59,.31]){
        poseLeisure(a.rig,a.group,spots[i],u,0,.2);
        poseLeisure(b.rig,b.group,spots[j],.56,0,.2);
        finishDiningFrame(table);
        assert.ok(centre(j).distanceTo(rest[j])>.30);
        assert.ok(centre((j+1)%4).distanceTo(rest[(j+1)%4])<1e-5);
        assert.ok(centre(i).distanceTo(rest[i])<.321);
        if(u===.59)assert.equal(a.rig.root.userData.seatBlend,0);
        if(u===1)assert.ok(a.group.position.distanceTo(spots[i].target)<1e-6);
      }
      finishDiningFrame(table);
      for(let k=0;k<4;k++)assert.ok(centre(k).distanceTo(rest[k])<1e-5);
    }
    const room={minX:-6,minZ:-6,maxX:6,maxZ:6};
    const obstacle=table.localToWorld(new Vector3(-.36,0,-1.03));
    const wall=bounds(new Box3().setFromCenterAndSize(obstacle,new Vector3(.1,1,.1)));
    fitDiningChairs(table,room,box,[box,wall]);
    assert.equal(diningTravel(table,0),0);
    assert.ok(!leisureClear(spots[0],box,room,[box,wall],[]));
    assert.ok([1,2,3].every(i=>diningTravel(table,i)>.30));
  }
});

test("Mensa · animated fingers on the chair, coat clear of the backrest, hands above the table and feet clear of the supports",async t=>{
  await loadAsset();
  const layer=new StaffGlbLayer(new Group());
  t.after(()=>layer.dispose());
  assert.ok(await layer.load());
  const {table,spots,centre}=setup(t,1),person=guest("p2");
  const point=new Vector3(),v=new Vector3();
  for(const [index,spot] of spots.entries()){
    const back=index<2?-1:1,side=index%2===0?-1:1;
    person.group.rotation.y=spot.yaw+side*back*Math.PI/2;
    let contacts=0;
    for(let i=0;i<=110;i++){
      const u=Math.min(i,110-i)/55;
      poseLeisure(person.rig,person.group,spot,u,i/30,i/110);
      finishDiningFrame(table);
      layer.update([person],1/30,false,1);
      const actor=layer.instances.get(person.id);
      actor.root.updateMatrixWorld(true);
      table.updateMatrixWorld(true);
      const mesh=actor.clone.getObjectByName("Staff_Body");
      const toTable=table.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      const seat=centre(index);
      if(u>.22&&u<.405){
        const finger=actor.skeleton.getBoneByName(side*back>0?"FingersL":"FingersR");
        const tip=table.worldToLocal(finger.getWorldPosition(point));
        assert.ok(tip.distanceTo(v.set(side*.556,.658,seat.z+.171*back))<.094,"hand follows the rim");
        contacts++;
      }
      for(let k=0;k<mesh.geometry.attributes.position.count;k++){
        mesh.getVertexPosition(k,point).applyMatrix4(toTable);
        const {x,y,z}=point;
        if(Math.abs(x)<.68&&Math.abs(z)<.319&&y>.61&&y<.69)
          assert.fail("table "+index+" frame "+i);
        if(Math.abs(Math.abs(x)-.502)<.078&&Math.abs(z)<.137&&y>.01&&y<.08)
          assert.fail("footrest "+index+" frame "+i);
        if(Math.abs(x-seat.x)<.203&&y>.422&&y<.65&&Math.abs((z-seat.z)*back-.171)<.029){
          const bone=actor.skeleton.bones[mesh.geometry.attributes.skinIndex.getX(k)].name;
          assert.match(bone,/Finger|Hand/,"backrest "+index+" frame "+i+" "+bone);
        }
      }
    }
    assert.ok(contacts>=18);
  }
});
