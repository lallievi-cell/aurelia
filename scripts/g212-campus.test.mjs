import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { CampusWalls } from "../src/tycoon/art/campusWalls.ts";
import { frameSample } from "../src/tycoon/art/campusMeter.ts";

test("G2.12 · keep real stalls but ignore a pause and an app switch",()=>{
  const s=frameSample();
  assert.equal(s.summary(),undefined);
  for(const t of [0,10,20,50])s.add(t);
  s.pause();
  for(const t of [9000,9010,10210])s.add(t);
  const a=s.summary();
  assert.equal(a.n,5);assert.equal(a.median,10);assert.equal(a.p95,1200);
  assert.equal(a.fps,5000/1260);
  assert.equal(s.elapsed,1260);
  s.reset();
  assert.equal(s.summary(),undefined);assert.equal(s.elapsed,0);
});

test("G2.12 · bounded history uses the most recent intervals and nearest-rank p95",()=>{
  const s=frameSample(20);
  let t=0;s.add(t);
  for(let i=0;i<8000;i++)s.add(t+=120);
  for(let i=1;i<=20;i++)s.add(t+=i);
  const m=s.summary();
  assert.equal(m.n,20);assert.equal(m.median,10.5);assert.equal(m.p95,19);
  assert.equal(s.elapsed,960210);
});

function trial(run){
  // The plaque is a browser texture. The real mounted plaques are checked
  // separately in Playwright. No canvas is needed for the wall geometry here.
  const prev=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>null})};
  const released=[];
  const pool=new CampusWalls(root=>{assert.equal(root.parent,null);released.push(root)});
  const base={width:7.2,depth:4.8,height:1.65,roomType:"pilot",door:{side:"S",offset:0},windows:true,occupied:[]};
  const mount=(id="p",options=base,level=1,online=true,accent="#237776")=>
    pool.mount(new Group(),id,options.roomType,level,online,accent,options);
  try{run({pool,mount,released,base})}
  finally{pool.clear();if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
}
test("G2.12 · keep the real wall buffers, reparent them and remove per-layout evidence",()=>trial(({pool,mount,released,base})=>{
  const first=mount(),other=mount("other");
  assert.notEqual(first.root,other.root);
  const geometry=first.root.getObjectByName("envelope-cutaway-batch").geometry;
  const old=first.root.parent;
  first.root.userData.entranceClearance=false;
  first.root.userData.placedDecor=[1,2];
  const initial=[...first.root.userData.cutaways];
  for(let i=0;i<100;i++){
    pool.detach();
    const reused=mount("p",structuredClone(base));
    assert.equal(first,reused);
    assert.equal(reused.root.getObjectByName("envelope-cutaway-batch").geometry,geometry);
    assert.notEqual(reused.root.parent,old);
    assert.equal(reused.root.userData.placedDecor,undefined);
    assert.equal(reused.root.userData.entranceClearance,undefined);
    pool.prune();
  }
  assert.equal(old.children.length,0);
  first.setViewAngle(-3*Math.PI/4);
  assert.notDeepEqual(first.root.userData.cutaways,initial);
  assert.deepEqual(released,[other.root]);
  pool.clear();pool.clear();
  assert.deepEqual(released,[other.root,first.root]);
}));
test("G2.12 · a changed doorway, finish, supply, occupied space or indicator retires that shell only",()=>trial(({pool,mount,released,base})=>{
  let entry=mount();
  const fixed=mount("fixed",structuredClone(base));
  const options=structuredClone(base);
  for(const change of [
    ()=>{options.width=9.6},()=>{options.door.side="N"},()=>{options.door.offset=2.4},
    ()=>{options.occupied.push({x:1,z:0,width:1,depth:1})},()=>{options.booked=true},
    ()=>{options.extraDecor=["ficus"]},()=>{options.windows=false},
    ()=>{options.roomType="qc"},()=>{options.rapidOrders=2},
    ()=>{options.height+=.32},()=>{options.manualPoses={0:{x:1,z:1,turn:0}}},
  ]){
    pool.detach();change();
    const next=mount("p",options);
    assert.notEqual(next,entry);
    assert.equal(released.at(-1),entry.root);
    assert.equal(mount("fixed",structuredClone(base)),fixed);
    pool.prune();entry=next;
  }
  for(const args of [[2,true],[2,false],[2,false,"#eeeeee"]]){
    pool.detach();
    const next=mount("p",options,...args);
    assert.notEqual(next,entry);
    assert.equal(released.at(-1),entry.root);
    assert.equal(mount("fixed",structuredClone(base)),fixed);
    pool.prune();entry=next;
  }
  assert.equal(new Set(released).size,released.length);
  assert.ok(!released.includes(fixed.root));
}));

test("G2.12 · one simulated hour of 60 Hz samples and 3600 room remounts stays bounded",()=>trial(({pool,mount,released})=>{
  const sample=frameSample();
  const rooms=Array.from({length:15},(_,i)=>mount("room-"+i));
  let now=0;
  for(let turn=0;turn<3600;turn++){
    sample.add(now);
    for(let i=1;i<=60;i++)sample.add(now+i*1000/60);
    now+=1000;
    sample.pause();
    now+=250; // simulated navigation time between two visible periods
    pool.detach();
    for(const [i,room] of rooms.entries())assert.equal(mount("room-"+i),room);
    pool.prune();
  }
  assert.equal(released.length,0);
  assert.equal(sample.summary().n,3600);
  assert.ok(Math.abs(sample.summary().fps-60)<1e-6);
  assert.ok(Math.abs(sample.elapsed-3600000)<1e-5);
  pool.clear();
  assert.equal(new Set(released).size,rooms.length);
}));
