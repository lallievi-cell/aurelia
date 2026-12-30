import * as THREE from "three";
import type { RoomDef } from "@/tycoon/model";
import { pilotResinTexture, roomFinishTexture, roomPerimeterAoTexture } from "@/tycoon/textures3d";
import { roomExampleAsset } from "./roomExampleAsset.ts";
import { ROOM_ART, ART_SCALE } from "./direction.ts";
import { finishingBorder, hasPrintedBorder } from "./finishingBorder.ts";
import { wardBorder } from "./ward.ts";
import { logisticsBorder } from "./logistics.ts";
import { foundingFloor, isFoundingRoom } from "./foundingFloor.ts";
import { createRoomEnvelope, DOOR_WIDTH, type ShellDoor } from "./roomEnvelope.ts";
import { addRoomSignage } from "./roomSignage.ts";
import { finishDetail, roomFloorFinish } from "./floorCharacter.ts";
import { applyRoomInlay } from "./roomInlay.ts";
import { addInteriorDaylight } from "./interiorDaylight.ts";
import { attachWallDecor, createRoomDecor, fitCabinetBehindDecor } from "./roomDecor.ts";
import { createStarterInterior, interiorReservations, isStarterInterior, planInterior } from "./starterInteriors.ts";
import { ROOM_WALL_THICKNESS } from "../engine/interiorGeometry.ts";
import { allowsBenchConsole, benchConsole } from "./benchConsole.ts";
import { serviceCounter } from "./serviceCounter.ts";

import { roomFinishLevel } from "./floorProgression.ts";

export type PreviewOptions={door?:ShellDoor|null;level?:number};

// Centre every level on the same display base. Include its lower lip and
// leave room for the highest lintel even when viewing a level-one shell.
export function frameRoomPreview(camera:THREE.OrthographicCamera,bounds:THREE.Box3,base:THREE.Mesh){
  const box=bounds.clone().expandByObject(base);
  box.max.y=Math.max(2.7,box.max.y);
  const target=box.getCenter(new THREE.Vector3());
  camera.position.copy(target).addScaledVector(new THREE.Vector3(4.2,4.7,5),Math.max(1,(box.max.x-box.min.x)/2.4,(box.max.z-box.min.z)/2.4));
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const extent=box.applyMatrix4(camera.matrixWorldInverse).getSize(new THREE.Vector3());
  camera.zoom=.94*Math.min((camera.right-camera.left)/extent.x,(camera.top-camera.bottom)/extent.y);
  camera.updateProjectionMatrix();
}

