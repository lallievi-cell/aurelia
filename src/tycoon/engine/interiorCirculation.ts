import {PERSON_CLEARANCE,ROOM_WALL_THICKNESS,validBounds,type FloorBounds,type FloorObstacle} from "@/tycoon/engine/interiorGeometry";
export type WalkPoint={x:number;z:number};
export const WALK_WALL_MARGIN=ROOM_WALL_THICKNESS+PERSON_CLEARANCE+.02;
const EPS=.002;
const MAX_AXIS=160;
function inflate(b:FloorBounds,n:number):FloorBounds{return {minX:b.minX-n,maxX:b.maxX+n,minZ:b.minZ-n,maxZ:b.maxZ+n};}
const inside=(p:WalkPoint,b:FloorBounds)=>p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ;
function hits(a:WalkPoint,b:WalkPoint,box:FloorBounds){
 let lo=0,hi=1;
 for(const [p,v,min,max] of [[a.x,b.x-a.x,box.minX,box.maxX],[a.z,b.z-a.z,box.minZ,box.maxZ]]){
  if(Math.abs(v)<1e-10){if(p<min||p>max)return false;continue;}
  const t=(min-p)/v,u=(max-p)/v;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>hi)return false;
 }
 return true;
}
export function walkSegmentClear(room:FloorBounds,obstacles:readonly FloorObstacle[],a:WalkPoint,b:WalkPoint){
 if(!validBounds(room)||obstacles.some(o=>!validBounds(o.bounds)))return false;
 const inner=inflate(room,-WALK_WALL_MARGIN);
 return validBounds(inner)&&inside(a,inner)&&inside(b,inner)&&obstacles.every(o=>!hits(a,b,inflate(o.bounds,PERSON_CLEARANCE)));
}
/** Orthogonal visibility lattice: includes obstacle edges, doorway and workstation
 * points, not just regularly spaced samples which can miss narrow aisles.
 * BFS uses swept segments against expanded obstacles. No diagonal corner cuts. */
export function interiorWalkGraph(room:FloorBounds,obstacles:readonly FloorObstacle[],start:WalkPoint,goals:readonly WalkPoint[]){
 if(!validBounds(room)||obstacles.some(o=>!validBounds(o.bounds))||![start,...goals].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)))return null;
 const inner=inflate(room,-WALK_WALL_MARGIN),blocked=obstacles.map(o=>inflate(o.bounds,PERSON_CLEARANCE));
 if(!validBounds(inner)||!inside(start,inner)||blocked.some(b=>inside(start,b)))return null;
 const axis=(a:number,b:number,values:number[])=>[...new Set([a,b,...values.filter(x=>x>=a&&x<=b)])].sort((a,b)=>a-b);
 const xs=axis(inner.minX,inner.maxX,[start.x,...goals.map(p=>p.x),...blocked.flatMap(b=>[b.minX-EPS,b.maxX+EPS])]);
 const zs=axis(inner.minZ,inner.maxZ,[start.z,...goals.map(p=>p.z),...blocked.flatMap(b=>[b.minZ-EPS,b.maxZ+EPS])]);
 if(xs.length>MAX_AXIS||zs.length>MAX_AXIS)return null;
 const width=xs.length,count=width*zs.length;
 const point=(i:number):WalkPoint=>({x:xs[i%width]!,z:zs[Math.floor(i/width)]!});
 const index=(p:WalkPoint)=>{const x=xs.indexOf(p.x),z=zs.indexOf(p.z);return x<0||z<0?-1:z*width+x;};
 const root=index(start),parents=new Int32Array(count).fill(-2);parents[root]=-1;
 const queue=[root];
 for(let k=0;k<queue.length;k++){
  const i=queue[k]!,a=point(i),x=i%width,z=Math.floor(i/width);
  for(const [nx,nz] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
   if(nx!<0||nx!>=width||nz!<0||nz!>=zs.length)continue;
   const j=nz!*width+nx!;if(parents[j]!==-2)continue;
   const b=point(j);if(blocked.some(o=>hits(a,b,o)))continue;
   parents[j]=i;queue.push(j);
  }
 }
 return {
  route(goal:WalkPoint):WalkPoint[]|null{
   let i=index(goal);if(i<0||parents[i]===-2)return null;
   const path:WalkPoint[]=[];while(i>=0){path.push(point(i));i=parents[i]!;}
   path.reverse();
   // Remove collinear intermediate graph nodes; every resulting segment remains clear.
   return path.filter((p,k)=>{if(k===0||k===path.length-1)return true;const a=path[k-1]!,b=path[k+1]!;return !((a.x===p.x&&p.x===b.x)||(a.z===p.z&&p.z===b.z));});
  }
 };
}
export function stationApproaches(bounds:FloorBounds):WalkPoint[]{
 const x=(bounds.minX+bounds.maxX)/2,z=(bounds.minZ+bounds.maxZ)/2,d=PERSON_CLEARANCE+.09;
 return [{x,z:bounds.maxZ+d},{x:bounds.maxX+d,z},{x,z:bounds.minZ-d},{x:bounds.minX-d,z}];
}
/** Door position is already inside the room's legal walking rectangle.
 * At least one approach side per machine must be reachable. Does not
 * simulate simultaneous employees or certify a service-specific front. */
export function auditInteriorCirculation(room:FloorBounds,door:WalkPoint,stations:readonly FloorObstacle[],fixed:readonly FloorObstacle[]=[]){
 const all=[...stations,...fixed],targets=stations.map(s=>({id:s.id,points:stationApproaches(s.bounds)}));
 const graph=interiorWalkGraph(room,all,door,targets.flatMap(t=>t.points));
 const routes=targets.map(t=>{const options=t.points.flatMap(p=>{const route=graph?.route(p);return route?[route]:[];});
  const length=(r:WalkPoint[])=>r.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-r[i]!.x,p.z-r[i]!.z),0);
  options.sort((a,b)=>length(a)-length(b));return {id:t.id,route:options[0]??null};});
 return {valid:!!graph,clear:!!graph&&routes.every(r=>!!r.route),unreachable:routes.filter(r=>!r.route).map(r=>r.id),routes};
}
