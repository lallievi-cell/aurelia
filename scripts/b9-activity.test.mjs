import test from "node:test";
import assert from "node:assert/strict";
import {campus,variants,office,rooms,ok} from "./b9-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {refreshStaffMotion}=load("src/tycoon/engine/staffMotion.ts");
const status=(g,type)=>roomActivity(g,office(g,type));
const services=[["canteen","bancone-mensa"],["lounge","caffe"]];

test("B9 · real meal and rest visits activate only the local appliance, never a seat or a worker",()=>{
  const seen=new Set();
  for(const variant of variants){
    const ready=campus(...variant),week=model.tick(ready);
    const before=structuredClone(week);
    for(const [type,appliance] of services){
      const room=office(week,type),activity=status(week,type);
      assert.equal(status(ready,type).kind,"idle");
      assert.equal(activity.kind,"making");
      assert.equal(activity.crewWorking,false);
      assert.deepEqual(activity.machineIds,[appliance]);
      const visits=Object.values(week.productionReport.staffLoungeVisits).filter(v=>v.roomId===room.id);
      assert.ok(visits.length>0);
      for(const visit of visits){
        const seat=room.slots[visit.stationIndex].item.defId;
        assert.equal(seat,type==="canteen"?"tavolo-mensa":variant[1]);
        seen.add(seat);
      }
      seen.add(appliance);
    }
    assert.deepEqual(week,before);
  }
  assert.deepEqual(seen,new Set(["tavolo-mensa","bancone-mensa","divano","poltrona","angolo-lettura","caffe"]));
});

test("B9 · stale, missing and unrelated visit reports cannot restart a service",()=>{
  const week=model.tick(campus());
  for(const change of ["expired","missing","no-visits","empty"]){
    const g=structuredClone(week);
    if(change==="expired")g.productionReport.week--;
    if(change==="missing")delete g.productionReport;
    if(change==="no-visits")delete g.productionReport.staffLoungeVisits;
    if(change==="empty")g.productionReport.staffLoungeVisits={};
    for(const [type] of services){
      assert.equal(status(g,type).kind,"idle",change);
      assert.deepEqual(status(g,type).machineIds,[]);
    }
  }
  for(const [type] of services){
    const g=structuredClone(week),visits=g.productionReport.staffLoungeVisits;
    for(const [id,v] of Object.entries(visits))if(v.roomId===office(g,type).id)delete visits[id];
    assert.equal(status(g,type).kind,"idle");
    assert.equal(status(g,type==="canteen"?"lounge":"canteen").kind,"making");
  }
});

test("B9 · faults, pauses and disconnected corridors override current activity",()=>{
  const week=model.tick(campus());
  for(const type of rooms)for(const issue of ["fault","halt","disconnected"]){
    const g=structuredClone(week),room=office(g,type);
    assert.equal(status(g,type).kind,"making");
    if(issue==="disconnected")g.tiles.forEach(row=>row.forEach(t=>{t.corridor=false}));
    else room[issue]=1;
    const activity=status(g,type);
    assert.equal(activity.kind,"blocked",type+" "+issue);
    assert.equal(activity.crewWorking,false);
    assert.deepEqual(activity.machineIds,[]);
  }
});

test("B9 · removed seats, missing appliances and a power cut stop the corresponding mechanism",()=>{
  const week=model.tick(campus()),low=structuredClone(week);
  office(low,"power").halt=1;
  office(low,"pilot").slots[0].item.level=3;
  for(const [type,appliance] of services){
    const room=office(week,type),station=room.slots.findIndex(s=>s.item?.defId===appliance);
    assert.equal(model.gearOn(low,room.id,station),false);
    assert.deepEqual(status(low,type).machineIds,[]);
    const noService=ok(model.removeGear(week,room.id,station));
    assert.deepEqual(status(noService,type).machineIds,[]);
    const noSeat=ok(model.removeGear(week,room.id,1-station));
    assert.equal(status(noSeat,type).kind,"idle");
  }
});

test("B9 · all four lesson modes wait for arrival, select their own equipment and release the classroom",()=>{
  for(const variant of variants){
    const game=campus(...variant),arrived=structuredClone(game);
    assert.equal(status(game,"classroom").kind,"waiting");
    // Inspect the arrival before lessons are credited, including the two accelerated courses.
    refreshStaffMotion(arrived,true);
    const activity=status(arrived,"classroom");
    assert.equal(activity.kind,"making",variant[0]);
    assert.deepEqual(activity.machineIds,["docente","lavagna-aula",variant[0]]);
    assert.equal(activity.crewWorking,true);
    const rows=staffPresentation(arrived).filter(p=>p.roomId===office(arrived,"classroom").id);
    assert.ok(rows.length>0);
    for(const row of rows){
      assert.equal(row.pose,"working");
      assert.equal(row.stationIndex,2);
    }
    const home=model.tick(model.tick(model.tick(game)));
    assert.equal(status(home,"classroom").kind,"idle");
    assert.deepEqual(status(home,"classroom").machineIds,[]);
  }
});

test("B9 · a visit cannot activate an appliance from a missing seat, another machine or an invalid seat number",()=>{
  const week=model.tick(campus());
  for(const [type,appliance] of services){
    const room=office(week,type);
    const [id,visit]=Object.entries(week.productionReport.staffLoungeVisits).find(([,v])=>v.roomId===room.id);
    const station=room.slots.findIndex(s=>s.item?.defId===appliance);
    for(const invalid of [{stationIndex:station},{stationIndex:99},{seat:-1},{seat:.5},{seat:type==="lounge"?2:4}]){
      const g=structuredClone(week);
      g.productionReport.staffLoungeVisits={[id]:{...visit,...invalid}};
      assert.equal(status(g,type).kind,"idle");
      assert.equal(staffPresentation(g).find(row=>row.staffId===id).loungeVisit,undefined);
    }
  }
});

test("B9 · even one-tick lessons show their final session, with matching student poses, for that week only",()=>{
  for(const variant of variants){
    let g=model.tick(campus(...variant));
    if(model.classroomService(g,office(g,"classroom")).rate===1)g=model.tick(g);
    const students=g.staff.filter(s=>s.course);
    assert.ok(students.length&&students.every(s=>s.course.modules===2));
    const poses=state=>staffPresentation(state).filter(row=>students.some(s=>s.id===row.staffId));
    assert.deepEqual(status(g,"classroom").machineIds,["docente","lavagna-aula",variant[0]]);
    assert.ok(poses(g).every(row=>row.pose==="working"&&row.stationIndex===2));
    for(const stale of ["older","legacy","no-time"]){
      const inactive=structuredClone(g);
      if(stale==="older")inactive.productionReport.week--;
      if(stale==="legacy")delete inactive.productionReport;
      if(stale==="no-time")delete inactive.productionReport.staffWorkTime;
      assert.equal(status(inactive,"classroom").kind,"idle");
      assert.ok(poses(inactive).every(row=>row.stationIndex===null));
    }
  }
});
