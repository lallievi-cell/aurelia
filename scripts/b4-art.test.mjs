import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createRoomEnvelope, SHELL_SIDES, WALL_THICKNESS} from "../src/tycoon/art/roomEnvelope.ts";
import {finishingBorder} from "../src/tycoon/art/finishingBorder.ts";
import {wallDecorCandidates} from "../src/tycoon/engine/decorPlan.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {campus} from "./b4-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const nav=load("src/tycoon/engine/navigation.ts");
const ok=result=>{
  assert.equal(typeof result,"object",String(result));
  return result;
};

test("B4 · both rooms keep every station accessible through rotation, reset and upgrades",()=>{
  const initial=campus();
  for(const type of ["pack","stability"]){
    let g=initial;
    const {id}=g.rooms.find(r=>r.type===type);
    for(const level of [1,2,3]){
      if(level>1){
        g=ok(model.upgradeRoom(g,id));
        if(type==="pack")g=ok(model.upgradeGear(g,id,0));
      }
      const room=g.rooms.find(r=>r.id===id);
      assert.equal(room.level,level);
      assert.ok(model.roomOnline(g,room));
      assert.ok(placement.equipmentCirculationQuote(g,id)?.clear);
      const door=nav.campusNavigation(g).doors.get(id);
      assert.ok(door);
      assert.deepEqual(room.slots.flatMap(s=>s.item?[s.item.defId]:[]),
        type==="pack"?["blister","astuccio","serial"]:["climatica","archivio-stab"]);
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
  ["blister","blister-body","blister-press"],
  ["astuccio","astuccio-body","astuccio-cartons"],
  ["serial","serial-body","serial-scanner"],
  ["climatica","climate-chamber","climate-lift"],
  ["archivio-stab","stability-catalogue","archive-drawer"]
];
for(const [id,body,mechanism] of models)for(let level=1;level<=(id==="blister"?3:1);level++){
  test("B4 · "+id+" L"+level+" respects its bounds, manual parts and power states",()=>{
    const {asset}=batchEquipment(createProductionAsset(id,level));
    const find=name=>asset.root.getObjectByName(name);
    try{
      assert.ok(find(body)?.geometry.getAttribute("color"));
      const manual=id==="archivio-stab";
      const moving=find(mechanism);
      assert.ok(moving?.isGroup&&moving.userData.slide,mechanism);
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const positions=new Set(),bounds=new THREE.Box3();
      for(let f=0;f<=96;f++){
        asset.pose("working",f/24);
        asset.root.updateMatrixWorld(true);
        bounds.expandByObject(asset.root);
        positions.add(moving.position.toArray().join(","));
      }
      assert.ok(manual?positions.size===1:positions.size>8,mechanism);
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
        const stop=moving.position.clone();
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
            assert.deepEqual(moving.position,stop);
          }else if(manual)assert.deepEqual(moving.position,stop);
          else assert.ok(moving.position.distanceTo(stop)>.001);
        }
      }
      const start=moving.position.clone();
      for(const t of [NaN,Infinity,-Infinity]){
        asset.pose("working",.47);
        asset.pose("working",t);
        assert.deepEqual(moving.position,start);
      }
    }finally{asset.dispose()}
  });
}

test("B4 · doors, wall mounts, glazing and floor inlays stay clear at every level and angle",()=>{
  const ray=new THREE.Raycaster();
  for(const roomType of ["pack","stability"])for(const level of [1,2,3])for(const side of SHELL_SIDES){
    const packing=roomType==="pack";
    const plan={roomType,level,width:packing?7.2:4.8,depth:4.8,height:1.65+.32*(level-1),
      door:{side,offset:level===1?1.2:0},accent:"#15858A",windows:true,online:true,occupied:[]};
    const border=finishingBorder(roomType,plan.width,plan.depth,side);
    const shell=createRoomEnvelope(plan);
    const materials=new Set();
    try{
      assert.equal(shell.glazing.length>0,!packing);
      const positions=border.geometry.getAttribute("position");
      assert.ok(positions.count>0);
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),z=positions.getZ(i);
        const margin={N:z+plan.depth/2,E:plan.width/2-x,S:plan.depth/2-z,W:plan.width/2+x};
        assert.ok(Math.min(...Object.values(margin))>.27);
        assert.ok(margin[side]>.65,"clear entrance wall");
      }
      const mounts=wallDecorCandidates(plan,packing?"stampa-stratificata":"orologio-dischi");
      assert.ok(mounts.length>0);
      for(const s of SHELL_SIDES){
        const upper=shell.root.getObjectByName("envelope-"+s).getObjectByName("upper");
        const inside=s==="N"||s==="E"?1:-1;
        const depth=(x,y)=>{
          ray.set(new THREE.Vector3(x,y,.3*inside),new THREE.Vector3(0,0,-inside));
          return ray.intersectObjects(upper.children.filter(m=>!m.isInstancedMesh),false)[0]?.point.z*inside;
        };
        if(s===side){
          for(const dx of [-.61,0,.61])assert.ok(Number.isNaN(depth(plan.door.offset+dx,1)));
          continue;
        }
        const spots=mounts.filter(p=>p.side===s);
        for(const p of spots)for(const x of [-p.width/2,0,p.width/2])for(const y of [-p.height/2,0,p.height/2]){
          // Shared window piers have a 16 mm vertical cover at their centre.
          const seam=!packing&&x===0?.016:0;
          assert.ok(Math.abs(depth(p.x+x,p.y+y)-WALL_THICKNESS/2-seam)<1e-5,roomType+" wall mount "+p.x+" at "+x+"/"+y);
        }
        const length=s==="N"||s==="S"?plan.width:plan.depth;
        const pitch=length/Math.ceil(length/2.4);
        if(packing)assert.ok(depth(-length/2+pitch-.395,1)>WALL_THICKNESS/2+.03);
      }
      for(const i of [1,3,5,7]){
        shell.setViewAngle(i*Math.PI/4);
        assert.equal(SHELL_SIDES.filter(s=>shell.root.getObjectByName("envelope-"+s).getObjectByName("upper").visible).length,2);
      }
    }finally{
      shell.root.traverse(o=>{if(o.isMesh){if(o.isInstancedMesh)o.dispose();o.geometry.dispose();materials.add(o.material)}});
      for(const m of materials)m.dispose();
      border.geometry.dispose();border.material.dispose();
    }
  }
});
