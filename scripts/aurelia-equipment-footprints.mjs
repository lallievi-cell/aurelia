import assert from "node:assert/strict";
import * as THREE from "three";
import { mkdirSync,writeFileSync,readFileSync } from "node:fs";
import { STARTER_ASSETS,createStarterAsset } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS,createProductionAsset } from "../src/tycoon/art/productionAssets.ts";
import { EQUIPMENT_WORLD_SCALE,rotatedFloorBounds,contains,ROOM_TILE_SIZE,ROOM_WALL_THICKNESS } from "../src/tycoon/engine/interiorGeometry.ts";

// This is an offline asset measurement, not WebGL and not a gameplay action.
// Retain a symmetric conservative envelope about the actual floor pivot.
// Bound the whole circle for Y rotors and both endpoints for linear sliders.
// Sampled poses alone could miss a fast part crossing a floor boundary.
const catalog={...STARTER_ASSETS,...PRODUCTION_ASSETS};
const measured={};
const margin=.025,ceil=n=>Math.ceil(n*100)/100;
function measure(asset){
 const root=asset.root;
 root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
 asset.pose("idle",0);
 root.updateMatrixWorld(true);
 const original=new THREE.Box3().setFromObject(root);
 const transforms=new Map();
 root.traverse(o=>transforms.set(o,{position:o.position.clone(),quaternion:o.quaternion.clone(),scale:o.scale.clone(),rotation:o.rotation.clone()}));
 asset.pose("working",.47);
 root.updateMatrixWorld(true);
 const swept=original.clone().union(new THREE.Box3().setFromObject(root));
 let rotors=0;
 const tracks=[];

 root.traverse(o=>{
  const before=transforms.get(o);
  assert.ok(o.scale.distanceTo(before.scale)<1e-8,"unsupported scaling animation");
  if(o.userData.slide){
   assert.ok(o.isGroup&&o.parent===root,"slider must be a direct child of the asset");
   const origin=new THREE.Vector3().fromArray(o.userData.slide.origin);
   const delta=new THREE.Vector3().fromArray(o.userData.slide.delta);
   assert.ok(delta.lengthSq()>0&&Number.isFinite(delta.lengthSq()));
   const travel=new THREE.Line3(origin,origin.clone().add(delta));
   const onTrack=position=>travel.closestPointToPoint(position,true,new THREE.Vector3()).distanceTo(position)<1e-7;
   assert.ok(onTrack(before.position)&&onTrack(o.position));
   assert.ok(1-Math.abs(o.quaternion.dot(before.quaternion))<1e-8,"rotating slide");
   const box=new THREE.Box3().setFromObject(o);
   const at=o.getWorldPosition(new THREE.Vector3());
   for(const p of [travel.start,travel.end]){
    const shift=p.clone().applyMatrix4(root.matrixWorld).sub(at);
    swept.union(box.clone().translate(shift));
   }
   tracks.push({node:o,onTrack});
   return;
  }
  assert.ok(o.position.distanceTo(before.position)<1e-8,"unsupported translating animation");
  if(1-Math.abs(o.quaternion.dot(before.quaternion))<1e-8)return;
  assert.ok(o.isGroup&&Math.abs(o.rotation.x-before.rotation.x)<1e-8&&Math.abs(o.rotation.z-before.rotation.z)<1e-8,"unsupported non-Y rotor");
  const pivot=o.getWorldPosition(new THREE.Vector3()),box=new THREE.Box3().setFromObject(o);
  let radius=0;
  for(const x of [box.min.x,box.max.x])for(const z of [box.min.z,box.max.z])radius=Math.max(radius,Math.hypot(x-pivot.x,z-pivot.z));
  swept.expandByPoint(new THREE.Vector3(pivot.x-radius,box.min.y,pivot.z-radius));
  swept.expandByPoint(new THREE.Vector3(pivot.x+radius,box.max.y,pivot.z+radius));rotors++;
 });
 const width=ceil(2*(Math.max(Math.abs(swept.min.x),Math.abs(swept.max.x))+margin));
 const depth=ceil(2*(Math.max(Math.abs(swept.min.z),Math.abs(swept.max.z))+margin));
 const height=ceil(swept.max.y+margin);
 const bounds=rotatedFloorBounds({width,depth},{x:0,z:0,turn:0});
 assert.ok(bounds);
 for(let n=0;n<24;n++){
  asset.pose("working",n*.23);root.updateMatrixWorld(true);
  for(const {node,onTrack} of tracks)assert.ok(onTrack(node.position),"travel outside the declared stroke");
  const a=new THREE.Box3().setFromObject(root);
  assert.ok(a.max.y<=height+1e-7,"animated part exceeds height");
  assert.ok(contains(bounds,{minX:a.min.x,maxX:a.max.x,minZ:a.min.z,maxZ:a.max.z}),"swept footprint underestimates animated model");
 }
 return {width,depth,height,rotors};
}
let variants=0;
for(const id of Object.keys(catalog).sort()){
 const levels=[];
 for(let level=1;level<=catalog[id].maxLevel;level++){
  const measurements=[];
  for(const mat of id==="scaffale"?["api","solvent","eccipient"]:[undefined]){
   const asset=Object.hasOwn(STARTER_ASSETS,id)?createStarterAsset(id,level):createProductionAsset(id,level,mat);
   try{measurements.push(measure(asset));variants++}finally{asset.dispose()}
  }
  levels.push({width:Math.max(...measurements.map(x=>x.width)),depth:Math.max(...measurements.map(x=>x.depth)),height:Math.max(...measurements.map(x=>x.height)),rotors:Math.max(...measurements.map(x=>x.rotors))});
 }
 measured[id]=levels;
}
const source=readFileSync(new URL("../src/tycoon/model.ts",import.meta.url),"utf8");
const gears=[...source.matchAll(/\{ id: "([^"]+)", name: "[^"]+", kind: "[^"]+", room: "[^"]+".*?maxLevel: (\d+)/g)];
assert.equal(gears.length,Object.keys(measured).length,"geometry catalog must cover every gear and no extra IDs");
for(const [,id,levels] of gears)assert.equal(measured[id]?.length,Number(levels),id);
const report={schema:1,scale:EQUIPMENT_WORLD_SCALE,margin,types:Object.keys(measured).length,variants,oversize:Object.entries(measured).flatMap(([id,levels])=>levels.flatMap((f,i)=>Math.max(f.width,f.depth)>ROOM_TILE_SIZE-2*ROOM_WALL_THICKNESS?[{id,level:i+1,...f}]:[])),footprints:measured};
mkdirSync("test-results/aurelia-model-gallery",{recursive:true});
writeFileSync("test-results/aurelia-model-gallery/equipment-footprints.json",JSON.stringify(report,null,2));
console.log("AURELIA_EQUIPMENT_FOOTPRINTS",JSON.stringify(report));

const manifest="// Generated from authored 3D models by scripts/aurelia-equipment-footprints.mjs. Do not edit by hand.\nexport const EQUIPMENT_FOOTPRINTS = "+JSON.stringify(measured,null,2)+" as const;\n";
const manifestUrl=new URL("../src/tycoon/engine/equipmentFootprints.generated.ts",import.meta.url);
if(process.argv.includes("--write"))writeFileSync(manifestUrl,manifest);
else assert.equal(readFileSync(manifestUrl,"utf8"),manifest,"Equipment dimensions drifted: regenerate with --write and review the diff");
