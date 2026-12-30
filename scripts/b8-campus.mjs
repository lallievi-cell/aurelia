import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {setupPilot}=load("src/tycoon/engine/simulator.ts");
const {refreshStaffMotion}=load("src/tycoon/engine/staffMotion.ts");

export const offices=["regulatory","hr","meeting"];
export const office=(game,type)=>game.rooms.find(r=>r.type===type);
export function ok(result){
  assert.equal(typeof result,"object",typeof result==="string"?result:"invalid campus");
  return result;
}

export function campus(){
  const initial=setupPilot(model.newGame("B8","sintesi",2));
  assert.deepEqual(initial.errors,[]);
  let g=initial.game;
  g.guideHidden=true;
  g.stats.batches=1;
  g.cash=1e7;
  g.tech.push("utilities","scoperta","affari","brevetti","selezione","partnership");
  for(const name of ["logistica","scienza"])g=ok(model.buyParcel(g,name));
  g=ok(model.placeCorridors(g,Array.from({length:20},(_,i)=>({c:5+i,r:2}))));
  for(const [type,c,ids,name] of [
    ["power",12,["trasformatore","generatore"]],
    ["hr",8,["colloqui","candidature"],"Ada"],
    ["meeting",15,["tavolo-negoziale","terminale-accordi"],"Mara"],
    ["regulatory",23,["dossier","brevetti-desk"],"Nico"],
  ]){
    g=ok(model.placeRoom(g,type,c,0));
    const {id}=office(g,type);
    for(const [index,item] of ids.entries())g=ok(model.installGear(g,id,index,item));
    if(name){
      const worker={...g.staff.find(s=>s.role==="operator"),id:"b8-"+type,name,role:model.roomDef(type).role,roomId:null};
      g.staff.push(worker);
      g=ok(model.assign(g,worker.id,id));
    }
  }
  for(let i=0;i<5;i++)refreshStaffMotion(g,true);
  refreshStaffMotion(g);
  for(const type of offices){
    assert.equal(g.staffMotion["b8-"+type].state,"arrived");
    assert.ok(model.roomOnline(g,office(g,type)));
  }
  assert.deepEqual(model.powerReport(g).off,[]);
  return g;
}

export function workingCampus(game){
  const g=model.tick(ok(model.requestCandidates(game,office(game,"hr").id,"operator")));
  assert.equal(office(g,"hr").interviewWeek,g.week);
  assert.equal(g.candidates.filter(c=>c.shortlist).length,2);
  const {id}=office(g,"meeting");
  const [proposal]=model.partnershipProposals(g,id);
  const signed=ok(model.signPartnership(g,id,proposal.client.id));
  assert.ok(model.meetingService(signed,office(signed,"meeting")).active);
  assert.deepEqual(model.powerReport(signed).off,[]);
  return signed;
}
