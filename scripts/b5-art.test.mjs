import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {campus} from "./b5-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const nav=load("src/tycoon/engine/navigation.ts");
const ok=result=>{
  assert.equal(typeof result,"object",String(result));
  return result;
};

test("B5 · the three rooms keep every station accessible through rotation, reset and upgrades",()=>{
  const initial=campus();
  for(const [type,expected] of [
    ["proto",["banco-prototipi","comparatore"]],
    ["devstudio",["banco-prove","simulatore-mercato","armadio-campioni"]],
    ["preclinical",["saggi","toss","freezer-campioni"]],
  ]){
    let g=initial;
    const {id}=g.rooms.find(r=>r.type===type);
    for(const level of [1,2,3]){
      if(level>1){
        g=ok(model.upgradeRoom(g,id));
        if(type==="preclinical")g=ok(model.upgradeGear(g,id,0));
      }
      const room=g.rooms.find(r=>r.id===id);
      assert.equal(room.level,level);
      assert.ok(model.roomOnline(g,room));
      assert.ok(placement.equipmentCirculationQuote(g,id)?.clear);
      const door=nav.campusNavigation(g).doors.get(id);
      assert.ok(door);
      assert.deepEqual(room.slots.flatMap(s=>s.item?[s.item.defId]:[]),expected);
      if(type==="preclinical")assert.equal(room.slots[0].item.level,level);
      for(const [index,slot] of room.slots.entries()){
        if(!slot.item)continue;
        assert.ok(model.gearOn(g,id,index),slot.item.defId);
        const pose=placement.equipmentPose(room,index,door);
        for(let turn=0;turn<4;turn++){
          const moved=ok(model.moveEquipment(g,id,index,{...pose,turn}));
          assert.equal(placement.manualLayoutBlock(moved,id),null);
          assert.ok(placement.equipmentCirculationQuote(moved,id)?.clear);
          assert.deepEqual(ok(model.resetEquipmentLayout(moved,id)).rooms.find(r=>r.id===id).slots,room.slots);
        }
      }
    }
  }
});

const models=[
  ["banco-prototipi","proto-body","proto-mint","proto-gold"],
  ["comparatore","comparator-body","price-pointer"],
  ["banco-prove","trial-body","trial-lens"],
  ["simulatore-mercato","market-body","market-cursor"],
  ["armadio-campioni","sample-showcase","sample-plinth"],
  ["saggi","assay-body","assay-focus"],
  ["toss","shield-body","shield-slider"],
  ["freezer-campioni","snow-body","snow-lid"],
];

for(const [id,body,...mechanisms] of models)for(let level=1;level<=EQUIPMENT_FOOTPRINTS[id].length;level++){
  test("B5 · "+id+" L"+level+" respects its bounds, manual parts and power states",()=>{
    const {asset}=batchEquipment(createProductionAsset(id,level));
    const find=name=>asset.root.getObjectByName(name);
    try{
      assert.ok(find(body)?.geometry.getAttribute("color"));
      if(id==="saggi"){
        assert.equal(!!find("assay-crown"),level>1);
        assert.equal(!!find("assay-optics"),level>2);
      }
      const manual=id==="freezer-campioni";
      const moving=mechanisms.map(name=>find(name));
      for(const [i,part] of moving.entries())assert.ok(part?.isGroup&&part.userData.slide,mechanisms[i]);
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const positions=moving.map(()=>new Set()),bounds=new THREE.Box3();
      const pose=()=>moving.map(part=>part.position.clone());
      for(let f=0;f<=96;f++){
        asset.pose("working",f/24);
        asset.root.updateMatrixWorld(true);
        bounds.expandByObject(asset.root);
        moving.forEach((part,i)=>positions[i].add(part.position.toArray().join(",")));
        if(id==="banco-prototipi"){
          // The two options alternate on their pedestals.
          const lift=moving.map(part=>part.position.y-part.userData.slide.origin[1]);
          assert.ok(Math.abs(lift[0]+lift[1]-moving[0].userData.slide.delta[1])<1e-6);
        }
      }
      positions.forEach((seen,i)=>assert.ok(manual?seen.size===1:seen.size>8,mechanisms[i]));
      // The offline catalogue pads each physical edge by 25 mm and rounds up.
      const extent=axis=>Math.max(-bounds.min[axis],bounds.max[axis]);
      const ceil=n=>Math.ceil(n*100)/100;
      assert.deepEqual({
        width:ceil(2*(extent("x")+.025)),depth:ceil(2*(extent("z")+.025)),
        height:ceil(bounds.max.y+.025),rotors:0
      },EQUIPMENT_FOOTPRINTS[id][level-1]);
      const states=["idle","working","offline"];
      for(const state of ["idle","offline"]){
        asset.pose("working",.47);
        const stop=pose();
        for(const activity of [state,"working"]){
          asset.pose(activity,0);
          for(const candidate of states){
            const sign=find(id+"-"+candidate);
            assert.equal(sign.visible,candidate===activity);
            assert.equal(sign.children.length,2);
            assert.ok(sign.children[0].position.z>0&&sign.children[1].position.z<0);
          }
          if(activity===state){
            asset.pose(state,2.1);
            assert.deepEqual(pose(),stop);
          }else if(manual)assert.deepEqual(pose(),stop);
          else pose().forEach((position,i)=>assert.ok(position.distanceTo(stop[i])>.001,mechanisms[i]));
        }
      }
      const start=pose();
      for(const t of [NaN,Infinity,-Infinity]){
        asset.pose("working",.47);
        asset.pose("working",t);
        assert.deepEqual(pose(),start);
      }
    }finally{asset.dispose()}
  });
}
