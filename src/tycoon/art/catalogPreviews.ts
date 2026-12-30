import * as THREE from "three";
import { hasStarterAsset,createStarterAsset } from "./starterAssets";
import { hasProductionAsset,createProductionAsset } from "./productionAssets";
import { roomFinishLevel } from "./floorProgression";
import { createRoomPreviewAsset, frameRoomPreview, type PreviewOptions } from "./roomPreviewAsset";
import type { RoomDef,TechId,Stage,Modality,Role,MatKey } from "@/tycoon/model";
import { TECHNOLOGY_PORTRAITS,type PortraitSpec } from "./technologyPortraits";
import type { StarterAsset } from "./starterAssets";
import { RESEARCH_STATION_ART,programArt,type ProgramArt } from "./researchArt";
import { createProgramArt } from "./programArtAsset";
import { createStaffRig,poseStaffRig,STAFF_RIG_VERSION } from "./staffRig";
import { createStaffGlbPortraitAsset } from "./staffGlb";
import type { StaffAttire } from "./staffAttire";
import {staffIdentity} from "./staffIdentity";
type RoomPreviewSpec=RoomDef & {view:PreviewOptions};
type GearPreviewSpec={id:string;level:number;mat?:MatKey};
type StaffPortraitSpec={id:string;name:string;role:Role;attire:StaffAttire;badge?:string};
export const STAFF_PORTRAIT_VERSION=9;

