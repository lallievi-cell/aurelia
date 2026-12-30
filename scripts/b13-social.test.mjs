import test from "node:test";
import assert from "node:assert/strict";
import {planSocialGroups,socialTurn} from "../src/tycoon/art/staffSocial.ts";
import {planRoutine,sampleRoutine,waitCue,WAIT_INTRO} from "../src/tycoon/art/staffRoutine.ts";

const bounds={minX:-5,minZ:-5,maxX:5,maxZ:5};
const rooms=new Map([["a",{bounds,obstacles:[]}]]);
const worker=(id,x,z)=>({id,roomId:"a",point:{x,z}});
const trio=[worker("fred",-.54,0),worker("sam",.54,0),worker("val",0,.98)];
const partners=g=>g.rounds.map(r=>[...new Set(r.values())].map(p=>p.a+"/"+p.b));

test("B13.2 · the three-person formation rotates fairly, regardless of roster order",()=>{
 const [g]=planSocialGroups(trio,rooms);
 assert.deepEqual(partners(g).flat().sort(),["fred/sam","fred/val","sam/val"]);
 assert.equal(g.key,planSocialGroups([...trio].reverse(),rooms)[0].key);
 const starts=[];
 for(let round=0;round<6;round++){
   const t=round*g.period;
   const first=g.rounds[round%3].values().next().value;
   const spare=trio.find(p=>p.id!==first.a&&p.id!==first.b).id;
   const solo=socialTurn(g,t+2,spare);
   assert.equal(solo.pair,undefined);
   assert.equal(solo.window.round,round);
   const speakers=[];
   for(let f=0;f<145;f++){
     const a=socialTurn(g,t+f/10,first.a).beat.gesture;
     const b=socialTurn(g,t+f/10,first.b).beat.gesture;
     if(!a)continue;
     assert.equal(a.partnerId,first.b);assert.equal(b.partnerId,first.a);
     if(a.kind==="speak"||a.kind==="listen"){
       assert.notEqual(a.kind,b.kind);
       speakers.push(a.kind==="speak"?first.a:first.b);
     }
   }
   assert.equal(new Set(speakers).size,2);starts.push(speakers[0]);
 }
 for(let i=0;i<3;i++)assert.notEqual(starts[i],starts[i+3]);
});

test("B13.2 · a tired colleague reaches home before switching even on a long detour",()=>{
 const [g]=planSocialGroups(trio,rooms);
 for(const person of trio){
   const route=planRoutine({person:{...person,role:"operator",energy:20,roomId:"a"},type:"pilot",
     home:person.point,room:bounds,blocks:[],reserved:[],claimed:new Set(),seed:.8,
     places:[{key:"side",kind:"view",look:{x:1,z:4.7},spots:[{x:1,z:4.2}]}]});
   assert.ok(route[0].length>3);
   for(let n=1;n<7;n++){
     const s=socialTurn(g,n*g.period-.001,person.id);
     const last=sampleRoutine(route,s.age,.91,.72,20,s.window);
     assert.deepEqual(last.stop.point,person.point);assert.equal(last.direction,0);
     assert.equal(last.weight,0);
   }
 }
});

test("B13.2 · two pairs never cross, a worker reassigned to a station cannot remain a partner",()=>{
 const quad=[worker("a",-1.27,0),worker("b",1.27,0),worker("c",0,-1.27),worker("d",0,1.27)];
 const [g]=planSocialGroups(quad,rooms);
 for(const list of partners(g))assert.ok(!list.includes("a/b")||!list.includes("c/d"));
 for(const r of g.rounds){
   const seen=new Set();
   for(const p of new Set(r.values())){
     for(const id of [p.a,p.b]){assert.ok(!seen.has(id));seen.add(id);}
   }
 }
 const [after]=planSocialGroups([{...trio[0],eligible:false},...trio.slice(1)],rooms);
 assert.deepEqual(after.members,["sam","val"]);
 const wall={minX:-.3,maxX:.3,minZ:-4,maxZ:4};
 assert.deepEqual(planSocialGroups(quad.slice(0,2),new Map([["a",{bounds,obstacles:[wall]}]])),[]);
});

test("B13.2 · a wait has a short response, stops on release and never produces a private prop in clean areas",()=>{
 for(const seed of [0,.5,.999]){
   const peak=1.14+seed*.52;
   for(const reason of ["orders","quality","access","help","decision"]){
     const cue=waitCue(reason,peak,seed,false);
     assert.equal(cue.activity,["orders","quality"].includes(reason)?"wrist":"seek");
     assert.equal(cue.strength,1);
     assert.equal(waitCue(reason,peak,seed,true).activity,"seek");
     assert.equal(waitCue(reason,peak,seed,false,true).activity,"seek");
     assert.equal(waitCue(reason,WAIT_INTRO,seed,false),null);
     const later=waitCue(reason,peak+10+seed*6,seed,false);
     assert.equal(!!later,["access","help"].includes(reason));
   }
   assert.equal(waitCue(undefined,peak,seed,false),null);
 }
});
