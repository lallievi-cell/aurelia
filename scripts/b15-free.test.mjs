import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {beforeVisits,location,office,ok,visitors} from "./b13-free-fixture.mjs";

const model=load("src/tycoon/model.ts");
const {campusNavigation,doorRoute}=load("src/tycoon/engine/navigation.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const base=beforeVisits();
const person=(g,id)=>g.staff.find(s=>s.id===id);
const at=(g,id)=>location(g,id).type;
const reload=g=>ok(model.normalize(JSON.parse(JSON.stringify(g))));
function team(...ids){
  let g=structuredClone(base);
  for(const s of g.staff){
    if(s.id!=="b13-bar"&&!ids.includes(s.id))g=ok(model.dismiss(g,s.id));
  }
  return g;
}

test("B15 · a free colleague attracts a visitor with low morale, fatigue takes priority and a real assignment interrupts",()=>{
  const game=team("b13-duccio","b13-emma");
  const duccio=person(game,"b13-duccio");
  duccio.energy=100;
  const normal=model.tick(game);
  assert.equal(at(normal,duccio.id),"cafe");
  duccio.morale=35;
  const together=model.tick(game);
  assert.equal(at(together,"b13-emma"),"arcade");
  assert.equal(at(together,duccio.id),"arcade");
  for(const s of visitors(together)){
    assert.equal(together.productionReport.staffLoungeVisits[s.id],undefined);
    assert.equal(together.productionReport.staffRestTime[s.id]??0,0);
    assert.equal(staffPresentation(together).find(row=>row.staffId===s.id).stationIndex,null);
  }
  const sent=ok(model.assign(together,duccio.id,office(together,"pilot").id));
  assert.equal(sent.staffMotion[duccio.id].state,"walking");
  assert.deepEqual(sent.staffMotion[duccio.id].cell,together.staffMotion[duccio.id].cell);
  assert.equal(at(model.tick(reload(sent)),duccio.id),"pilot");
  duccio.energy=40;
  assert.equal(at(model.tick(game),duccio.id),"lounge");
});

test("B15 · an ongoing visit counts as company, a departed colleague and the barista do not",()=>{
  const game=team("b13-emma","b13-nina");
  person(game,"b13-nina").morale=35;
  const assigned=model.tick(ok(model.assign(game,"b13-nina","hq")));
  assert.equal(at(assigned,"b13-emma"),"arcade");
  const free=ok(model.assign(assigned,"b13-nina",null));
  assert.equal(at(free,"b13-nina"),"hq");
  const joined=model.tick(reload(free));
  assert.equal(at(joined,"b13-nina"),"arcade");
  assert.equal(joined.staffMotion["b13-emma"].traversed.length,1);
  const quiet=structuredClone(free);
  person(quiet,"b13-emma").energy=40;
  const respected=model.tick(quiet);
  assert.equal(at(respected,"b13-emma"),"arcade");
  assert.equal(at(respected,"b13-nina"),"canteen");
  const alone=model.tick(ok(model.dismiss(free,"b13-emma")));
  assert.equal(at(alone,"b13-nina"),"canteen");
  assert.equal(model.serviceBlock(alone,office(alone,"cafe")),null);
});

test("B15 · visits rotate across comparable rooms while tired staff take the shortest trip",()=>{
  let g=model.newGame("Scala","sintesi",2);
  g.stats.batches=2;
  for(const s of g.staff)if(s.role!=="operator")g=ok(model.dismiss(g,s.id));
  for(const [c,r] of [[1,3],[4,5]]){
    g=ok(model.placeRoom(g,"lounge",c,r));
    g=ok(model.installGear(g,g.rooms.at(-1).id,0,"divano"));
  }
  const distances=g.rooms.filter(r=>r.type==="lounge").map(r=>doorRoute(campusNavigation(g),"hq",r.id).length+1);
  assert.deepEqual(distances,[4,6]);
  function journeys(energy){
    let game=structuredClone(g);
    const arrivals=[];
    for(let i=0;i<18;i++){
      const s=game.staff[0];
      s.energy=energy;
      game=model.tick(game);
      const n=game.staffMotion[s.id].traversed.length-1;
      if(n&&at(game,s.id)==="lounge")arrivals.push(n);
    }
    return arrivals;
  }
  const healthy=journeys(100);
  assert.equal(healthy.length,3);
  assert.notEqual(healthy[0],healthy[1]);
  assert.equal(healthy[0],healthy[2]);
  assert.deepEqual(journeys(20),[4,4,4]);
});

test("B15 · a full group changes partners without displacing guests or depending on save and roster order",()=>{
  const places=g=>Object.fromEntries(visitors(g).map(s=>[s.id,at(g,s.id)]));
  let live=structuredClone(base),saved=reload(base);
  const partners=[];
  for(let turn=0;turn<21;turn++){
    live=model.tick(live);
    saved.staff.reverse();
    saved.rooms.reverse();
    saved=model.tick(reload(saved));
    assert.deepEqual(places(saved),places(live));
    if(turn%6)continue;
    assert.equal(visitors(live).length,6);
    const pair=visitors(live).filter(s=>at(live,s.id)==="arcade");
    assert.equal(pair.length,2);
    assert.ok(pair.some(s=>s.id==="b13-emma"));
    partners.push(pair.find(s=>s.id!=="b13-emma").id);
  }
  assert.ok(new Set(partners).size>1);
});
