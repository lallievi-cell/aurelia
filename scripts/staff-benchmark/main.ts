import * as THREE from "three";
import {createStaffRig,poseStaffRig,poseSeatedStaff,applyStaffExpression} from "../../src/tycoon/art/staffRig.ts";
import {StaffBatch} from "../../src/tycoon/art/staffBatch.ts";
import {staffPersonality} from "../../src/tycoon/art/staffPersonality.ts";
import type {StaffDetail} from "../../src/tycoon/art/staffDetail.ts";
import type {Role,Trait} from "../../src/tycoon/model.ts";
const host=document.querySelector<HTMLElement>("#view")!,status=document.querySelector<HTMLElement>("#status")!;
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
renderer.setSize(host.clientWidth,host.clientHeight,false);
renderer.setClearColor(0xd5e6df);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
host.append(renderer.domElement);
const scene=new THREE.Scene(),sources=new THREE.Group(),output=new THREE.Group();scene.add(sources,output);
scene.add(new THREE.HemisphereLight(0xfffaf1,0x91a8a0,2));
const sun=new THREE.DirectionalLight(0xfff2da,3);sun.position.set(6,12,8);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0xe6e1d3}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.01;scene.add(floor);
const camera=new THREE.OrthographicCamera(-12,12,9,-9,.1,100);
const batch=new StaffBatch(output);
const roles:Role[]=["operator","scientist","qa","clinical","regulatory","commercial"];
const traits:Trait[]=["preciso","svelto","curioso","calmo","chiaro","negoziatore"];
let rigs:ReturnType<typeof createStaffRig>[]=[];
function clear(){
 batch.setRigs([]);
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
 sources.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);if(!Array.isArray(o.material))materials.add(o.material);}});
 sources.clear();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());rigs=[];
}
function populate(count:number){
 if(rigs.length===count)return;
 clear();const cols=Math.ceil(Math.sqrt(count*1.6)),rows=Math.ceil(count/cols);
 for(let i=0;i<count;i++){
  const rig=createStaffRig(roles[i%6]!,"benchmark-"+i,(["campus","lab","gmp"] as const)[Math.floor(i/6)%3]);
  rig.root.position.set((i%cols-(cols-1)/2)*1.3,0,(Math.floor(i/cols)-(rows-1)/2)*1.3);
  sources.add(rig.root);rigs.push(rig);
 }
 batch.setRigs(rigs);
 const span=Math.max(9,rows*1.6,cols*1.6/(host.clientWidth/host.clientHeight));
 camera.top=span/2;camera.bottom=-span/2;camera.left=-span*host.clientWidth/host.clientHeight/2;camera.right=-camera.left;
 camera.position.set(0,20,20);camera.lookAt(0,.35,0);camera.updateProjectionMatrix();
}
const quantile=(a:number[],q:number)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(q*a.length))]!;
const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
async function run(count:number,detail:StaffDetail){
 populate(count);batch.setDetail(detail);status.textContent=count+" persone · "+detail;
 const submit:number[]=[],complete:number[]=[],interval:number[]=[];
 let last=0;
 for(let f=0;f<16;f++){
  const now=await frame(),start=performance.now(),time=f/60;
  for(let i=0;i<rigs.length;i++){
   const rig=rigs[i]!,mode=i%4,profile=staffPersonality(traits[i%6]);
   if(mode===3)poseSeatedStaff(rig,"divano",.32*.82,1,time);
   else poseStaffRig(rig,mode===0?"walking":mode===1?"working":"idle",time,time*6+i,{gesture:"rest",strength:0,work:mode===1?"reactor":null});
   applyStaffExpression(rig,mode===1?"focused":mode===3?"relaxed":"neutral",time,profile);
  }
  batch.update(true);renderer.render(scene,camera);
  const submitted=performance.now();renderer.getContext().finish();const done=performance.now();
  if(f>=4){submit.push(submitted-start);complete.push(done-start);interval.push(now-last);}
  last=now;
 }
 const stats=batch.stats(),info=renderer.info.render;
 const matricesFinite=output.children.every(o=>o instanceof THREE.InstancedMesh&&o.instanceMatrix.array.subarray(0,o.count*16).every(Number.isFinite));
 return {count,detail,...stats,calls:info.calls,renderTriangles:info.triangles,geometries:renderer.info.memory.geometries,matricesFinite,submitP50:quantile(submit,.5),completeP50:quantile(complete,.5),completeP90:quantile(complete,.9),frameP50:quantile(interval,.5),frameP90:quantile(interval,.9),samples:complete.length,dpr:renderer.getPixelRatio()};
}
(window as unknown as {runStaffBenchmark:typeof run}).runStaffBenchmark=run;
document.body.dataset.ready="true";
window.addEventListener("pagehide",()=>{clear();batch.dispose();floor.geometry.dispose();floor.material.dispose();renderer.dispose();});
