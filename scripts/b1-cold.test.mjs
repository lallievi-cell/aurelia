import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { load } from "./aurelia-test-loader.mjs";
import { createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { batchEquipment } from "../src/tycoon/art/equipmentBatch.ts";

const model=load("src/tycoon/model.ts");
const {coldStorageStatus}=load("src/tycoon/art/coldStorage.ts");
function ok(next){assert.equal(typeof next,"object",String(next));return next;}
function buildCold(game){
 for(let r=0;r<game.tiles.length;r++)for(let c=0;c<game.tiles[r].length;c++){
  const n=model.placeRoom(game,"cold",c,r);
  if(typeof n==="object")return n;
 }
 assert.fail("Missing site");
}
function fixture(){
 const g=model.newGame("Riviera","sintesi",2);
 g.stats.batches=1;g.cash=1e7;g.tech.push("freddo");g.vials=0;
 return buildCold(ok(model.buyParcel(g,"logistica")));
}
test("B1 · local cabinet levels, pooled stock, bonus and loss protection stay distinct",()=>{
 let g=fixture();
 const id=g.rooms.at(-1).id;
 const read=()=>coldStorageStatus(g,g.rooms.find(room=>room.id===id));
 assert.deepEqual(read(),{stock:0,capacity:0,localCapacity:0,alarm:"missing",freezer:"missing",segments:0});
 g=ok(model.installGear(g,id,0,"freezer"));
 for(const [stock,segments] of [[0,0],[1,1],[9,3],[17,5],[18,6],[24,6]]){
  g.vials=stock;
  assert.equal(read().segments,segments);
 }
 // The current catalogue permits one cell, with one active cabinet.
 assert.equal(model.roomDef("cold").max,1);
 g=ok(model.installGear(g,id,1,"allarme"));
 g=ok(model.upgradeGear(g,id,0));
 g.mastered=["freddo"];
 assert.deepEqual(read(),{stock:24,capacity:41,localCapacity:36,alarm:"online",freezer:"online",segments:3});
 g.rooms.at(-1).halt=1;
 assert.ok(model.hasGear(g,"allarme"));
 assert.deepEqual(read(),{stock:24,capacity:0,localCapacity:0,alarm:"offline",freezer:"offline",segments:0});
});
test("B1 · the stock gauge stays inside every catalogue envelope, including after batching",()=>{
 for(const level of [1,2,3]){
  const preview=createProductionAsset("freezer",level);
  const bounds=new THREE.Box3().setFromObject(preview.root);
  assert.equal(preview.root.userData.coldStorage,undefined);
  preview.dispose();
  for(const alarm of ["missing","offline","online"]){
   const state={alarm,stock:9,capacity:18,localCapacity:18,segments:3,freezer:"online"};
   const raw=createProductionAsset("freezer",level,undefined,undefined,state);
   const inserts=raw.root.children.filter(o=>o.material?.color.getHexString()==="65f7ff");
   assert.equal(inserts.length,alarm==="online"?5:3);
   const {asset}=batchEquipment(raw);
   try{
    assert.deepEqual(asset.root.userData.coldStorage,state);
    const box=new THREE.Box3().setFromObject(asset.root);
    assert.ok(bounds.min.distanceTo(box.min)<1e-5 && bounds.max.distanceTo(box.max)<1e-5);
   }finally{asset.dispose();}
  }
 }
});
test("B1 · each working fan turns around its own centre and stops on a power cut",()=>{
 const {asset}=batchEquipment(createProductionAsset("freezer",3));
 try{
  const fans=asset.root.children.filter(o=>o.name==="cold-fan");
  assert.deepEqual(fans.map(o=>o.position.x),[-.368,.368]);
  asset.pose("working",.6);
  const angles=fans.map(o=>o.rotation.y);
  assert.ok(angles.every(x=>x>0));
  asset.pose("offline",1);
  asset.pose("idle",2);
  assert.deepEqual(fans.map(o=>o.rotation.y),angles);
 }finally{asset.dispose();}
});
