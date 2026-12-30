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

export function campus(){
  const initial=setupPilot(model.newGame("B6","sintesi",2));
  assert.deepEqual(initial.errors,[]);
  let g=initial.game;
  g.stats.batches=1;
  g.cash=1e7;
  g.tech.push("utilities","scoperta","clinica1","clinica2","clinica3");
  for(const name of ["logistica","scienza","clinica"])g=ok(model.buyParcel(g,name));
  const wing=Array.from({length:18},(_,i)=>({c:5+i,r:2}));
  for(let r=3;r<=13;r++)wing.push({c:22,r});
  for(let c=23;c<32;c++)wing.push({c,r:13});
  g=ok(model.placeCorridors(g,wing));
  for(const [type,c,r,ids,name] of [
    ["power",12,0,["trasformatore","generatore"]],
    ["phase1",23,11,["monitor-1","letti","pharmacy"],"Ada"],
    ["phase23",27,10,["monitor-2","biostat","pv","unitdose","imp","tmf"],"Nico"],
  ]){
    g=ok(model.placeRoom(g,type,c,r));
    const {id}=room(g,type);
    for(const [i,item] of ids.entries())g=ok(model.installGear(g,id,i,item));
    if(name){
      const worker={...g.staff.find(s=>s.role==="operator"),id:"b6-"+type,name,role:"clinical",roomId:null};
      g.staff.push(worker);
      g=ok(model.assign(g,worker.id,id));
    }
  }
  for(let i=0;i<5;i++)refreshStaffMotion(g,true);
  refreshStaffMotion(g);
  for(const s of g.staff.filter(member=>member.id.startsWith("b6-")))assert.equal(g.staffMotion[s.id].state,"arrived");
  for(const r of g.rooms)assert.ok(model.roomOnline(g,r),r.type);
  assert.deepEqual(model.powerReport(g).off,[]);
  return g;
}

export function workingCampus(){
  const g=campus();
  for(const stage of ["phase1","phase3"]){
    g.pipeline.push({id:"b6-"+stage,code:stage==="phase1"?"PCT-601":"PCT-603",indication:model.INDICATIONS[0],
      stage,progress:0,waiting:false,reviewLeft:0,authority:null,patented:true,modality:"chimica",heat:0,rivalId:null});
  }
  return g;
}
