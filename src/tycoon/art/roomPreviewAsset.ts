import { roomExampleAsset } from "./roomExampleAsset";
import * as THREE from "three";
import type { RoomDef } from "@/tycoon/model";
import { ROOM_ART, ART_SCALE } from "./direction";
import { createRoomEnvelope } from "./roomEnvelope";
import { addRoomSignage } from "./roomSignage";
import { roomFloorFinish } from "./floorCharacter";
import { roomFinishTexture, roomFinishBumpTexture, roomPerimeterAoTexture } from "@/tycoon/textures3d";

export function createRoomPreviewAsset(def:RoomDef,furnished=true){
  const root=new THREE.Group(),art=ROOM_ART[def.type],w=def.w*ART_SCALE.tileReference,d=def.h*ART_SCALE.tileReference;
  const finish=roomFloorFinish(def.type,true);
  // Clone cached textures so preview disposal cannot invalidate the live campus.
  const tex=roomFinishTexture(finish.finish).clone();tex.repeat.set(def.w,def.h);tex.needsUpdate=true;
  const bump=roomFinishBumpTexture(finish.finish).clone();bump.repeat.set(def.w,def.h);bump.needsUpdate=true;
  const ao=roomPerimeterAoTexture().clone();ao.needsUpdate=true;
  const bumpScale=finish.finish==="timber"?.022:finish.finish==="rubber"?.024:finish.finish==="industrial"?.018:finish.finish==="terrazzo"?.012:finish.finish==="vinyl"?.010:.008;
  const floor=new THREE.Mesh(new THREE.BoxGeometry(w*.98,.16,d*.98),new THREE.MeshStandardMaterial({map:tex,bumpMap:bump,bumpScale,aoMap:ao,aoMapIntensity:.85,color:art.floor,roughness:finish.roughness,metalness:finish.metalness}));
  floor.position.y=.08;floor.receiveShadow=true;root.add(floor);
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
        if(std.bumpMap)textures.add(std.bumpMap);
        if(std.aoMap)textures.add(std.aoMap);
      }
    }});
    for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of textures)t.dispose();root.clear();
  }};
}
