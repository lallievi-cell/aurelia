import * as THREE from "three";
import { ROOM_TILE_SIZE, type FloorPose } from "../engine/interiorGeometry.ts";
import { atelierGeometry } from "./atelierGeometry.ts";
import { shiftConsole, studyCredenza } from "./discovery.generated.ts";
import { planWallFurniture } from "../engine/interiorPlan.ts";
import { planRoomDecor, type RoomDecorOptions } from "../engine/decorPlan.ts";

// Keep the simulation's existing reservations and purchased decor intact.
// The counter can yield its space, never move a station or block a doorway.
export function serviceCounter(kind:"plant"|"discovery",o:RoomDecorOptions,online:boolean,stations:readonly FloorPose[]){
  const pads=stations.map(({x,z})=>({x:x-o.width/2,z:z-o.depth/2,width:ROOM_TILE_SIZE,depth:ROOM_TILE_SIZE}));
  const occupied=[...o.occupied,...pads,...planRoomDecor(o).map(prop=>prop.bounds)];
  const placement=planWallFurniture({...o,occupied},{w:1.42,d:.46});
  if(!placement)return null;
  const geometry=atelierGeometry(kind==="plant"?shiftConsole:studyCredenza);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,color:online?0xffffff:0xb5b9c3});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=kind+"-counter";
  mesh.position.set(placement.x,.16,placement.z);
  mesh.rotation.y=placement.rotation;
  mesh.castShadow=mesh.receiveShadow=true;
  return {mesh,placement};
}
