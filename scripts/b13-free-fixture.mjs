import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
export const venues=["lounge","arcade","canteen","cafe"];
export const office=(game,type)=>game.rooms.find(r=>r.type===type);
export const location=(game,id)=>{
  const cell=game.staffMotion[id].cell;
  const roomId=game.tiles[cell.r][cell.c].roomId;
  return game.rooms.find(r=>r.id===roomId);
};
export const visitors=game=>game.staff.filter(s=>!s.roomId&&venues.includes(location(game,s.id)?.type));
export function ok(result){
  assert.equal(typeof result,"object",String(result));
  assert.ok(result);
  return result;
}

// A fully connected foundation campus, one assigned barista and six
// idle colleagues. Their staggered availability overlaps in week three.
export function beforeVisits(){
  let g=model.newGame("Riviera","sintesi",2);
  g.guideHidden=true;
  g.tech.push("benessere","socialita","pause","turni");
  g.stats.batches=2;
  for(const [type,c,r,items] of [
    ["lounge",1,3,["divano","angolo-lettura"]],
    ["arcade",4,3,["cabinato","tavolo-gioco"]],
    ["canteen",0,5,["tavolo-mensa","bancone-mensa"]],
    ["cafe",4,5,["espresso","banco-rapido"]],
    ["pilot",4,0,["reattore","tabellone-turni"]]
  ]){
    g=ok(model.placeRoom(g,type,c,r));
    for(const [i,item] of items.entries())g=ok(model.installGear(g,office(g,type).id,i,item));
  }
  const op=g.staff.find(s=>s.role==="operator"),research=g.staff.find(s=>s.role==="scientist");
  const qa=g.candidates.find(s=>s.role==="qa"),sales=g.candidates.find(s=>s.role==="commercial");
  g.staff=[{...op,id:"b13-bar",name:"Vera"}];
  g=model.tick(ok(model.assign(g,"b13-bar",office(g,"cafe").id)));
  for(const [person,name,trait,energy] of [
    [op,"Leo","calmo",35],[research,"Emma","curioso",65],[sales,"Nina","negoziatore",72],
    [qa,"Elia","preciso",85],[op,"Duccio","svelto",68],[qa,"Elena","chiaro",63],
  ]){
    g.staff.push({...person,id:"b13-"+name.toLowerCase(),name,trait,energy,morale:74,leave:0,roomId:null});
  }
  g=ok(model.normalize(JSON.parse(JSON.stringify(g))));
  assert.ok(g.staff.length<=model.headroom(g));
  assert.deepEqual(model.powerReport(g).off,[]);
  return g;
}

export function campus(){
  return model.tick(beforeVisits());
}
