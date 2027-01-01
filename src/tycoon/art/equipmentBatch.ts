import * as THREE from "three";
import type { StarterAsset } from "./starterAssets";

// An articulated part may still share a draw call with identical siblings.
// Keep the original local transform as the authoring handle after instancing.
const movable = new WeakMap<THREE.Object3D,{batch:THREE.InstancedMesh;index:number} | null>();
export function movablePart(part:THREE.Object3D){
 movable.set(part,null);
}
export function syncBatchPart(part:THREE.Object3D){
 const ref=movable.get(part);
 if(!ref)return;
 const {batch,index}=ref;
 part.updateMatrix();
 batch.setMatrixAt(index,part.matrix);
 batch.instanceMatrix.needsUpdate=true;
 batch.boundingBox=null;
 batch.boundingSphere=null;
}

export type EquipmentBatchStats={sourceParts:number;drawParts:number;instances:number;batches:number};
/** Local instancing: preserve original geometry, material, transforms and asset ownership.
 * Direct opaque meshes only. Nested motor pivots and transparent glazing stay untouched.
 */
export function batchEquipment(asset:StarterAsset):{asset:StarterAsset;stats:EquipmentBatchStats}{
 const root=asset.root,groups=new Map<string,THREE.Mesh[]>(),batches:THREE.InstancedMesh[]=[];
 let sourceParts=0;
 root.traverse(o=>{if(o instanceof THREE.Mesh)sourceParts++;});
 for(const node of root.children){
  if(!(node instanceof THREE.Mesh)||node instanceof THREE.InstancedMesh||Array.isArray(node.material)||node.material.transparent||!node.visible||node.userData.type)continue;
  const key=[node.geometry.uuid,node.material.uuid,node.castShadow,node.receiveShadow,node.renderOrder,node.layers.mask].join(":");
  const parts=groups.get(key)??[];parts.push(node);groups.set(key,parts);
 }
 let instances=0,drawParts=sourceParts;
 for(const parts of groups.values()){
  if(parts.length<2)continue;
  const first=parts[0]!;
  const mesh=new THREE.InstancedMesh(first.geometry,first.material,parts.length);
  mesh.name="aurelia-equipment-batch";
  mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
  mesh.renderOrder=first.renderOrder;mesh.layers.mask=first.layers.mask;
  parts.forEach((part,i)=>{
   part.updateMatrix();mesh.setMatrixAt(i,part.matrix);
   if(movable.has(part))movable.set(part,{batch:mesh,index:i});
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
  for(const part of parts)part.removeFromParent();
  root.add(mesh);batches.push(mesh);instances+=parts.length;drawParts-=parts.length-1;
 }
 const stats={sourceParts,drawParts,instances,batches:batches.length};
 let disposed=false;
 return {stats,asset:{root,pose:asset.pose,dispose(){
  if(disposed)return;disposed=true;
  for(const mesh of batches){mesh.removeFromParent();mesh.dispose();}
  asset.dispose();
 }}};
}
