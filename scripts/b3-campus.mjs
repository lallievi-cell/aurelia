import {accessCampus} from "./aurelia-access-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
import assert from "node:assert/strict";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const nav=load("src/tycoon/engine/navigation.ts");
const ok=x=>{assert.equal(typeof x,"object",String(x));return x};

export function wardCampus(){
  let {g,station,plant,first}=accessCampus();
  g.tech.push("utilities","acque");
  g=ok(model.placeRoom(g,"power",1,8));
  const utility=g.rooms.at(-1).id;
  g=ok(model.installGear(g,utility,0,"trasformatore"));
  g=ok(model.upgradeGear(g,utility,0));
  g=ok(model.installGear(g,utility,1,"generatore"));
  g=ok(model.upgradeGear(g,utility,0));
  g=ok(model.placeRoom(g,"water",1,11));
  const service=g.rooms.at(-1).id;
  g=ok(model.installGear(g,service,0,"pw"));
  g=ok(model.installGear(g,service,1,"wfi"));
  g=ok(model.placeRoom(g,"sterile",4,13));
  const suite=g.rooms.at(-1).id;
  g=ok(model.installGear(g,station,1,"badge"));
  for(const [index,id] of ["bioreattore","isolatore","fill-sterile","hvacb","vestizione"].entries()){
    g=ok(model.installGear(g,suite,index,id));
  }
  g=ok(model.assign(g,"zz",suite));
  g=ok(model.setControlledAccess(ok(model.setControlledAccess(g,suite,true)),plant,true));
  g.guideHidden=true;
  return {g,station,suite,plant,first};
}

export function checkWardLayout(g,id){
  const room=g.rooms.find(r=>r.id===id);
  const door=nav.campusNavigation(g).doors.get(id);
  assert.ok(door);
  assert.ok(model.roomOnline(g,room));
  let count=0;
  for(const [i,slot] of room.slots.entries()){
    if(!slot.item)continue;
    assert.ok(model.gearOn(g,id,i),slot.item.defId+" offline");
    const pose=placement.equipmentPose(room,i,door);
    for(let turn=0;turn<4;turn++){
      const moved=ok(model.moveEquipment(g,id,i,{...pose,turn}));
      assert.equal(placement.manualLayoutBlock(moved,id),null);
      assert.deepEqual(ok(model.resetEquipmentLayout(moved,id)).rooms.find(r=>r.id===id).slots,room.slots);
      count++;
    }
  }
  const upgraded=ok(model.upgradeRoom(ok(model.upgradeRoom(g,id)),id));
  const expanded=upgraded.rooms.find(r=>r.id===id);
  assert.equal(expanded.level,3);
  assert.ok(model.roomOnline(upgraded,expanded));
  assert.equal(placement.manualLayoutBlock(upgraded,id),null);
  return count;
}
