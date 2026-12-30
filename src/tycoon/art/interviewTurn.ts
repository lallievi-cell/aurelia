import { MathUtils, type Group } from "three";
import { poseStaffRig, type StaffRig } from "./staffRig.ts";
import { poseServiceGesture } from "./staffServiceGesture.ts";
import { poseInterviewSeat } from "./interviewSeat.ts";
import { turnStaff } from "./staffLocomotion.ts";
import type { InterviewRoute } from "./interviewRoute.ts";

export type InterviewPlace="first"|"second";
type Movement={phase:string;elapsed:number;crossing:{clock:number;plan:{departure:number;doors:{t:number}[]}}};
type Person={rig:StaffRig;group:Group};
export const RISE=.59;
export const CALL=1.02;
export const ANSWER=1.98;

/** The lead has already advanced this frame. Return only the fraction of
 * time since the threshold was cleared, so 4× doesn't shorten the visit. */
export function admission(previous:Movement|undefined,hasWaitingSpot:boolean){
  if(!previous)return Infinity;
  if(previous.phase==="done")return previous.elapsed;
  // No safe spot in the room. Keep the second person outside the scene
  // until the first has left, even if the player is watching at 4×.
  if(!hasWaitingSpot)return -1;
  if(previous.phase==="approach"||previous.phase==="service"||previous.phase==="leave")return previous.elapsed;
  return -1;
}

export function timeToCall(previous:Movement|undefined,steps:number){
  if(!previous||previous.phase==="done")return Infinity;
  if(previous.phase!=="leave")return -1;
  const {plan,clock}=previous.crossing;
  return (clock-(plan.doors[0]?.t??plan.departure))/steps;
}

const bearing=(a:Group,b:Group)=>Math.atan2(b.position.x-a.position.x,b.position.z-a.position.z);
const side=(a:Group,b:Group)=>Math.sin(bearing(a,b)-a.rotation.y);

/** Waiters have no claim on the desk. On invitation they look up first,
 * then stand and turn. No other actor's pose changes while they wait. */
export function poseInterviewWait(guest:Person,place:InterviewRoute,host:Person|undefined,
  called:boolean,age:number,dt:number,reduced:boolean){
  const {group,rig}=guest;
  const blend=called?1-MathUtils.smoothstep(age,.23,.88):MathUtils.smoothstep(age,.08,.08+RISE);
  group.position.copy(place.wait);
  const target=host?bearing(group,host.group):place.angle;
  const yaw=called&&age>.69?target:place.angle;
  group.rotation.y=turnStaff(group.rotation.y,yaw,dt,reduced);
  if(place.chair){
    group.position.lerp(place.chair,blend);
    if(blend===1)group.rotation.y=place.angle;
    poseInterviewSeat(rig,blend,reduced?0:age,reduced,called?Math.min(1,age/.82):0,host?side(group,host.group):0);
  }else{
    poseStaffRig(rig,"idle",reduced?0:age,0);
    if(!reduced){
      if(called)poseServiceGesture(rig,{kind:"confirm",progress:age/CALL,side:host?side(group,host.group):0});
      else poseServiceGesture(rig,{kind:"wait",progress:Math.min(1,age/1.48)});
    }
  }
  if(called&&host&&!reduced)poseServiceGesture(host.rig,{kind:"invite",progress:age/.94,side:side(host.group,group)});
}
