import { isStaffStanceClear,STAFF_SEPARATION,type BoundsXZ,type PointXZ } from "./staffStance.ts";
export type IdleGesture="rest"|"look"|"check"|"stretch"|"walk";
const smooth=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
/** Seeded phases avoid synchronized staff. No work/production semantics. */
export function idleBeat(time:number,seed:number,canWalk:boolean){
 const cycle=12+seed*5,p=((time+seed*23)%cycle+cycle)%cycle;
 const out=canWalk&&p>=5&&p<6.7,back=canWalk&&p>=8.1&&p<9.8;
 const fraction=canWalk?(p<5?0:p<6.7?smooth((p-5)/1.7):p<8.1?1:p<9.8?1-smooth((p-8.1)/1.7):0):0;
 const gesture:IdleGesture=out||back?"walk":p<1.6?"rest":p<3.6?"look":p<5?"check":p<8.1?"look":p<10.5?"stretch":"rest";
 const strength=gesture==="rest"||gesture==="walk"?0:Math.sin(Math.PI*Math.min(1,Math.max(0,gesture==="check"?(p-3.6)/1.4:gesture==="stretch"?(p-9.8)/.7: p<5?(p-1.6)/2:(p-6.7)/1.4)));
 return {gesture,fraction,direction:out?1:back?-1:0,strength};
}
/** A short out-and-back segment, not a new task. Reserve distance from other
 * people's stances sufficient for both to take the maximum 0.8-unit excursion. */
export function idleDestination(home:PointXZ,room:BoundsXZ,obstacles:readonly BoundsXZ[],others:readonly PointXZ[],seed:number):PointXZ|null{
 if(!isStaffStanceClear(home,room,obstacles,others))return null;
 const first=Math.floor(seed*8)%8;
 for(const distance of [.8,.55]){
  for(let n=0;n<8;n++){
   const angle=(first+n)*Math.PI/4;
   const dest={x:home.x+Math.cos(angle)*distance,z:home.z+Math.sin(angle)*distance};
   let clear=true;
   // Conservative clearance: reserve a full 0.8-unit excursion around other agents.
   for(let i=0;i<=24;i++){
    const p={x:home.x+(dest.x-home.x)*i/24,z:home.z+(dest.z-home.z)*i/24};
    if(!isStaffStanceClear(p,room,obstacles)||others.some(o=>Math.hypot(p.x-o.x,p.z-o.z)<STAFF_SEPARATION+.8)){clear=false;break;}
   }
   if(clear)return dest;
  }
 }
 return null;
}
