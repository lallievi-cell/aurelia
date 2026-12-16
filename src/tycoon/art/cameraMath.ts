/** Camera math only; no gameplay or topology ownership. */
export const CAMERA_MIN_ZOOM=6.5;
export const CAMERA_MAX_ZOOM=70;
export const CAMERA_RADIUS=Math.hypot(26,26);
export const CAMERA_ELEVATION=Math.atan2(32,CAMERA_RADIUS);
export const CAMERA_MOTION_MS=320;
export function easeCamera(t:number){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}
export function cameraOffset(angle:number){
  return {x:Math.sin(angle)*CAMERA_RADIUS,y:32,z:Math.cos(angle)*CAMERA_RADIUS};
}
/** Orthographic vertical span required for a world-space rectangular footprint. */
export function fitCameraSpan(width:number,depth:number,height:number,aspect:number,angle:number,margin=1.28){
  const s=Math.abs(Math.sin(angle)),c=Math.abs(Math.cos(angle));
  const projectedWidth=width*c+depth*s;
  const projectedHeight=(width*s+depth*c)*Math.sin(CAMERA_ELEVATION)+height*Math.cos(CAMERA_ELEVATION);
  return Math.min(CAMERA_MAX_ZOOM,Math.max(CAMERA_MIN_ZOOM,margin*Math.max(projectedHeight,projectedWidth/Math.max(.15,aspect))));
}
export function anchoredPan(before:{x:number;z:number},after:{x:number;z:number}){
  return {x:before.x-after.x,z:before.z-after.z};
}
/** Framerate-independent exponential inertia, equivalent to 0.88 at 60 Hz. */
export function decayPan(dt:number){
  return Math.pow(.88,Math.max(0,dt)*60);
}
