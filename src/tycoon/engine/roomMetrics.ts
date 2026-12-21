import {gearDef,roomBaseUpkeep,staffIn,roomProductionCapacity,roomTransferPerformance,qcServiceBudget,loungeSeats,type Game,type Room} from "@/tycoon/model";

/** Pure inspector snapshot. Historical records are never attributed to a different
 * room just because an employee or machine was reassigned after the tick. */
export function roomMetrics(g:Game,room:Room){
 const report=g.productionReport?.week===g.week?g.productionReport:null;
 const work=report?.work?.filter(w=>w.roomId===room.id);
 const production=["pilot","plant","sterile"].includes(room.type);
 const crew=staffIn(g,room.id);
 const facility=roomBaseUpkeep(room)*(1+.2*(room.level-1))+room.slots.reduce((sum,s)=>sum+(s.item?gearDef(s.item.defId).upkeep*s.item.level:0),0);
 const payroll=crew.reduce((sum,s)=>sum+s.salary,0);
 const nominal=production?roomProductionCapacity(g,room):null;
 const phases=production&&work?{reaction:work.filter(w=>w.phase==="reazione").reduce((n,w)=>n+w.amount,0),filtration:work.filter(w=>w.phase==="filtro").reduce((n,w)=>n+w.amount,0)}:null;
 const delivered=production&&report?report.deliveries.filter(d=>d.roomId===room.id):null;
 const qc=room.type==="qc"?qcServiceBudget(g,room):null;
 const welfare=room.type==="lounge"||room.type==="canteen"||room.type==="cafe"||room.type==="arcade";
 const seats=welfare?loungeSeats(g).filter(s=>s.roomId===room.id):null;
 const visits=welfare&&report?.staffLoungeVisits?Object.values(report.staffLoungeVisits).filter(v=>v.roomId===room.id):null;
 return {
  week:report?.week??null,facility,payroll,fixed:facility+payroll,
  nominal,transfer:roomTransferPerformance(g,room),phases,deliveries:delivered?.length??null,billed:delivered?.reduce((n,d)=>n+d.amount,0)??null,
  stationsWorked:work?new Set(work.map(w=>w.stationIndex)).size:null,
  qc:qc?{nominal:qc.capacity,universal:qc.universalCapacity,equipment:qc.stations.reduce((n,s)=>n+s.left,0),analysts:qc.analysts.reduce((n,s)=>n+s.left,0),
    used:report?.qcByRoom?report.qcByRoom[room.id]??0:null,
    rapidUsed:report?.rapidByRoom?report.rapidByRoom[room.id]??0:null,
    campusUtilization:report&&report.qcCapacity>0?report.qcUsed/report.qcCapacity:null}:null,
  welfare:seats?{seats:seats.length,visits:visits?.length??null,occupied:visits?new Set(visits.map(v=>v.stationIndex+":"+v.seat)).size:null}:null,
 };
}
