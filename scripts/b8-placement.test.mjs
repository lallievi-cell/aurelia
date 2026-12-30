import test from "node:test";
import assert from "node:assert/strict";
import {campus,workingCampus,office,offices,ok} from "./b8-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");

test("B8 · six office stations remain reachable at every level and turn",()=>{
  const ready=campus();
  let moves=0;
  for(const type of offices){
    let game=ready;
    const {id}=office(game,type);
    for(const level of [1,2,3]){
      if(level>1){
        game=ok(model.upgradeRoom(game,id));
        if(type==="regulatory")game=ok(model.upgradeGear(game,id,0));
      }
      const room=office(game,type);
      assert.equal(room.level,level);
      if(type==="regulatory")assert.equal(room.slots[0].item.level,level);
      const door=campusNavigation(game).doors.get(id);
      assert.ok(door);
      for(const [index,slot] of room.slots.entries()){
        assert.ok(model.gearOn(game,id,index),slot.item.defId);
        const pose=placement.equipmentPose(room,index,door);
        assert.ok(pose);
        for(let turn=0;turn<4;turn++){
          const target={...pose,z:pose.z+.4,turn};
          const moved=ok(model.moveEquipment(game,id,index,target));
          assert.deepEqual(placement.equipmentPose(office(moved,type),index,door),target);
          assert.equal(placement.manualLayoutBlock(moved,id),null);
          assert.equal(placement.equipmentCirculationQuote(moved,id)?.clear,true);
          assert.deepEqual(office(ok(model.resetEquipmentLayout(moved,id)),type).slots,room.slots);
          moves++;
        }
      }
    }
  }
  assert.equal(moves,72);
});

test("B8 · each office needs its full station pair for an active appointment",()=>{
  const ready=campus(),active=workingCampus(ready);
  for(const type of ["hr","meeting"]){
    const status=g=>roomActivity(g,office(g,type));
    assert.equal(status(ready).crewWorking,false);
    assert.equal(status(active).crewWorking,true);
    const room=office(active,type);
    assert.deepEqual(status(active).machineIds,room.slots.map(s=>s.item.defId));
    for(const index of [0,1]){
      const missing=ok(model.removeGear(active,room.id,index));
      assert.equal(status(missing).crewWorking,false);
      assert.deepEqual(status(missing).machineIds,[]);
    }
  }
  const later=model.tick(active);
  assert.ok(later.candidates.some(c=>c.shortlist));
  assert.equal(roomActivity(later,office(later,"hr")).crewWorking,false);
  assert.equal(roomActivity(later,office(later,"meeting")).crewWorking,true);
});
