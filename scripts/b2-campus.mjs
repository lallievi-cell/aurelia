import {load} from "./aurelia-test-loader.mjs";
import assert from "node:assert/strict";
const model = load("src/tycoon/model.ts");
const placement = load("src/tycoon/engine/equipmentPlacement.ts");
const nav = load("src/tycoon/engine/navigation.ts");
const ok = result => {assert.equal(typeof result, "object", typeof result === "string" ? result : "missing result");return result};

export function logisticsCampus(){
  let g = model.newGame("Riviera","sintesi",2);
  g.stats.batches=1;
  g.guideHidden=true;
  g.cash=1e7;
  g.tech.push("acquisti","analitica","packaging","lancio");
  g=ok(model.buyParcel(g,"logistica"));
  g=ok(model.placeCorridors(g,Array.from({length:16},(_,i)=>({c:i+5,r:2}))));
  for (const [type,col,items] of [
    ["warehouse",12,["scaffale","accettazione","transpallet"]],
    ["quarantine",15,["gabbia","registro"]],
    ["shipping",17,["baia","gdp"]],
  ]) {
    g=ok(model.placeRoom(g,type,col,0));
    const {id}=g.rooms.at(-1);
    for(const [index,gear] of items.entries()){
      g=ok(model.installGear(g,id,index,gear,gear==="scaffale"?"api":undefined));
      assert.ok(model.gearOn(g,id,index),gear+" disconnected");
    }
  }
  return g;
}

export function checkLogisticsLayout(g){
  for(const room of g.rooms.filter(r=>["quarantine","shipping"].includes(r.type))){
    assert.ok(model.roomOnline(g,room));
    const door=nav.campusNavigation(g).doors.get(room.id);
    assert.ok(door);
    for(let i=0;i<room.slots.length;i++){
      const pose=placement.equipmentPose(room,i,door);
      assert.ok(pose);
      for(let turn=0;turn<4;turn++){
        const moved=ok(model.moveEquipment(g,room.id,i,{...pose,turn}));
        assert.equal(placement.manualLayoutBlock(moved,room.id),null);
        const reset=ok(model.resetEquipmentLayout(moved,room.id));
        assert.deepEqual(reset.rooms.find(r=>r.id===room.id).slots,room.slots);
      }
    }
    const l3=ok(model.upgradeRoom(ok(model.upgradeRoom(g,room.id)),room.id));
    assert.equal(l3.rooms.find(r=>r.id===room.id).level,3);
    assert.ok(model.roomOnline(l3,room));
  }
}
