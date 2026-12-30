import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {beforeVisits,campus,location,office,ok,venues,visitors} from "./b13-free-fixture.mjs";

const model=load("src/tycoon/model.ts");
const {campusNavigation,doorRoute}=load("src/tycoon/engine/navigation.ts");
const {freeTimeDestinations}=load("src/tycoon/engine/staffFreeTime.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");
const {staffWorkFraction,STEPS_PER_WEEK}=load("src/tycoon/engine/staffMotion.ts");
const {nextNeeds,staffWeekTime}=load("src/tycoon/engine/staffNeeds.ts");
const before=beforeVisits(),busy=campus();
const staff=(game,id)=>game.staff.find(s=>s.id===id);
const reload=game=>ok(model.normalize(JSON.parse(JSON.stringify(game))));
const plan=(game,advance=true)=>freeTimeDestinations(game,campusNavigation(game),office(game,"hq"),advance);
const members=(game,type)=>visitors(game).filter(s=>location(game,s.id).type===type);
const snapshot=game=>Object.fromEntries(game.staff.map(s=>[s.id,game.staffMotion[s.id].cell]));
const placement=(game,id)=>game.staffMotion[id];
const roomAt=(game,p)=>game.tiles[p.r][p.c].roomId;
function continuous(game,path){
  assert.ok(path.length>1&&path.length<=STEPS_PER_WEEK+1);
  for(const [i,p] of path.entries()){
    if(!i)continue;
    const prev=path[i-1];
    assert.equal(Math.abs(prev.r-p.r)+Math.abs(prev.c-p.c),1);
    const tile=game.tiles[p.r][p.c];
    assert.ok(tile.roomId||tile.corridor);
  }
}

test("B13 · weekly visits reach all four venues by the doors, stay bounded and describe the actual room",()=>{
  assert.equal(visitors(before).length,0);
  assert.equal(visitors(busy).length,6);
  assert.deepEqual(venues.map(type=>members(busy,type).length),[1,2,2,1]);
  assert.equal(members(busy,"lounge")[0].trait,"calmo");
  const nav=campusNavigation(busy),hq=office(busy,"hq");
  for(const person of visitors(busy)){
    const motion=placement(busy,person.id),venue=location(busy,person.id);
    assert.equal(motion.state,"idle");
    assert.equal(person.roomId,null);
    assert.deepEqual(motion.cell,motion.target);
    assert.deepEqual(motion.traversed,[nav.doors.get(hq.id).inside,...doorRoute(nav,hq.id,venue.id),nav.doors.get(venue.id).inside]);
    continuous(busy,motion.traversed);
    const duty=model.dutyOf(busy,person);
    assert.ok(duty.includes(model.campusRoomName(busy,venue))&&duty.includes("Disponibile"));
  }
  const reordered=structuredClone(before);
  reordered.staff.reverse();
  assert.deepEqual(snapshot(model.tick(reordered)),snapshot(busy));
});

test("B13 · visitors claim no service, seat, bonus or work time, even at two arcade stations",()=>{
  const report=busy.productionReport;
  const rows=staffPresentation(busy);
  for(const person of visitors(busy)){
    const row=rows.find(p=>p.staffId===person.id);
    assert.equal(row.roomId,null);
    assert.equal(row.stationIndex,null);
    assert.equal(row.pose,"idle");
    assert.equal(row.loungeVisit,undefined);
    assert.equal(staffWorkFraction(busy,person.id),0);
    assert.equal(report.staffLoungeVisits[person.id],undefined);
    assert.equal(report.staffWorkTime[person.id]??0,0);
    assert.equal(report.staffRestTime[person.id]??0,0);
    if(person.role==="operator"||person.role==="qa"){
      const travel=(row.path.length-1)/STEPS_PER_WEEK;
      const expected=nextNeeds(staff(before,person.id),staffWeekTime(0,travel,0));
      assert.equal(person.energy,expected.energy);
      assert.equal(person.morale,expected.morale);
    }
  }
  for(const type of venues){
    const venue=office(busy,type),activity=roomActivity(busy,venue);
    assert.deepEqual(activity.machineIds,[]);
    assert.equal(activity.crewWorking,false);
    assert.equal(model.staffIn(busy,venue.id).length,type==="cafe"?1:0);
  }
});

