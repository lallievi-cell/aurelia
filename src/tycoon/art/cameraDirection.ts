/** CSS pixels for input. World units for velocity and spring limits. */
export type ScreenPoint={x:number;y:number};

export function pinchPair(a:ScreenPoint,b:ScreenPoint){
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)};
}

/** Keep the same world units between fingertips even if the browser coalesces moves. */
export function pinchSpan(span:number,from:number,to:number){
  return from>5&&to>5 ? span*from/to : span;
}

export function wheelFactor(delta:number,mode:number,pageHeight:number){
  const pixels=delta*(mode===1?16:mode===2?pageHeight:1);
  return Math.exp(Math.max(-.35,Math.min(.35,pixels*.0012)));
}

export function releaseVelocity(x:number,z:number,ageMs:number,span:number,reduced:boolean){
  if(reduced||ageMs>90)return {x:0,z:0};
  // At close range a fast flick should not carry us past an entire room.
  const speed=Math.hypot(x,z);
  const limit=Math.min(30,span*1.35);
  const factor=speed>limit?limit/speed:1;
  return {x:x*factor,z:z*factor};
}

/** Follow the rendered root. Ignore rig breathing and let footsteps ease around corners.
 * Limit the lag in screen space, even with a speed boost or a long frame. */
export function trackingStep(dx:number,dz:number,dt:number,span:number,reduced:boolean){
  const distance=Math.hypot(dx,dz);
  if(distance<.00001)return {x:0,z:0};
  const remaining=reduced||distance<.0005 ? 0 : Math.min(Math.exp(-16*Math.max(0,dt)),.045*span/distance);
  return {x:dx*(1-remaining),z:dz*(1-remaining)};
}
