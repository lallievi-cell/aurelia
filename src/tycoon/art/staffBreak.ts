import {idleSegmentClear,idleRouteLength,type IdleRoute} from "./staffIdleRoutes.ts";
import {STAFF_CLEARANCE,type BoundsXZ,type PointXZ} from "./staffStance.ts";
import type {RoomType,Role} from "../model";
export function isCommonIdle(room:RoomType,assignedRoomId:string|null,physicalRoomId:string,pose:string,stationIndex:number|null){
 return stationIndex===null&&(pose==="idle"||pose==="waiting")&&(assignedRoomId===physicalRoomId||assignedRoomId===null&&(room==="hq"||room==="arcade"||room==="lounge"||room==="canteen"||room==="cafe"));
}
/** Never send cleanroom-clothed operators to food/drink, or anyone out of their physical room. */
export function mayVisitRefreshment(room:RoomType,role:Role){
 return room==="hq"&&(role==="commercial"||role==="regulatory");
}
export function planBreakVisit(home:PointXZ,room:BoundsXZ,corner:BoundsXZ,obstacles:readonly BoundsXZ[],reserved:readonly IdleRoute[]):IdleRoute|null{
 const gap=STAFF_CLEARANCE+.14,x=(corner.minX+corner.maxX)/2,z=(corner.minZ+corner.maxZ)/2;
 const options=[{x,z:corner.maxZ+gap},{x,z:corner.minZ-gap},{x:corner.maxX+gap,z},{x:corner.minX-gap,z}].sort((a,b)=>Math.hypot(a.x-home.x,a.z-home.z)-Math.hypot(b.x-home.x,b.z-home.z));
 for(const p of options){
  const d=Math.hypot(p.x-home.x,p.z-home.z);
  if(d>=.3&&d<=2.2&&idleSegmentClear(home,p,room,obstacles,reserved))return [home,p];
 }
 return null;
}
export function atBreakStop(route:IdleRoute,offset:number,direction:number){return direction===0&&idleRouteLength(route)>0&&offset>=idleRouteLength(route)-.015;}
