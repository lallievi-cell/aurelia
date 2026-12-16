export const WELFARE_SEAT_TOP=.32;
export const WELFARE_ASSET_SCALE=.82;
export type SeatKind="divano"|"tavolo-mensa";
export function welfareSeat(kind:string,index:number){
 if(!Number.isInteger(index)||index<0)return null;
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
 const b=clamp(blend),bodyY=(height-.365)*b;
 const angle=Math.acos(clamp((height+.095-.27)/.19));
 return {bodyY,hip:-angle*b,knee:angle*b,ankle:0};
}
export function seatedActivity(kind:SeatKind,time:number,seed:number){
 const t=(Math.max(0,time)+seed*4)%7;
 const sip=kind==="tavolo-mensa"?ease((t-3.1)/.55)*ease((5.1-t)/.55):0;
 const eat=kind==="tavolo-mensa"?ease((t-.3)/.55)*ease((2.7-t)/.55):0;
 return {sip,eat,gesture:sip>.2?"drink":eat>.2?"eat":"relax"};
}
