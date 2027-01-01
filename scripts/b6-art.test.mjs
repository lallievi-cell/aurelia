import test from "node:test";
import assert from "node:assert/strict";
import {Box3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {createStarterAsset,hasStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {TECHNOLOGY_PORTRAITS} from "../src/tycoon/art/technologyPortraits.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {campus} from "./b6-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const nav=load("src/tycoon/engine/navigation.ts");
const ok=result=>{
  assert.equal(typeof result,"object",String(result));
  return result;
};

test("B6 · both clinical units keep each work area accessible at all three levels and four orientations",()=>{
  let g=campus(),moves=0;
  for(const type of ["phase1","phase23"]){
    const id=g.rooms.find(r=>r.type===type).id;
    for(const level of [1,2,3]){
      if(level>1){
        g=ok(model.upgradeRoom(g,id));
        g=ok(model.upgradeGear(g,id,0));
      }
      const room=g.rooms.find(r=>r.id===id);
      assert.equal(room.slots[0].item.level,level);
      const door=nav.campusNavigation(g).doors.get(id);
      assert.ok(door);
      for(const [index,slot] of room.slots.entries()){
        if(!slot.item)continue;
        assert.ok(model.gearOn(g,id,index),slot.item.defId);
        const pose=placement.equipmentPose(room,index,door);
        for(let turn=0;turn<4;turn++){
          const moved=ok(model.moveEquipment(g,id,index,{...pose,turn}));
          assert.equal(placement.manualLayoutBlock(moved,id),null);
          assert.ok(placement.equipmentCirculationQuote(moved,id)?.clear);
          assert.deepEqual(ok(model.resetEquipmentLayout(moved,id)).rooms.find(r=>r.id===id).slots,room.slots);
          moves++;
        }
      }
    }
  }
  assert.equal(moves,108);
});

const models=[
  ["monitor-1","bedside-body","bedside-sweep"],
  ["letti","ward-chassis","ward-lift"],
  ["pharmacy","pharmacy-body","pharmacy-drawer"],
  ["monitor-2","hub-console","hub-scan"],
  ["biostat","atlas-desk","atlas-bar-0","atlas-bar-1","atlas-bar-2","atlas-bar-3"],
  ["pv","watch-desk","watch-bell"],
  ["unitdose","dose-body","dose-parcel"],
  ["imp","imp-body","imp-lift"],
  ["tmf","tmf-body","tmf-drawer"],
];
for(const [id,body,...mechanisms] of models)for(const [index,foot] of EQUIPMENT_FOOTPRINTS[id].entries()){
  test("B6 · "+id+" L"+(index+1)+" keeps painted surfaces, manual or automatic parts and two-sided status within the saved footprint",()=>{
    const {asset}=batchEquipment(createProductionAsset(id,index+1));
    const find=name=>asset.root.getObjectByName(name);
    try{
      assert.ok(find(body)?.geometry.getAttribute("color"));
      if(id==="monitor-1"||id==="monitor-2"){
        const extra=id==="monitor-1"?["bedside-handle","bedside-aerial"]:["hub-wings","hub-crown"];
        extra.forEach((name,i)=>assert.equal(!!find(name),index>i));
      }
      const manual=id==="pharmacy"||id==="tmf";
      const moving=mechanisms.map(name=>find(name));
      for(const [i,part] of moving.entries())assert.ok(part?.isGroup&&part.userData.slide,mechanisms[i]);
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const positions=moving.map(()=>new Set()),bounds=new Box3();
      const pose=()=>moving.map(part=>part.position.toArray().join(","));
      for(let f=0;f<=96;f++){
        asset.pose("working",f/24);
        asset.root.updateMatrixWorld(true);
        bounds.expandByObject(asset.root);
        pose().forEach((value,i)=>positions[i].add(value));
      }
      positions.forEach((seen,i)=>assert.ok(manual?seen.size===1:seen.size>8,mechanisms[i]));
      const extent=axis=>Math.max(-bounds.min[axis],bounds.max[axis]);
      const ceil=n=>Math.ceil(n*100)/100;
      assert.deepEqual({width:ceil(2*(extent("x")+.025)),depth:ceil(2*(extent("z")+.025)),
        height:ceil(bounds.max.y+.025),rotors:0},foot);
      for(const state of ["idle","offline","working"]){
        asset.pose("working",.47);
        const stop=pose();
        asset.pose(state,1.14);
        if(state==="working"&&!manual)assert.notDeepEqual(pose(),stop);
        else assert.deepEqual(pose(),stop);
        for(const candidate of ["idle","working","offline"]){
          const sign=find(id+"-"+candidate);
          assert.equal(sign.visible,candidate===state);
          assert.ok(sign.children[0].position.z>0&&sign.children[1].position.z<0);
        }
      }
    }finally{asset.dispose()}
  });
}

test("B6 · paired technology portraits reserve a separate platform for each object",()=>{
  for(const [tech,{props}] of Object.entries(TECHNOLOGY_PORTRAITS)){
    if(props.length===1)continue;
    const boxes=[];
    for(const p of props){
      const asset=hasStarterAsset(p.id)?createStarterAsset(p.id,p.level):createProductionAsset(p.id,p.level);
      try{
        asset.root.position.set(p.x??0,0,p.z??0);
        asset.root.scale.setScalar(p.scale??1);
        asset.root.rotation.y=p.rotation??0;
        const bounds=new Box3().setFromObject(asset.root);
        assert.ok(boxes.every(box=>!box.intersectsBox(bounds)),tech+" · "+p.id);
        boxes.push(bounds);
      }finally{asset.dispose()}
    }
  }
});
