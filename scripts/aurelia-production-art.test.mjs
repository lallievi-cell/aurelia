import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { readFileSync } from "node:fs";
import { STARTER_ASSETS } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS,createProductionAsset,hasProductionAsset } from "../src/tycoon/art/productionAssets.ts";
for(const [id,meta] of Object.entries(PRODUCTION_ASSETS)){
 test(id+" — geometry, operating state and ownership at all levels",()=>{
  for(let level=1;level<=meta.maxLevel;level++){
   const a=createProductionAsset(id,level);
   try{
    a.root.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(a.root),size=b.getSize(new THREE.Vector3());
    assert.ok(size.x>=1.5&&size.x<=1.85,id+" width "+size.x);
    assert.ok(size.z>=1&&size.z<=1.55,id+" depth "+size.z);
    const minHeight=id==="sala"?.78:["scrivania","brevetti-desk","registro","transpallet","vestizione","biostat","pv"].includes(id)?1.1:1.3;
    assert.ok(size.y>=minHeight&&size.y<=2.15,id+" height "+size.y);
    assert.ok(Math.abs(b.min.y)<.06);
    assert.ok(b.min.x>=-.94&&b.max.x<=.94&&b.min.z>=-.8&&b.max.z<=.8);
    const gs=new Set(),ms=new Set();let meshes=0,tris=0;
    a.root.traverse(m=>{if(m.isMesh){gs.add(m.geometry);ms.add(m.material);meshes++;tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;}});
    assert.ok(meshes>=20&&meshes<=(id==="dossier"?130:95));assert.ok(tris<=85000);assert.ok(ms.size<=9&&gs.size<meshes);
    a.pose("working",1.25);assert.ok([...ms].some(m=>m.emissiveIntensity>=.5));
    const rotor=a.root.children.find(x=>x.isGroup),angle=rotor?.rotation.y;
    a.pose("idle",3);assert.equal(rotor?.rotation.y,angle);
    a.pose("offline",5);assert.ok([...ms].some(m=>m.color.getHexString()==="b34b43"));assert.ok(![...ms].some(m=>m.emissiveIntensity>=.5));
    let g=0,m=0;gs.forEach(x=>x.addEventListener("dispose",()=>g++));ms.forEach(x=>x.addEventListener("dispose",()=>m++));
    a.dispose();a.dispose();assert.equal(g,gs.size);assert.equal(m,ms.size);assert.equal(a.root.children.length,0);
   }finally{a.dispose();}
  }
 });
}
test("new GMP assets do not collide with starter IDs; levels clamp safely",()=>{
 assert.ok(!hasProductionAsset("reattore")&&!hasProductionAsset("toString")&&!hasProductionAsset("unknown"));
 for(const id of ["reattore-gmp","bioreattore","lcms","micro","saggi","scaffale","freezer","trasformatore","generatore","blister","monitor-1","monitor-2","dossier"]){
  const a=createProductionAsset(id,1),b=createProductionAsset(id,99),c=createProductionAsset(id,NaN);
  try{
   assert.ok(new THREE.Box3().setFromObject(b.root).max.y>new THREE.Box3().setFromObject(a.root).max.y);
   assert.equal(new THREE.Box3().setFromObject(c.root).max.y,new THREE.Box3().setFromObject(a.root).max.y);
   assert.notEqual(a.root.children[0].geometry,b.root.children[0].geometry);
  }finally{a.dispose();b.dispose();c.dispose();}
 }
});

test("warehouse rack preserves material-specific container silhouettes and finishes",()=>{
 const assets=["api","solvent","eccipient"].map(mat=>createProductionAsset("scaffale",3,mat));
 try{
  const signatures=assets.map(a=>{
   const rows=[];a.root.traverse(m=>{if(m.isMesh)rows.push(m.geometry.type+":"+m.material.color.getHexString());});
   return rows.sort().join(",");
  });
  assert.equal(new Set(signatures).size,3);
  assert.ok(signatures[1].includes("CylinderGeometry"));
  for(const a of assets){
   const b=new THREE.Box3().setFromObject(a.root);assert.ok(b.min.x>=-.94&&b.max.x<=.94&&b.min.z>=-.8&&b.max.z<=.8);
  }
 }finally{assets.forEach(a=>a.dispose());}
});

test("every authoritative catalog gear has one dedicated asset with matching room and upgrade levels",()=>{
 const source=readFileSync(new URL("../src/tycoon/model.ts",import.meta.url),"utf8");
 const catalog=[...source.matchAll(/\{ id: "([^"]+)", name: "([^"]+)", kind: "[^"]+", room: "([^"]+)".*?maxLevel: (\d+)/g)];
 assert.ok(catalog.length>=56,"catalog extraction must not be empty");
 assert.equal(new Set(catalog.map(x=>x[1])).size,catalog.length);
 for(const [,id,,room,levels] of catalog){
  assert.notEqual(Object.hasOwn(STARTER_ASSETS,id),Object.hasOwn(PRODUCTION_ASSETS,id),id+" must have exactly one dedicated model");
  const asset=STARTER_ASSETS[id]??PRODUCTION_ASSETS[id];
  assert.equal(asset.room,room,id);assert.equal(asset.maxLevel,Number(levels),id);
 }
});
