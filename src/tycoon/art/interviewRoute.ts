import {Vector3,type Object3D} from "three";
import {interiorWalkGraph,walkSegmentClear,WALK_WALL_MARGIN} from "@/tycoon/engine/interiorCirculation";
import {entranceClearance,overlaps,PERSON_CLEARANCE,type FloorObstacle} from "../engine/interiorGeometry.ts";
import type {DoorSide} from "../engine/navigation";
import type {GuestRoute} from "./guestRoute.ts";
import {STAFF_SEPARATION,type BoundsXZ,type PointXZ} from "./staffStance.ts";

/** The waiting visitor walks to wait, sits back onto chair and stands up
 * at the same point. Once called, continue from waitIndex to the desk. */
export type InterviewRoute=GuestRoute & {
  wait:Vector3;angle:number;seated:boolean;chair:Vector3|null;
};
type Spot={wait:Vector3;angle:number;chair:Vector3|null;score:number};
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const radius=STAFF_SEPARATION-PERSON_CLEARANCE;
const envelope=(a:PointXZ,b:PointXZ,r:number):BoundsXZ=>({
  minX:Math.min(a.x,b.x)-r,maxX:Math.max(a.x,b.x)+r,
  minZ:Math.min(a.z,b.z)-r,maxZ:Math.max(a.z,b.z)+r,
});

function walk(room:BoundsXZ,blocks:FloorObstacle[],from:Vector3,to:Vector3){
  if(walkSegmentClear(room,blocks,from,to))return [from.clone(),to.clone()];
  const path=interiorWalkGraph(room,blocks,from,[to])?.route(to);
  if(!path)return null;
  for(let i=path.length-2;i>0;i--){
    if(walkSegmentClear(room,blocks,path[i-1]!,path[i+1]!))path.splice(i,1);
  }
  return path.map(p=>new Vector3(p.x,from.y,p.z));
}

/** The second person enters after the first reaches the chair, and leaves
 * the waiting spot only after the first exits. Their shared doorway remains
 * open. No furniture or reservation is added to the simulation. */
export function planInterviewRoute(first:GuestRoute,desk:Object3D,room:BoundsXZ,obstacles:readonly BoundsXZ[],
  staff:readonly PointXZ[],side:DoorSide):InterviewRoute|null{
  const entry=first.path[0],{stand,mount}=first;
  if(!entry||!mount)return null;
  const offset=side==="N"||side==="S"?entry.x-(room.minX+room.maxX)/2:entry.z-(room.minZ+room.maxZ)/2;
  const gate=entranceClearance(room,side,offset);
  if(!gate)return null;
  const seat=desk.localToWorld(new Vector3(0,0,.49)).setY(entry.y);
  const passage=[...first.path,mount,seat];
  const occupied={id:"interview",bounds:envelope(mount,seat,radius)};
  const fixed=obstacles.map((bounds,i)=>({id:String(i),bounds}));
  const blocks=fixed.concat(staff.map((p,i)=>({id:"staff"+i,bounds:envelope(p,p,radius)})));
  const choices:Spot[]=[];
  const point=(x:number,z:number)=>new Vector3(x,entry.y,z);

  function consider(wait:Vector3,chair:Vector3|null,angle:number){
    const anchor=chair??wait;
    // Include both shoes, the chair back and the rising movement. Check
    // this space against the first person's sweep in both directions.
    const space=envelope(anchor,wait,.30);
    if(overlaps(gate!,space)||obstacles.some(b=>overlaps(b,space))||
      !walkSegmentClear(room,blocks,anchor,wait))return;
    const reserve=[{id:"waiting",bounds:space}];
    if(passage.some((p,i)=>i>0&&!walkSegmentClear(room,reserve,passage[i-1]!,p)))return;
    const range=distance(anchor,seat);
    const facing=((seat.x-anchor.x)*Math.sin(angle)+(seat.z-anchor.z)*Math.cos(angle))/(range||1);
    const score=distance(wait,entry!)+distance(wait,stand)+2*(1-facing)+1.4*Math.abs(range-2.1);
    choices.push({wait,chair,angle,score});
  }

  // Put the chair back along a wall, facing into the room. Sample from
  // both corners symmetrically, keeping a finite budget on expanded rooms.
  const inset=WALK_WALL_MARGIN+.08;
  const axis=(a:number,b:number)=>{
    const span=b-a-2*inset,n=Math.max(1,Math.min(32,Math.ceil(span/.4)));
    return Array.from({length:n+1},(_,i)=>a+inset+span*i/n);
  };
  const xs=axis(room.minX,room.maxX),zs=axis(room.minZ,room.maxZ);
  function wall(x:number,z:number,dx:number,dz:number){
    consider(point(x+dx*.58,z+dz*.58),point(x,z),Math.atan2(dx,dz));
  }
  for(const x of xs){wall(x,room.minZ+inset,0,1);wall(x,room.maxZ-inset,0,-1);}
  for(const z of zs){wall(room.minX+inset,z,1,0);wall(room.maxX-inset,z,-1,0);}

  function best():InterviewRoute|null{
    choices.sort((a,b)=>a.score-b.score);
    for(const {chair,wait,angle} of choices){
      const floor=chair?[...blocks,{id:"chair",bounds:envelope(chair,chair,.28)}]:blocks;
      // Retain the chair as a physical obstacle after the guest gets up.
      const inbound=walk(room,[...floor,occupied],entry!,wait);
      if(!inbound)continue;
      const called=walk(room,floor,wait,stand);
      if(!called)continue;
      const path=inbound.concat(called.slice(1));
      return {path,wait:path[inbound.length-1]!,waitIndex:inbound.length-1,chair,angle,seated:!!chair,stand,mount};
    }
    return null;
  }
  const seated=best();
  if(seated)return seated;
  choices.length=0;
  for(const x of xs)for(const z of zs){
    consider(point(x,z),null,Math.atan2(seat.x-x,seat.z-z));
  }
  return best();
}
