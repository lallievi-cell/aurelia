import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createRoomEnvelope, SHELL_SIDES, WALL_THICKNESS} from "../src/tycoon/art/roomEnvelope.ts";
import {logisticsActive, logisticsBorder} from "../src/tycoon/art/logistics.ts";
import {wallDecorCandidates} from "../src/tycoon/engine/decorPlan.ts";
import {benchConsole} from "../src/tycoon/art/benchConsole.ts";
import {EQUIPMENT_FOOTPRINTS} from "../src/tycoon/engine/equipmentFootprints.generated.ts";
import {logisticsCampus, checkLogisticsLayout} from "./b2-campus.mjs";

const ids=["gabbia","registro","baia","gdp"];
const bodies=["quarantine-cage","quarantine-registry","baia-portal","gdp-dock"];

test("B2 · three connected rooms at capacity, all station turns, layout reset and level 3",()=>{
  checkLogisticsLayout(logisticsCampus());
});

test("B2 · arrivals and weekly sales light up only the matching department",()=>{
  const game={week:4,rooms:[],products:[]};
  const read=()=>["quarantine","shipping"].map(type=>logisticsActive(game,type));
  assert.deepEqual(read(),[false,false]);
  const receipt={week:3,units:8,issue:null};
  game.rooms.push({type:"warehouse",receipt});
  game.products.push({lastSold:0});
  assert.deepEqual(read(),[false,false]);
  receipt.week=4;
  assert.deepEqual(read(),[true,false]);
  receipt.issue="Annullato";
  game.products[0].lastSold=4;
  assert.deepEqual(read(),[false,true]);
  receipt.issue=null;
  assert.deepEqual(read(),[true,true]);
  game.week++;
  assert.deepEqual(read(),[false,true]);
});

test("B2 · front and back share one visible state after batching, moving parts stop on faults",()=>{
  for(const [index,id] of ids.entries()){
    const {asset,stats}=batchEquipment(createProductionAsset(id));
    const find=name=>asset.root.getObjectByName(name);
    try{
      assert.ok(find(bodies[index]).geometry.getAttribute("color"));
      assert.ok(stats.drawParts<=24,id);
      for(const state of ["idle","working","offline"]){
        asset.pose(state,.28);
        for(const candidate of ["idle","working","offline"]){
          const signs=find(id+"-"+candidate);
          assert.equal(signs.visible,candidate===state);
          assert.equal(signs.children.length,2);
          assert.ok(signs.children[0].position.z>0&&signs.children[1].position.z<0);
        }
      }
      if(id==="registro"){
        const scan=find("registry-scan");
        const visible=()=>scan.children.filter(o=>o.visible);
        const travel=new Set();
        for(let i=0;i<60;i++){
          asset.pose("working",i/30);
          assert.equal(visible().length,1);
          travel.add(visible()[0].position.z);
        }
        assert.equal(travel.size,7);
        for(const state of ["idle","offline"]){asset.pose(state,1);assert.equal(visible().length,0)}
      }
      if(id==="baia"){
        const tray=find("baia-turntable");
        assert.ok(tray.getObjectByName("baia-parcel"));
        asset.pose("working",0);
        const start=tray.rotation.y;
        asset.pose("working",1.4);
        const stop=tray.rotation.y;
        assert.ok(Math.abs(stop-start-Math.PI/2)<1e-6);
        for(const [state,t] of [["working",1.6],["idle",3],["offline",4]]){
          asset.pose(state,t);
          assert.equal(tray.rotation.y,stop);
        }
      }
    }finally{asset.dispose()}
  }
});

