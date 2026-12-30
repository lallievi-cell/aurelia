import test from "node:test";
import assert from "node:assert/strict";
import {campus,workingCampus,office,ok} from "./b8-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const status=g=>roomActivity(g,office(g,"regulatory"));
const worker=(g,type="regulatory")=>staffPresentation(g).find(p=>p.staffId==="b8-"+type);
const program=stage=>({
  id:"b8-"+stage,code:"PCT-"+stage,indication:model.INDICATIONS[0],
  stage,progress:0,waiting:stage==="patent",reviewLeft:0,authority:null,
  patented:stage==="dossier",modality:"chimica",heat:0,rivalId:null
});

function filingCampus(){
  let g=campus();
  g.tech.push("clinica1");
  g=ok(model.buyParcel(g,"clinica"));
  const wing=[];
  for(let r=3;r<=13;r++)wing.push({c:22,r});
  for(let c=23;c<27;c++)wing.push({c,r:13});
  g=ok(model.placeCorridors(g,wing));
  g=ok(model.placeRoom(g,"phase1",23,11));
  g=ok(model.installGear(g,office(g,"phase1").id,0,"pharmacy"));
  g.pipeline.push(program("patent"));
  return g;
}

test("B8 · only an ongoing dossier with an available regulatory worker uses the archive",()=>{
  const g=campus();
  assert.equal(status(g).kind,"idle");
  g.pipeline.push(program("dossier"));
  const before=structuredClone(g);
  assert.deepEqual(status(g).machineIds,["dossier"]);
  assert.equal(worker(g).stationIndex,0);
  assert.equal(worker(g).pose,"working");
  assert.deepEqual(g,before);
  for(const reason of ["waiting","absent","fault","halt","missing","offline"]){
    const paused=structuredClone(g),room=office(paused,"regulatory");
    if(reason==="waiting")paused.pipeline[0].waiting=true;
    if(reason==="absent")paused.staffMotion["b8-regulatory"].state="walking";
    if(reason==="fault"||reason==="halt")room[reason]=1;
    if(reason==="missing")room.slots[0].item=null;
    if(reason==="offline")paused.tiles.forEach(row=>row.forEach(t=>{t.corridor=false}));
    assert.deepEqual(status(paused).machineIds,[],reason);
    assert.equal(worker(paused).stationIndex,null,reason);
  }
  const next=model.tick(g);
  assert.ok(next.pipeline[0].progress>0);
  next.pipeline[0].stage="review";
  assert.equal(status(next).kind,"idle");
});

test("B8 · a successful filing at the desk lights it for the paid week only",()=>{
  const g=filingCampus();
  const file=state=>model.advanceProgram(state,"b8-patent");
  assert.equal(status(g).kind,"idle");
  assert.equal(typeof file({...g,cash:0}),"string");
  assert.equal(office(g,"regulatory").patentWeek,undefined);
  const next=ok(file(g));
  assert.equal(office(g,"regulatory").patentWeek,undefined);
  assert.equal(office(next,"regulatory").patentWeek,next.week);
  assert.ok(next.pipeline[0].patented);
  assert.equal(next.pipeline[0].stage,"phase1");
  assert.deepEqual(status(next).machineIds,["brevetti-desk"]);
  assert.equal(worker(next).stationIndex,1);
  assert.equal(status(model.tick(next)).kind,"idle");
  const noDesk=ok(model.removeGear(g,office(g,"regulatory").id,1));
  assert.equal(model.researchCost(g,g.pipeline[0]),model.researchCost(noDesk,noDesk.pipeline[0])*0.75);
  const fullPrice=ok(file(noDesk));
  assert.ok(fullPrice.pipeline[0].patented);
  assert.equal(office(fullPrice,"regulatory").patentWeek,undefined);
  assert.equal(status(fullPrice).kind,"idle");
  next.pipeline.push(program("dossier"));
  assert.deepEqual(status(next).machineIds,["brevetti-desk","dossier"]);
  assert.equal(worker(next).stationIndex,1);
  assert.equal(worker(model.tick(next)).stationIndex,0);
});

test("B8 · interviews and negotiations reserve the face-to-face station first, regardless of slot order",()=>{
  const g=workingCampus(campus());
  for(const [type,station] of [["hr","colloqui"],["meeting","tavolo-negoziale"]]){
    const room=office(g,type);
    room.slots.reverse();
    const person=worker(g,type);
    assert.equal(person.pose,"working");
    assert.equal(room.slots[person.stationIndex].item.defId,station);
    const off=ok(model.removeGear(g,room.id,0));
    assert.equal(worker(off,type).stationIndex,null);
  }
  assert.equal(worker(model.tick(g),"hr").stationIndex,null);
});
