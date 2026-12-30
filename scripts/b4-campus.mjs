import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {setupPilot}=load("src/tycoon/engine/simulator.ts");
const ok=result=>{
  assert.equal(typeof result,"object",typeof result==="string"?result:"invalid campus");
  return result;
};
const room=(g,type)=>g.rooms.find(r=>r.type===type);

export function campus(){
  const initial=setupPilot(model.newGame("B4","sintesi",2));
  assert.deepEqual(initial.errors,[]);
  let g=initial.game;
  g.stats.batches=1;
  g.cash=1e7;
  g.tech.push("utilities","packaging","lancio","scoperta","stabilita","affari");
  for(const name of ["logistica","scienza"])g=ok(model.buyParcel(g,name));
  g=ok(model.placeCorridors(g,Array.from({length:23},(_,i)=>({c:5+i,r:2}))));
  for(const [type,c,ids,role] of [
    ["power",12,["trasformatore","generatore"]],
    ["pack",19,["blister","astuccio","serial"],"operator"],
    ["stability",22,["climatica","archivio-stab"],"qa"],
    ["regulatory",24,["dossier"],"regulatory"],
  ]){
    g=ok(model.placeRoom(g,type,c,0));
    const {id}=room(g,type);
    for(const [i,item] of ids.entries())g=ok(model.installGear(g,id,i,item));
    if(role){
      const worker={...g.staff.find(s=>s.role==="operator"),id:"b4-"+role,role,roomId:null};
      g.staff.push(worker);
      g=ok(model.assign(g,worker.id,id));
    }
  }
  for(const r of g.rooms)assert.ok(model.roomOnline(g,r),r.type);
  assert.deepEqual(model.powerReport(g).off,[]);
  return g;
}
