import test from "node:test";
import assert from "node:assert/strict";
import {planRoutine,pairedCue,roomInterests,sampleRoutine,workCue} from "../src/tycoon/art/staffRoutine.ts";
import {idleSegmentClear} from "../src/tycoon/art/staffIdleRoutes.ts";
import {planSocialPairs,socialBeat,socialRhythm,soloWindow} from "../src/tycoon/art/staffSocial.ts";

const point=(x,z)=>({x,z}),home=point(1,3);
const room={minX:0,maxX:7,minZ:0,maxZ:6};
const person={id:"p",role:"qa",trait:"preciso",roomId:"a",energy:90,morale:78};
const item=(id,x,z,kind="station")=>({key:id,id,kind,look:point(x,z-.6),spots:[point(x,z)]});
const places=[item("bilancia",4,3),item("scaffale",1,5),item("turni",2,3,"notice")];
places[0].contact=point(4,3);
const plan=(opts={})=>planRoutine({home,person,room,blocks:[],type:"qc",reserved:[],places,seed:.39,claimed:new Set(),...opts});

test("B13 · real desks take priority, visits reserve distinct items and never use the door as a viewpoint",()=>{
 const claimed=new Set(),first=plan({claimed}),next=plan({claimed});
 assert.deepEqual(first.map(r=>r.key),["bilancia","scaffale"]);
 assert.deepEqual(next.map(r=>r.key),["turni"]);
 assert.deepEqual(first,plan());
 assert.equal(first[1].activity,"organize");
 assert.equal(next[0].activity,"jot");
 assert.deepEqual(roomInterests(room,"S").map(p=>p.key),["N","E","W"]);
});

test("B13 · route bends around the counter, rejects blocked destinations and avoids both colleagues' paths",()=>{
 const blocks=[{minX:2,maxX:2.9,minZ:2.6,maxZ:3.4}];
 const [visit]=plan({blocks});
 assert.equal(visit.contact,true);
 assert.equal(visit.route.length,4);
 for(let i=1;i<visit.route.length;i++)assert.ok(idleSegmentClear(visit.route[i-1],visit.route[i],room,blocks,[]));
 const reserved=[[point(2,1),point(2,5)],[point(1,3.8),point(1,5)]];
 assert.ok(plan({reserved}).every(v=>v.kind==="patrol"));
 assert.ok(!plan({blocks:[{minX:3.7,maxX:5,minZ:2,maxZ:5}]}).some(v=>v.key==="bilancia"));
 assert.deepEqual(plan({reserved:[[home]]}),[]);
 assert.equal(sampleRoutine([],3,.3,1,80).stop,null);
});

test("B13 · fatigue, role and clean-room attire change the chosen activity",()=>{
 const options=[item("angolo-lettura",2,2,"rest"),item("acqua",3,3,"refreshment")];
 const free={...person,roomId:null};
 assert.equal(plan({person:{...free,energy:32},type:"hq",places:options})[0].key,"acqua");
 assert.equal(plan({person:{...free,trait:"calmo"},type:"lounge",places:options})[0].activity,"read");
 for(const type of ["plant","sterile","gown"]){
   for(const role of ["operator","qa"])assert.equal(plan({type,person:{...person,role},places:[places[2]]})[0].activity,role==="operator"?"gloves":"inspect");
 }
});

const pair=planSocialPairs([{id:"a",point:home,roomId:"x"},{id:"b",point:point(4,3),roomId:"x"}],
 new Map([["x",{bounds:room,obstacles:[]}]]))[0];
test("B13 · colleagues switch speakers on the next meeting and finish their own visits first",()=>{
 const {period,delay,turn}=socialRhythm(pair.key),cycle=period+2*pair.travel;
 const routes=plan({places:[{...item("desk",5.5,3),contact:point(5.5,3)},item("second",5.4,2)]});
 const speakers=[],visits=[];
 for(let round=0;round<2;round++){
   const start=delay+round*cycle;
   const now=start+1.6+pair.travel+turn*.5;
   const a=socialBeat(now,pair,"a",true),b=socialBeat(now,pair,"b",true);
   assert.notEqual(a.gesture.kind,b.gesture.kind);
   speakers.push(a.gesture.kind);
   const end=start+cycle-.0001,solo=socialBeat(end,pair,"a",true),window=soloWindow(end,pair);
   assert.ok(!solo.hold&&solo.soloAge>0&&solo.soloAge<window.duration);
   const finish=sampleRoutine(routes,solo.soloAge,.96,.78,15,window);
   assert.deepEqual(finish.stop.point,home);
   assert.equal(finish.weight,0);
   visits.push(finish.visit.key);
 }
 assert.equal(new Set(speakers).size,2);assert.equal(new Set(visits).size,2);
});

test("B13 · single agents visit two different spots then return continuously without phantom contact",()=>{
 const visits=plan(),seen=new Set(),contacts=new Set();
 let previous=home;
 for(let i=0;i<800;i++){
   const {direction,visit,stop,weight}=sampleRoutine(visits,i/20,.5,.92,52);
   if(weight>.99)seen.add(visit.key);
   if(weight>0&&visit.contact)contacts.add(visit.gear);
   if(direction)assert.equal(weight,0);
   assert.ok(Math.hypot(previous.x-stop.point.x,previous.z-stop.point.z)<.05);
   previous=stop.point;
 }
 assert.deepEqual([...seen],["bilancia","scaffale"]);assert.deepEqual([...contacts],["bilancia"]);
});

test("B13 · point first, acknowledge second, no imaginary partner or cleanroom notebook",()=>{
 for(const seed of [0,.45,.99]){
   const seen=[];
   for(let i=0;i<116;i++){
     const a=workCue(i/10,seed,true,true,false),b=workCue(i/10,seed,false,true,false);
     assert.ok(!(a&&b));
     if(a||b)seen.push((a??b).activity);
     for(const clean of [false,true]){
       const alone=workCue(i/10,seed,true,false,clean);
       if(alone)assert.equal(alone.activity,clean?"nod":"jot");
     }
   }
   assert.deepEqual([...new Set(seen)],["point","nod"]);
 }
 assert.equal(pairedCue("greet",.7,1,"hq"),null);
 assert.equal(pairedCue("listen",.7,1,"hq").activity,"nod");
});
