import assert from "node:assert/strict";
import test from "node:test";
import {campus,office} from "./b10-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const {tick}=load("src/tycoon/model.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {roomActivity}=load("src/tycoon/engine/activity.ts");
const before=campus(),active=tick(before);
const state=(game,type)=>roomActivity(game,office(game,type));
const breaks=game=>staffPresentation(game).filter(row=>row.loungeVisit);

test("B10 · recovery waits for arrival, starts on location and stops on return",()=>{
 assert.equal(state(before,"wellness").kind,"waiting");
 assert.deepEqual(state(before,"wellness").machineIds,[]);
 assert.equal(state(active,"wellness").kind,"making");
 const row=staffPresentation(active).find(s=>s.staffId==="b10-guest");
 assert.equal(row.pose,"resting");
 assert.equal(row.stationIndex,1);
 const second=tick(active);
 assert.equal(state(second,"wellness").kind,"making");
 const back=tick(second);
 assert.deepEqual(state(back,"wellness").machineIds,[]);
 assert.notEqual(staffPresentation(back).find(s=>s.staffId===row.staffId).pose,"resting");
});

test("B10 · recorded routes must reference a live machine and a current report",()=>{
 assert.equal(breaks(active).length,5);
 for(const mode of ["stale","offline","sold"]){
  const g=structuredClone(active);
  if(mode==="stale")g.productionReport.week--;
  for(const type of ["cafe","arcade"]){
   const room=office(g,type);
   if(mode==="offline")room.halt=1;
   if(mode==="sold")for(const slot of room.slots)slot.item=null;
   assert.deepEqual(state(g,type).machineIds,[]);
  }
  assert.equal(breaks(g).length,0);
  assert.notEqual(staffPresentation(g).find(s=>s.staffId==="b10-bar").pose,"working");
 }
});

test("B10 · invalid pair reservations never move a second, unrelated game",()=>{
 for(const bad of ["missing","same seat","different station","unmatched"]){
  const g=structuredClone(active),v=g.productionReport.staffLoungeVisits;
  const [id,first]=Object.entries(v).find(([,x])=>x.partnerId&&x.stationIndex===0);
  const partner=v[first.partnerId];
  if(bad==="missing")delete v[first.partnerId];
  if(bad==="same seat")partner.seat=first.seat;
  if(bad==="different station")partner.stationIndex=1;
  if(bad==="unmatched")partner.partnerId="unassigned";
  assert.deepEqual(state(g,"arcade").machineIds,["tavolo-gioco"]);
  assert.ok(!breaks(g).some(s=>s.staffId===id||s.staffId===first.partnerId));
 }
});
