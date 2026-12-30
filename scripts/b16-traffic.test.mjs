import test from "node:test";
import assert from "node:assert/strict";
import {planTraffic,sampleTraffic} from "../src/tycoon/art/staffTraffic.ts";
import {ROOM_TILE_SIZE as TILE,ROOM_DOOR_WIDTH,PERSON_CLEARANCE} from "../src/tycoon/engine/interiorGeometry.ts";
import {STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";
import {campus} from "./b10-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const {STEPS_PER_WEEK}=load("src/tycoon/engine/staffMotion.ts");
const {weekDurationMs}=load("src/tycoon/engine/session.ts");
const cell=(c,r,room)=>({x:c*TILE,z:r*TILE,...(room?{room}:{})});
const point=(x,z)=>({x,z});
const trip=(id,path,start=path[0],end=path.at(-1))=>({id,start,end,path});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+" versus "+b);
const xy=(a,b)=>close(distance(a,b),0);
const horizontal=[-2,-1,0,1,2].map(c=>cell(c,0));
const vertical=[-2,-1,0,1,2].map(r=>cell(0,r));
const reversed=a=>[...a].reverse();
const crossing=[trip("east",horizontal),trip("south",vertical)];
const opposing=[trip("east",horizontal),trip("west",reversed(horizontal))];
const merge=d=>[
 trip("first",horizontal,point(-2*TILE-d,-.64),point(2*TILE+d,-.64)),
 trip("second",horizontal,point(-2*TILE-d,.64),point(2*TILE+d,.64)),
];

// Closest distance between two moving people over the same rendered frame,
// including the interval between samples. A head-on swap must fail even at 4×.
function swept(a,b,nextA,nextB){
 const x=a.x-b.x,z=a.z-b.z;
 const u=nextA.x-nextB.x-x,v=nextA.z-nextB.z-z;
 const t=Math.max(0,Math.min(1,-(x*u+z*v)/(u*u+v*v||1)));
 return Math.hypot(x+t*u,z+t*v);
}

function checkPair(trips,plans=planTraffic(trips)){
 const [a,b]=trips.map(t=>plans.get(t.id));
 const until=Math.max(a.duration,b.duration);
 assert.ok(Number.isFinite(until)&&until>0&&until<40);
 for(const step of [.01,...[1,2,4].map(speed=>1000/60*STEPS_PER_WEEK/weekDurationMs(speed))]){
  let x=sampleTraffic(a,0),y=sampleTraffic(b,0),min=Infinity,when=0;
  xy(x,trips[0].start);xy(y,trips[1].start);
  for(let f=1;f<=Math.ceil(until/step);f++){
   const time=f*step;
   const nextX=sampleTraffic(a,time),nextY=sampleTraffic(b,time);
   const clear=swept(x,y,nextX,nextY);
   if(clear<min){min=clear;when=time;}
   if(step===.01)assert.ok(distance(nextX,x)<.2&&distance(nextY,y)<.2,"jump at "+time);
   x=nextX;y=nextY;
  }
  assert.ok(min>=STAFF_SEPARATION-1e-6,"clearance "+min+" at "+when+" with step "+step);
  xy(x,trips[0].end);xy(y,trips[1].end);
 }
 return [a,b];
}

test("B16 · opposing walks keep both bodies inside the clear corridor strip at 1×, 2× and 4×",()=>{
 const plans=checkPair(opposing);
 const turn=[cell(-2,0),cell(-1,0),cell(0,0),cell(0,-1),cell(0,-2)];
 checkPair([trip("turn",turn),trip("reverse",reversed(turn))]);
 for(const plan of plans)for(let t=0;t<plan.duration;t+=.01){
  const p=sampleTraffic(plan,t);
  assert.ok(Math.abs(p.z)+PERSON_CLEARANCE<=.74+1e-6);
 }
});

