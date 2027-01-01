import test from "node:test";
import assert from "node:assert/strict";
import {Box3} from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {TECHNOLOGY_PORTRAITS} from "../src/tycoon/art/technologyPortraits.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {campus} from "./b7-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const nav=load("src/tycoon/engine/navigation.ts");
const ok=result=>{
  assert.equal(typeof result,"object",String(result));
  return result;
};

test("B7 · both utility layouts keep the aisle clear at each level and rotation",()=>{
  let moves=0;
  // Three slots in a single substation. Swap the power source for the second layout.
  for(const first of ["generatore","trasformatore"]){
    for(const type of first==="generatore"?["power","water","workshop"]:["power"]){
      let g=campus(first);
      const id=g.rooms.find(r=>r.type===type).id;
      for(const level of [1,2,3]){
        if(level>1){
          g=ok(model.upgradeRoom(g,id));
          if(type==="power")g=ok(model.upgradeGear(g,id,0));
        }
        const room=g.rooms.find(r=>r.id===id);
        if(type==="power")assert.equal(room.slots[0].item.level,level);
        const door=nav.campusNavigation(g).doors.get(id);
        assert.ok(door);
        for(const [index,slot] of room.slots.entries()){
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
  }
  assert.equal(moves,132);
});
const models=[
  ["generatore","genset-body","genset-rotor"],
  ["trasformatore","coil-body","coil-pulse"],
  ["quadro-consumi","grid-body","grid-cursor"],
  ["accumulatore","reserve-body","reserve-level"],
  ["pw","pw-body","pw-wave","pw-bubbles"],
  ["wfi","wfi-body","wfi-wave","wfi-bubbles"],
  ["banco-riparazioni","bench-body","bench-jaw"],
  ["armadio-ricambi","spares-body","spares-drawer"],
  ["carrello-diagnostico","cart-body","cart-scanner"],
];
for(const [id,body,...mechanisms] of models)for(const [index,foot] of EQUIPMENT_FOOTPRINTS[id].entries()){
  test("B7 · "+id+" L"+(index+1)+" keeps painted surfaces, manual or automatic parts and two-sided status within the saved footprint",()=>{
    const {asset}=batchEquipment(createProductionAsset(id,index+1));
    const find=name=>asset.root.getObjectByName(name);
    try{
      assert.ok(find(body)?.geometry.getAttribute("color"));
      if(id==="generatore"||id==="trasformatore"){
        const extra=id==="generatore"?["genset-turbo","genset-stack"]:["coil-crown","coil-bridge"];
        extra.forEach((name,i)=>assert.equal(!!find(name),index>i));
      }
      const manual=id==="armadio-ricambi";
      const moving=mechanisms.map(name=>find(name));
      for(const [i,part] of moving.entries())assert.ok(part?.isGroup&&(part.userData.slide||id==="generatore"),mechanisms[i]);
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const positions=moving.map(()=>new Set()),bounds=new Box3();
      const pose=()=>moving.map(part=>[...part.position.toArray(),part.rotation.y].join(","));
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
        height:ceil(bounds.max.y+.025),rotors:id==="generatore"?1:0},foot);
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

test("B7 · the live bank reads actual charge and moves only with energy flow",()=>{
  for(const [ratio,flow] of [[0,1],[.5,1],[.5,-1],[.5,0],[1,0]]){
    const {asset}=batchEquipment(createProductionAsset("accumulatore",1,undefined,undefined,undefined,{ratio,flow}));
    try{
      const marker=asset.root.getObjectByName("reserve-level");
      asset.pose("idle",0);
      assert.ok(Math.abs(marker.position.y-(.686+ratio*.556))<.001);
      const rest=marker.position.y;
      asset.pose("working",1);
      assert.equal(Math.sign(marker.position.y-rest),flow);
      asset.pose("offline",2);
      assert.equal(marker.position.y,rest);
    }finally{asset.dispose()}
  }
});

test("B7 · workbench, spares and scanner reflect the real intervention and reset next week",()=>{
  const {roomActivity}=load("src/tycoon/engine/activity.ts");
  const {staffWorkMotion}=load("src/tycoon/art/staffWorkMotion.ts");
  for(const equipped of [true,false]){
    let g=campus();
    const shop=game=>game.rooms.find(r=>r.type==="workshop");
    const machines=()=>roomActivity(g,shop(g)).machineIds;
    if(!equipped)for(const slot of shop(g).slots.slice(1))slot.item=null;
    assert.deepEqual(machines(),[]);
    g.rooms.find(r=>r.type==="pilot").fault=3;
    g=model.tick(g);
    assert.deepEqual(machines(),equipped?["banco-riparazioni","armadio-ricambi","carrello-diagnostico"]:["banco-riparazioni"]);
    assert.equal(shop(g).serviceLog.cost,equipped?2000:4000);
    assert.equal(staffWorkMotion("working",machines()[0]),"bench");
    g=model.tick(g);
    assert.deepEqual(machines(),[]);
  }
});

test("B7 · matching technology portraits retain the actual campus equipment",()=>{
  for(const [tech,ids] of Object.entries({
    utilities:["generatore","trasformatore"],acque:["pw","wfi"],manutenzione:["banco-riparazioni","carrello-diagnostico"],
    riserva:["accumulatore"],monitoraggio:["quadro-consumi"]
  }))assert.deepEqual(TECHNOLOGY_PORTRAITS[tech].props.map(p=>p.id),ids);
});
