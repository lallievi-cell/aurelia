import {wellnessService,loungeSeats,campusRoomName,roomOnline,type Game} from "@/tycoon/model";
import {energyOf,moraleOf,NEEDS} from "@/tycoon/engine/staffNeeds";
export function staffWelfare(g:Game){
 const active=g.stats.batches>0;
 const tracked=g.staff.filter(s=>s.role==="operator"||s.role==="qa");
 const tired=tracked.filter(s=>energyOf(s)<=NEEDS.breakStart);
 const seats=loungeSeats(g);
 const report=g.productionReport?.week===g.week?g.productionReport:undefined;
 const visits=report?.staffLoungeVisits;
 const rooms=g.rooms.filter(r=>r.type==="lounge"||r.type==="canteen"||r.type==="cafe"||r.type==="wellness"||r.type==="arcade").map(r=>{
  if(r.type==="wellness"){
   const svc=wellnessService(g,r);
   const status:"disconnected"|"paused"|"unequipped"|"ready"=!roomOnline(g,r)?"disconnected":r.halt>0?"paused":svc.block?"unequipped":"ready";
   return {id:r.id,name:campusRoomName(g,r),type:r.type,seats:svc.block?0:1,missed:0,visits:svc.guest?1:0,status};
  }
  const count=seats.filter(s=>s.roomId===r.id).length;
  const status:"disconnected"|"paused"|"unequipped"|"ready"=!roomOnline(g,r)?"disconnected":r.halt>0?"paused":count===0?"unequipped":"ready";
  return {id:r.id,name:campusRoomName(g,r),type:r.type,seats:count,missed:report?.loungeMisses?.[r.id]??0,visits:visits?Object.values(visits).filter(v=>v.roomId===r.id).length:null,status};
 });
 return {active,tracked:tracked.length,tired,averageEnergy:tracked.length?Math.round(tracked.reduce((n,s)=>n+energyOf(s),0)/tracked.length):null,averageMorale:tracked.length?Math.round(tracked.reduce((n,s)=>n+moraleOf(s),0)/tracked.length):null,seats:seats.length,visits:visits?Object.keys(visits).length:null,rooms};
}