test("B2 · no doorway or wall art collisions on rotated and upgraded shells",()=>{
  const ray=new THREE.Raycaster();
  for(const roomType of ["quarantine","shipping"])for(const level of [1,2,3])for(const side of SHELL_SIDES){
    const plan={roomType,level,width:level===1?4.8:7.2,depth:4.8,height:1.65+.32*(level-1),
      door:{side,offset:level===1?1.2:0},accent:"#15858A",windows:false,online:true,occupied:[]};
    const border=logisticsBorder(roomType,plan.width,plan.depth,side);
    const shell=createRoomEnvelope(plan);
    const materials=new Set();
    try{
      const positions=border.geometry.getAttribute("position");
      assert.ok(positions.count>0);
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),z=positions.getZ(i);
        const margin={N:z+plan.depth/2,E:plan.width/2-x,S:plan.depth/2-z,W:plan.width/2+x};
        assert.ok(Math.min(...Object.values(margin))>.27);
        assert.ok(margin[side]>.55,"clear entrance wall");
      }
      const mounts=wallDecorCandidates(plan,"stampa-stratificata");
      for(const s of SHELL_SIDES){
        const upper=shell.root.getObjectByName("envelope-"+s).getObjectByName("upper");
        assert.equal(upper.children.length,1,"details share the wall geometry");
        const inside=s==="N"||s==="E"?1:-1;
        const depth=(x,y)=>{
          ray.set(new THREE.Vector3(x,y,.3*inside),new THREE.Vector3(0,0,-inside));
          return ray.intersectObjects(upper.children,false)[0]?.point.z*inside;
        };
        if(s===side){
          assert.ok(Number.isNaN(depth(plan.door.offset,1)));
          continue;
        }
        const spots=mounts.filter(p=>p.side===s);
        assert.ok(spots.length>=2);
        for(const p of spots)for(const x of [-.39,0,.39])for(const y of [-.2,0,.2]){
          assert.ok(Math.abs(depth(p.x+x,p.y+y)-WALL_THICKNESS/2)<1e-5,"clear picture mount");
        }
        const length=s==="N"||s==="S"?plan.width:plan.depth;
        const pitch=length/Math.ceil(length/2.4);
        if(pitch>=2.19)assert.ok(depth(-length/2+pitch-.385,1)>WALL_THICKNESS/2+.03);
      }
      for(const i of [1,3,5,7]){
        shell.setViewAngle(i*Math.PI/4);
        let visible=0;
        shell.root.traverseVisible(o=>{if(o.isMesh)visible++});
        assert.equal(visible,6);
      }
    }finally{
      shell.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}});
      for(const m of materials)m.dispose();
      border.geometry.dispose();border.material.dispose();
    }
  }
});

test("B2 · the optional wall bench yields to a rotated base and never floats over a moved station",()=>{
  for(const [id,roomType] of [["gabbia","quarantine"],["baia","shipping"],["armadietti","gown"],["hvacb","sterile"]]){
    const width=roomType==="sterile"?9.6:4.8, depth=roomType==="sterile"?7.2:4.8;
    const plan={roomType,width,depth,door:{side:"S",offset:1.2}};
    const bench={width:1.4,depth:.38,x:-width*.22,z:-depth/2+.37};
    const size=EQUIPMENT_FOOTPRINTS[id][0];
    const x=width/2+bench.x;
    for(const turn of [0,1,2,3]){
      const pose={x,z:1.2,turn};
      const furniture=benchConsole(plan,bench,true,[{size,pose}]);
      assert.ok(furniture);
      try{
        const bounds=new THREE.Box3().setFromObject(furniture,true);
        const limit=pose.z-(turn%2?size.width:size.depth)/2-depth/2;
        assert.ok(bounds.max.z<limit,id+" turn "+turn);
        assert.ok(Math.abs(bounds.min.z-(-depth/2+.18))<1e-6);
        if(turn%2===0)assert.ok(Math.abs(bounds.max.z-(-depth/2+.56))<1e-6);
      }finally{
        furniture.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
      }
    }
    const moved={x,z:.19+size.depth/2,turn:0};
    assert.equal(benchConsole(plan,bench,true,[{size,pose:moved}]),null);
  }
});
