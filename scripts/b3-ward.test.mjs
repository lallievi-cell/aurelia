import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createRoomEnvelope, SHELL_SIDES, WALL_THICKNESS} from "../src/tycoon/art/roomEnvelope.ts";
import {wardBorder,wardEntry,wardWorking} from "../src/tycoon/art/ward.ts";
import {wallDecorCandidates} from "../src/tycoon/engine/decorPlan.ts";
import {EQUIPMENT_WORLD_SCALE} from "../src/tycoon/engine/interiorGeometry.ts";
import {wardCampus,checkWardLayout} from "./b3-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");

test("B3 · all 28 loaded positions turn, reset and keep the path through the level 3 rooms",()=>{
  const {g,suite,station}=wardCampus();
  assert.equal(checkWardLayout(g,station),8);
  assert.equal(checkWardLayout(g,suite),20);
});

test("B3 · the real access route opens the gate once per crossing and does not replay on reload",()=>{
  const {g,suite,station}=wardCampus();
  const gown=g.rooms.find(r=>r.id===station),destination=g.rooms.find(r=>r.id===suite);
  const next=model.tick(g);
  assert.equal(wardEntry(g,gown),false);
  assert.equal(wardEntry(next,gown),true);
  assert.equal(wardEntry(next,destination),true);
  for(const id of ["armadietti","badge","vestizione"]){
    assert.equal(wardWorking(id,null,true),true);
    assert.equal(wardWorking(id,null,false),false);
    assert.equal(wardWorking(id,{kind:"blocked",machineIds:[]},true),false);
  }
  for(const quiet of [model.normalize(JSON.parse(JSON.stringify(next))),model.tick(next)]){
    assert.equal(wardEntry(quiet,gown),false);
    assert.equal(wardEntry(quiet,destination),false);
  }
  const preparing={kind:"making",machineIds:["bioreattore"]};
  const active={kind:"making",machineIds:["isolatore"]};
  for(const [stage,ids] of [[preparing,["bioreattore","hvacb"]],[active,["isolatore","hvacb","fill-sterile"]]]){
    assert.deepEqual(["bioreattore","isolatore","hvacb","fill-sterile","vestizione"].filter(id=>wardWorking(id,stage,false)),ids);
  }
});

const models=[
 ["armadietti","gown-cabinet","gown-shutter",1.41,.99,1.28],
 ["badge","gown-reader","gown-gate",1.41,.99,1.19],
 ["isolatore","isolatore-cabinet","isolatore-cursor",1.45,.97,1.46],
 ["fill-sterile","fill-sterile-press","fill-sterile-carousel",1.45,.97,1.43],
 ["hvacb","hvacb-tower","hvacb-impeller",1.41,.99,1.49],
 ["vestizione","vestizione-bench","vestizione-kit",1.41,.99,1.03]
];
test("B3 · all six machines move inside their original footprint and stop on loss of power",()=>{
  for(const [id,body,mechanism,w,d,h] of models){
    const {asset}=batchEquipment(createProductionAsset(id));
    const find=name=>asset.root.getObjectByName(name);
    try{
      assert.ok(find(body).geometry.getAttribute("color"));
      const moving=find(mechanism);
      assert.ok(moving?.isGroup,mechanism);
      asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      const positions=new Set();
      for(let f=0;f<=80;f++){
        asset.pose("working",f/24);
        asset.root.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(asset.root);
        assert.ok(box.min.x>=-w/2&&box.max.x<=w/2&&box.min.z>=-d/2&&box.max.z<=d/2&&box.max.y<=h,id);
        positions.add(moving.matrix.elements.join(","));
      }
      assert.ok(positions.size>8,mechanism);
      for(const state of ["idle","working","offline"]){
        asset.pose(state,.9);
        for(const candidate of ["idle","working","offline"]){
          const sign=find(id+"-"+candidate);
          assert.equal(sign.visible,candidate===state);
          assert.equal(sign.children.length,2);
          assert.ok(sign.children[0].position.z>0&&sign.children[1].position.z<0);
        }
        if(state==="working")continue;
        moving.updateMatrix();
        const rest=moving.matrix.clone();
        asset.pose(state,2.1);
        moving.updateMatrix();
        assert.ok(rest.equals(moving.matrix));
      }
    }finally{asset.dispose()}
  }
});

test("B3 · every door stays open and the tunic, glass and floor trim clear the artwork",()=>{
  const ray=new THREE.Raycaster();
  for(const roomType of ["gown","sterile"])for(const level of [1,2,3])for(const side of SHELL_SIDES){
    const small=roomType==="gown";
    const plan={roomType,level,width:small?4.8:9.6,depth:small?4.8:7.2,height:1.65+.32*(level-1),
      door:{side,offset:level===1?1.2:0},accent:"#15858A",windows:true,online:true,occupied:[]};
    const border=wardBorder(roomType,plan.width,plan.depth,side);
    const shell=createRoomEnvelope(plan);
    const materials=new Set();
    try{
      assert.equal(shell.glazing.length>0,!small);
      const positions=border.geometry.getAttribute("position");
      assert.ok(positions.count>0);
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),z=positions.getZ(i);
        const margin={N:z+plan.depth/2,E:plan.width/2-x,S:plan.depth/2-z,W:plan.width/2+x};
        assert.ok(Math.min(...Object.values(margin))>.27);
        assert.ok(margin[side]>.65,"clear entrance wall");
      }
      const mounts=wallDecorCandidates(plan,small?"stampa-stratificata":"orologio-dischi");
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
          const seam=!small&&x===0?.016:0;
          assert.ok(Math.abs(depth(p.x+x,p.y+y)-WALL_THICKNESS/2-seam)<1e-5,roomType+" wall mount "+p.x+" at "+x+"/"+y);
        }
        const length=s==="N"||s==="S"?plan.width:plan.depth;
        const pitch=length/Math.ceil(length/2.4);
        if(small)assert.ok(depth(-length/2+pitch-.38,1)>WALL_THICKNESS/2+.03);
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

test("B3 · one access cycle from a cleared crossing with no repeat while the room stays active",()=>{
  for(const [id,partName,peak] of [
    ["armadietti","gown-shutter",.79],["badge","gown-gate",1.82],["vestizione","vestizione-kit",1.05]
  ]){
    const {asset}=batchEquipment(createProductionAsset(id));
    const part=asset.root.getObjectByName(partName);
    const start=part.position.clone();
    const end=start.clone().add(new THREE.Vector3().fromArray(part.userData.slide.delta));
    try{
      for(const [state,t] of [["idle",538.26],["offline",554.31]]){
        asset.pose(state,t);
        assert.ok(part.position.equals(start));
        asset.pose("working",t);
        assert.ok(part.position.equals(start));
        for(let i=0;i<6;i++)asset.pose("working",t+peak);
        assert.ok(part.position.distanceTo(end)<1e-6,id+" at full travel when paused");
        for(let i=0;i<=250;i++){
          asset.pose("working",t+3+i/24);
          assert.ok(part.position.equals(start),id+" must not repeat");
        }
      }
      asset.pose("idle",600);
      asset.pose("working",601);
      asset.pose("working",601+peak);
      assert.ok(part.position.distanceTo(end)<1e-6);
      asset.pose("offline",601+peak);
      assert.ok(part.position.equals(start),id+" cancelled during access");
    }finally{asset.dispose();}
  }
});
