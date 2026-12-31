import * as THREE from "three";
import { createPreviewQueue } from "./previewQueue.ts";
import { addPreviewLights, frameModel, previewPedestal, previewReflections } from "./previewStudio.ts";
import { LIGHT_RIG } from "./campusLighting.ts";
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
let retryAfter=0;
let activeRenderer:THREE.WebGLRenderer|undefined;
const reflections=previewReflections();
function releaseRenderer(){reflections.dispose();const r=activeRenderer;activeRenderer=undefined;if(r){r.dispose();r.forceContextLoss();}}
const requestPreview=createPreviewQueue(releaseRenderer);
type Preview = {
 detailed?:boolean;
 room?:RoomPreviewSpec;
 portrait?:PortraitSpec;
 program?:ProgramArt;
 staff?:StaffPortraitSpec;
 gear?:GearPreviewSpec;
};
function enqueue(id:string,signal:AbortSignal|undefined,view:Preview){
 if(typeof document==="undefined")return Promise.resolve(undefined);
 // Only the large viewer requests the denser image. Keep the queue,
 // camera and bounded cache shared with the shop and technology tree.
 return requestPreview(view.detailed?id+":3x":id,async wanted=>performance.now()<retryAfter?undefined:renderPreview(id,view,wanted),signal);
}
export const hasCatalogPreview=(id:string)=>hasStarterAsset(id)||hasProductionAsset(id);
export function catalogPreview(id:string,level=1,mat?:MatKey,signal?:AbortSignal,detailed=false):Promise<string|undefined>{
 if(!hasCatalogPreview(id))return Promise.resolve(undefined);
 // Keep the 4:3 shop framing for installed gear, including upgrades and rack contents.
 const key="gear:"+id+":"+level+":"+(mat??"");
 return enqueue(key,signal,{detailed,gear:{id,level,mat}});
}
export function upgradePreview(id:string,level:number,signal?:AbortSignal,detailed=false){
 if(!hasCatalogPreview(id))return Promise.resolve(undefined);
 if(id==="reattore"&&(level===2||level===3))return technologyPortrait(level===2?"reattore50":"scaleup",signal,detailed);
 return enqueue("upgrade:"+id+":"+level,signal,{detailed,portrait:{props:[{id,level}],accent:"#8bd7ff",motif:"Potenziamento"}});
}
export function roomCatalogPreview(def:RoomDef,furnished=true,options:PreviewOptions={},signal?:AbortSignal,detailed=false):Promise<string|undefined>{
 const {door,exampleSize,installed}=options,level=roomFinishLevel(def.type,options.level);
 const entrance=door===undefined?"default":door===null?"none":door.side+":"+door.offset;
 const key=[furnished?"room":"shell",def.type,def.w+"x"+def.h,level,entrance,exampleSize?exampleSize.w+"x"+exampleSize.h:"",installed?JSON.stringify(installed):""].join(":");
 return enqueue(key,signal,{detailed,room:{...def,view:{level,door,exampleSize,installed}}});
}
export function technologyPortrait(id:TechId,signal?:AbortSignal,detailed=false):Promise<string|undefined>{return enqueue("tech-portrait:"+id,signal,{detailed,portrait:TECHNOLOGY_PORTRAITS[id]});}
export function researchStationPortrait(stage:Stage,signal?:AbortSignal):Promise<string|undefined>{
 const spec=RESEARCH_STATION_ART[stage];return spec?enqueue("research-station:"+stage,signal,{portrait:spec}):Promise.resolve(undefined);
}
export function researchProgramPortrait(code:string,modality:Modality,signal?:AbortSignal):Promise<string|undefined>{
 const spec=programArt(code,modality);return enqueue("research-program:"+modality+":"+spec.variant,signal,{program:spec});
}
export type ContractStation="offers"|"queue"|"production"|"release";
export const CONTRACT_STATION_ART:Record<ContractStation,PortraitSpec>={
 offers:{props:[{id:"sala",scale:.85,x:-.30},{id:"registro",scale:.65,x:.72,z:.2}],accent:"#e5c290",motif:"Negoziazione e firma"},
 queue:{props:[{id:"transpallet",scale:.9,x:-.35},{id:"dossier",scale:.64,x:.65,z:-.15}],accent:"#9bc6ae",motif:"Logistica e pianificazione"},
 production:{props:[{id:"reattore",level:2,scale:.84,x:-.55},{id:"filtro",scale:.72,x:.6,z:.1}],accent:"#87c7ca",motif:"Produzione e filtrazione"},
 release:{props:[{id:"hplc",level:2,scale:.84,x:-.5},{id:"bilancia",scale:.7,x:.63,z:.1}],accent:"#b9aee2",motif:"Analisi e rilascio qualità"}
};
export function contractStationPortrait(station:ContractStation,signal?:AbortSignal):Promise<string|undefined>{
 return enqueue("contract-station:"+station,signal,{portrait:CONTRACT_STATION_ART[station]});
}
export function staffPortrait(id:string,role:Role,attire:StaffAttire,name="",badge="",signal?:AbortSignal):Promise<string|undefined>{
 return enqueue("staff:"+STAFF_PORTRAIT_VERSION+":"+STAFF_RIG_VERSION+":"+JSON.stringify([id,role,attire,staffIdentity(id,name),badge]),signal,{staff:{id,name,role,attire,badge}});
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
function portraitLights(scene:THREE.Scene,accent?:string){
 const sun=new THREE.DirectionalLight("#FFF0D7",2.35);sun.position.set(3.2,5,4);sun.castShadow=true;
 sun.shadow.mapSize.set(512,512);
 Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:16});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.025;
 const fill=new THREE.DirectionalLight("#C4E0DB",.65);fill.position.set(-4,2,-3);
 const rim=new THREE.DirectionalLight(accent??"#b6d6c3",1.7);rim.position.set(-3,4,-4);
 scene.add(sun,new THREE.HemisphereLight("#FFF8E8","#92A89A",1.65),fill,rim);
 return sun;
}

