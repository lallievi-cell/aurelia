import type { Trait } from "../model";
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function turnStaff(current:number,target:number,dt:number,reduced=false){
 if(reduced)return target;
 const difference=Math.atan2(Math.sin(target-current),Math.cos(target-current));
 const step=Math.max(0,Math.min(.1,dt))*7;
 return current+clamp(difference,-step,step);
}
/** Only visual stride intensity is eased. The authoritative travel clock
 * and path coordinates must not be changed by this helper. */
export function gaitEnvelope(previous:number,distance:number,dt:number,reduced=false){
 const target=dt>0?clamp(distance/dt/.9,0,1):0;
 if(reduced)return target;
 const t=Math.max(0,Math.min(.1,dt)),alpha=1-Math.exp(-t*(target>previous?12:18));
 return clamp(previous+(target-previous)*alpha,0,1);
}
export function localApproachDistance(distance:number,budget:number){
 // Ease room-local settling only, never slow down corridor playback.
 return Math.min(distance,Math.max(0,budget)*Math.max(.32,Math.min(1,distance/.38)));
}
export function poseBlendWeight(dt:number,reduced=false){
 return reduced?1:1-Math.exp(-Math.max(0,Math.min(.1,dt))*18);
}
export function blendAngle(a:number,b:number,w:number){
 return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*clamp(w,0,1);
}

/** Presentation-only motion vocabulary. No route, timer or simulation mutation. */
export type StaffMotionStyle={stride:number;knee:number;arm:number;head:number;idle:number;cadence:number};
const motionStyles:Record<Trait,StaffMotionStyle>={
 preciso:{stride:.88,knee:.92,arm:.72,head:.012,idle:.70,cadence:1.04},
 svelto:{stride:1.12,knee:1.14,arm:1.16,head:.035,idle:1.15,cadence:1.13},
 curioso:{stride:.97,knee:1.02,arm:1.04,head:.070,idle:1.08,cadence:1.00},
 calmo:{stride:.85,knee:.85,arm:.81,head:.018,idle:.66,cadence:.91},
 chiaro:{stride:1.0,knee:1.0,arm:1.05,head:.028,idle:.92,cadence:1.00},
 negoziatore:{stride:1.04,knee:1.04,arm:1.19,head:.045,idle:1.22,cadence:.98},
};
export const DEFAULT_MOTION_STYLE:StaffMotionStyle={stride:1,knee:1,arm:1,head:0,idle:1,cadence:1};
export function staffMotionStyle(trait:Trait|undefined,energy?:number,morale?:number,reduced=false):StaffMotionStyle{
 if(reduced)return DEFAULT_MOTION_STYLE;
 const base=trait?motionStyles[trait]??DEFAULT_MOTION_STYLE:DEFAULT_MOTION_STYLE;
 const tired=Number.isFinite(energy)?clamp((50-energy!)/50,0,1):0;
 const pleased=Number.isFinite(morale)?clamp((morale!-75)/25,0,1):0;
 return {stride:base.stride*(1-.18*tired),knee:base.knee*(1-.16*tired),arm:base.arm*(1-.26*tired+.05*pleased),head:base.head*(1-.4*tired),idle:base.idle*(1-.24*tired+.08*pleased),cadence:base.cadence*(1-.12*tired)};
}
