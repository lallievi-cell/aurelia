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
