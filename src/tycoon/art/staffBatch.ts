import * as THREE from "three";
import type { StaffRig } from "./staffRig";
import type { StaffDetail } from "./staffDetail";
import { staffTailoredGeometry } from "./staffShape.ts";
import { staffHairShell,type SculptedHair } from "./staffHair.ts";
import {writeChangedInstance} from "./instanceUpdates.ts";
import {staffHeadGeometry} from "./staffHead.ts";

type Bucket={geometry:THREE.BufferGeometry;lod:Partial<Record<StaffDetail,THREE.BufferGeometry>>;material:THREE.MeshStandardMaterial|THREE.MeshBasicMaterial;mesh:THREE.InstancedMesh;capacity:number;parts:THREE.Mesh[]};
/** Renderer-local GPU ownership. Source rigs retain all joints and own their CPU resources.
 * Instanced render copies preserve their exact matrices, colors and shadow flags.
 */
export class StaffBatch {
 private buckets=new Map<string,Bucket>();
 private parent:THREE.Object3D;
 private dirty=true;
 private sourceParts=0;
 private sources:THREE.Group[]=[];
 private detail:StaffDetail="close";
 private matrixWrites=0;
 private matrixChecks=0;
 private uploadedBuckets=0;
 private readonly inverse=new THREE.Matrix4();
 private readonly matrix=new THREE.Matrix4();
 constructor(parent:THREE.Object3D){this.parent=parent;}
 private key(part:THREE.Mesh){
  const g=part.geometry as THREE.BufferGeometry&{parameters?:object};
  const m=part.material as THREE.MeshStandardMaterial|THREE.MeshBasicMaterial;
  return JSON.stringify([g.type,g.parameters,g.userData.staffShape??null,m.type,"roughness" in m?m.roughness:null,"metalness" in m?m.metalness:null,m.toneMapped,part.castShadow,part.receiveShadow]);
 }
 getDetail(){return this.detail;}
 private geometryFor(bucket:Bucket){
  if(this.detail==="close")return bucket.geometry;
  const cached=bucket.lod[this.detail];if(cached)return cached;
  const source=bucket.geometry,medium=this.detail==="medium";
  // All source primitives are unit-sized; retain bounding dimensions and matrices.
  let geometry:THREE.BufferGeometry;
  if(source.userData.staffShape==="sculpted-head")geometry=staffHeadGeometry(this.detail);
  else if(typeof source.userData.staffHair==="string")geometry=staffHairShell(this.detail,source.userData.staffHair as SculptedHair);
  else if(source.type==="SphereGeometry")geometry=new THREE.SphereGeometry(1,medium?10:6,medium?7:4);
  else if(source.type==="CylinderGeometry")geometry=new THREE.CylinderGeometry(1,1,1,medium?8:5);
  else if(source.type==="LatheGeometry")geometry=staffTailoredGeometry(this.detail);
  else return source;
  bucket.lod[this.detail]=geometry;
  return geometry;
 }
 setDetail(detail:StaffDetail){
  if(this.detail===detail)return false;
  this.detail=detail;
  for(const bucket of this.buckets.values())bucket.mesh.geometry=this.geometryFor(bucket);
  return true;
 }
 setRigs(rigs:readonly StaffRig[]){
  // When the GLB is live a new tick can still pass the same procedural rigs.
  // Only a changed roster or wardrobe requires regrouping the hidden meshes.
  if(!this.parent.visible&&this.sources.length===rigs.length&&this.sources.every((root,i)=>root===rigs[i]!.root)){
   this.dirty=true;return;
  }
  const grouped=new Map<string,THREE.Mesh[]>();
  this.sourceParts=0;this.sources=rigs.map(r=>r.root);
  for(const rig of rigs)rig.root.traverse(o=>{
   if(!(o instanceof THREE.Mesh)||Array.isArray(o.material))return;
   const key=this.key(o),parts=grouped.get(key)??[];parts.push(o);grouped.set(key,parts);
   o.userData.staffPickId=rig.root.userData.staffId;
   o.visible=false;this.sourceParts++;
  });
  for(const [key,bucket] of this.buckets)if(!grouped.has(key)){bucket.mesh.count=0;bucket.mesh.visible=false;bucket.parts=[];}
  for(const [key,parts] of grouped){
   let bucket=this.buckets.get(key);
   if(!bucket||bucket.capacity<parts.length){
    const first=parts[0]!,capacity=Math.max(16,2**Math.ceil(Math.log2(parts.length)));
    const geometry=bucket?.geometry??first.geometry.clone(),lod=bucket?.lod??{};
    const material=bucket?.material??(first.material as THREE.MeshStandardMaterial|THREE.MeshBasicMaterial).clone();
    material.color.set(0xffffff);
    if(bucket){bucket.mesh.removeFromParent();bucket.mesh.dispose();}
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.name="aurelia-staff-instance";mesh.frustumCulled=false;
    mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.parent.add(mesh);
    bucket={geometry,lod,material,mesh,capacity,parts};mesh.geometry=this.geometryFor(bucket);this.buckets.set(key,bucket);
   }
   bucket.parts=parts;bucket.mesh.count=parts.length;bucket.mesh.visible=true;
   for(let i=0;i<parts.length;i++)bucket.mesh.setColorAt(i,(parts[i]!.material as THREE.MeshStandardMaterial|THREE.MeshBasicMaterial).color);
   if(bucket.mesh.instanceColor)bucket.mesh.instanceColor.needsUpdate=true;
  }
  this.dirty=true;
 }
 update(animated=false){
  this.matrixWrites=0;this.matrixChecks=0;this.uploadedBuckets=0;
  if(!this.parent.visible){this.dirty=true;return;}
  if(!animated&&!this.dirty)return;
  // Source transforms stay authoritative, including the hidden mesh's joint chain.
  for(const source of this.sources)source.updateWorldMatrix(true,true);
  this.parent.updateWorldMatrix(true,false);
  const inverse=this.inverse.copy(this.parent.matrixWorld).invert(),matrix=this.matrix;
  for(const bucket of this.buckets.values()){
   if(!bucket.parts.length)continue;
   let changed=false;
   for(let i=0;i<bucket.parts.length;i++){
    matrix.multiplyMatrices(inverse,bucket.parts[i]!.matrixWorld);this.matrixChecks++;
    if(writeChangedInstance(bucket.mesh,i,matrix)){changed=true;this.matrixWrites++;}
   }
   if(changed){bucket.mesh.instanceMatrix.needsUpdate=true;this.uploadedBuckets++;}
  }
  this.dirty=false;
 }
 /** Resolve actual rendered instance hits back to the authoritative employee ID. */
 pick(raycaster:THREE.Raycaster,maxDistance=Infinity){
  // Once the skin is active, fallback instances are stale and must not intercept taps.
  if(!this.parent.visible)return null;
  const active=[...this.buckets.values()].filter(b=>b.mesh.count>0);
  for(const b of active)b.mesh.computeBoundingSphere();
  const hits=raycaster.intersectObjects(active.map(b=>b.mesh),false);
  for(const hit of hits){
   if(hit.distance>maxDistance+.015)break;
   const bucket=active.find(b=>b.mesh===hit.object),part=hit.instanceId===undefined?undefined:bucket?.parts[hit.instanceId];
   if(typeof part?.userData.staffPickId==="string")return part.userData.staffPickId as string;
  }
  return null;
 }
 invalidate(){this.dirty=true;}
 stats(){let triangles=0,fullTriangles=0;for(const b of this.buckets.values()){triangles+=(b.mesh.geometry.index?.count??b.mesh.geometry.attributes.position.count)/3*b.mesh.count;fullTriangles+=(b.geometry.index?.count??b.geometry.attributes.position.count)/3*b.mesh.count;}return {detail:this.detail,triangles,fullTriangles,matrixChecks:this.matrixChecks,matrixWrites:this.matrixWrites,uploadedBuckets:this.uploadedBuckets,parts:this.sourceParts,batches:[...this.buckets.values()].filter(b=>b.mesh.count>0).length,allocated:[...this.buckets.values()].reduce((s,b)=>s+b.capacity,0)};}
 dispose(){
  for(const bucket of this.buckets.values()){bucket.mesh.removeFromParent();bucket.mesh.dispose();bucket.geometry.dispose();for(const geometry of Object.values(bucket.lod))geometry.dispose();bucket.material.dispose();}
  this.buckets.clear();this.sources=[];this.sourceParts=0;this.dirty=true;
 }
}