test("B13 · a real rest reservation keeps its station when free colleagues visit",()=>{
  const setup=structuredClone(before);
  staff(setup,"b13-leo").energy=20;
  const week=model.tick(ok(model.assign(setup,"b13-leo",office(setup,"pilot").id)));
  const visits=week.productionReport.staffLoungeVisits;
  assert.deepEqual(Object.keys(visits),["b13-leo"]);
  const reservation=visits["b13-leo"];
  assert.ok(reservation.rest>0&&reservation.arrivalStep>0);
  assert.equal(location(week,"b13-leo").type,"pilot");
  assert.equal(staffPresentation(week).filter(row=>row.loungeVisit).length,1);
  assert.equal(visitors(week).length,5);
  for(const person of visitors(week))assert.ok(!visits[person.id]);
});

test("B13 · save, reload and replanning do not replay, evict or duplicate a visit",()=>{
  const first=reload(busy),second=reload(first);
  assert.deepEqual(snapshot(first),snapshot(busy));
  assert.deepEqual(snapshot(second),snapshot(busy));
  assert.equal(plan(reload(before),false).size,0);
  assert.equal(plan(second,false).size,6);
  for(const person of visitors(second)){
    const motion=placement(second,person.id);
    assert.deepEqual(motion.traversed,[motion.cell]);
    assert.deepEqual(motion.remaining,[]);
    assert.equal(staffPresentation(second).find(r=>r.staffId===person.id).replayToken,null);
  }
  let live=busy,saved=second;
  for(let turn=0;turn<3;turn++){
    const prev=live;
    live=model.tick(live);
    saved=model.tick(saved);
    assert.deepEqual(snapshot(saved),snapshot(live));
    for(const person of visitors(prev)){
      const old=location(prev,person.id),next=location(live,person.id);
      if(old.id===next.id)continue;
      assert.equal(next.type,"hq");
      const path=placement(live,person.id).traversed;
      assert.equal(roomAt(live,path[0]),old.id);
      continuous(live,path);
    }
  }
  assert.equal(visitors(live).length,0);
  assert.ok(live.staff.filter(s=>!s.roomId).every(s=>location(live,s.id).type==="hq"));
});

test("B13 · current visitors retain the last place and unavailable staff never start a visit",()=>{
  const stay=structuredClone(busy);
  const incumbent=members(stay,"lounge")[0];
  incumbent.energy=100;
  const other=staff(stay,"b13-emma");
  stay.staffMotion[other.id]=structuredClone(placement(before,other.id));
  other.energy=5;
  assert.equal(plan(stay).get(incumbent.id).type,"lounge");
  assert.notEqual(plan(stay).get(other.id)?.type,"lounge");
  for(const patch of [
    {course:{home:null,modules:1}},{recovery:{home:null,left:1,total:2}},
    {shift:{home:null,room:"pilot"}},{leave:2},{booking:"pilot"},{roomId:office(before,"pilot").id}
  ]){
    const g=structuredClone(before);
    g.week++;
    Object.assign(staff(g,"b13-leo"),patch);
    assert.equal(plan(g).has("b13-leo"),false);
  }
  const booked=ok(model.bookShift(before,office(before,"pilot").id,"b13-duccio"));
  assert.match(model.dutyOf(booked,staff(booked,"b13-duccio")),/Prenotazione/);
  const shift=model.tick(booked);
  assert.equal(location(shift,"b13-duccio").type,"pilot");
  assert.ok(!visitors(shift).some(s=>s.id==="b13-duccio"));
});

