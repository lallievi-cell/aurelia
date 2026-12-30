import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {setupPilot}=load("src/tycoon/engine/simulator.ts");
const {refreshStaffMotion}=load("src/tycoon/engine/staffMotion.ts");
const ok=result=>{
  assert.equal(typeof result,"object",typeof result==="string"?result:"invalid campus");
  return result;
};
const room=(g,type)=>g.rooms.find(r=>r.type===type);

export function campus(first="generatore"){
  const initial=setupPilot(model.newGame("B7","sintesi",2));
  assert.deepEqual(initial.errors,[]);
  let g=initial.game;
  g.stats.batches=1;
  g.cash=1e7;
  g.tech.push("utilities","classeC","acque","monitoraggio","riserva","manutenzione");
  for(const name of ["logistica","produzione"])g=ok(model.buyParcel(g,name));
  const wing=Array.from({length:9},(_,i)=>({c:5+i,r:2}));
  g=ok(model.placeCorridors(g,wing));
  g=ok(model.placeCorridors(g,Array.from({length:7},(_,i)=>({c:9,r:i+3}))));
  for(const [type,c,r,ids,name] of [
    ["power",12,0,[first,"quadro-consumi","accumulatore"]],
    ["water",8,10,["pw","wfi"]],
    ["workshop",8,0,["banco-riparazioni","armadio-ricambi","carrello-diagnostico"],"Mara"],
  ]){
    g=ok(model.placeRoom(g,type,c,r));
    const {id}=room(g,type);
    for(const [i,item] of ids.entries())g=ok(model.installGear(g,id,i,item));
    if(name){
      const worker={...g.staff.find(s=>s.role==="operator"),id:"b7-"+type,name,role:"operator",roomId:null};
      g.staff.push(worker);
      g=ok(model.assign(g,worker.id,id));
    }
  }
  for(let i=0;i<5;i++)refreshStaffMotion(g,true);
  refreshStaffMotion(g);
  for(const s of g.staff.filter(member=>member.id.startsWith("b7-")))assert.equal(g.staffMotion[s.id].state,"arrived");
  for(const r of g.rooms)assert.ok(model.roomOnline(g,r),r.type);
  assert.deepEqual(model.powerReport(g).off,[]);
  return g;
}

export function workingCampus(){
  const g=campus();
  room(g,"pilot").fault=3;
  const repaired=model.tick(g);
  assert.equal(room(repaired,"workshop").serviceLog?.week,repaired.week);
  return repaired;
}
