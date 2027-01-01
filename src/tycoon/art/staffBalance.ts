import { MathUtils, Quaternion, type Skeleton } from "three";
import type { TrafficPlan } from "./staffTraffic.ts";
import type { PointXZ } from "./staffStance.ts";

// The path remains authoritative. Split the turn between a glance at the
// outgoing leg and the pelvis, which turns later over the planted shoe.
function aim(heading:number,corner:PointXZ,next:PointXZ,seconds:number){
  if(seconds<0||seconds>.205)return;
  const dx=next.x-corner.x,dz=next.z-corner.z;
  if(dx*dx+dz*dz<1e-6)return; // A hold or a seated visit, not a corner.
  const angle=Math.atan2(dx,dz)-heading;
  const yaw=Math.atan2(Math.sin(angle),Math.cos(angle));
  // Ignore tiny lane adjustments and ambiguous half-turns.
  if(Math.abs(yaw)<.35||Math.abs(yaw)>2.35)return;
  const lead=MathUtils.clamp(yaw,-1.62,1.62);
  return {
    look:heading+lead*(1-MathUtils.smoothstep(seconds,.018,.205)),
    hips:heading+.43*lead*(1-MathUtils.smoothstep(seconds,0,.129)),
  };
}

export function localBend(route:readonly PointXZ[],stop:{segment:number;point:PointXZ;angle:number},direction:number,speed:number){
  if(!direction||speed<=0)return;
  const sign=direction<0?-1:1;
  const i=stop.segment+(sign>0?1:0);
  const a=route[i],b=route[i+sign];
  if(!a||!b)return;
  const remaining=Math.hypot(a.x-stop.point.x,a.z-stop.point.z);
  return aim(stop.angle+(sign<0?Math.PI:0),a,b,remaining/speed);
}

export function walkBend(plan:TrafficPlan,clock:number,heading:number,tileSeconds=1/2.4){
  // The flow clock counts tile times, even when the week is accelerated.
  // Never look through a stop, cut across a threshold or look into an
  // unconfirmed local approach beyond the last corridor cell.
  const {knots,arrival}=plan;
  if(clock>=arrival)return;
  for(let i=1;i<knots.length-1;i++){
    const corner=knots[i]!;
    if(corner.t<clock)continue;
    if(corner.t>=arrival||(corner.t-clock)*tileSeconds>.205)return;
    const previous=knots[i-1]!;
    if(previous.x===corner.x&&previous.z===corner.z)return;
    return aim(heading,corner,knots[i+1]!,(corner.t-clock)*tileSeconds);
  }
}

// Keep this envelope off the skeleton so it also advances while culled and
// survives a wardrobe change. No repeated impulse when paused or stationary.
export function balanceState(){
  return {speed:0,impulse:0,flex:0};
}
export function updateBalance(s:ReturnType<typeof balanceState>,dt:number,speed:number,walking:boolean,clear:boolean){
  if(clear){s.speed=s.impulse=s.flex=0;return;}
  if(dt<=0)return;
  const next=walking?MathUtils.smoothstep(speed,.05,1.40):0;
  // Integrate the same critically damped response for a sudden stop and
  // for a slowdown spread across many short frames. Never rewind a pitch
  // that has already started when another small change of speed arrives.
  const u=11*dt,decay=Math.exp(-u);
  const impulse=Math.min(1,s.impulse+Math.max(0,s.speed-next));
  s.flex=(s.flex+u*impulse)*decay;
  s.impulse=impulse*decay;
  if(s.flex+s.impulse<1e-4)s.flex=s.impulse=0;
  s.speed=next;
}

export function balancePerformance(skeleton:Skeleton){
  const chest=skeleton.getBoneByName("Chest")!,head=skeleton.getBoneByName("Head")!;
  const baseChest=new Quaternion(),baseHead=new Quaternion();
  let active=false;
  function reset(){
    if(!active)return;
    chest.quaternion.copy(baseChest);
    head.quaternion.copy(baseHead);
    active=false;
  }
  function pose(s:ReturnType<typeof balanceState>,turn:number){
    // A small forward follow-through on braking, recovering without bobbing
    // the pelvis or moving the floor contact. The neck steadies the gaze.
    const pitch=.105*Math.min(1,Math.E*s.flex);
    if(pitch<.0001&&Math.abs(turn)<.0001)return;
    active=true;
    baseChest.copy(chest.quaternion);
    baseHead.copy(head.quaternion);
    chest.rotateY(.175*turn).rotateX(pitch);
    head.rotateX(-pitch*.63);
  }
  return {pose,reset};
}
