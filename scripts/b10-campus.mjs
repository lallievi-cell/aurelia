import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {setupPilot}=load("src/tycoon/engine/simulator.ts");
export const rooms=["cafe","wellness","arcade"];
export const office=(game,type)=>game.rooms.find(r=>r.type===type);

export function ok(result){
  assert.equal(typeof result,"object",typeof result==="string"?result:"invalid campus");
  return result;
}

// Five short breaks, a dedicated barista and a recovery booking share
// the same week without overbooking departments or fabricating visits.
export function campus(warmup=0){
  const initial=setupPilot(model.newGame("B10","sintesi",2));
  assert.deepEqual(initial.errors,[]);
  let g=model.tick(model.tick(initial.game));
  g.guideHidden=true;
  g.stats.batches=1;
  g.cash=1e7;
  g.tech.push("utilities","formazione","benessere","socialita","recupero","pause","gmp");
  g=ok(model.placeCorridor(g,5,2));
  g=ok(model.placeCorridors(g,[{c:3,r:6},{c:3,r:7},{c:3,r:8}]));
  for(const [type,c,r,ids] of [
    ["power",4,8,["trasformatore"]],
    ["wellness",6,2,["console-appuntamenti","postazione-recupero"]],
    ["cafe",4,5,["espresso","banco-rapido"]],
    ["arcade",0,5,["cabinato","tavolo-gioco"]]
  ]){
    g=ok(model.placeRoom(g,type,c,r));
    const {id}=office(g,type);
    for(const [index,item] of ids.entries())g=ok(model.installGear(g,id,index,item));
  }
  g=ok(model.placeRoom(g,"qc",1,8));
  const annex=g.rooms.at(-1).id;
  g=ok(model.installGear(g,annex,0,"bilancia"));
  const pilot=office(g,"pilot").id,qc=office(g,"qc").id,cafe=office(g,"cafe").id;
  g=ok(model.resizeRoom(g,pilot,{c:4,r:0,w:4,h:2}));
  g=ok(model.installGear(g,pilot,1,"cappa"));
  for(const id of [pilot,qc])g=ok(model.upgradeRoom(ok(model.upgradeRoom(g,id)),id));
  const op=g.staff.find(s=>s.role==="operator"),qa=g.staff.find(s=>s.role==="qa");
  for(const [id,name,room] of [
    ["b10-guest","Nico",annex],["b10-bar","Ada",cafe],["b10-op","Dario",pilot],["b10-qa","Lia",qc],["b10-extra","Mara",pilot]
  ]){
    g.staff.push({...(room===qc||room===annex?qa:op),id,name,roomId:null,energy:99});
    g=ok(model.assign(g,id,room));
  }
  for(let i=0;i<=warmup;i++)g=model.tick(g);
  assert.deepEqual(model.powerReport(g).off,[]);
  for(const s of g.staff)if(s.roomId&&s.roomId!==cafe)s.energy=40;
  const guest=g.staff.find(s=>s.id==="b10-guest");
  return ok(model.bookRecovery(g,office(g,"wellness").id,guest.id,2));
}

// Keep free space around the table and cabinets when testing individual
// rotations instead of spinning them into an adjacent wall or entrance.
export function rearrange(game,turn){
  const anchors={
    cafe:[[1.55,3.45],[3.3,2]],
    wellness:[[5.7,3.12],[3.4,1.67]],
    arcade:[[1.7,1.68],[4.5,3.05]]
  };
  let moved=game;
  for(const type of rooms){
    const {id}=office(game,type);
    for(const [index,[x,z]] of anchors[type].entries()){
      moved=ok(model.moveEquipment(moved,id,index,{x,z,turn}));
    }
  }
  return moved;
}