export const PREVIEW_WIDTH=240,PREVIEW_HEIGHT=180;
const cache=new Map<string,string>();
const pending=new Map<string,Promise<string|undefined>>();
let queue:Promise<unknown>=Promise.resolve();
let unavailable=false;
let activeRenderer:THREE.WebGLRenderer|undefined;
function releaseRenderer(){const r=activeRenderer;activeRenderer=undefined;if(r){r.dispose();r.forceContextLoss();}}
const MAX_CACHE=64;
export const hasCatalogPreview=(id:string)=>hasStarterAsset(id)||hasProductionAsset(id);
export function catalogPreview(id:string,level=1,mat?:MatKey):Promise<string|undefined>{
 if(!hasCatalogPreview(id))return Promise.resolve(undefined);
 // Keep the 4:3 shop framing for installed gear, including upgrades and rack contents.
 const key="gear:"+id+":"+level+":"+(mat??"");
 return enqueue(key,undefined,undefined,undefined,undefined,{id,level,mat});
}
export function upgradePreview(id:string,level:number){
 if(!hasCatalogPreview(id))return Promise.resolve(undefined);
 return enqueue("upgrade:"+id+":"+level,undefined,{props:[{id,level}],accent:"#8bd7ff",motif:"Potenziamento"});
}
export function roomCatalogPreview(def:RoomDef,furnished=true,options:PreviewOptions={}):Promise<string|undefined>{
 const {door}=options,level=roomFinishLevel(def.type,options.level);
 const entrance=door===undefined?"default":door===null?"none":door.side+":"+door.offset;
 const key=[furnished?"room":"shell",def.type,def.w+"x"+def.h,level,entrance].join(":");
 return enqueue(key,{...def,view:{level,door}});
}
export function technologyPortrait(id:TechId):Promise<string|undefined>{return enqueue("tech-portrait:"+id,undefined,TECHNOLOGY_PORTRAITS[id]);}
export function researchStationPortrait(stage:Stage):Promise<string|undefined>{
 const spec=RESEARCH_STATION_ART[stage];return spec?enqueue("research-station:"+stage,undefined,spec):Promise.resolve(undefined);
}
export function researchProgramPortrait(code:string,modality:Modality):Promise<string|undefined>{
 const spec=programArt(code,modality);return enqueue("research-program:"+modality+":"+spec.variant,undefined,undefined,spec);
}
export type ContractStation="offers"|"queue"|"production"|"release";
export const CONTRACT_STATION_ART:Record<ContractStation,PortraitSpec>={
 offers:{props:[{id:"sala",scale:.85,x:-.30},{id:"registro",scale:.65,x:.72,z:.2}],accent:"#e5c290",motif:"Negoziazione e firma"},
 queue:{props:[{id:"transpallet",scale:.9,x:-.35},{id:"dossier",scale:.64,x:.65,z:-.15}],accent:"#9bc6ae",motif:"Logistica e pianificazione"},
 production:{props:[{id:"reattore",level:2,scale:.84,x:-.55},{id:"filtro",scale:.72,x:.6,z:.1}],accent:"#87c7ca",motif:"Produzione e filtrazione"},
 release:{props:[{id:"hplc",level:2,scale:.84,x:-.5},{id:"bilancia",scale:.7,x:.63,z:.1}],accent:"#b9aee2",motif:"Analisi e rilascio qualità"}
};
export function contractStationPortrait(station:ContractStation):Promise<string|undefined>{
 return enqueue("contract-station:"+station,undefined,CONTRACT_STATION_ART[station]);
}
export function staffPortrait(id:string,role:Role,attire:StaffAttire,name="",badge=""):Promise<string|undefined>{
 return enqueue("staff:"+STAFF_PORTRAIT_VERSION+":"+STAFF_RIG_VERSION+":"+JSON.stringify([id,role,attire,staffIdentity(id,name),badge]),undefined,undefined,undefined,{id,name,role,attire,badge});
}
function staffPortraitAsset(spec:StaffPortraitSpec):StarterAsset{
 const rig=createStaffRig(spec.role,spec.id,spec.attire,spec.name);
 rig.marker.visible=false;
 poseStaffRig(rig,"idle",0,rig.seed);
 return {root:rig.root,pose:()=>{},dispose:()=>{
  const geometry=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
  rig.root.traverse(node=>{if(node instanceof THREE.Mesh){geometry.add(node.geometry);for(const mat of Array.isArray(node.material)?node.material:[node.material])materials.add(mat);}});
  geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 }};
}
function portraitAsset(spec:PortraitSpec):StarterAsset|undefined{
 const children:StarterAsset[]=[];const root=new THREE.Group();
 try{for(const prop of spec.props){const child=hasStarterAsset(prop.id)?createStarterAsset(prop.id,prop.level??1):hasProductionAsset(prop.id)?createProductionAsset(prop.id,prop.level??1):undefined;if(!child){for(const a of children)a.dispose();return;}children.push(child);child.root.position.set(prop.x??0,0,prop.z??0);child.root.scale.setScalar(prop.scale??1);child.root.rotation.y=prop.rotation??0;root.add(child.root);}}catch(error){for(const a of children)a.dispose();throw error;}
 return {root,pose:(activity,time)=>children.forEach(a=>a.pose(activity,time)),dispose:()=>children.forEach(a=>a.dispose())};
}
function enqueue(id:string,room?:RoomPreviewSpec,portrait?:PortraitSpec,program?:ProgramArt,staff?:StaffPortraitSpec,gear?:GearPreviewSpec):Promise<string|undefined>{
 if(typeof document==="undefined")return Promise.resolve(undefined);
 if(cache.has(id)){const value=cache.get(id)!;cache.delete(id);cache.set(id,value);return Promise.resolve(value);}
 if(unavailable)return Promise.resolve(undefined);
 const existing=pending.get(id);if(existing)return existing;
 const task=queue.then(()=>unavailable?undefined:renderPreview(id,room,portrait,program,staff,gear)).catch(()=>undefined).then(value=>{
  pending.delete(id);
  if(value){cache.set(id,value);while(cache.size>MAX_CACHE){const key=cache.keys().next().value;if(key===undefined)break;cache.delete(key);}}
  if(pending.size===0)releaseRenderer();
  return value;
 });
 pending.set(id,task);queue=task;return task;
}
// An isometric view can push the far edge of a tall cabinet above the frame.
// Measure only the visible prop, never its studio floor or a staff portrait.
// This runs once per cache miss, with no geometry copies or GPU readback.
function fitEquipment(camera:THREE.OrthographicCamera,root:THREE.Group){
 camera.updateMatrixWorld();
 root.updateMatrixWorld(true);
 const view=new THREE.Matrix4();
 let top=-Infinity,bottom=Infinity;
 root.traverseVisible(node=>{
  if(!(node instanceof THREE.Mesh))return;
  const pos=node.geometry.getAttribute("position");
  const e=view.multiplyMatrices(camera.matrixWorldInverse,node.matrixWorld).elements;
  for(let i=0;i<pos.count;i++){
   const y=e[1]*pos.getX(i)+e[5]*pos.getY(i)+e[9]*pos.getZ(i)+e[13];
   top=Math.max(top,y);
   bottom=Math.min(bottom,y);
  }
 });
 const half=camera.top;
 const safe=.94*half;
 if(top<=safe&&bottom>=-safe)return;
 // Keep the original framing where possible. If the silhouette exceeds both
 // margins, zoom out just enough to avoid clipping either end.
 const mid=(top+bottom)/2;
 camera.top=half+mid;
 camera.bottom=-half+mid;
 camera.zoom=Math.min(1,2*safe/(top-bottom));
 camera.updateProjectionMatrix();
}
async function renderPreview(id:string,room?:RoomPreviewSpec,portrait?:PortraitSpec,program?:ProgramArt,staff?:StaffPortraitSpec,gear?:GearPreviewSpec):Promise<string|undefined>{
 await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
 let renderer:THREE.WebGLRenderer|undefined;
 const illustrated=!!(portrait||program||staff);
 const scene=new THREE.Scene();scene.background=new THREE.Color(illustrated?"#19363A":"#E6EDE3");
 const floor=new THREE.Mesh(new THREE.BoxGeometry(room?room.w*2.4+.46:illustrated?3.3:2.16,.11,room?room.h*2.4+.46:illustrated?2.45:1.98),new THREE.MeshStandardMaterial({color:illustrated?"#526D65":"#EDE5D2",roughness:.88}));
 floor.position.y=-.057;floor.receiveShadow=true;scene.add(floor);
 scene.add(new THREE.HemisphereLight("#FFF8E8","#92A89A",1.65));
 const sun=new THREE.DirectionalLight("#FFF0D7",2.35);sun.position.set(3.2,5,4);sun.castShadow=true;sun.shadow.mapSize.set(512,512);
 const shadowSpan=room?Math.max(room.w,room.h)*2.4+2:3;
 if(room)sun.position.set(shadowSpan*.65,shadowSpan*1.35,shadowSpan*.8);
 Object.assign(sun.shadow.camera,{left:-shadowSpan,right:shadowSpan,top:shadowSpan,bottom:-shadowSpan,near:.1,far:room?shadowSpan*5:16});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.025;scene.add(sun);
 const fill=new THREE.DirectionalLight("#C4E0DB",.65);fill.position.set(-4,2,-3);scene.add(fill);
 if(illustrated){const rim=new THREE.DirectionalLight(portrait?.accent??program?.color??"#b6d6c3",1.7);rim.position.set(-3,4,-4);scene.add(rim);}
 else{const rim=new THREE.DirectionalLight("#F5FAFF",.46);rim.position.set(-3,5,3);scene.add(rim);}
 const glbStaff=staff?await createStaffGlbPortraitAsset(staff):null;
 const isGlbStaff=!!glbStaff;
 const asset=glbStaff??(staff?staffPortraitAsset(staff):program?createProgramArt(program):portrait?portraitAsset(portrait):room?createRoomPreviewAsset(room,id.startsWith("room:"),room.view):gear&&hasStarterAsset(gear.id)?createStarterAsset(gear.id,gear.level):gear&&hasProductionAsset(gear.id)?createProductionAsset(gear.id,gear.level,gear.mat):undefined);
 try{
  if(!asset)return;
  try{renderer=activeRenderer??(activeRenderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:"low-power"}));}catch{unavailable=true;return;}
  renderer.setPixelRatio(1);renderer.setSize(illustrated?192:PREVIEW_WIDTH,illustrated?192:PREVIEW_HEIGHT,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const box=new THREE.Box3().setFromObject(asset.root),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const half=room?1:isGlbStaff?.34:staff?.32:illustrated?Math.max(.78,size.y*.67,Math.hypot(size.x,size.z)*.57):Math.max(1.3,size.y*.67,Math.hypot(size.x,size.z)*.58);
  const aspect=illustrated?1:4/3;
  const camera=new THREE.OrthographicCamera(-half*aspect,half*aspect,half,-half,.1,30);
  if(room){
   camera.far=100;
   frameRoomPreview(camera,box,floor);
  }else{
   const target=isGlbStaff?new THREE.Vector3(0,.985,.01):staff?new THREE.Vector3(0,.93,.015):new THREE.Vector3(center.x,Math.max(.55,center.y*.85),center.z);
   if(glbStaff){
    // Frame the actual eyes and crown, including raised hair or a hood.
    // Shorter torsos otherwise sink in the card and tall buns lose their top.
    const eyes=glbStaff.root.getObjectByName("Eyes")?.getWorldPosition(new THREE.Vector3());
    target.y=Math.max((eyes?.y??1.03)-.055,box.max.y-half+.040);
   }
   camera.position.copy(target).add(isGlbStaff?new THREE.Vector3(.56,.16,2.4):staff?new THREE.Vector3(.57,.17,2.4):new THREE.Vector3(4.2,3.2,5.0));camera.lookAt(target);
  }
  asset.pose("idle",0);
  if(gear||portrait)fitEquipment(camera,asset.root);
  scene.add(asset.root);renderer.render(scene,camera);
  if(renderer.getContext().isContextLost()){unavailable=true;return;}
  const image=renderer.domElement.toDataURL("image/png");
  return image.startsWith("data:image/png;base64,")&&image.length>2000?image:undefined;
 }finally{
  asset?.root.removeFromParent();asset?.dispose();floor.geometry.dispose();floor.material.dispose();sun.shadow.map?.dispose();
  scene.clear();
 }
}
