import test from "node:test";
import assert from "node:assert/strict";
import {campus,workingCampus} from "./b5-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {refreshStaffMotion}=load("src/tycoon/engine/staffMotion.ts");
const room=(g,type)=>g.rooms.find(r=>r.type===type);
const active=(g,type)=>roomActivity(g,room(g,type))?.machineIds??[];
const expected={
  proto:["banco-prototipi","comparatore"],
  devstudio:["banco-prove","simulatore-mercato","armadio-campioni"],
  preclinical:["saggi","toss","freezer-campioni"],
};
const types=Object.keys(expected);
const ok=result=>{
  assert.equal(typeof result,"object",typeof result==="string"?result:"invalid campus");
  return result;
};

test("B5 · a live comparison and product study stop at the choice, while the lab continues",()=>{
  const ready=campus();
  for(const type of types)assert.deepEqual(active(ready,type),[]);
  const g=workingCampus(),before=structuredClone(g);
  for(const type of types){
    assert.equal(roomActivity(g,room(g,type)).crewWorking,true);
    assert.deepEqual(active(g,type),expected[type]);
  }
  assert.deepEqual(g,before);
  const next=model.tick(g);
  for(const type of ["proto","devstudio"]){
    assert.equal(roomActivity(next,room(next,type)).kind,"waiting");
    assert.deepEqual(active(next,type),[]);
  }
  assert.ok(next.pipeline[0].progress>0);
  assert.deepEqual(active(next,"preclinical"),expected.preclinical);
  next.pipeline[0].waiting=true;
  assert.deepEqual(active(next,"preclinical"),[]);
  const chosen=ok(model.applyPrototypeChoice(next,room(next,"proto").id,"rapido"));
  const profiled=ok(model.applyProductProfile(chosen,room(chosen,"devstudio").id,"niche"));
  for(const type of types)assert.deepEqual(active(profiled,type),[]);
});

test("B5 · blocked studies can resume after their start week, without replaying finished work",()=>{
  let g=workingCampus();
  for(const type of ["proto","devstudio"])g=ok(model.assign(g,"b5-"+type,null));
  g=model.tick(g);
  for(const type of ["proto","devstudio"]){
    const r=room(g,type);
    const study=r.prototypeStudy??r.devStudy;
    assert.ok(study.startWeek<g.week&&!study.done);
    assert.deepEqual(active(g,type),[]);
    g=ok(model.assign(g,"b5-"+type,r.id));
  }
  for(let i=0;i<2;i++)refreshStaffMotion(g,true);
  for(const type of ["proto","devstudio"])assert.deepEqual(active(g,type),expected[type]);
  const next=model.tick(g);
  for(const type of ["proto","devstudio"])assert.deepEqual(active(next,type),[]);
});

test("B5 · missing staff, walking, faults and cuts in power stop the affected machines",()=>{
  const g=workingCampus();
  for(const type of types){
    const r=room(g,type),member=g.staff.find(s=>s.id==="b5-"+type);
    for(const state of ["walking","blocked"]){
      g.staffMotion[member.id].state=state;
      assert.deepEqual(active(g,type),[]);
    }
    g.staffMotion[member.id].state="arrived";
    member.roomId=null;
    assert.deepEqual(active(g,type),[]);
    member.roomId=r.id;
    r.fault=1;
    assert.deepEqual(active(g,type),[]);
    delete r.fault;
    r.halt=1;
    assert.deepEqual(active(g,type),[]);
    r.halt=0;
    assert.deepEqual(active(g,type),expected[type]);
  }
  room(g,"power").halt=1;
  assert.deepEqual(active(g,"proto"),[]);
  assert.deepEqual(active(g,"devstudio"),[]);
  assert.deepEqual(active(g,"preclinical"),["saggi"]);
  room(g,"power").halt=0;
  for(const type of types)assert.deepEqual(active(g,type),expected[type]);
});

test("B5 · required and optional equipment, cancelled work and invalid project links",()=>{
  const g=workingCampus();
  for(const type of types){
    const copy=structuredClone(g);
    room(copy,type).slots[type==="devstudio"?2:0].item=null;
    assert.deepEqual(active(copy,type),[]);
  }
  room(g,"preclinical").slots[1].item=null;
  assert.deepEqual(active(g,"preclinical"),["saggi","freezer-campioni"]);
  const discarded=model.discardPrototypeStudy(g,room(g,"proto").id);
  const cancelled=model.cancelProductDev(discarded,room(g,"devstudio").id);
  for(const type of ["proto","devstudio"])assert.deepEqual(active(cancelled,type),[]);
  const future=structuredClone(g);
  room(future,"proto").prototypeStudy.startWeek++;
  room(future,"devstudio").devStudy.startWeek++;
  for(const type of ["proto","devstudio"])assert.deepEqual(active(future,type),[]);
  g.pipeline[0].stage="failed";
  for(const type of types)assert.deepEqual(active(g,type),[]);
  g.pipeline=[];
  for(const type of types)assert.deepEqual(active(g,type),[]);
});

test("B5 · research staff release stations at decisions and never forge a production job",()=>{
  const g=workingCampus();
  const visuals=game=>staffPresentation(game).filter(p=>p.staffId.startsWith("b5-"));
  for(const person of visuals(g)){
    assert.equal(person.pose,"working");
    assert.equal(person.jobId,null);
    assert.equal(person.stationIndex,0);
  }
  const next=model.tick(g);
  for(const person of visuals(next)){
    const running=person.staffId==="b5-preclinical";
    assert.equal(person.pose,running?"working":"waiting");
    assert.equal(person.stationIndex,running?0:null);
  }
  next.pipeline[0].waiting=true;
  assert.ok(visuals(next).every(person=>person.stationIndex===null&&person.pose!=="working"));
  const duplicate=g.staff.find(s=>s.id==="b5-devstudio");
  for(let n=1;n<=2;n++){
    const id=duplicate.id+n;
    g.staff.push({...duplicate,id});
    g.staffMotion[id]=structuredClone(g.staffMotion[duplicate.id]);
  }
  const studio=visuals(g).filter(p=>p.roomId===duplicate.roomId);
  assert.deepEqual(studio.map(p=>p.stationIndex),[0,1,null]);
});
