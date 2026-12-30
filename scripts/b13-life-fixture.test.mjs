import test from "node:test";
import assert from "node:assert/strict";
import {Box3} from "three";
import {createStarterAsset,hasStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {workContactApproach} from "../src/tycoon/art/staffWorkContact.ts";
import {isStaffStanceClear} from "../src/tycoon/art/staffStance.ts";
import {load} from "./aurelia-test-loader.mjs";
import {life,office,staffPresentation} from "./b13-life-fixture.mjs";

const model=load("src/tycoon/model.ts");
const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");
const {equipmentPose,equipmentCirculationQuote,localRoomBounds}=load("src/tycoon/engine/equipmentPlacement.ts");
const {interiorWalkGraph}=load("src/tycoon/engine/interiorCirculation.ts");
const {ROOM_TILE_SIZE,EQUIPMENT_WORLD_SCALE}=load("src/tycoon/engine/interiorGeometry.ts");
const saves=Object.fromEntries(Object.entries(life()).map(([name,g])=>[name,model.normalize(JSON.parse(JSON.stringify(g)))]));
const {trio,idle,starting,working,checking,delivered,booked,receiving}=saves;
const person=(g,id)=>staffPresentation(g).find(row=>row.staffId===id);

test("B13.2 · the complete campus reloads with three idle colleagues and all stations powered",()=>{
  for(const g of Object.values(saves)){
    assert.ok(g.guideHidden&&!g.pendingDecision);
    assert.deepEqual(model.powerReport(g).off,[]);
    assert.ok(g.staff.length<=model.headroom(g));
    for(const r of g.rooms){
      assert.ok(model.roomOnline(g,r)&&!r.halt&&!r.fault,r.type);
      assert.ok(equipmentCirculationQuote(g,r.id)?.clear,r.type);
      for(const [index,s] of r.slots.entries())if(s.item)assert.ok(model.gearOn(g,r.id,index),s.item.defId);
    }
  }
  const colleagues=staffPresentation(trio).filter(row=>!row.roomId&&row.pose==="idle");
  assert.deepEqual(colleagues.map(p=>p.staffId),["p2","p5","p6"]);
  for(const {cell} of colleagues)assert.equal(trio.tiles[cell.r][cell.c].roomId,office(trio,"hq").id);
  for(const id of ["p3","p5"]){
    assert.equal(person(idle,id).roomId,office(idle,"pilot").id);
    assert.equal(person(idle,id).pose,"idle");
  }
});

test("B13.2 · a real second lot moves from a working pair to QC, then releases both stations",()=>{
  const job=starting.jobs[0];
  assert.ok(!job.intro&&job.batches===2);
  for(const g of [starting,working]){
    const lead=person(g,"p3"),partner=person(g,"p5"),analyst=person(g,"p4");
    assert.equal(lead.pose,"working");
    assert.equal(lead.jobId,job.id);
    assert.equal(office(g,"pilot").slots[lead.stationIndex].item.defId,"reattore");
    assert.equal(partner.pose,"support");
    assert.equal(partner.jobId,job.id);
    assert.equal(partner.stationIndex,null);
    assert.equal(analyst.pose,"waiting");
    assert.equal(analyst.stationIndex,null);
  }
  const analyst=person(checking,"p4");
  assert.equal(analyst.pose,"working");
  assert.equal(analyst.jobId,job.id);
  assert.equal(office(checking,"qc").slots[analyst.stationIndex].item.defId,"hplc");
  assert.equal(analyst.lastWork.lotId,person(working,"p3").lastWork.lotId);
  for(const id of ["p3","p5"])assert.equal(person(checking,id).pose,"waiting");
  assert.ok(delivered.productionReport.deliveries.some(d=>d.lotId===analyst.lastWork.lotId));
  assert.ok(staffPresentation(delivered).every(row=>row.stationIndex===null));
  for(const [before,after] of [[starting,working],[working,checking],[checking,delivered]]){
    assert.deepEqual(staffPresentation(model.tick(before)),staffPresentation(after));
  }
});

test("B13.2 · the actual delivery activates the receiving desk without an invented staff assignment",()=>{
  assert.equal(roomActivity(booked,office(booked,"warehouse")).kind,"waiting");
  const warehouse=office(receiving,"warehouse");
  const activity=roomActivity(receiving,warehouse);
  assert.equal(warehouse.receipt.issue,null);
  assert.equal(warehouse.receipt.week,receiving.week);
  assert.ok(activity.machineIds.includes("accettazione")&&!activity.crewWorking);
  assert.equal(model.roomDef("warehouse").role,null);
  assert.ok(!receiving.staff.some(s=>s.roomId===warehouse.id));
});

test("B13.2 · all three control fronts have a walkable route from their respective door tiles",t=>{
  const nav=campusNavigation(working);
  for(const [type,id] of [["pilot","reattore"],["qc","hplc"],["warehouse","accettazione"]]){
    const room=office(working,type),door=nav.doors.get(room.id),bounds=localRoomBounds(room);
    const start={x:(door.inside.c-room.c+.5)*ROOM_TILE_SIZE,z:(door.inside.r-room.r+.5)*ROOM_TILE_SIZE};
    // ThreeCampus uses the rendered geometry for people. The larger saved
    // footprints used for placement are checked separately above.
    const blocks=room.slots.flatMap(({item},i)=>{
      if(!item)return [];
      const pose=equipmentPose(room,i,door);
      const {asset}=batchEquipment(hasStarterAsset(item.defId)?createStarterAsset(item.defId,item.level):createProductionAsset(item.defId,item.level,item.mat));
      t.after(()=>asset.dispose());
      const machine=asset.root;
      machine.position.set(pose.x,.16,pose.z);
      machine.rotation.y=-pose.turn*Math.PI/2;
      machine.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      asset.pose(item.defId===id?"working":"idle",0);
      machine.updateWorldMatrix(true,true);
      const {min,max}=new Box3().setFromObject(machine);
      return [{id:item.defId,machine,bounds:{minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z}}];
    });
    const machine=blocks.find(b=>b.id===id).machine;
    const target=workContactApproach(id,machine);
    assert.ok(isStaffStanceClear(target,bounds,blocks.map(b=>b.bounds)),id);
    assert.ok(interiorWalkGraph(bounds,blocks,start,[target])?.route(target),id);
  }
});

test("B13.2 · the reason changes with the actual order and disappears while reading the instruments",()=>{
 const {idle,working,checking,delivered}=saves;
 assert.equal(person(idle,"p2").waitingFor,undefined);
 assert.equal(person(working,"p4").waitingFor,"orders");
 assert.equal(person(working,"p5").waitingFor,undefined);
 for(const id of ["p3","p5"]){
   assert.equal(person(checking,id).waitingFor,"quality");
   assert.equal(person(delivered,id).waitingFor,undefined);
 }
 assert.equal(person(checking,"p4").waitingFor,undefined);
 const empty=model.removeGear(idle,office(idle,"qc").id,1);
 assert.equal(person(empty,"p4").waitingFor,"help");
 const absent=structuredClone(empty);
 absent.staff.find(s=>s.id==="p4").leave=1;
 assert.equal(person(absent,"p4").waitingFor,undefined);
});
