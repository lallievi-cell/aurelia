import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {office,ok} from "./b13-free-fixture.mjs";

const model=load("src/tycoon/model.ts");

// A fresh foundation with two doors facing one another at the far end of
// the starter corridor. Only game commands determine routes, money and staff.
export function traffic(){
  let g=model.newGame("Riviera Quattro","sintesi",2);
  g.guideHidden=true;
  g=ok(model.placeRoom(g,"pilot",4,4,{w:4,h:2}));
  g=ok(model.placeRoom(g,"qc",1,4));
  const pilot=office(g,"pilot").id,qc=office(g,"qc").id;
  g=ok(model.hire(g,"p4"));
  g=ok(model.hire(g,"p5"));
  g=ok(model.installGear(g,pilot,0,"reattore"));
  g=ok(model.installGear(g,qc,0,"bilancia"));
  const base=g;
  function orders(game,changes){
    for(const [id,dest] of changes){
      game=ok(model.assign(game,id,dest));
      assert.equal(game.staff.find(s=>s.id===id).roomId,dest);
    }
    return game;
  }

  const pairOrder=orders(base,[["p3",pilot],["p4",qc]]);
  const pair=model.tick(pairOrder);
  const crowdOrder=orders(pairOrder,[["p5",pilot]]);
  const crowd=model.tick(crowdOrder);
  const exchangeOrder=orders(pair,[["p3",null],["p5",pilot]]);
  const exchange=model.tick(exchangeOrder);
  const mergeOrder=orders(exchangeOrder,[["p4",null]]);
  const merge=model.tick(mergeOrder);
  const backOrder=orders(crowd,[["p3",null],["p4",null],["p5",null]]);
  const back=model.tick(backOrder);

  const route=(game,id)=>game.staffMotion[id].traversed;
  assert.equal(route(exchange,"p3").length,6);
  assert.deepEqual(route(exchange,"p3"),route(exchange,"p5").toReversed());
  assert.deepEqual(route(crowd,"p3"),route(crowd,"p5"));
  assert.deepEqual(route(crowd,"p3").slice(0,-1),route(crowd,"p4").slice(0,-1));
  assert.deepEqual(route(merge,"p3").slice(1),route(merge,"p4").slice(1));
  return {base,pair,exchange,merge,crowd,back,pairOrder,exchangeOrder,mergeOrder,crowdOrder,backOrder,...crossroads()};
}

export const passages=[
  ["pair","exchange"],["base","crowd"],["pair","merge"],["crowd","back"],["junction","crossing"],
];

// Reach a four-way crossing in a second campaign. The starter contract
// unlocks research. The staffed lab earns the points to open a café.
function crossroads(){
  let g=model.newGame("Passaggio","sintesi",2);
  g.guideHidden=true;
  g=ok(model.placeCorridor(g,4,4));
  g=ok(model.placeRoom(g,"pilot",5,4));
  g=ok(model.placeRoom(g,"qc",3,6));
  g=ok(model.placeRoom(g,"warehouse",4,0));
  const pilot=office(g,"pilot").id,qc=office(g,"qc").id;
  g=ok(model.installGear(g,office(g,"warehouse").id,0,"scaffale","api"));
  g=ok(model.hire(g,"p4"));
  g=ok(model.hire(g,"p5"));
  g=ok(model.installGear(g,pilot,0,"reattore"));
  g=ok(model.installGear(g,qc,0,"bilancia"));
  g=ok(model.assign(g,"p3",pilot));
  g=ok(model.assign(g,"p4",qc));
  g=model.tick(g);
  g=ok(model.acceptOffer(g,g.offers.find(o=>o.intro).id));
  g=model.tick(model.tick(g));
  assert.equal(g.stats.batches,1);
  g=ok(model.buyTech(g,"scoperta"));
  g=ok(model.placeRoom(g,"discovery",5,2));
  g=ok(model.installGear(g,office(g,"discovery").id,0,"banco"));
  g=ok(model.assign(g,"p2",office(g,"discovery").id));
  const research=["formazione","benessere","pause"];
  const needed=research.reduce((sum,id)=>sum+model.techDef(id).sci,0);
  for(let n=0;n<22&&g.science<needed;n++)g=model.tick(g);
  for(const id of research)g=ok(model.buyTech(g,id));
  g=ok(model.placeRoom(g,"cafe",1,4));
  const cafe=office(g,"cafe").id;
  g=ok(model.installGear(g,cafe,0,"espresso"));
  g=ok(model.installGear(g,cafe,1,"banco-rapido"));
  g=ok(model.assign(g,"p5",cafe));
  const junction=model.tick(g);
  assert.equal(model.serviceBlock(junction,office(junction,"cafe")),null);
  g=ok(model.assign(junction,"p5",null));
  g=ok(model.assign(g,"p3",cafe));
  g=ok(model.assign(g,"p5",pilot));
  const crossingOrder=ok(model.assign(g,"p4",null));
  const crossing=model.tick(crossingOrder);
  const {p3,p4,p5}=crossing.staffMotion;
  assert.deepEqual(p3.traversed,p5.traversed.toReversed());
  assert.deepEqual(p3.traversed[2],{c:3,r:4});
  assert.deepEqual(p4.traversed[2],p3.traversed[2]);
  return {junction,crossingOrder,crossing};
}
