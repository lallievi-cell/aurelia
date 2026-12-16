import type { Game, Staff } from "@/tycoon/model";
import { STEPS_PER_WEEK } from "@/tycoon/engine/staffMotion";

export const NEEDS={workDrain:8,travelDrain:4,idleRecovery:5,restRecovery:20,breakStart:35,breakEnd:75,emergency:15,moraleRate:0.1} as const;
const bound=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const finite=(n:unknown,fallback:number)=>typeof n==="number"&&Number.isFinite(n)?n:fallback;
export const energyOf=(s:Pick<Staff,"energy">)=>bound(finite(s.energy,100),0,100);
export const moraleOf=(s:Pick<Staff,"morale">)=>bound(finite(s.morale,75),0,100);
export function energyFactor(energy:number){return 0.75+0.25*bound(finite(energy,100),0,100)/100;}
export function wantsRest(energy:number,alreadyResting:boolean){
  const e=bound(finite(energy,100),0,100);
  return alreadyResting?e<NEEDS.breakEnd:e<=NEEDS.breakStart;
}
export type StaffWeekTime={work:number;travel:number;rest:number;idle:number};
/** Explicit conserved fractions; reserve travel/rest first, cap work to remaining time. */
export function staffWeekTime(work:number,travel:number,rest=0):StaffWeekTime{
  travel=bound(finite(travel,0),0,1);
  rest=bound(finite(rest,0),0,1-travel);
  work=bound(finite(work,0),0,1-travel-rest);
  return {work,travel,rest,idle:Math.max(0,1-travel-rest-work)};
}
/** Work interval overlap with individual arrival, in fractions of a week. */
export function arrivedWorkTime(remaining:number,spent:number,available:number):number{
  const start=1-bound(finite(remaining,0),0,1);
  const end=Math.min(1,start+bound(finite(spent,0),0,1));
  const arrival=1-bound(finite(available,0),0,1);
  return Math.max(0,end-Math.max(start,arrival));
}
export function nextNeeds(staff:Pick<Staff,"energy"|"morale">,time:StaffWeekTime){
  const t=staffWeekTime(time.work,time.travel,time.rest);
  const energy=bound(energyOf(staff)-NEEDS.workDrain*t.work-NEEDS.travelDrain*t.travel+NEEDS.idleRecovery*t.idle+NEEDS.restRecovery*t.rest,0,100);
  const target=bound(75+5*t.idle+5*t.rest-10*Math.max(0,35-energy)/35,65,80);
  const morale=bound(moraleOf(staff)+(target-moraleOf(staff))*NEEDS.moraleRate,0,100);
  return {energy,morale};
}
export function normalizeNeeds(staff:Staff){staff.energy=energyOf(staff);staff.morale=moraleOf(staff);}
/** Called once after production. Other roles wait for authoritative work attribution. */
export function updateStaffNeeds(g:Game){
  for(const s of g.staff){
    normalizeNeeds(s);
    if(s.role!=="operator"&&s.role!=="qa")continue;
    const steps=Math.max(0,(g.staffMotion?.[s.id]?.traversed.length??1)-1);
    const work=g.productionReport?.week===g.week?g.productionReport.staffWorkTime?.[s.id]??0:0;
    Object.assign(s,nextNeeds(s,staffWeekTime(work,steps/STEPS_PER_WEEK)));
  }
}
