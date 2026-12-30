import test from "node:test";
import assert from "node:assert/strict";
import {workingCampus} from "./b6-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const room=(g,type)=>g.rooms.find(r=>r.type===type);
const activity=(g,type)=>roomActivity(g,room(g,type));
const staff=g=>staffPresentation(g).filter(p=>p.staffId.startsWith("b6-"));
const types=["phase1","phase23"];

test("B6 · a decision pauses only its own unit and releases staff",()=>{
  const g=workingCampus(),before=structuredClone(g);
  assert.deepEqual(staff(g).map(p=>[p.pose,p.stationIndex,p.jobId]),[["working",0,null],["working",0,null]]);
  for(const type of types){
    const r=room(g,type);
    assert.deepEqual(activity(g,type).machineIds,r.slots.map(slot=>slot.item.defId));
  }
  assert.deepEqual(g,before);
  const next=model.tick(g);
  assert.ok(next.pipeline.every(p=>p.progress>0));
  next.pipeline[0].waiting=true;
  assert.deepEqual(staff(next).map(p=>[p.pose,p.stationIndex]),[["waiting",null],["working",0]]);
  next.pipeline=[];
  assert.ok(staff(next).every(p=>p.stationIndex===null&&p.pose==="idle"));
});

test("B6 · the phase III archive stays parked in phase II, including when both studies coexist",()=>{
  const g=workingCampus();
  const running=()=>activity(g,"phase23").machineIds;
  g.pipeline.push({...g.pipeline[1],stage:"phase2",id:"parallel",code:"PCT-602"});
  assert.ok(running().includes("tmf"));
  g.pipeline[1].waiting=true;
  assert.ok(!running().includes("tmf")&&running().includes("monitor-2"));
  g.pipeline[1].waiting=false;
  room(g,"phase23").slots[5].item=null;
  assert.ok(running().includes("monitor-2"));
  g.pipeline.pop();
  assert.deepEqual(running(),[]);
  assert.equal(activity(g,"phase23").kind,"blocked");
});

test("B6 · disconnected, understaffed, paused and faulty units do not show fictitious work",()=>{
  const initial=workingCampus();
  for(const type of types)for(const issue of ["offline","fault","halt","away","course","missing"]){
    const g=structuredClone(initial),r=room(g,type),member=g.staff.find(s=>s.id==="b6-"+type);
    if(issue==="offline")g.tiles.forEach(row=>row.forEach(t=>{t.corridor=false}));
    if(issue==="fault"||issue==="halt")r[issue]=1;
    if(issue==="away")g.staffMotion[member.id].state="walking";
    if(issue==="course")member.course={returning:true};
    if(issue==="missing")r.slots[type==="phase1"?1:3].item=null;
    assert.deepEqual(activity(g,type).machineIds,[],type+" "+issue);
    assert.equal(staff(g).find(p=>p.staffId===member.id).stationIndex,null);
  }
});

test("B6 · staff share neither a console nor a storage slot, and can work without a monitor",()=>{
  const g=workingCampus();
  const original=g.staff.find(s=>s.id==="b6-phase23");
  for(let i=1;i<=4;i++){
    const id=original.id+"-"+i;
    g.staff.push({...original,id});
    g.staffMotion[id]=structuredClone(g.staffMotion[original.id]);
  }
  const indices=()=>staff(g).filter(p=>p.roomId===original.roomId).map(p=>p.stationIndex);
  assert.deepEqual(indices(),[0,1,2,3,null]);
  room(g,"phase23").slots[0].item=null;
  assert.deepEqual(indices(),[1,2,3,null,null]);
});
