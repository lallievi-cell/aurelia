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
  const initial=setupPilot(model.newGame("B5","sintesi",2));
  assert.deepEqual(initial.errors,[]);
  let g=initial.game;
  g.stats.batches=1;
  g.cash=1e7;
  g.tech.push("utilities","scoperta","prototipi","sviluppo-prodotto","preclinica","freddo");
  for(const name of ["logistica","scienza"])g=ok(model.buyParcel(g,name));
  const wing=Array.from({length:22},(_,i)=>({c:5+i,r:2}));
  for(let c=26;c<=29;c++)wing.push({c,r:3});
  g=ok(model.placeCorridors(g,wing));
  for(const [type,c,ids,name] of [
    ["power",12,["trasformatore","generatore"]],
    ["proto",19,["banco-prototipi","comparatore"],"Elena"],
    ["devstudio",23,["banco-prove","simulatore-mercato","armadio-campioni"],"Marco"],
    ["preclinical",27,["saggi","toss","freezer-campioni"],"Viola"],
  ]){
    g=ok(model.placeRoom(g,type,c,0));
    const {id}=room(g,type);
    for(const [i,item] of ids.entries())g=ok(model.installGear(g,id,i,item));
    if(name){
      const worker={...g.staff.find(s=>s.role==="operator"),id:"b5-"+type,name,role:"scientist",roomId:null};
      g.staff.push(worker);
      g=ok(model.assign(g,worker.id,id));
    }
  }
  for(let i=0;i<2;i++)refreshStaffMotion(g,true);
  refreshStaffMotion(g);
  for(const s of g.staff.filter(member=>member.id.startsWith("b5-")))assert.equal(g.staffMotion[s.id].state,"arrived");
  for(const r of g.rooms)assert.ok(model.roomOnline(g,r),r.type);
  assert.deepEqual(model.powerReport(g).off,[]);
  return g;
}

export function workingCampus(){
  let g=campus();
  const id="b5-project";
  g.pipeline.push({id,code:"PCT-505",indication:model.INDICATIONS[0],stage:"preclinical",progress:0,waiting:false,
    reviewLeft:0,authority:null,patented:false,modality:"chimica",heat:0,rivalId:null});
  g=ok(model.startPrototypeStudy(g,room(g,"proto").id,id));
  return ok(model.startProductDev(g,room(g,"devstudio").id,id));
}
