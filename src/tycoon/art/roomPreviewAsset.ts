import { roomExampleAsset } from "./roomExampleAsset";
import * as THREE from "three";
import type { RoomDef } from "@/tycoon/model";
import { ROOM_ART, ART_SCALE } from "./direction";
import { finishingBorder, hasPrintedBorder } from "./finishingBorder";
import { wardBorder } from "./ward";
import { logisticsBorder } from "./logistics";
import { pilotStripe, qualityBorder } from "./pilotStripe";
import { createRoomEnvelope } from "./roomEnvelope";
import { addRoomSignage } from "./roomSignage";
import { roomFloorFinish } from "./floorCharacter";
import { pilotResinTexture, roomFinishTexture, roomPerimeterAoTexture } from "@/tycoon/textures3d";

export function createRoomPreviewAsset(def:RoomDef,furnished=true){
  const root=new THREE.Group(),art=ROOM_ART[def.type],w=def.w*ART_SCALE.tileReference,d=def.h*ART_SCALE.tileReference;
  const finish=roomFloorFinish(def.type,true);
  // Clone cached textures so preview disposal cannot invalidate the live campus.
  const tex=(def.type==="pilot"?pilotResinTexture():roomFinishTexture(finish.surface??finish.finish)).clone();tex.repeat.set(def.w,def.h);tex.needsUpdate=true;
  const ao=roomPerimeterAoTexture().clone();ao.needsUpdate=true;
  const floor=new THREE.Mesh(new THREE.BoxGeometry(w*.98,.16,d*.98),new THREE.MeshStandardMaterial({map:tex,aoMap:ao,aoMapIntensity:.85,color:art.floor,roughness:finish.roughness,metalness:finish.metalness}));
  floor.position.y=.08;floor.receiveShadow=true;root.add(floor);
  if(hasPrintedBorder(def.type))root.add(finishingBorder(def.type,w,d));
  if(def.type==="sterile"||def.type==="gown")root.add(wardBorder(def.type,w,d));
  if(def.type==="shipping"||def.type==="quarantine")root.add(logisticsBorder(def.type,w,d));
  if(def.type==="qc")root.add(qualityBorder(w,d));
  if(def.type==="pilot")root.add(pilotStripe(w,d));
  const envelope=createRoomEnvelope({width:w,depth:d,height:1.65,roomType:def.type,accent:art.trim,online:true,windows:!["power","water","warehouse","shipping","quarantine","pack"].includes(def.type)});
  addRoomSignage(envelope.root,def.type,w,d,1.65,undefined,art.trim);
  envelope.setViewAngle(Math.atan2(4.2,5.0));root.add(envelope.root);
  const example=furnished?roomExampleAsset(def):null;
  if(example){example.root.position.y=.165;root.add(example.root);}
  return {root,pose(_activity:string,_time:number){},dispose(){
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
