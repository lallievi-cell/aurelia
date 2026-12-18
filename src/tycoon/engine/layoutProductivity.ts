import type {Room} from "@/tycoon/model";
import {equipmentPose,hasManualEquipment,localRoomBounds} from "@/tycoon/engine/equipmentPlacement";
import {equipmentFootprint} from "@/tycoon/engine/equipmentFootprints";
import {rotatedFloorBounds,ROOM_TILE_SIZE,type FloorObstacle,type FloorBounds} from "@/tycoon/engine/interiorGeometry";
import {interiorWalkGraph,stationApproaches,type WalkPoint} from "@/tycoon/engine/interiorCirculation";

/** Game balance abstraction, not a physical manufacturing time study.
 * Short local transfers are included in base filtration. Only excess distance
 * introduces bounded handling overhead. No reward for area alone. */
export const PILOT_TRANSFER_BALANCE={includedDistance:ROOM_TILE_SIZE,lossPerUnit:.012,maxLoss:.08} as const;
export type PilotTransfer={active:boolean;distance:number|null;factor:number;path:WalkPoint[]|null};
const inactive: PilotTransfer={active:false,distance:null,factor:1,path:null};
export function transferFactor(distance:number|null){
 const b=PILOT_TRANSFER_BALANCE;
 if(distance===null||!Number.isFinite(distance))return 1-b.maxLoss;
 return 1-Math.min(b.maxLoss,Math.max(0,distance-b.includedDistance)*b.lossPerUnit);
}
const length=(path:WalkPoint[])=>path.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-path[i]!.x,p.z-path[i]!.z),0);
/** Shortest among the legal routes returned by the existing orthogonal
 * visibility graph for each pair of machine approaches. It is an estimate,
 * not a weighted shortest-path guarantee. */
export function stationTransferRoute(bounds:FloorBounds,obstacles:readonly FloorObstacle[],from:string,to:string){
 const a=obstacles.find(o=>o.id===from),b=obstacles.find(o=>o.id===to);
 if(!a||!b||from===to)return null;
 let best:WalkPoint[]|null=null,distance=Infinity;
 const goals=stationApproaches(b.bounds);
 for(const start of stationApproaches(a.bounds)){
  const graph=interiorWalkGraph(bounds,obstacles,start,goals);
  for(const end of goals){
   const route=graph?.route(end);if(!route)continue;
   const d=length(route);
   if(d<distance){distance=d;best=route;}
  }
 }
 return best?{distance,path:best}:null;
}
// Bounded geometry cache; simulation can call this many times per week.
// Geometry keys contain all occupied slots including blocking fixtures.
const cache=new Map<string,PilotTransfer>();
export function pilotTransfer(room:Room):PilotTransfer{
 if(room.type!=="pilot"||!hasManualEquipment(room))return inactive;
 const from=room.slots.findIndex(s=>s.item?.defId==="reattore");
 const to=room.slots.findIndex(s=>s.item?.defId==="filtro-pilota");
 if(from<0||to<0)return inactive;
 const key=JSON.stringify([room.w,room.h,room.slots]);
 const cached=cache.get(key);if(cached)return cached;
 const obstacles:FloorObstacle[]=[];
 for(let i=0;i<room.slots.length;i++){
  const item=room.slots[i]?.item;if(!item)continue;
  const pose=equipmentPose(room,i),size=equipmentFootprint(item.defId,item.level);
  const bounds=pose&&size?rotatedFloorBounds(size,pose):null;
  if(!bounds)return {active:true,distance:null,factor:transferFactor(null),path:null};
  obstacles.push({id:String(i),bounds});
 }
 const route=stationTransferRoute(localRoomBounds(room),obstacles,String(from),String(to));
 const result={active:true,distance:route?.distance??null,factor:transferFactor(route?.distance??null),path:route?.path??null};
 if(cache.size>=128){const oldest=cache.keys().next().value;if(oldest!==undefined)cache.delete(oldest);}
 cache.set(key,result);return result;
}