test("B16 · crossing precedence is deterministic, a pause consumes no hold and a distant trip is independent",()=>{
 const original=structuredClone(crossing),[east,south]=checkPair(crossing);
 const far=trip("independent",horizontal.map(p=>point(p.x,p.z+6*TILE)));
 const reordered=planTraffic([far,...reversed(crossing)]);
 assert.deepEqual(original,crossing);
 assert.equal(reordered.get(far.id).holds.length,0);
 assert.deepEqual(reordered.get("east"),east);
 assert.deepEqual(reordered.get("south"),south);
 const blocked=[east,south].find(p=>p.holds.some(h=>h.reason==="crossing"));
 assert.ok(blocked);
 const peer=blocked===east?"south":"east";
 assert.ok(blocked.holds.some(h=>h.peer===peer&&h.duration>0));
 let paused;
 for(let t=0;t<blocked.duration;t+=.01){
  const p=sampleTraffic(blocked,t);
  if(p.waiting){paused=t;break;}
 }
 assert.ok(Number.isFinite(paused));
 for(const hold of blocked.holds){
  close(sampleTraffic(blocked,hold.at).travel,sampleTraffic(blocked,hold.at+hold.duration).travel);
 }
 const initial=sampleTraffic(blocked,paused);
 assert.equal(initial.peer,peer);
 for(let i=0;i<60;i++)assert.deepEqual(sampleTraffic(blocked,paused),initial);
 assert.equal(sampleTraffic(blocked,blocked.duration).waiting,false);
 assert.deepEqual(sampleTraffic(blocked,paused),initial);
});

test("B16 · simultaneous departures joining a single lane form a finite queue",()=>{
 // At a shallow angle, queue behind the leader. When the two approaches
 // start face to face they cross before merging and still need separation.
 const both=checkPair(merge(1.8));
 checkPair(merge(0));
 assert.ok(both.some(p=>p.holds.some(h=>h.reason==="queue")));
 for(const p of both)assert.ok(p.holds.every(h=>h.duration>0&&Number.isFinite(h.at)));
});

test("B16 · the person leaving has priority over the earlier ID entering the same threshold",()=>{
 const inside=cell(1,0,"lab"),outside=cell(0,0);
 const incoming=trip("a-in",[outside,inside],outside,point(TILE+.66,.54));
 const outgoing=trip("z-out",[inside,outside,cell(-1,0)]);
 for(const [dc,dr] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const turn=p=>({...p,x:p.x*dc-p.z*dr,z:p.z*dc+p.x*dr});
  const trips=[incoming,outgoing].map(t=>({
   id:t.id,path:t.path.map(turn),start:turn(t.start),end:turn(t.end)
  }));
  const [entry,exit]=checkPair(trips);
  const [replanned]=checkPair([{...trips[0],offset:point(0,0)},trips[1]]);
  assert.ok(replanned.holds.some(h=>h.reason==="door"&&h.peer===outgoing.id));
  function threshold(plan){
   let crossed=Infinity;
   for(let t=0;t<=plan.duration;t+=.005){
    const p=sampleTraffic(plan,t);
    const along=p.x*dc+p.z*dr,across=p.z*dc-p.x*dr;
    if(Math.abs(along-TILE/2)>.28)continue;
    crossed=Math.min(crossed,t);
    assert.ok(Math.abs(across)+PERSON_CLEARANCE<=ROOM_DOOR_WIDTH/2+1e-6);
   }
   assert.ok(Number.isFinite(crossed));
   return crossed;
  }
  assert.ok(threshold(exit)<threshold(entry));
  assert.ok(entry.holds.some(h=>h.reason==="door"&&h.peer===outgoing.id));
 }
});

test("B16 · three colleagues leave the same office, share four eastbound tiles, then split up",()=>{
 const common=[cell(0,0,"hq"),cell(1,0),cell(2,0),cell(3,0),cell(4,0)];
 const trips=[
  trip("p2",[...common,cell(4,1)],point(-.39,.54)),
  trip("p5",[...common,cell(4,-1)],point(-.39,-.54)),
  trip("p6",[...common,cell(5,0)],point(-1.37,0)),
 ];
 const plans=planTraffic(trips);
 assert.deepEqual(plans,planTraffic(reversed(trips)));
 for(const [i,t] of trips.entries()){
  const p=plans.get(t.id);
  assert.equal(p.doors.length,1);
  assert.ok(p.doors[0].exit);
  for(const other of trips.slice(i+1))checkPair([t,other],plans);
 }
});

