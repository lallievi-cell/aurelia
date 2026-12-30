import {Vector3,type Object3D} from "three";
import {interiorWalkGraph,walkSegmentClear} from "@/tycoon/engine/interiorCirculation";
import type {DoorSide} from "../engine/navigation";
import {PERSON_CLEARANCE,ROOM_DOOR_WIDTH,ROOM_TILE_SIZE} from "../engine/interiorGeometry.ts";
import {STAFF_SEPARATION,type PointXZ,type BoundsXZ} from "./staffStance.ts";
import {idleSegmentClear} from "./staffIdleRoutes.ts";
import {workContactApproach} from "./staffWorkContact.ts";

type GuestStation="accettazione"|"colloqui"|"tavolo-negoziale";
type Approach={stand:Vector3;mount?:Vector3};
export type GuestRoute=Approach & {path:Vector3[];wait:Vector3|null;waitIndex:number};

const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);

/** A brief pause can only happen on a verified segment, clear of the door
 * opening. In a corner either wall could be the entrance. */
function waitingPoint(path:Vector3[],room:BoundsXZ,side?:DoorSide){
  const first=path[0]!,last=path[path.length-1]!;
  const margin=ROOM_TILE_SIZE/2+.001,gate=ROOM_DOOR_WIDTH/2+PERSON_CLEARANCE;
  const depth=ROOM_TILE_SIZE/2+2*PERSON_CLEARANCE;
  const nearDoor=(start:number,p:number,min:number,max:number)=>
    (start-min<=margin&&p-min<=depth)||(max-start<=margin&&max-p<=depth);
  let wait:Vector3|null=null,waitIndex=-1,best=Infinity;
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,n=Math.ceil(distance(a,b)/.15);
    for(let j=1;j<=n;j++){
      const p=a.clone().lerp(b,j/n);
      const dx=Math.abs(p.x-first.x),dz=Math.abs(p.z-first.z);
      if(distance(p,first)<.75||distance(p,last)<.65||
        (side!=="N"&&side!=="S"&&dz<=gate&&nearDoor(first.x,p.x,room.minX,room.maxX))||
        (side!=="W"&&side!=="E"&&dx<=gate&&nearDoor(first.z,p.z,room.minZ,room.maxZ)))continue;
      const score=Math.abs(distance(p,last)-.95);
      if(score>=best)continue;
      best=score;waitIndex=i;wait=j===n?b:p;
    }
  }
  if(wait&&wait!==path[waitIndex])path.splice(waitIndex,0,wait);
  return {wait,waitIndex};
}

/** World-space presentation only. The graph includes the whole desk, chair
 * and reserved staff positions. Only the final sitting motion can enter the
 * desk footprint, via the guest side of the cushion in conversations.py. */
export function planGuestRoute(kind:GuestStation,desk:Object3D,entrance:Vector3,room:BoundsXZ,
  obstacles:readonly BoundsXZ[],staff:readonly PointXZ[]=[],side?:DoorSide):GuestRoute|null{
  const blocked=obstacles.map((bounds,i)=>({id:String(i),bounds}));
  const r=STAFF_SEPARATION-PERSON_CLEARANCE;
  for(const {x,z} of staff)blocked.push({id:"staff"+blocked.length,bounds:{minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r}});
  const options:Approach[]=[];
  if(kind==="accettazione"){
    const front=workContactApproach(kind,desk)!.setY(entrance.y);
    options.push({stand:front},{stand:front.clone().addScaledVector(desk.getWorldDirection(new Vector3()),.068)});
  }else{
    const origin=desk.getWorldPosition(new Vector3());
    const station=obstacles.find(b=>origin.x>=b.minX&&origin.x<=b.maxX&&origin.z>=b.minZ&&origin.z<=b.maxZ);
    if(!station)return null;
    const others=obstacles.filter(b=>b!==station),people=staff.map(p=>[p]);
    const seat=desk.localToWorld(new Vector3(0,0,.49)).setY(entrance.y);
    const front=desk.getWorldDirection(new Vector3()),right=new Vector3(front.z,0,-front.x);
    // At the cushion the feet point under the table. Reserve the full
    // walking envelope on both sides and in front, .23 behind the seated
    // torso. A fitted wall console can come closer than a walking stride.
    const seated=others.map(b=>{
      const rear=PERSON_CLEARANCE-.23;
      if(front.z>.5&&b.minZ>seat.z)return {...b,minZ:b.minZ+rear,maxZ:b.maxZ+rear};
      if(front.z<-.5&&b.maxZ<seat.z)return {...b,minZ:b.minZ-rear,maxZ:b.maxZ-rear};
      if(front.x>.5&&b.minX>seat.x)return {...b,minX:b.minX+rear,maxX:b.maxX+rear};
      if(front.x<-.5&&b.maxX<seat.x)return {...b,minX:b.minX-rear,maxX:b.maxX-rear};
      return b;
    });
    const edge=(p:Vector3,dir:Vector3)=>{
      const x=dir.x>.5?station.maxX:station.minX,z=dir.z>.5?station.maxZ:station.minZ;
      const reach=(x-p.x)*dir.x+(z-p.z)*dir.z;
      return p.clone().addScaledVector(dir,reach+PERSON_CLEARANCE+.05);
    };
    for(const sign of [-1,1]){
      const lateral=right.clone().multiplyScalar(sign);
      // Line up beside the backrest, then slide along the row of the cushion.
      for(const z of [.51,.43]){
        const mount=desk.localToWorld(new Vector3(sign*.62,0,z)).setY(entrance.y);
        if(!idleSegmentClear(mount,seat,room,seated,people))continue;
        for(const stand of [edge(mount,front),edge(mount,lateral),edge(mount,lateral).addScaledVector(front,.22)]){
          if(idleSegmentClear(stand,mount,room,others,people))options.push({stand,mount});
        }
      }
    }
  }
  const graph=options.length&&interiorWalkGraph(room,blocked,entrance,options.map(o=>o.stand));
  if(!graph)return null;
  let selected:{option:Approach;path:PointXZ[];length:number}|undefined;
  for(const option of options){
    const path=graph.route(option.stand);
    if(!path)continue;
    // Drop right-angle steps in open floor only after checking the whole
    // diagonal, including turns around a stationary colleague.
    for(let i=path.length-2;i>0;i--){
      if(walkSegmentClear(room,blocked,path[i-1]!,path[i+1]!))path.splice(i,1);
    }
    const length=path.slice(1).reduce((sum,p,i)=>sum+distance(path[i]!,p),0)
      +(option.mount?distance(option.stand,option.mount):0);
    if(!selected||length<selected.length-1e-6)selected={path,option,length};
    if(kind==="accettazione")break; // Prefer the authored device contact.
  }
  if(!selected)return null;
  const path=selected.path.map(p=>new Vector3(p.x,entrance.y,p.z));
  return {...selected.option,path,...waitingPoint(path,room,side)};
}
