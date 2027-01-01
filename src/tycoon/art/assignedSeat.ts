import {Vector3,MathUtils,type Group,type Object3D} from "three";
import {idleRouteLength,idleSegmentClear,sampleIdleRoute,type IdleRoute} from "./staffIdleRoutes.ts";
import {gaitEnvelope,staffWalkPhase,turnStaff} from "./staffLocomotion.ts";
import {poseStaffRig,poseSeatedStaff,type StaffRig} from "./staffRig.ts";
import {planSeatApproach,WELFARE_SEAT_TOP} from "./staffSeat.ts";
import type {BoundsXZ,PointXZ} from "./staffStance.ts";

export type AssignedSeat={
  key:string; model:string; kind:"lesson"|"recovery"; route:IdleRoute; seat:Vector3;
  height:number; yaw:number; travel:number; elapsed:number;
};
const speed=3.1, turn=.16, lower=.56;

/** Last metre of an assigned trip. The engine's room cell remains at the
 * actual walk destination. Only the displayed actor follows this local path. */
export function assignedPath(key:string,kind:AssignedSeat["kind"],side:number,home:PointXZ,machine:Object3D,
    room:BoundsXZ,obstacles:readonly BoundsXZ[],own:BoundsXZ):AssignedSeat|null{
  const at=(x:number,z:number)=>machine.localToWorld(new Vector3(x,0,z));
  const lesson=kind==="lesson",seat=lesson?at(.4*side,.48):at(-.13,.28);
  const start={x:home.x,z:home.z},other=obstacles.filter(o=>o!==own);
  const entry=lesson?at(side*1.2,.51):at(-.13,.98);
  let route=planSeatApproach(start,entry,room,obstacles);
  if(!route&&lesson){
    // A wall alongside one end of the paired desk may leave only the rear
    // aisle. Follow the backrests to the outer corner, then sidestep along
    // the open cushion. The table top ends at local z=.20 and the chair
    // edges at |x|=.635, leaving the space beside each chair free.
    const aisle={minX:room.minX-.12,maxX:room.maxX+.12,minZ:room.minZ-.12,maxZ:room.maxZ+.12};
    const corner=at(side*1.04,1.04),edge=at(side*1.04,.55);
    const rear=planSeatApproach(start,corner,aisle,obstacles);
    if(!rear||!idleSegmentClear(corner,edge,aisle,other,[])||!idleSegmentClear(edge,seat,aisle,other,[]))return null;
    route=[...rear,edge];
  }else if(!route||!idleSegmentClear(entry,seat,room,other,[]))return null;
  return {key,model:machine.uuid,kind,route,seat,height:machine.scale.y*WELFARE_SEAT_TOP,yaw:machine.rotation.y+(lesson?Math.PI:0),
    travel:idleRouteLength(route)/speed,elapsed:0};
}

type Actor={group:Group;rig:StaffRig;walkCycle:number;gait?:number};
export function playAssignedSeat(actor:Actor,path:AssignedSeat,time:number,delta:number,reduced:boolean,leaving=false){
  const limit=path.travel+turn+lower;
  const previous=path.elapsed;
  path.elapsed=reduced?(leaving?0:limit):MathUtils.clamp(previous+(leaving?-delta:delta),0,limit);
  const {point,angle}=sampleIdleRoute(path.route,path.elapsed*speed);
  const weight=MathUtils.smoothstep(path.elapsed,path.travel+turn,limit);
  const group=actor.group;
  group.position.set(point.x,path.seat.y,point.z).lerp(path.seat,weight);
  if(path.elapsed<path.travel){
    const distance=Math.abs(Math.min(previous,path.travel)-path.elapsed)*speed;
    group.rotation.y=turnStaff(group.rotation.y,angle+(leaving?Math.PI:0),delta);
    actor.gait=gaitEnvelope(actor.gait??0,distance,delta);
    actor.walkCycle+=staffWalkPhase(distance,actor.rig.motionStyle,actor.gait);
    poseStaffRig(actor.rig,"walking",time,actor.walkCycle,{gesture:"walk",strength:0,gait:actor.gait});
  }else{
    group.rotation.y=turnStaff(group.rotation.y,path.yaw,delta,reduced||weight===1);
    poseSeatedStaff(actor.rig,path.kind,path.height,weight,time,reduced);
  }
  return !leaving||path.elapsed>0;
}
