import { Vector3, type Object3D } from "three";
import { movablePart, syncBatchPart } from "./equipmentBatch.ts";
import type { BoundsXZ } from "./staffStance.ts";

export const DINING_SECONDS=1.82;

// The four seats share a draw call but have distinct owners. Keep them keyed
// to the actual model so a rebuild cannot move a chair on the previous table.
type Chair = { part:Object3D; rest:number; used:boolean; travel:number };
const tables = new WeakMap<Object3D, Chair[]>();

export function registerDiningChair(root:Object3D,part:Object3D){
  const seats=tables.get(root)??[];
  movablePart(part);
  seats.push({part,rest:part.position.z,used:false,travel:.32});
  tables.set(root,seats);
}

// Clip each rail to the free floor behind it. The table's placement hull
// includes the parked chairs; the animated backs must not enter the wall.
export function fitDiningChairs(root:Object3D,room:BoundsXZ,own:BoundsXZ,obstacles:readonly BoundsXZ[]){
  for(const seat of tables.get(root)??[]){
    const sign=Math.sign(seat.rest),x=seat.part.position.x;
    const free=(t:number)=>{
      const a=root.localToWorld(new Vector3(x-.245,0,seat.rest));
      const b=root.localToWorld(new Vector3(x+.245,0,seat.rest+sign*(t+.235)));
      const minX=Math.min(a.x,b.x),minZ=Math.min(a.z,b.z),maxX=Math.max(a.x,b.x),maxZ=Math.max(a.z,b.z);
      return minX>=room.minX+.05&&maxX<=room.maxX-.05&&minZ>=room.minZ+.05&&maxZ<=room.maxZ-.05&&
        obstacles.every(o=>o===own||o.minX>=maxX||o.maxX<=minX||o.minZ>=maxZ||o.maxZ<=minZ);
    };
    seat.travel=[.32,.29,.26,.23].find(free)??0;
  }
}
export function diningTravel(root:Object3D,index:number){
  return tables.get(root)?.[index]?.travel??0;
}
function slide(seat:Chair,distance:number){
  const z=seat.rest+Math.sign(seat.rest)*distance;
  if(seat.part.position.z===z)return;
  seat.part.position.z=z;
  syncBatchPart(seat.part);
}
export function pullDiningChair(root:Object3D,index:number,distance:number){
  const seat=tables.get(root)?.[index];
  if(!seat)return;
  seat.used=true;
  slide(seat,Math.max(0,Math.min(distance,seat.travel)));
}
// Called once after all actors. A removed visit cannot strand a chair.
// Do not reset a neighbour while the other diners are being animated.
export function finishDiningFrame(root:Object3D){
  for(const seat of tables.get(root)??[]){
    if(!seat.used)slide(seat,0);
    seat.used=false;
  }
}
