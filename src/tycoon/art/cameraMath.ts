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
export function fitCameraSpan(width:number,depth:number,height:number,aspect:number,angle:number,margin=1.28,maxZoom=CAMERA_MAX_ZOOM){
  const s=Math.abs(Math.sin(angle)),c=Math.abs(Math.cos(angle));
  const projectedWidth=width*c+depth*s;
  const projectedHeight=(width*s+depth*c)*Math.sin(CAMERA_ELEVATION)+height*Math.cos(CAMERA_ELEVATION);
  return Math.min(maxZoom,Math.max(CAMERA_MIN_ZOOM,margin*Math.max(projectedHeight,projectedWidth/Math.max(.15,aspect))));
}
export function anchoredPan(before:{x:number;z:number},after:{x:number;z:number}){
  return {x:before.x-after.x,z:before.z-after.z};
}
/** Framerate-independent exponential inertia, equivalent to 0.88 at 60 Hz. */
export function decayPan(dt:number){
  return Math.pow(.88,Math.max(0,dt)*60);
}

/** Normalized screen rectangle, y increasing downwards. */
export type CameraRect={left:number;top:number;right:number;bottom:number};
export function roomSafeRect(view:CameraRect,occluder?:CameraRect):CameraRect{
 if(!occluder)return view;
 const l=Math.max(view.left,occluder.left),r=Math.min(view.right,occluder.right);
 const t=Math.max(view.top,occluder.top),b=Math.min(view.bottom,occluder.bottom);
 if(l>=r||t>=b)return view;
 const candidates=[{...view,right:l},{...view,left:r},{...view,bottom:t},{...view,top:b}];
 const area=(q:CameraRect)=>Math.max(0,q.right-q.left)*Math.max(0,q.bottom-q.top);
 return candidates.sort((a,b)=>area(b)-area(a))[0]!;
}
/** Frame a footprint inside the visible part of the canvas, not behind the inspector.
 * Position is the centre of the world-space box, y is half its visual height.
 */
export function frameRoom(width:number,depth:number,height:number,aspect:number,angle:number,rect:CameraRect,center:{x:number;y:number;z:number},margin=1.16,maxZoom=CAMERA_MAX_ZOOM){
 const a=Math.max(.15,aspect),s=Math.abs(Math.sin(angle)),c=Math.abs(Math.cos(angle));
 const pw=width*c+depth*s;
 const ph=(width*s+depth*c)*Math.sin(CAMERA_ELEVATION)+height*Math.cos(CAMERA_ELEVATION);
 const fw=Math.max(.08,rect.right-rect.left),fh=Math.max(.08,rect.bottom-rect.top);
 const span=Math.min(maxZoom,Math.max(CAMERA_MIN_ZOOM,margin*Math.max(pw/(a*fw),ph/fh)));
 const dx=((rect.left+rect.right)/2-.5)*span*a;
 const dy=(.5-(rect.top+rect.bottom)/2)*span;
 const sin=Math.sin(angle),cos=Math.cos(angle),e=Math.sin(CAMERA_ELEVATION);
 return {span,target:{x:center.x-dx*cos+dy*sin*e,y:center.y-dy*Math.cos(CAMERA_ELEVATION),z:center.z+dx*sin+dy*cos*e}};
}

/** Dedicated person framing, not a room-sized envelope. Retain the normal
 * camera limits and sufficient space around the body for the interaction ring. */
export function frameStaff(aspect:number,angle:number,rect:CameraRect,center:{x:number;y:number;z:number}){
 return frameRoom(1.65,1.65,1.5,aspect,angle,rect,center,1.16);
}
