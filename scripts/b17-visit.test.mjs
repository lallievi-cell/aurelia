import test from "node:test";
import assert from "node:assert/strict";
import { Group,Vector3 } from "three";
import { serviceBadge } from "../src/tycoon/art/roomReadability.ts";
import { GuestVisit } from "../src/tycoon/art/guestVisit.ts";
import { createOfficeGuest } from "../src/tycoon/art/officeGuest.ts";
import { receiptVisitor } from "../src/tycoon/art/receiptVisitor.ts";
import { joinTraffic,planTraffic,sampleTraffic } from "../src/tycoon/art/staffTraffic.ts";
import { workContactApproach } from "../src/tycoon/art/staffWorkContact.ts";

const p=(x,z)=>new Vector3(x,.16,z);
const steps=2.4;
function scene(){
  const desk=new Group();
  desk.position.set(1,.16,0);
  desk.updateMatrixWorld();
  const street=[p(-7.2,0),p(-4.8,0)];
  const stand=workContactApproach("accettazione",desk);
  const wait=p(-.35,stand.z);
  const floor={path:[p(-2.4,0),wait,stand],stand,wait,waitIndex:1};
  const courier=()=>receiptVisitor({id:"A",type:"warehouse",receipt:{week:3},halt:0},3,desk);
  return {desk,street,floor,courier};
}

test("B17 · two visitors entering the same side of a corridor come into view one at a time",()=>{
  const path=[p(0,0),p(2.4,0),p(4.8,0),{x:4.8,z:2.4,room:"A"}];
  const entry={id:"meeting/X",start:path[0],end:path.at(-1),path};
  const first=joinTraffic(entry,[]);
  const second=joinTraffic({...entry,id:"interview/Y",end:p(4.8,-2.4),
    path:[...path.slice(0,-1),{x:4.8,z:-2.4,room:"B"}]},[{plan:first,clock:0}]);
  const delay=second.holds.find(h=>h.at===0);
  assert.equal(delay?.reason,"queue");
  for(let t=delay.duration;t<=first.arrival;t+=.01){
    const a=sampleTraffic(first,t),b=sampleTraffic(second,t);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=.55);
  }
});

test("B17 · a visitor yields at an occupied door without modifying an ongoing employee trip",()=>{
  const outside=p(0,0),inside={x:2.4,z:0,room:"A"};
  const staff={id:"p6",start:inside,end:p(0,2.4),path:[inside,outside,p(0,2.4)]};
  const plan=planTraffic([staff]).get(staff.id);
  const before=structuredClone(plan);
  const arrival={id:"interview/p26",start:outside,path:[outside,inside],end:inside};
  const enter=joinTraffic(arrival,[{plan,clock:.13}]);
  assert.ok(enter.doors[0].t-(plan.doors[0].t-.13)>=.49);
  assert.ok(enter.holds.some(h=>h.peer===staff.id));
  assert.deepEqual(plan,before);
  assert.equal(joinTraffic(arrival,[{plan,clock:plan.duration}]).holds.length,0);
});

test("B17 · a completed delivery survives a scene rebuild at every stage and never starts twice",()=>{
  const {desk,street,floor,courier}=scene();
  const spawn=previous=>new GuestVisit("A",1,courier(),desk,floor,street,[],false,previous);
  let visitor=spawn();
  visitor.update(0,steps,false,undefined,()=>[]);
  const stages=new Set();
  for(let i=0;i<320;i++){
    visitor.update(1/30,steps,false,undefined,()=>[]);
    if(stages.has(visitor.phase))continue;
    stages.add(visitor.phase);
    const old=visitor;
    visitor=spawn(old);
    visitor.update(0,steps,false,undefined,()=>[]);
    assert.equal(visitor.phase,old.phase);
    assert.equal(visitor.elapsed,old.elapsed);
    assert.equal(visitor.group.visible,old.group.visible);
    assert.ok(visitor.group.position.distanceTo(old.group.position)<1e-6);
    assert.equal(visitor.rig.root.userData.workContact?.id,old.rig.root.userData.workContact?.id);
  }
  assert.deepEqual([...stages],["arrive","wait","approach","service","leave","done"]);
  assert.equal(visitor.group.visible,false);
});

test("B17 · the guest holds a clear spot for the actual host and skips gestures under reduced motion",()=>{
  const {desk,street,floor}=scene();
  const candidate=createOfficeGuest(desk,"interview","commercial","p26","Anna","p26/3");
  const guest=new GuestVisit("hr",0,candidate,desk,floor,street,[],false);
  for(let i=0;i<160;i++)guest.update(.05,steps,false,undefined,()=>[]);
  assert.equal(guest.phase,"wait");
  assert.ok(guest.group.position.distanceTo(floor.wait)<1e-6);
  assert.equal(guest.rig.root.userData.serviceGesture,null);
  const host={rig:scene().courier().rig,group:new Group()};
  guest.update(.4,steps,false,host,()=>[]);
  assert.equal(guest.rig.root.userData.serviceGesture.kind,"greet");
  guest.update(.1,steps,true,host,()=>[]);
  assert.equal(guest.phase,"service");
  assert.equal(guest.rig.root.userData.seatBlend,1);
  assert.equal(guest.rig.root.userData.serviceGesture,null);
  assert.equal(guest.rig.root.userData.visitorIdentity,"p26");
});

test("B17 · map badges distinguish a missing role from an employee on the way",()=>{
  assert.equal(serviceBadge("Assegna un commerciale alla Sala incontri."),"Serve commerciale");
  assert.equal(serviceBadge("Assegna un commerciale."),"Serve commerciale");
  assert.equal(serviceBadge("Assegna un operatore."),"Serve operatore");
  assert.equal(serviceBadge("Attendi l’arrivo del commerciale in Sala incontri."),"In arrivo");
  assert.equal(serviceBadge("Accordo · 1/3"),"Accordo · 1/3");
});
