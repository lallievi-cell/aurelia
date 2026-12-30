import {idleRouteLength,idleSegmentClear,type IdleRoute} from "./staffIdleRoutes.ts";
import type {BoundsXZ,PointXZ} from "./staffStance.ts";
export const WELFARE_SEAT_TOP=.32;
export const WELFARE_ASSET_SCALE=.82;
export type SeatKind="recovery"|"lesson"|"angolo-lettura"|"poltrona"|"divano"|"tavolo-mensa"|"tavolo-gioco";
export function welfareSeat(kind:string,index:number){
 if(!Number.isInteger(index)||index<0)return null;
 if((kind==="angolo-lettura"||kind==="poltrona")&&index===0)return {x:0,y:WELFARE_SEAT_TOP,z:.18,yaw:0,approachX:0,approachZ:.84};
 if(kind==="banco-rapido"&&index===0)return {x:-.23,y:0,z:.83,yaw:Math.PI,approachX:-.23,approachZ:1.08};
 if(kind==="cabinato"&&index<2)return {x:index===0?-.34:.34,y:0,z:.74,yaw:Math.PI,approachX:index===0?-.34:.34,approachZ:1.15};
 if(kind==="tavolo-gioco"&&index<2){
  const z=index===0?-.58:.58;
  return {x:0,y:WELFARE_SEAT_TOP,z,yaw:index===0?0:Math.PI,approachX:index===0?-1.12:1.12,approachZ:z};
 }
 if(kind==="divano"&&index<2)return {x:index===0?-.37:.37,y:WELFARE_SEAT_TOP,z:.20,yaw:0,approachX:index===0?-.37:.37,approachZ:.80};
 if(kind==="tavolo-mensa"&&index<4){
  const x=index%2===0?-.36:.36,z=index<2?-.64:.64;
  return {x,y:WELFARE_SEAT_TOP,z,yaw:index<2?0:Math.PI,approachX:Math.sign(x)*1.12,approachZ:z};
 }
 return null;
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
export function seatPhase(progress:number,reduced=false){
 const p=clamp(progress);
 if(reduced)return {approach:1,sit:1,walk:false};
 const approach=ease(Math.min(p/.18,(1-p)/.18));
 const sit=ease(Math.min((p-.18)/.12,(.82-p)/.12));
 return {approach,sit,walk:p<.18||p>.82};
}
/** Hip above seat, shin vertical and sole at floor; preserve rig leg lengths. */
export function seatedLegs(height:number,blend:number){
 const b=clamp(blend),angle=Math.acos(clamp((height+.095-.27)/.19))*b;
 return {bodyY:.19*(Math.cos(angle)-1),hip:-angle,knee:angle,ankle:0};
}
export function seatedActivity(kind:SeatKind,time:number,seed:number,progress?:number,drink=false){
 // Actual visits can be much shorter than an idle cycle. Fit one gesture
 // between sitting down and getting up, including at the fastest game speed.
 if(kind==="tavolo-mensa"&&progress!==undefined){
   const lift=ease((progress-.305)/.145)*ease((.695-progress)/.145);
   return {sip:drink?lift:0,eat:drink?0:lift,settle:0,look:0,gesture:drink?"drink":"eat"};
 }
 const period=7+seed*3,t=(Math.max(0,time)+seed*4)%period;
 const sip=kind==="tavolo-mensa"?ease((t-3.1)/.55)*ease((5.1-t)/.55):0;
 const eat=kind==="tavolo-mensa"?ease((t-.3)/.55)*ease((2.7-t)/.55):0;
 const settle=kind!=="tavolo-mensa"?ease((t-.6)/.7)*ease((2.8-t)/.7):0;
 const look=kind!=="tavolo-mensa"?ease((t-3.4)/.55)*ease((5.3-t)/.55):0;
 return {sip,eat,settle,look,gesture:sip>.2?"drink":eat>.2?"eat":settle>.2?"settle":look>.2?"look":"relax"};
}

/** A short bounded route from the door to the standing position. No crossing
 * installed furniture on the way to the seat; the last sitting motion is local. */
export function planSeatApproach(home:PointXZ,approach:PointXZ,room:BoundsXZ,obstacles:readonly BoundsXZ[]):IdleRoute|null{
 if(idleSegmentClear(home,approach,room,obstacles,[]))return [home,approach];
 const candidates=[{x:home.x,z:approach.z},{x:approach.x,z:home.z}];
 for(const x of [room.minX+.52,room.maxX-.52])for(const z of [home.z,approach.z,(room.minZ+room.maxZ)/2])candidates.push({x,z});
 for(const z of [room.minZ+.52,room.maxZ-.52])for(const x of [home.x,approach.x,(room.minX+room.maxX)/2])candidates.push({x,z});
 const paths=candidates.filter(p=>idleSegmentClear(home,p,room,obstacles,[])&&idleSegmentClear(p,approach,room,obstacles,[])).sort((a,b)=>Math.hypot(a.x-home.x,a.z-home.z)+Math.hypot(a.x-approach.x,a.z-approach.z)-Math.hypot(b.x-home.x,b.z-home.z)-Math.hypot(b.x-approach.x,b.z-approach.z));
 let best:IdleRoute|null=paths.length?[home,paths[0]!,approach]:null;
 let bestLength=best?idleRouteLength(best):Infinity;
 // When entering behind a seat, go around its side via a clear aisle.
 const lanes=new Set<number>([(room.minX+room.maxX)/2]);
 for(const b of obstacles){lanes.add(b.minX-.36);lanes.add(b.maxX+.36);}
 for(const x of lanes){
   const a={x,z:home.z},b={x,z:approach.z};
   const length=Math.abs(x-home.x)+Math.abs(home.z-approach.z)+Math.abs(x-approach.x);
   if(length>=bestLength)continue;
   if(idleSegmentClear(home,a,room,obstacles,[])&&idleSegmentClear(a,b,room,obstacles,[])&&idleSegmentClear(b,approach,room,obstacles,[])){
     best=[home,a,b,approach];bestLength=length;
   }
 }
 return best;
}