test("B13 · only reachable, open, furnished destinations and a staffed cafe are eligible",()=>{
  for(const reason of ["halt","fault","controlled","empty","disconnected"]){
    const g=structuredClone(before);
    g.week++;
    for(const type of venues){
      const room=office(g,type);
      if(reason==="halt")room.halt=1;
      if(reason==="fault")room.fault={};
      if(reason==="controlled")room.controlledAccess=true;
      if(reason==="empty")for(const slot of room.slots)slot.item=null;
    }
    if(reason==="disconnected")g.tiles[2][3].corridor=false;
    assert.equal(plan(g).size,0,reason);
  }
  for(const reason of ["closed","no-counter","no-machine","wrong-role","staff-walking","vacant"]){
    const g=structuredClone(before);
    g.week++;
    const room=office(g,"cafe"),worker=staff(g,"b13-bar");
    if(reason==="closed")room.halt=2;
    if(reason==="no-counter")room.slots[1].item=null;
    if(reason==="no-machine")room.slots[0].item=null;
    if(reason==="wrong-role")worker.role="scientist";
    if(reason==="staff-walking")g.staffMotion[worker.id].state="walking";
    if(reason==="vacant")worker.roomId=null;
    assert.ok(model.serviceBlock(g,room),reason);
    assert.ok(![...plan(g).values()].some(r=>r.id===room.id),reason);
  }
  const disabled=ok(model.removeGear(busy,office(busy,"cafe").id,1));
  assert.equal(members(model.tick(disabled),"cafe").length,0);
});

test("B13 · a walk of 12 steps fits and a 13th step rules out the destination",()=>{
  for(const c of [5,6]){
    let g=model.newGame("Riviera","sintesi",2);
    g.stats.batches=1;
    g=ok(model.placeCorridors(g,[[3,6],[3,7],[4,7],[5,7],[5,6],[5,5],[6,5]].map(([c,r])=>({c,r}))));
    g=ok(model.placeRoom(g,"lounge",c,3));
    const lounge=office(g,"lounge");
    g=ok(model.installGear(g,lounge.id,0,"divano"));
    const steps=doorRoute(campusNavigation(g),"hq",lounge.id).length+1;
    assert.equal(steps,c===5?12:13);
    const arrivals=[];
    for(let i=0;i<6;i++){
      g=model.tick(g);
      for(const s of visitors(g)){
        const path=placement(g,s.id).traversed;
        if(path.length>1)arrivals.push(path.length-1);
      }
    }
    if(steps===12)assert.ok(arrivals.length&&arrivals.every(n=>n===12));
    else assert.deepEqual(arrivals,[]);
  }
});

test("B13 · a new assignment starts at the visited room, including a required changing-room stop",()=>{
  let g=model.newGame("Riviera","sintesi",2);
  g.stats.batches=1;
  g.tech.push("gmp","classeC");
  for(const [type,c,r,item] of [["lounge",1,3,"poltrona"],["gown",4,0,"armadietti"],["plant",4,3,null]]){
    g=ok(model.placeRoom(g,type,c,r));
    if(item)g=ok(model.installGear(g,office(g,type).id,0,item));
  }
  const operator=g.staff.find(s=>s.role==="operator").id,target=office(g,"plant").id;
  g=ok(model.setControlledAccess(g,target,true));
  for(let i=0;i<6&&location(g,operator).type!=="lounge";i++)g=model.tick(g);
  assert.equal(location(g,operator).type,"lounge");
  const last=placement(g,operator).cell;
  const queued=ok(model.assign(g,operator,target));
  const travel=placement(queued,operator);
  assert.equal(travel.state,"walking");
  assert.equal(travel.access.phase,"approach");
  assert.deepEqual(travel.traversed,[last]);
  assert.match(model.dutyOf(queued,staff(queued,operator)),/spogliatoio/);
  const started=model.tick(reload(queued));
  const arrived=placement(started,operator);
  assert.equal(arrived.access.phase,"cleared");
  assert.deepEqual(arrived.traversed,[last,...travel.remaining]);
  continuous(started,arrived.traversed);
  assert.ok(arrived.traversed.some(p=>roomAt(started,p)===office(g,"gown").id));
  assert.equal(location(started,operator).id,target);
  assert.equal(arrived.state,"arrived");
});
