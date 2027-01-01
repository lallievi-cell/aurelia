import test from "node:test";
import assert from "node:assert/strict";
import {campus,variants,office,rooms,ok} from "./b9-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {weekDurationMs}=load("src/tycoon/engine/session.ts");
const playback=load("src/tycoon/engine/staffPlayback.ts");

test("B9 · all twelve items can be moved, rotated, accessed and reset",()=>{
  const seen=new Set();
  for(const variant of variants){
    const game=campus(...variant);
    for(const type of rooms){
      const room=office(game,type),door=campusNavigation(game).doors.get(room.id);
      for(const [index,slot] of room.slots.entries()){
        if(!slot.item||seen.has(slot.item.defId))continue;
        seen.add(slot.item.defId);
        assert.equal(model.gearOn(game,room.id,index),true);
        const pose=placement.equipmentPose(room,index,door);
        assert.ok(pose);
        for(let turn=0;turn<4;turn++){
          const target={...pose,z:pose.z+(pose.z<3?.37:-.37),turn};
          const moved=ok(model.moveEquipment(game,room.id,index,target));
          assert.deepEqual(placement.equipmentPose(office(moved,type),index,door),target);
          assert.equal(placement.manualLayoutBlock(moved,room.id),null);
          assert.equal(placement.equipmentCirculationQuote(moved,room.id)?.clear,true);
          assert.deepEqual(office(ok(model.resetEquipmentLayout(moved,room.id)),type).slots,room.slots);
        }
      }
    }
  }
  assert.equal(seen.size,12);
});

test("B9 · real break routes pause, occupy different seats and return to the department exactly once",()=>{
  for(const variant of variants){
    const g=campus(...variant),week=model.tick(g);
    const before=staffPresentation(g),taken=new Set();
    for(const row of staffPresentation(week)){
      const visit=row.loungeVisit;
      if(!visit)continue;
      const key=[visit.roomId,visit.stationIndex,visit.seat].join("/");
      assert.ok(!taken.has(key));
      taken.add(key);
      const old=before.find(p=>p.staffId===row.staffId);
      assert.deepEqual(row.cell,old.cell);
      assert.equal(week.tiles[row.path[visit.arrivalStep].r][row.path[visit.arrivalStep].c].roomId,visit.roomId);
      const route=playback.syncStaffPlayback(playback.syncStaffPlayback(undefined,old),row);
      const seated=playback.advanceStaffPlayback(route,weekDurationMs(1)*(visit.travel+visit.rest)/2,true,1);
      assert.deepEqual(playback.activeRestStop(seated)?.visit,visit);
      assert.equal(playback.advanceStaffPlayback(seated,1000,false,1),seated);
      const back=playback.advanceStaffPlayback(seated,weekDurationMs(1),true,1);
      assert.deepEqual(back.cell,row.cell);
      assert.equal(back.pending.length,0);
      assert.equal(playback.activeRestStop(back),undefined);
      assert.equal(playback.syncStaffPlayback(back,row),back);
    }
    assert.equal(taken.size,variant[1]==="divano"?6:5);
    for(const seat of model.loungeSeats(g)){
      assert.ok(taken.has([seat.roomId,seat.stationIndex,seat.seat].join("/")));
    }
    const students=week.staff.filter(s=>s.course);
    const home=model.tick(model.tick(week));
    assert.equal(students.length,["banco-coppie","postazione-tutor"].includes(variant[0])?2:1);
    for(const member of students){
      const returned=home.staff.find(s=>s.id===member.id);
      assert.equal(returned.roomId,member.course.home);
      assert.ok(!returned.course);
    }
  }
});

test("B9 · counter enables meals, coffee changes recovery without replacing seats",()=>{
  const g=campus(),canteen=office(g,"canteen"),lounge=office(g,"lounge");
  const noFood=ok(model.removeGear(g,canteen.id,0));
  const noCoffee=ok(model.removeGear(g,lounge.id,1));
  assert.equal(model.loungeSeats(noFood).filter(s=>s.roomId===canteen.id).length,0);
  assert.deepEqual(model.loungeSeats(noCoffee).filter(s=>s.roomId===lounge.id).map(s=>s.recovery),[100,100]);
  assert.deepEqual(model.loungeSeats(g).filter(s=>s.roomId===lounge.id).map(s=>s.recovery),[120,120]);
});