test("B16 · a real scheduled break retains its rest interval and completes the return to work",()=>{
 const {tick}=load("src/tycoon/model.ts");
 const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
 const next=tick(campus());
 const row=staffPresentation(next).find(p=>p.loungeVisit?.quick);
 const {arrivalStep,rest}=row.loungeVisit;
 const path=row.path.map(p=>cell(p.c,p.r,next.tiles[p.r][p.c].roomId));
 const duration=rest*STEPS_PER_WEEK;
 const t={...trip(row.staffId,path),stops:[{after:arrivalStep,duration}]};
 const plan=planTraffic([t]).get(t.id);
 const plain=planTraffic([trip(t.id,path)]).get(t.id);
 close(plan.duration-plain.duration,duration);
 assert.equal(plan.holds.length,0);
 for(const fraction of [.05,.5,.95]){
  const p=sampleTraffic(plan,arrivalStep+duration*fraction);
  xy(p,path[arrivalStep]);
  close(p.travel,arrivalStep+duration*fraction);
  assert.equal(p.waiting,false);
 }
 xy(sampleTraffic(plan,plan.duration),path.at(-1));
 assert.equal(sampleTraffic(plan,plan.duration).waiting,false);
});

test("B19 · a shared break uses the door twice without reserving it for the entire visit",()=>{
 const players=[1,2,3,4].map(steps=>{
  const approach=Array.from({length:steps},(_,i)=>cell(i-steps,0));
  const path=[...approach,cell(0,0,"arcade"),...reversed(approach)];
  return {...trip("player-"+steps,path),stops:[{after:steps,duration:10}]};
 });
 const plans=planTraffic(players);
 assert.deepEqual(plans,planTraffic(reversed(players)));
 for(const [i,t] of players.entries()){
  const p=plans.get(t.id);
  assert.deepEqual(p.doors.map(d=>[d.t,d.exit]),[[i+.5,false],[i+11.5,true]]);
  assert.deepEqual(p.holds,[]);
  close(sampleTraffic(p,6).travel,6);
  close(p.duration,12+2*i);
  xy(sampleTraffic(p,p.duration),t.end);
 }
});

test("B16 · replan inherits a fractional lane, and interior bends keep the playback clock stopped",()=>{
 const start=point(-.4*TILE,.31);
 const partial={...trip("continue",[cell(-.4,0),cell(0,0),cell(1,0)],start),offset:point(0,.31)};
 const path=[cell(0,3,"hq"),cell(1,3),cell(2,3,"lab")];
 const entry=point(-.8,3*TILE),exit=point(2*TILE+.9,3*TILE);
 const bent={...trip("bent",path,point(entry.x,entry.z+.7),point(exit.x,exit.z-.8)),
  release:.6,approach:[entry],departure:[exit]};
 const plans=planTraffic([partial,bent]);
 const timed=plans.get("bent"),mid=plans.get("continue");
 xy(sampleTraffic(mid,0),start);
 close(sampleTraffic(mid,mid.duration).travel,1.4);
 xy(sampleTraffic(timed,.59),bent.start);
 xy(sampleTraffic(timed,bent.release+.7/TILE),entry);
 xy(sampleTraffic(timed,timed.departure),path[0]);
 close(sampleTraffic(timed,timed.departure).travel,0);
 xy(sampleTraffic(timed,timed.arrival),path.at(-1));
 xy(sampleTraffic(timed,timed.arrival+.9/TILE),exit);
 xy(sampleTraffic(timed,timed.duration),bent.end);
 close(sampleTraffic(timed,timed.duration).travel,2);
});

test("B16 · empty traffic and repeated rush-hour plans terminate without moving other trips' endpoints",()=>{
 assert.equal(planTraffic([]).size,0);
 const trips=[...horizontal.map((_,i)=>trip("east-"+i,horizontal)),
              ...vertical.map((_,i)=>trip("north-"+i,reversed(vertical)))];
 const before=structuredClone(trips),plans=planTraffic(trips);
 assert.equal(plans.size,trips.length);
 for(const t of before){
  const p=plans.get(t.id);
  assert.ok(Number.isFinite(p.duration)&&p.duration>0&&p.duration<200);
  assert.ok(p.holds.every(h=>Number.isFinite(h.duration)&&h.duration>0&&h.peer!==t.id));
  const finished=sampleTraffic(p,p.duration+1);
  xy(finished,t.end);
  assert.equal(finished.waiting,false);
 }
 assert.deepEqual(trips,before);
});
