import * as THREE from "three";
import type { StaffRig } from "./staffRig";

type Bucket={geometry:THREE.BufferGeometry;material:THREE.MeshStandardMaterial|THREE.MeshBasicMaterial;mesh:THREE.InstancedMesh;capacity:number;parts:THREE.Mesh[]};
/** Renderer-local GPU ownership. Source rigs retain all joints and own their CPU resources.
 * Instanced render copies preserve their exact matrices, colors and shadow flags.
 */
export class StaffBatch {
 private buckets=new Map<string,Bucket>();
 private parent:THREE.Object3D;
 private dirty=true;
 private sourceParts=0;
 private sources:THREE.Group[]=[];
 constructor(parent:THREE.Object3D){this.parent=parent;}
 private key(part:THREE.Mesh){
  const g=part.geometry as THREE.BufferGeometry&{parameters?:object};
  const m=part.material as THREE.MeshStandardMaterial|THREE.MeshBasicMaterial;
  return JSON.stringify([g.type,g.parameters,m.type,"roughness" in m?m.roughness:null,"metalness" in m?m.metalness:null,m.toneMapped,part.castShadow,part.receiveShadow]);
 }
 setRigs(rigs:readonly StaffRig[]){
  const grouped=new Map<string,THREE.Mesh[]>();
  this.sourceParts=0;this.sources=rigs.map(r=>r.root);
  for(const rig of rigs)rig.root.traverse(o=>{
   if(!(o instanceof THREE.Mesh)||Array.isArray(o.material))return;
   const key=this.key(o),parts=grouped.get(key)??[];parts.push(o);grouped.set(key,parts);
   o.visible=false;this.sourceParts++;
  });
  for(const [key,bucket] of this.buckets)if(!grouped.has(key)){bucket.mesh.count=0;bucket.mesh.visible=false;bucket.parts=[];}
  for(const [key,parts] of grouped){
   let bucket=this.buckets.get(key);
   if(!bucket||bucket.capacity<parts.length){
    const first=parts[0]!,capacity=Math.max(16,2**Math.ceil(Math.log2(parts.length)));
    const geometry=bucket?.geometry??first.geometry.clone();
    const material=bucket?.material??(first.material as THREE.MeshStandardMaterial|THREE.MeshBasicMaterial).clone();
    material.color.set(0xffffff);
    if(bucket){bucket.mesh.removeFromParent();bucket.mesh.dispose();}
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.name="aurelia-staff-instance";mesh.frustumCulled=false;
    mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.parent.add(mesh);
    bucket={geometry,material,mesh,capacity,parts};this.buckets.set(key,bucket);
   }
   bucket.parts=parts;bucket.mesh.count=parts.length;bucket.mesh.visible=true;
   for(let i=0;i<parts.length;i++)bucket.mesh.setColorAt(i,(parts[i]!.material as THREE.MeshStandardMaterial|THREE.MeshBasicMaterial).color);
   if(bucket.mesh.instanceColor)bucket.mesh.instanceColor.needsUpdate=true;
  }
  this.dirty=true;
 }
 update(animated=false){
  if(!animated&&!this.dirty)return;
  // Source transforms stay authoritative, including the hidden mesh's joint chain.
  for(const source of this.sources)source.updateWorldMatrix(true,true);
  this.parent.updateWorldMatrix(true,false);
  const inverse=new THREE.Matrix4().copy(this.parent.matrixWorld).invert(),matrix=new THREE.Matrix4();
  for(const bucket of this.buckets.values()){
   if(!bucket.parts.length)continue;
   for(let i=0;i<bucket.parts.length;i++){
    matrix.multiplyMatrices(inverse,bucket.parts[i]!.matrixWorld);bucket.mesh.setMatrixAt(i,matrix);
   }
   bucket.mesh.instanceMatrix.needsUpdate=true;
  }
  this.dirty=false;
 }
 invalidate(){this.dirty=true;}
 stats(){return {parts:this.sourceParts,batches:[...this.buckets.values()].filter(b=>b.mesh.count>0).length,allocated:[...this.buckets.values()].reduce((s,b)=>s+b.capacity,0)};}
 dispose(){
  for(const bucket of this.buckets.values()){bucket.mesh.removeFromParent();bucket.mesh.dispose();bucket.geometry.dispose();bucket.material.dispose();}
  this.buckets.clear();this.sources=[];this.sourceParts=0;this.dirty=true;
 }
}
