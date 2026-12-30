/** Camera math only; no gameplay or topology ownership. */
export const CAMERA_MIN_ZOOM=6.5;
export const CAMERA_MAX_ZOOM=70;
export const CAMERA_RADIUS=Math.hypot(26,26);
export const CAMERA_RISE=32;
export const CAMERA_ELEVATION=Math.atan2(CAMERA_RISE,CAMERA_RADIUS);
export const CAMERA_MOTION_MS=320;
export function easeCamera(t:number){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}
export function cameraOffset(angle:number){
  return {x:Math.sin(angle)*CAMERA_RADIUS,y:CAMERA_RISE,z:Math.cos(angle)*CAMERA_RADIUS};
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

/** Enough forward/back depth for the lake, including tall portrait panoramas.
 * Moving an orthographic eye along its own axis leaves screen coordinates intact. */
export function lakeCameraDepth(span:number){
  const reach=span*.5*CAMERA_RADIUS/32;
  return {dolly:Math.max(3,(reach+20)/Math.hypot(CAMERA_RADIUS,32)),far:Math.max(500,2*reach+50)};
}

/** Ground-plane taps in the overview only. All framing zones stay outside the grid.
 * Camera footprints also include the reflected part of each landmark. */
export function shoreView(w:number,d:number,x:number,z:number,aspect:number,angle:number){
  const west=-w/2-23, south=d/2+30;
  if(x>=west-14&&x<=west+2&&Math.abs(z)<=7){
    // The outer boat follows the length of the promenade. Leave headroom
    // above its sail for the desktop tool strip.
    return {x:west-4,y:.65,z:-(d/2-1.65)*.24,span:fitCameraSpan(16,26,4,aspect,angle,1.15)};
  }
  // Don't steal taps on plots, even when a tower projects towards the campus.
  if(Math.abs(x)<=w/2&&Math.abs(z)<=d/2)return null;
  const millX=w/2+28,millZ=-d/2-25;
  const u=x-(west-2),v=z-south;
  // The lens is above the island. Its projection onto ground shifts with the eye.
  const offset=cameraOffset(angle);
  const mx=x-millX,mz=z-millZ;
  const hub=Math.max(0,Math.min(10,-32*(mx*offset.x+mz*offset.z)/(CAMERA_RADIUS**2)));
  if(Math.hypot(mx+offset.x*hub/32,mz+offset.z*hub/32)<6){
    return {x:millX,y:1.75,z:millZ,span:fitCameraSpan(17,17,12,aspect,angle,1.08)};
  }
  if(Math.abs(x)<w/2-2&&Math.abs(z+d/2+15)<5.4){
    return {x:x*.72,y:1.45,z:-d/2-15,span:fitCameraSpan(23,13,11,aspect,angle,1.08)};
  }
  const height=Math.max(0,Math.min(10,-32*(u*offset.x+v*offset.z)/(CAMERA_RADIUS**2)));
  if(Math.hypot(u+offset.x*height/32,v+offset.z*height/32)<(height>5?3.5:7)){
    return {x:west-2,y:-.35,z:south,span:fitCameraSpan(19,18,14,aspect,angle,1.1)};
  }
  return null;
}

/** Integrate the same exponential used for velocity over the whole frame. */
export function panTravel(dt:number){
  return (1-decayPan(dt))/(-60*Math.log(.88));
}

export type CameraSubject={
  width:number;depth:number;height:number;aspect:number;rect:CameraRect;
  center:{x:number;y:number;z:number};margin:number;limit:number;
};

export function composeView(s:CameraSubject,angle:number){
  return frameRoom(s.width,s.depth,s.height,s.aspect,angle,s.rect,s.center,s.margin,s.limit);
}

/** Rotate around the subject in the free part of the screen. A straight chord
 * between world targets drifts beneath a side or bottom sheet at mid-turn.
 * Fade out only the initial discrepancy if another command interrupted a turn. */
export function orbitFrame(s:CameraSubject,fromAngle:number,angle:number,fromTarget:CameraSubject["center"],fromZoom:number,progress:number){
  const start=composeView(s,fromAngle);
  const frame=composeView(s,angle);
  const k=1-progress;
  frame.span+=(fromZoom-start.span)*k;
  frame.target.x+=(fromTarget.x-start.target.x)*k;
  frame.target.y+=(fromTarget.y-start.target.y)*k;
  frame.target.z+=(fromTarget.z-start.target.z)*k;
  return frame;
}
