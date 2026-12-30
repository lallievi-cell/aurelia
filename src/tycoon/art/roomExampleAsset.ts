import * as THREE from "three";
import { EQUIPMENT_WORLD_SCALE, type FloorPose, type FloorSize } from "../engine/interiorGeometry.ts";
import type { RoomDef, MatKey } from "@/tycoon/model";
import { ROOM_EXAMPLES } from "./roomExamples.ts";
import { ART_SCALE } from "./direction.ts";
import { batchEquipment } from "./equipmentBatch.ts";
import { hasStarterAsset,createStarterAsset,type StarterAsset } from "./starterAssets.ts";
import { hasProductionAsset,createProductionAsset } from "./productionAssets.ts";

// The diagonal aisle keeps the principal silhouettes apart in the isometric view.
const layouts:Record<number,number[][]>={
  2:[[-.23,.07],[.23,-.16]],
  3:[[-.31,.135],[0,-.24],[.31,.135]],
  5:[[-.31,-.15],[0,-.23],[.30,-.20],[-.20,.22],[.18,.20]],
  6:[[-.31,-.21],[0,-.21],[.31,-.21],[-.31,.21],[0,.21],[.31,.21]],
};
/** Building previews turn the entire display, including asymmetric instruments.
 * Keep the same spacing and world scale when a larger floor is selected. */
export function placeRoomExample(root:THREE.Group,base:Pick<RoomDef,"w"|"h">,size:Pick<RoomDef,"w"|"h">){
  const turn=(size.w<size.h)!==(base.w<base.h);
  root.rotation.y=turn?Math.PI/2:0;
  root.scale.setScalar(Math.min(1,size.w/(turn?base.h:base.w),size.h/(turn?base.w:base.h)));
}

export type RoomStation={id:string;level:number;mat?:MatKey;pose:FloorPose;size:FloorSize};

export function roomExampleAsset(def:RoomDef,installed?:readonly RoomStation[]){
  const root=new THREE.Group(),children:StarterAsset[]=[];
  const ids=ROOM_EXAMPLES[def.type], layout=layouts[ids.length];
  const dispose=()=>{for(const child of children)child.dispose();root.clear();};
  try{
    const items=installed??ids.map(id=>({id,level:1}));
    items.forEach(({id,level},i)=>{
      const station=installed?.[i];
      const model=hasStarterAsset(id)?createStarterAsset(id,level):hasProductionAsset(id)?createProductionAsset(id,level,station?.mat):null;
      if(!model)throw new Error("Missing room example asset "+id);
      const {asset}=batchEquipment(model);
      children.push(asset);
      asset.pose("idle",0);
      if(station){
        const {x,z,turn}=station.pose;
        asset.root.position.set(x-def.w*ART_SCALE.tileReference/2,0,z-def.h*ART_SCALE.tileReference/2);
        asset.root.rotation.y=-turn*Math.PI/2;
        asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
      }else{
        const [x,z]=layout[i];
        asset.root.position.set(x*def.w*ART_SCALE.tileReference,0,z*def.h*ART_SCALE.tileReference);
        asset.root.scale.setScalar(ids.length===2?1.24:ids.length===3?1.33:1.55);
      }
      asset.root.name=id;
      root.add(asset.root);
    });
  }catch(e){dispose();throw e;}
  return {root,dispose};
}
