import * as THREE from "three";
import { hasStarterAsset,createStarterAsset } from "./starterAssets";
import { hasProductionAsset,createProductionAsset } from "./productionAssets";
import { createRoomPreviewAsset } from "./roomPreviewAsset";
import type { RoomDef } from "@/tycoon/model";

export const PREVIEW_WIDTH=240,PREVIEW_HEIGHT=180;
const cache=new Map<string,string>();
const pending=new Map<string,Promise<string|undefined>>();
let queue:Promise<unknown>=Promise.resolve();
let unavailable=false;
let activeRenderer:THREE.WebGLRenderer|undefined;
function releaseRenderer(){const r=activeRenderer;activeRenderer=undefined;if(r){r.dispose();r.forceContextLoss();}}
const MAX_CACHE=64;
export const hasCatalogPreview=(id:string)=>hasStarterAsset(id)||hasProductionAsset(id);
export function catalogPreview(id:string):Promise<string|undefined>{
 if(!hasCatalogPreview(id))return Promise.resolve(undefined);
 return enqueue(id);
}
export function roomCatalogPreview(def:RoomDef):Promise<string|undefined>{
 return enqueue(`room:${def.type}:${def.w}x${def.h}`,def);
}
function enqueue(id:string,room?:RoomDef):Promise<string|undefined>{
 if(typeof document==="undefined")return Promise.resolve(undefined);
 if(cache.has(id)){const value=cache.get(id)!;cache.delete(id);cache.set(id,value);return Promise.resolve(value);}
 if(unavailable)return Promise.resolve(undefined);
 const existing=pending.get(id);if(existing)return existing;
 const task=queue.then(()=>unavailable?undefined:renderPreview(id,room)).catch(()=>undefined).then(value=>{
  pending.delete(id);
  if(value){cache.set(id,value);while(cache.size>MAX_CACHE){const key=cache.keys().next().value;if(key===undefined)break;cache.delete(key);}}
  if(pending.size===0)releaseRenderer();
  return value;
 });
 pending.set(id,task);queue=task;return task;
}
async function renderPreview(id:string,room?:RoomDef):Promise<string|undefined>{
 await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
 let renderer:THREE.WebGLRenderer|undefined;
 const scene=new THREE.Scene();scene.background=new THREE.Color("#E6EDE3");
 const floor=new THREE.Mesh(new THREE.BoxGeometry(room?room.w*2.4+.46:2.16,.11,room?room.h*2.4+.46:1.98),new THREE.MeshStandardMaterial({color:"#EDE5D2",roughness:.88}));
 floor.position.y=-.057;floor.receiveShadow=true;scene.add(floor);
 scene.add(new THREE.HemisphereLight("#FFF8E8","#92A89A",1.65));
 const sun=new THREE.DirectionalLight("#FFF0D7",2.35);sun.position.set(3.2,5,4);sun.castShadow=true;sun.shadow.mapSize.set(512,512);
 const shadowSpan=room?Math.max(room.w,room.h)*2.4+2:3;
 if(room)sun.position.set(shadowSpan*.65,shadowSpan*1.35,shadowSpan*.8);
 Object.assign(sun.shadow.camera,{left:-shadowSpan,right:shadowSpan,top:shadowSpan,bottom:-shadowSpan,near:.1,far:room?shadowSpan*5:16});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.025;scene.add(sun);
 const fill=new THREE.DirectionalLight("#C4E0DB",.65);fill.position.set(-4,2,-3);scene.add(fill);
 const asset=room?createRoomPreviewAsset(room):hasStarterAsset(id)?createStarterAsset(id,1):hasProductionAsset(id)?createProductionAsset(id,1):undefined;
 try{
  if(!asset)return;
  try{renderer=activeRenderer??(activeRenderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:"low-power"}));}catch{unavailable=true;return;}
  renderer.setPixelRatio(1);renderer.setSize(PREVIEW_WIDTH,PREVIEW_HEIGHT,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const box=new THREE.Box3().setFromObject(asset.root),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const half=Math.max(1.3,size.y*.67,Math.hypot(size.x,size.z)*.58);
  const camera=new THREE.OrthographicCamera(-half*4/3,half*4/3,half,-half,.1,30);
  const target=new THREE.Vector3(center.x,Math.max(.55,center.y*.85),center.z);
  camera.position.copy(target).add(room?new THREE.Vector3(4.2,3.8,5.0).multiplyScalar(Math.max(room.w,room.h)):new THREE.Vector3(4.2,3.2,5.0));camera.far=room?100:30;camera.updateProjectionMatrix();camera.lookAt(target);
  asset.pose("idle",0);scene.add(asset.root);renderer.render(scene,camera);
  if(renderer.getContext().isContextLost()){unavailable=true;return;}
  const image=renderer.domElement.toDataURL("image/png");
  return image.startsWith("data:image/png;base64,")&&image.length>2000?image:undefined;
 }finally{
  asset?.root.removeFromParent();asset?.dispose();floor.geometry.dispose();floor.material.dispose();sun.shadow.map?.dispose();
  scene.clear();
 }
}