export function createRoomPreviewAsset(def:RoomDef,furnished=true,options:PreviewOptions={}){
  const root=new THREE.Group(),art=ROOM_ART[def.type],w=def.w*ART_SCALE.tileReference,d=def.h*ART_SCALE.tileReference;
  const level=roomFinishLevel(def.type,options.level),height=1.65+(level-1)*.32;
  // Catalogue cards face south. Even-width rooms enter through a real tile,
  // never through the line between tiles. Null is a disconnected room.
  const door=options.door===undefined?{side:"S" as const,offset:def.w%2?0:ART_SCALE.tileReference/2}:options.door??undefined;
  const side=door?.side;
  const finish=roomFloorFinish(def.type,true);
  // Clone cached textures so preview disposal cannot invalidate the live campus.
  const tex=(def.type==="pilot"?pilotResinTexture():roomFinishTexture(finish.surface??finish.finish)).clone();tex.repeat.set(def.w,def.h);tex.needsUpdate=true;
  const ao=roomPerimeterAoTexture().clone();ao.needsUpdate=true;
  const relief=finishDetail(finish.finish).relief;
  const floor=new THREE.Mesh(new THREE.BoxGeometry(w*.98,.16,d*.98),new THREE.MeshStandardMaterial({
    map:tex,aoMap:ao,aoMapIntensity:.92,color:art.floor,roughness:finish.roughness,metalness:finish.metalness,
    ...(relief>0?{bumpScale:relief,bumpMap:tex}:{}),
  }));
  floor.position.y=.08;floor.receiveShadow=true;root.add(floor);
  if(isFoundingRoom(def.type))root.add(foundingFloor(def.type,w,d,side));
  else if(hasPrintedBorder(def.type))root.add(finishingBorder(def.type,w,d,side));
  else if(def.type==="sterile"||def.type==="gown")root.add(wardBorder(def.type,w,d,side));
  else if(def.type==="shipping"||def.type==="quarantine")root.add(logisticsBorder(def.type,w,d,side));
  const shell={width:w,depth:d,height,roomType:def.type,door,windows:true};
  const envelope=createRoomEnvelope({...shell,level,accent:art.trim,online:true});
  addRoomSignage(envelope.root,def.type,w,d,height,side,art.trim);
  envelope.setViewAngle(Math.atan2(4.2,5.0));root.add(envelope.root);

  // The cutaway and architectural fittings stay in both cards. Reserve the
  // example silhouettes as well as the campus aisles before adding furniture.
  const occupied=interiorReservations(def.w,def.h,Array.from({length:def.anchors},(_,i)=>({c:i%def.w,r:Math.floor(i/def.w)})));
  const aisles=occupied.length;
  const example=furnished?roomExampleAsset(def):null;
  if(example){
    example.root.position.y=.165;root.add(example.root);
    const bounds=example.root.children.map(child=>new THREE.Box3().setFromObject(child,true));
    // A lateral door can put the entrance mat under a display station. Fit
    // the whole vignette as a unit so the spacing between items stays intact.
    if(door){
      const axis=side==="N"||side==="S"?"z":"x",along=axis==="x"?"z":"x";
      const half=(axis==="x"?w:d)/2,sign=side==="N"||side==="W"?-1:1;
      const edge=half-.72;
      if(bounds.some(({min,max})=>min[along]<door.offset+DOOR_WIDTH/2 && max[along]>door.offset-DOOR_WIDTH/2
        && (sign===1?max[axis]:-min[axis])>edge)){
        const span=new THREE.Box3().setFromObject(example.root,true);
        const scale=Math.min(1,(edge+half-.24)/(span.max[axis]-span.min[axis]));
        example.root.scale.setScalar(scale);
        example.root.position[axis]=sign*edge-scale*(sign===1?span.max[axis]:span.min[axis]);
        example.root.updateMatrix();
        for(const box of bounds)box.applyMatrix4(example.root.matrix);
      }
    }
    for(const {min,max} of bounds){
      occupied.push({x:(min.x+max.x)/2,z:(min.z+max.z)/2,width:max.x-min.x,depth:max.z-min.z});
    }
  }
  // Match roomDecorLayout's fixed reservation. Only the sample equipment
  // (not the empty anchor tiles) is allowed to shorten the north terminal.
  const stations=occupied.slice(aisles);
  const bench={x:-w*.22,z:-d/2+ROOM_WALL_THICKNESS+.21,width:Math.min(1.4,w*.45),depth:.38};
  if(!isStarterInterior(def.type))occupied.push(bench);
  const decor={...shell,occupied};
  attachWallDecor(envelope.root,decor);
  if(isStarterInterior(def.type)){
    const plan={...decor,kind:def.type},placement=planInterior(plan);
    if(placement){
      const builtIn=createStarterInterior(plan,placement);
      root.add(builtIn);
      fitCabinetBehindDecor(envelope.root,placement.side,builtIn.children[0]!);
      occupied.push(placement.bounds);
    }
    if(def.type!=="warehouse")addInteriorDaylight(floor.material,floor.geometry,def.type,w,d,envelope.glazing,placement);
  }else if(def.type==="plant"||def.type==="discovery"){
    const counter=serviceCounter(def.type,decor,true,[]);
    if(counter){
      root.add(counter.mesh);
      fitCabinetBehindDecor(envelope.root,counter.placement.side,counter.mesh);
    }
    addInteriorDaylight(floor.material,floor.geometry,def.type,w,d,envelope.glazing,counter?.placement??null);
  }else if(allowsBenchConsole(def.type)){
    const terminal=benchConsole(decor,bench,true,stations.map(({x,z,width,depth})=>({
      size:{width,depth},pose:{x:x+w/2,z:z+d/2,turn:0},
    })));
    if(terminal){
      root.add(terminal);
      fitCabinetBehindDecor(envelope.root,"N",terminal);
    }
  }
  applyRoomInlay(floor.material,floor.geometry,def.type,w,d,level,door);
  const {mat,floorProps}=createRoomDecor(decor);
  if(mat)root.add(mat);
  for(const prop of floorProps)root.add(prop);

  return {root,setViewAngle:envelope.setViewAngle,pose(_activity:string,_time:number){},dispose(){
    example?.root.removeFromParent();example?.dispose();
    const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
    root.traverse(o=>{if(o instanceof THREE.Mesh){
      if(o instanceof THREE.InstancedMesh)o.dispose();
      geos.add(o.geometry);
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        mats.add(m);
        const std=m as THREE.MeshStandardMaterial;
        if(std.map)textures.add(std.map);
        if(std.aoMap)textures.add(std.aoMap);
      }
    }});
    for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of textures)t.dispose();root.clear();
  }};
}
