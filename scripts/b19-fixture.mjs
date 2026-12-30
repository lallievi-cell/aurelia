import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {life,office,staffPresentation} from "./b13-life-fixture.mjs";
import {ok,visitors} from "./b13-free-fixture.mjs";

const model=load("src/tycoon/model.ts");
function week(g){
  const next=model.resolveDecision(model.tick(g),"leave_dock_free");
  assert.ok(!next.pendingDecision);
  return next;
}

function furnish(g,cafe,barista){
  for(const [i,id] of ["espresso","banco-rapido"].entries())g=ok(model.installGear(g,cafe,i,id));
  g=ok(model.assign(g,barista,cafe));
  g=ok(model.moveEquipment(g,cafe,1,{x:3.4,z:1.2,turn:0}));
  return ok(model.moveEquipment(g,cafe,0,{x:1.6,z:1.2,turn:0}));
}

// Continue B13 after the delivery. As in B10, supply a tired employee
// to the scheduler. No manual visits, station reservations or paths.
export function coffee(){
  const {delivered}=life();
  const pilot=office(delivered,"pilot").id;
  let g=ok(model.removeGear(delivered,pilot,1));
  g.guideHidden=true;
  const tech=["formazione","benessere","pause"];
  g.science=tech.reduce((sum,id)=>sum+model.techDef(id).sci,0);
  for(const id of tech)g=ok(model.buyTech(g,id));
  g=ok(model.placeRoom(g,"cafe",0,5,{w:3,h:3}));
  const cafe=office(g,"cafe").id;
  const barista=g.staff.filter(s=>s.role==="operator")[1].id;
  const worker=g.staff.find(s=>s.role==="qa").id;
  g=furnish(g,cafe,barista);
  const tired=base=>{
    const copy=structuredClone(base);
    copy.staff.find(s=>s.id===worker).energy=30;
    return copy;
  };
  const ready=week(g);
  const before=tired(ready),serving=week(before),next=week(serving);
  const open=week(ready),free=week(open),linger=week(free);
  const busy=tired(linger),crowd=week(busy),pair=week(linger);
  for(const game of [serving,crowd]){
    assert.deepEqual(model.powerReport(game).off,[]);
    const rows=staffPresentation(game).filter(r=>r.loungeVisit?.quick);
    assert.deepEqual(rows.map(r=>r.staffId),[worker]);
    assert.equal(rows[0].loungeVisit.roomId,cafe);
    assert.equal(office(game,"cafe").coffeeWeek,game.week);
  }
  assert.deepEqual([serving,free,linger,crowd,pair].map(s=>visitors(s).length),[0,1,1,2,2]);
  const closed=ok(model.removeGear(serving,cafe,1));
  const unassigned=ok(model.assign(serving,barista,null));
  const off=ok(model.installGear(serving,pilot,1,"cappa"));
  const freeClosed=ok(model.assign(free,barista,null));
  assert.equal(model.gearOn(off,cafe,0),false);
  for(const game of [closed,unassigned,off,freeClosed]){
    assert.ok(model.serviceBlock(game,office(game,"cafe")));
    assert.ok(!staffPresentation(game).some(r=>r.loungeVisit?.quick));
  }

  // Two real counters are needed for two simultaneous quick bookings.
  // Convert the former warehouse and release power for the second brewer.
  const second=ready.candidates.find(c=>c.role==="operator").id;
  const warehouse=office(ready,"warehouse").id,qc=office(ready,"qc").id;
  let branch=ok(model.hire(ready,second));
  for(const i of [2,1,0])branch=ok(model.removeGear(branch,warehouse,i));
  branch=ok(model.removeRoom(branch,warehouse));
  branch=ok(model.placeRoom(branch,"cafe",0,3,{w:3,h:2}));
  branch=furnish(branch,branch.rooms.at(-1).id,second);
  branch=ok(model.removeGear(branch,qc,1));
  branch=ok(model.installGear(branch,qc,1,"bilancia"));
  const parallel=tired(week(branch));
  parallel.staff.find(s=>s.roomId===pilot).energy=20;
  const dual=week(parallel);
  assert.deepEqual(model.powerReport(dual).off,[]);
  const visits=staffPresentation(dual).filter(r=>r.loungeVisit?.quick);
  assert.equal(new Set(visits.map(r=>r.loungeVisit.roomId)).size,2);
  return {ready,before,serving,next,open,free,linger,busy,crowd,pair,closed,unassigned,off,freeClosed,parallel,dual};
}
