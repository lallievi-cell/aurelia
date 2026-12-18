import { PERSON_CLEARANCE } from "../engine/interiorGeometry.ts";
export type PointXZ={x:number;z:number};
export type BoundsXZ={minX:number;maxX:number;minZ:number;maxZ:number};
export const STAFF_CLEARANCE=PERSON_CLEARANCE;
export const STAFF_WALL_CLEARANCE=.46;
export const STAFF_SEPARATION=.55;
export function isStaffStanceClear(p:PointXZ,room:BoundsXZ,obstacles:readonly BoundsXZ[],occupied:readonly PointXZ[]=[]){
 return p.x>=room.minX+STAFF_WALL_CLEARANCE-1e-8&&p.x<=room.maxX-STAFF_WALL_CLEARANCE+1e-8&&p.z>=room.minZ+STAFF_WALL_CLEARANCE-1e-8&&p.z<=room.maxZ-STAFF_WALL_CLEARANCE+1e-8&&
 obstacles.every(b=>p.x<=b.minX-STAFF_CLEARANCE||p.x>=b.maxX+STAFF_CLEARANCE||p.z<=b.minZ-STAFF_CLEARANCE||p.z>=b.maxZ+STAFF_CLEARANCE)&&
 occupied.every(o=>Math.hypot(p.x-o.x,p.z-o.z)>=STAFF_SEPARATION);
}
/** Presentation only: a stable, safe position near a station's front or an entrance.
 * Never changes the authoritative cell, travel fraction, assignment or job state. */
export function planStaffStance(room:BoundsXZ,desired:PointXZ,obstacles:readonly BoundsXZ[],occupied:readonly PointXZ[]=[],station?:BoundsXZ):PointXZ|null{
 const blocking=obstacles.find(b=>desired.x>b.minX-STAFF_CLEARANCE&&desired.x<b.maxX+STAFF_CLEARANCE&&desired.z>b.minZ-STAFF_CLEARANCE&&desired.z<b.maxZ+STAFF_CLEARANCE);
 const frontage=station??blocking;
 const target=frontage?{x:(frontage.minX+frontage.maxX)/2,z:frontage.maxZ+STAFF_CLEARANCE+.09}:desired;
 const candidates:PointXZ[]=[target];
 if(frontage){
  const midX=(frontage.minX+frontage.maxX)/2,midZ=(frontage.minZ+frontage.maxZ)/2,d=STAFF_CLEARANCE+.09;
  candidates.push({x:frontage.minX-d,z:midZ},{x:frontage.maxX+d,z:midZ},{x:midX,z:frontage.minZ-d});
 }
 // Include a regular lattice and wall/obstacle boundaries so narrow aisles are found.
 const axis=(min:number,max:number,goal:number,edges:number[])=>{
  const lo=min+STAFF_WALL_CLEARANCE,hi=max-STAFF_WALL_CLEARANCE;
  if(hi<lo)return [];
  const out=[lo,hi,Math.max(lo,Math.min(hi,goal)),...edges.filter(n=>n>=lo&&n<=hi)];
  for(let n=lo;n<=hi;n+=.24)out.push(n);
  return [...new Set(out)];
 };
 const xs=axis(room.minX,room.maxX,target.x,obstacles.flatMap(b=>[b.minX-STAFF_CLEARANCE-.02,b.maxX+STAFF_CLEARANCE+.02]));
 const zs=axis(room.minZ,room.maxZ,target.z,obstacles.flatMap(b=>[b.minZ-STAFF_CLEARANCE-.02,b.maxZ+STAFF_CLEARANCE+.02]));
 for(const x of xs)for(const z of zs)candidates.push({x,z});
 let best:PointXZ|null=null,score=Infinity;
 for(const p of candidates){
  if(!isStaffStanceClear(p,room,obstacles,occupied))continue;
  const cost=(p.x-target.x)**2+(p.z-target.z)**2;
  if(cost<score-1e-9){score=cost;best=p;}
 }
 return best;
}
