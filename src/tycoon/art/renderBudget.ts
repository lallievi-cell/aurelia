import type { Game } from "../model";

/** Only topology and land affect terrain/corridor meshes. Never cache room activity here. */
export function terrainSignature(g:Pick<Game,"owned"|"tiles"|"rooms">):string{
  return JSON.stringify([g.owned.slice().sort(),g.rooms.map(r=>[r.id,r.type,r.c,r.r,r.w,r.h,r.doorPreference?.side,r.doorPreference?.offset]),g.tiles.map(row=>row.map(t=>[t.roomId,t.corridor,t.ground]))]);
}
export type QualityTier="low"|"balanced"|"high";
const LIMITS:Record<QualityTier,{dpr:number,pixels:number}>={low:{dpr:1,pixels:1100000},balanced:{dpr:1.5,pixels:2100000},high:{dpr:2,pixels:3200000}};
/** Pixel budget based on canvas area, not on whether the device is a phone. */
export function renderPixelRatio(width:number,height:number,deviceRatio:number,tier:QualityTier){
  const area=Math.max(1,width*height),limit=LIMITS[tier];
  const ratio=Math.min(Math.max(1,deviceRatio),limit.dpr,Math.sqrt(limit.pixels/area));
  // Continuous cap avoids rounding beyond the budget. The lower bound avoids an unusable image.
  return Math.max(.75,Math.floor(ratio*100)/100);
}
/** WebGL chooses MSAA at context creation. On mobile allow it only on
 * compact buffers even at peak DPR, avoiding a second screen-space pass. */
export function campusAntialias(width:number,height:number,dpr:number,mobile:boolean,memoryGB?:number){
  if(!mobile)return true;
  if(memoryGB!==undefined&&memoryGB<4)return false;
  const peak=Math.min(Math.max(1,dpr),LIMITS.high.dpr);
  return width>0&&height>0&&width*height*peak*peak<=1_600_000;
}
/** Hysteresis: sustained slow windows reduce resolution, sustained fast windows restore it.
 * Only active animation frames are sampled; idle/paused gaps are never performance samples.
 */
export class RenderBudget{
  tier:QualityTier="balanced";
  private frames:number[]=[];
  private slow=0;
  private fast=0;
  resetSamples(){this.frames=[];this.slow=0;this.fast=0;}
  observe(ms:number):boolean{
    if(!Number.isFinite(ms)||ms<1||ms>1000)return false;
    this.frames.push(ms);if(this.frames.length<40)return false;
    const sorted=this.frames.sort((a,b)=>a-b);this.frames=[];
    const p50=sorted[19]!,p90=sorted[35]!;
    if(p50>27||p90>58){this.slow++;this.fast=0;}
    else if(p50<19&&p90<25){this.fast++;this.slow=0;}
    else{this.slow=0;this.fast=0;}
    const before=this.tier;
    if(this.slow>=2){this.tier=this.tier==="high"?"balanced":"low";this.resetSamples();}
    if(this.fast>=3){this.tier=this.tier==="low"?"balanced":"high";this.resetSamples();}
    return this.tier!==before;
  }
}
