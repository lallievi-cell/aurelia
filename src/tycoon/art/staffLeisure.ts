import {Vector3,type Object3D} from "three";
import {welfareSeat} from "./staffSeat.ts";
import {STAFF_CLEARANCE,type BoundsXZ} from "./staffStance.ts";
import {idleSegmentClear,type IdleRoute} from "./staffIdleRoutes.ts";
import {poseCounterStaff,poseSeatedStaff,type StaffRig} from "./staffRig.ts";

type LeisureGear="divano"|"poltrona"|"angolo-lettura"|"tavolo-mensa"|"tavolo-gioco"|"cabinato"|"banco-rapido";
export type LeisureSpot={kind:LeisureGear;index:number;approach:Vector3;target:Vector3;yaw:number;height:number};

/** A local animation only. Use the same authored sockets as a scheduled
 * visit, but keep the approach outside the full collision hull. */
export function leisureSpots(kind:string,model:Object3D,box:BoundsXZ):LeisureSpot[]{
  if(kind!=="divano"&&kind!=="poltrona"&&kind!=="angolo-lettura"&&kind!=="tavolo-mensa"&&
     kind!=="tavolo-gioco"&&kind!=="cabinato"&&kind!=="banco-rapido")return [];
  const spots:LeisureSpot[]=[];
  for(let index=0;index<4;index++){
    const spec=welfareSeat(kind,index);
    if(!spec)break;
    const target=model.localToWorld(new Vector3(spec.x,0,spec.z));
    const approach=model.localToWorld(new Vector3(spec.approachX,0,spec.approachZ));
    const gap=STAFF_CLEARANCE+.045;
    // All placement turns are multiples of 90 degrees.
    if(Math.abs(approach.x-target.x)>Math.abs(approach.z-target.z)){
      approach.x=approach.x>target.x?Math.max(approach.x,box.maxX+gap):Math.min(approach.x,box.minX-gap);
    }else{
      approach.z=approach.z>target.z?Math.max(approach.z,box.maxZ+gap):Math.min(approach.z,box.minZ-gap);
    }
    spots.push({kind,index,target,approach,yaw:model.rotation.y+spec.yaw,height:spec.y*model.scale.y});
  }
  return spots;
}

/** Only the last seated movement can enter the chosen furnishing's hull.
 * The final sweep still excludes every other object, wall, route and person. */
export function leisureClear(spot:LeisureSpot,own:BoundsXZ,room:BoundsXZ,blocks:readonly BoundsXZ[],reserved:readonly IdleRoute[]){
  return idleSegmentClear(spot.approach,spot.target,room,blocks.filter(b=>b!==own),reserved);
}

export function poseLeisure(rig:StaffRig,group:Object3D,spot:LeisureSpot,blend:number,time:number,progress:number){
  group.position.copy(spot.approach).lerp(spot.target,blend);
  const delta=spot.yaw-group.rotation.y;
  group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*blend;
  if(spot.kind==="banco-rapido"||spot.kind==="cabinato"){
    poseCounterStaff(rig,spot.kind,blend,time,false,progress,spot.index);
  }else{
    poseSeatedStaff(rig,spot.kind,spot.height,blend,time,false,progress,false,spot.index);
  }
  const data=rig.root.userData;
  data.intention="rest";data.subject=spot.kind;data.workMotion=null;
}
