import assert from "node:assert/strict";
import test from "node:test";
import { accessCampus } from "./aurelia-access-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";
import { staffAttireAt } from "../src/tycoon/art/staffAttire.ts";

const model=load("src/tycoon/model.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {syncStaffPlayback,advanceStaffPlayback}=load("src/tycoon/engine/staffPlayback.ts");
const {staffRestRoundTrip,recordStaffRestTrip}=load("src/tycoon/engine/staffMotion.ts");
const ok=value=>{assert.equal(typeof value,"object",String(value));return value};
const row=(game,id)=>staffPresentation(game).find(s=>s.staffId===id);
const reload=game=>model.normalize(JSON.parse(JSON.stringify(game)));

// Sample the interpolated walk, including both crossings of the same doorway.
function outfits(before,after,id,speed=1,view=after){
  let route=syncStaffPlayback(syncStaffPlayback(undefined,row(before,id)),row(after,id));
  const seen=[],snapshot=JSON.stringify(view.staffMotion);
  for(let frame=0;frame<1000;frame++){
    const c=Math.floor(route.cell.c+.5),r=Math.floor(route.cell.r+.5);
    const outfit=staffAttireAt(view,id,{c,r},route.pending);
    const room=view.rooms.find(q=>q.id===view.tiles[r][c].roomId)?.type??"hall";
    const key=room+"/"+outfit;
    if(seen.at(-1)!==key)seen.push(key);
    if(!route.pending.length)break;
    route=advanceStaffPlayback(route,37,true,speed);
  }
  assert.equal(route.pending.length,0);
  assert.deepEqual(route.cell,after.staffMotion[id].cell);
  assert.equal(JSON.stringify(view.staffMotion),snapshot);
  return seen;
}

test("B3 · the suit appears once at admission, never in the queue or on approach",()=>{
  const {g,plant,first}=accessCampus();
  let from=ok(model.placeRoom(g,"sterile",4,13));
  const suite=from.rooms.at(-1).id;
  from=ok(model.assign(from,"zz",suite));
  from=ok(model.setControlledAccess(ok(model.setControlledAccess(from,suite,true)),plant,true));
  const week=model.tick(from),next=model.tick(reload(week));
  assert.equal(week.staffMotion.zz.access.phase,"queue");
  assert.equal(staffAttireAt(week,"zz"),"campus");
  for(const speed of [1,2,4]){
    const expected=["hq/campus","hall/campus","gown/gmp","hall/gmp","plant/gmp"];
    assert.deepEqual(outfits(from,week,first,speed),expected);
    // A command may replan motion while the original visual route still plays.
    assert.deepEqual(outfits(from,week,first,speed,reload(week)),expected);
    assert.deepEqual(outfits(from,week,"zz",speed),["hq/campus","hall/campus"]);
    assert.deepEqual(outfits(week,next,"zz",speed),["hall/campus","gown/gmp","hall/gmp","sterile/gmp"]);
  }
});

test("B3 · mid-corridor saves and portraits keep the suit only for the current clearance",()=>{
  const {g,plant,station,first}=accessCampus();
  let from=ok(model.assign(g,"zz",null));
  for(let c=4;c<=11;c++)from=ok(model.placeCorridor(from,c,14));
  from.staffMotion[first].cell={c:11,r:14};
  from=ok(model.setControlledAccess(from,plant,true));
  const week=model.tick(from),saved=reload(week);
  assert.equal(week.staffMotion[first].state,"walking");
  assert.deepEqual(outfits(from,week,first),["hall/campus","gown/gmp","hall/gmp"]);
  assert.equal(staffAttireAt(saved,first),"gmp");
  assert.deepEqual(outfits(saved,model.tick(saved),first),["hall/gmp","plant/gmp"]);
  assert.equal(staffAttireAt(ok(model.assign(saved,first,null)),first),"campus");
  assert.equal(staffAttireAt(ok(model.removeGear(saved,station,0)),first),"campus");
  assert.equal(staffAttireAt(ok(model.setControlledAccess(saved,plant,false)),first),"campus");
});

test("B3 · ordinary corridors and return trips keep the room-based wardrobe",()=>{
  const {g,plant,first}=accessCampus();
  assert.deepEqual(outfits(g,model.tick(g),first),["hq/campus","hall/campus","plant/gmp"]);
  const from=model.tick(ok(model.setControlledAccess(g,plant,true)));
  const back=model.tick(from),hq=back.rooms.find(r=>r.type==="hq");
  const trip=staffRestRoundTrip(back,first,hq.id);
  assert.ok(trip&&recordStaffRestTrip(back,first,trip));
  assert.deepEqual(outfits(from,back,first),["plant/gmp","hall/campus","hq/campus","hall/campus","plant/gmp"]);
});
