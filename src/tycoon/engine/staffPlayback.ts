import type { Cell } from "@/tycoon/engine/navigation";
import type { StaffPresentation } from "@/tycoon/engine/staffPresentation";
import { STEPS_PER_WEEK } from "@/tycoon/engine/staffMotion";
import { weekDurationMs, type Speed } from "@/tycoon/engine/session";

export type RestStop={after:number;remaining:number;total:number;visit:NonNullable<StaffPresentation["loungeVisit"]>};
export type StaffPlayback = {
  staffId:string; cell:Cell; pending:Cell[];
  authoritative:Cell; consumedToken:string|null;
  stops?:RestStop[];
};
const copy=(p:Cell):Cell=>({c:p.c,r:p.r});
const same=(a:Cell,b:Cell)=>Math.abs(a.c-b.c)<1e-8&&Math.abs(a.r-b.r)<1e-8;
const distance=(a:Cell,b:Cell)=>Math.abs(a.c-b.c)+Math.abs(a.r-b.r);
const snap=(row:StaffPresentation):StaffPlayback=>({staffId:row.staffId,cell:copy(row.cell),pending:[],authoritative:copy(row.cell),consumedToken:row.replayToken});
/**
 * Cache per staff ID independently of scene rebuilds. Initial attachment
 * starts at saved position; a new weekly path is appended exactly once.
 * A disconnected snapshot (e.g. loading another save) resets the cache.
 * Caller must clear cache on game identity/load changes, not on selection.
 */
export function syncStaffPlayback(previous:StaffPlayback|undefined,row:StaffPresentation):StaffPlayback{
  if(!previous||previous.staffId!==row.staffId)return snap(row);
  if(!row.replayToken||row.replayToken===previous.consumedToken){
    return same(previous.authoritative,row.cell)?previous:snap(row);
  }
  const path=row.path;
  if(path.length<2||!same(path[0]!,previous.authoritative)||!same(path[path.length-1]!,row.cell)||path.some((p,i)=>i>0&&distance(p,path[i-1]!)!==1))return snap(row);
  const stops=[...(previous.stops??[])];
  const visit=row.loungeVisit;
  if(visit&&Number.isInteger(visit.arrivalStep)&&visit.arrivalStep>0&&visit.arrivalStep<path.length-1&&visit.rest>0){
    const total=visit.rest*STEPS_PER_WEEK;
    stops.push({after:previous.pending.length+visit.arrivalStep,remaining:total,total,visit:{...visit}});
  }
  return {...previous,authoritative:copy(row.cell),consumedToken:row.replayToken,pending:[...previous.pending,...path.slice(1).map(copy)],stops};
}
/**
 * dt is wall-clock milliseconds, NOT an already speed-scaled delta.
 * Travel uses the same fraction of the simulated week as staffWorkFraction.
 * Pause freezes animation; no independent random patrol or economic effects.
 */
export function advanceStaffPlayback(state:StaffPlayback,dt:number,playing:boolean,speed:Speed):StaffPlayback{
  if(!playing||!Number.isFinite(dt)||dt<=0||!state.pending.length)return state;
  let budget=dt*STEPS_PER_WEEK/weekDurationMs(speed);
  let cell=copy(state.cell),index=0;
  const stops=(state.stops??[]).map(s=>({...s}));
  while((index<state.pending.length||stops[0]?.after===index)&&budget>1e-8){
    const stop=stops[0];
    if(stop&&stop.after===index){
      const spent=Math.min(budget,stop.remaining);stop.remaining-=spent;budget-=spent;
      if(stop.remaining>1e-8)break;
      stops.shift();continue;
    }
    const target=state.pending[index]!,d=distance(cell,target);
    if(d<=budget+1e-8){cell=copy(target);budget=Math.max(0,budget-d);index++;continue;}
    const frac=budget/d;cell={c:cell.c+(target.c-cell.c)*frac,r:cell.r+(target.r-cell.r)*frac};budget=0;
  }
  return {...state,cell,pending:state.pending.slice(index),stops:stops.map(s=>({...s,after:s.after-index}))};
}
export function displayedStaffPose(state:StaffPlayback,row:StaffPresentation):StaffPresentation["pose"]{
  return activeRestStop(state)?"resting":state.pending.length?"walking":row.pose;
}

export function activeRestStop(state:StaffPlayback):RestStop|undefined{
  const stop=state.stops?.[0];return stop?.after===0&&stop.remaining>0?stop:undefined;
}