async function renderPreview(id:string,{room,portrait,program,staff,gear,detailed}:Preview,wanted:()=>boolean):Promise<string|undefined>{
 const glbStaff=staff?await createStaffGlbPortraitAsset(staff):null;
 if(!wanted()){glbStaff?.dispose();return;}
 const illustrated=!!(portrait||program||staff);
 const scene=new THREE.Scene();
 const studio=!!(gear||portrait);
 // Atlas portraits sit directly on the enamel card. Keep the same light rig,
 // camera, pedestal and cache key as the corresponding upgrade preview.
 if(!id.startsWith("tech-portrait:"))scene.background=new THREE.Color(illustrated?"#19363A":room?"#E6EDE3":"#E3F2EF");
 const floor=studio?previewPedestal(illustrated):new THREE.Mesh(
  new THREE.BoxGeometry(room?room.w*2.4+.46:3.3,.11,room?room.h*2.4+.46:2.45),
  new THREE.MeshStandardMaterial({color:illustrated?"#526D65":"#EDE5D2",roughness:.88}));
 if(!studio)floor.position.y=-.057;
 floor.receiveShadow=true;scene.add(floor);
 const shadowSpan=room?Math.max(room.w,room.h)*2.4+2:3;
 // Keep the existing character and project art lighting separate from the model studio.
 const sun=staff||program?portraitLights(scene,program?.color):addPreviewLights(scene,shadowSpan,!!room,portrait?.accent);
 const isGlbStaff=!!glbStaff;
 let asset:StarterAsset|undefined;
 try{
  asset=glbStaff??(staff?staffPortraitAsset(staff):program?createProgramArt(program):portrait?portraitAsset(portrait):room?createRoomPreviewAsset(room,id.startsWith("room:"),room.view):gear&&hasStarterAsset(gear.id)?createStarterAsset(gear.id,gear.level):gear&&hasProductionAsset(gear.id)?createProductionAsset(gear.id,gear.level,gear.mat):undefined);
  if(!asset)return;
  if(!activeRenderer){
   try{
    activeRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
   }catch{retryAfter=performance.now()+5000;return;}
   activeRenderer.outputColorSpace=THREE.SRGBColorSpace;
   activeRenderer.toneMapping=THREE.ACESFilmicToneMapping;
   activeRenderer.shadowMap.enabled=true;
   activeRenderer.shadowMap.type=THREE.PCFShadowMap;
  }
  const renderer=activeRenderer;
  // WebGLRenderer starts at pixel ratio 1. Both setPixelRatio and setSize
  // reallocate the drawing buffer, even if the new dimensions are identical.
  const scale=detailed?3:1;
  const width=scale*(illustrated?192:PREVIEW_WIDTH),height=scale*(illustrated?192:PREVIEW_HEIGHT);
  if(renderer.domElement.width!==width||renderer.domElement.height!==height)renderer.setSize(width,height,false);
  renderer.toneMappingExposure=staff||program?1.08:LIGHT_RIG.exposure;
  asset.pose("idle",0);
  if((room||studio)&&renderer.extensions.has("EXT_color_buffer_float"))reflections.apply(asset.root);
  const box=new THREE.Box3().setFromObject(asset.root),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const half=room||studio?1:isGlbStaff?.34:staff?.32:Math.max(.78,size.y*.67,Math.hypot(size.x,size.z)*.57);
  const aspect=illustrated?1:4/3;
  const camera=new THREE.OrthographicCamera(-half*aspect,half*aspect,half,-half,.1,30);
  if(room){
   camera.far=100;
   frameRoomPreview(camera,box,floor);
  }else if(studio){
   const paired=portrait&&portrait.props.length>1;
   camera.position.copy(center).add(paired?new THREE.Vector3(4.2,3.2,5):new THREE.Vector3(3.55,3.25,5.6));
   camera.lookAt(center);
   const radius=Math.max(.46,Math.hypot(size.x,size.z)*.485);
   floor.position.set(center.x,Math.min(0,box.min.y),center.z);
   floor.scale.set(radius,1,radius);
   frameModel(camera,asset.root,floor);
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
  scene.add(asset.root);renderer.render(scene,camera);
  if(renderer.getContext().isContextLost()){retryAfter=performance.now()+5000;releaseRenderer();return;}
  const image=renderer.domElement.toDataURL("image/png");
  return image.startsWith("data:image/png;base64,")&&image.length>2000?image:undefined;
 }finally{
  asset?.root.removeFromParent();asset?.dispose();floor.geometry.dispose();floor.material.dispose();sun.shadow.map?.dispose();
  scene.clear();
 }
}
