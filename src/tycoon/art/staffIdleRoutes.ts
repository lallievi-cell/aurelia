import { isStaffStanceClear,STAFF_CLEARANCE,STAFF_SEPARATION,type BoundsXZ,type PointXZ } from "./staffStance.ts";
import { idleBeat } from "./staffIdle.ts";
export type IdleRoute=readonly PointXZ[];
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(a:PointXZ,b:PointXZ,t:number):PointXZ=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
export function idleRouteLength(route:IdleRoute){return route.slice(1).reduce((sum,p,i)=>sum+distance(route[i]!,p),0);}
function pointSegment(p:PointXZ,a:PointXZ,b:PointXZ){
 const dx=b.x-a.x,dz=b.z-a.z,d=dx*dx+dz*dz;
 return distance(p,point(a,b,d?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/d)):0));
}
function segmentDistance(a:PointXZ,b:PointXZ,c:PointXZ,d:PointXZ){
 const cross=(p:PointXZ,q:PointXZ,r:PointXZ)=>(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x);
 const ab=cross(a,b,c)*cross(a,b,d),cd=cross(c,d,a)*cross(c,d,b);
 if(ab<0&&cd<0)return 0;
 return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
/** Continuous collision check against expanded rectangular furniture footprints. */
function intersects(a:PointXZ,b:PointXZ,box:BoundsXZ){
 let lo=0,hi=1;
 for(const [p,v,min,max] of [[a.x,b.x-a.x,box.minX-STAFF_CLEARANCE,box.maxX+STAFF_CLEARANCE],[a.z,b.z-a.z,box.minZ-STAFF_CLEARANCE,box.maxZ+STAFF_CLEARANCE]] as const){
  if(Math.abs(v)<1e-9){if(p<min||p>max)return false;continue;}
  const t1=(min-p)/v,t2=(max-p)/v;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return false;
 }
 return true;
}
export function idleSegmentClear(a:PointXZ,b:PointXZ,room:BoundsXZ,obstacles:readonly BoundsXZ[],reserved:readonly IdleRoute[]){
 if(!isStaffStanceClear(a,room,obstacles)||!isStaffStanceClear(b,room,obstacles)||obstacles.some(o=>intersects(a,b,o)))return false;
 return reserved.every(route=>route.length===1?pointSegment(route[0]!,a,b)>=STAFF_SEPARATION:route.slice(1).every((p,i)=>segmentDistance(a,b,route[i]!,p)>=STAFF_SEPARATION));
}
/** Bounded two-segment route search. Reserve entire swept paths, not just destinations. */
export function planIdleRoute(home:PointXZ,room:BoundsXZ,obstacles:readonly BoundsXZ[],reserved:readonly IdleRoute[],seed:number):IdleRoute|null{
 const first=Math.floor(seed*8)%8;
 const direction=(p:PointXZ,n:number,len:number)=>({x:p.x+Math.cos(n*Math.PI/4)*len,z:p.z+Math.sin(n*Math.PI/4)*len});
 for(const step of [1.1,.8,.55]){
  for(let n=0;n<8;n++){
   const angle=(first+n)%8,a=direction(home,angle,step);
   if(!idleSegmentClear(home,a,room,obstacles,reserved))continue;
   for(const turn of [2,-2,1,-1,0]){
    const b=direction(a,angle+turn,step);
    if(idleSegmentClear(a,b,room,obstacles,reserved))return [home,a,b];
   }
  }
 }
 for(const len of [.8,.55])for(let n=0;n<8;n++){
  const p=direction(home,(first+n)%8,len);
  if(idleSegmentClear(home,p,room,obstacles,reserved))return [home,p];
 }
 return null;
}
export function sampleIdleRoute(route:IdleRoute,offset:number){
 let remaining=Math.max(0,Math.min(idleRouteLength(route),offset));
 for(let i=1;i<route.length;i++){
  const a=route[i-1]!,b=route[i]!,len=distance(a,b);
  if(remaining<=len||i===route.length-1)return {segment:i-1,point:point(a,b,len?Math.min(1,remaining/len):0),angle:Math.atan2(b.x-a.x,b.z-a.z)};
  remaining-=len;
 }
 return {segment:0,point:route[0]!,angle:0};
}
/** Start every newly eligible routine at home. Timing is independent of sim speed. */
export function sampleIdleRoutine(age:number,seed:number,route:IdleRoute|null,oneCycle=false){
 const length=route?idleRouteLength(route):0,rest=2.2+seed*3.2,travel=length/.72,dwell=1.5+seed;
 const period=rest+travel*2+dwell+2.5;
 const t=oneCycle?Math.min(Math.max(0,age),period-.001):Math.max(0,age)%period;
 if(!route||!length)return {beat:idleBeat(age,seed,false),offset:0,direction:0};
 const offset=t<rest?0:t<rest+travel?(t-rest)*.72:t<rest+travel+dwell?length:t<rest+2*travel+dwell?Math.max(0,length-(t-rest-travel-dwell)*.72):0;
 const direction=t>=rest&&t<rest+travel?1:t>=rest+travel+dwell&&t<rest+travel*2+dwell?-1:0;
 const beat=direction?{gesture:"walk" as const,strength:0,fraction:offset/length,direction}:idleBeat(age,seed,false);
 return {beat,offset,direction};
}
