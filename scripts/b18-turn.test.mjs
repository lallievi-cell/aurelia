import test from "node:test";
import assert from "node:assert/strict";
import { Group,Vector3 } from "three";
import { GuestVisit } from "../src/tycoon/art/guestVisit.ts";
import { createOfficeGuest } from "../src/tycoon/art/officeGuest.ts";
import { createStaffRig } from "../src/tycoon/art/staffRig.ts";
import { poseServiceGesture } from "../src/tycoon/art/staffServiceGesture.ts";

const p=(x,z)=>new Vector3(x,.16,z);
const desk=new Group();
desk.position.copy(p(0,0));
desk.updateMatrixWorld();
const street=[p(-3.6,1.2),p(-1.2,1.2),p(1.2,1.2)];
const door=p(3.6,1.2),hold=p(2,1.2),stand=p(1.25,1.2),mount=p(.62,.51);
const floor={path:[door,hold,stand],stand,mount,wait:hold,waitIndex:1};
const chair=p(2,3.38),front=p(2,2.8);
const seat={path:[door,front,stand],stand,mount,wait:front,waitIndex:1,chair,angle:Math.PI,seated:true};

function pair(waiting,settled=false){
  const host={rig:createStaffRig("commercial","staff"),group:new Group()};
  host.group.position.copy(p(0,-1));
  const person=(name,place,route)=>{
    const actor=createOfficeGuest(desk,"interview","operator",name,name,name+"/1");
    return new GuestVisit("hr",0,actor,desk,route??floor,
      place==="second"&&!route?street.slice(-1):street,[],settled,undefined,place,route);
  };
  const first=person("a","first"),next=person("b","second",waiting);
  function step(dt,reduced=false,available=true){
    poseServiceGesture(host.rig,null);
    const traffic=()=>[first,next].filter(v=>v.inTransit).map(v=>v.crossing);
    first.update(dt,2.4,reduced,available?host:undefined,traffic,next);
    next.update(dt,2.4,reduced,available?host:undefined,traffic,first);
    assert.ok(first.phase!=="service"||next.phase!=="service");
  }
  step(0);
  return {first,next,host,step};
}

test("B18 · a full office without any waiting spot admits the second candidate only after exit",()=>{
  for(const dt of [1/60,1/15,.1,.4]){
    const {first,next,step}=pair(undefined);
    for(let i=0;i<Math.ceil(10/dt);i++){
      if(first.phase!=="done")assert.equal(next.group.visible,false);
      step(dt);
      assert.notEqual(next.phase,"queue");
      assert.notEqual(next.phase,"called");
      assert.notEqual(next.phase,"wait");
    }
    assert.equal(first.phase,"done");
    assert.equal(next.phase,"service");
    assert.equal(next.rig.root.userData.seatBlend,1);
  }
});

test("B18 · a standing guest waits away from the table and acknowledges the call",()=>{
  const {first,next,step}=pair({...seat,seated:false,chair:null});
  const seen=new Set();
  for(let i=0;i<300;i++){
    step(1/30);
    seen.add(next.phase);
    if(next.phase==="queue"||next.phase==="called"){
      assert.equal(next.rig.root.userData.seatBlend,0);
      assert.ok(next.group.position.distanceTo(front)<1e-6);
      if(next.phase==="called"){
        assert.equal(first.phase,"leave");
        assert.ok(first.crossing.clock>=first.crossing.plan.doors[0].t);
        if(next.rig.root.userData.serviceGesture?.kind==="confirm")seen.add("nod");
      }
    }
  }
  for(const key of ["queue","called","nod","service"])assert.ok(seen.has(key),key);
});

test("B18 · reduced motion keeps separate seats, including when activated mid-handover",()=>{
  for(const frames of [0,64,158,190,228,277]){
    const {first,next,host,step}=pair(seat);
    for(let f=0;f<frames;f++)step(1/30);
    step(1/30,true);
    const atDesk=first.phase==="done"?next:first;
    assert.equal(atDesk.phase,"service");
    if(atDesk===first)assert.ok(next.group.position.distanceTo(chair)<1e-6);
    const stable=[first,next].map(a=>a.group.position.clone());
    step(.25,true);
    for(const [i,g] of [first,next].entries())assert.ok(stable[i].distanceTo(g.group.position)<1e-6);
    for(const person of [first,next,host])assert.equal(person.rig.root.userData.serviceGesture,null);
  }
});

test("B18 · no host means no invitation even with an empty desk",()=>{
  const {first,next,step}=pair(seat,true);
  for(let i=0;i<90;i++)step(.1,false,false);
  assert.equal(first.phase,"done");
  assert.equal(next.phase,"queue");
  assert.ok(next.group.position.distanceTo(chair)<1e-6);
  step(.1);
  assert.equal(next.phase,"called");
  for(let i=0;i<31;i++)step(.1);
  assert.equal(next.phase,"service");
});

test("B18 · turning a desk during departure retains a visible exit and preserves the street crossing",()=>{
  const {first,step}=pair(seat,true);
  for(let i=0;i<180&&first.phase!=="leave";i++)step(1/30);
  assert.equal(first.phase,"leave");
  const remap=(old,route)=>new GuestVisit("hr",0,old.actor,desk,route,street,[],false,old,"first");
  const moved={...floor,path:[door,hold,p(1.25,2.1)],stand:p(1.25,2.1),mount:p(.62,2.1)};
  const guest=remap(first,moved);
  const tick=(g,dt)=>g.update(dt,2.4,false,undefined,()=>[]);
  tick(guest,0);
  assert.equal(guest.phase,"leave");
  assert.ok(guest.group.visible);
  assert.ok(guest.group.position.distanceTo(moved.mount)>.05);
  assert.ok(Math.abs(first.crossing.plan.departure-first.crossing.clock-guest.crossing.plan.departure)<1e-6);
  tick(guest,(guest.crossing.plan.doors[0].t+.15)/2.4);
  const returning=remap(guest,floor);
  tick(returning,0);
  assert.equal(returning.phase,"leave");
  assert.ok(returning.group.position.distanceTo(guest.group.position)<1e-6);
  assert.equal(returning.elapsed,guest.elapsed);
  tick(returning,4);
  assert.equal(returning.phase,"done");
  assert.equal(returning.group.visible,false);
});
