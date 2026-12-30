import { roomActivity, type Activity } from "@/tycoon/engine/activity";
import { welfareCapacity, type LoungeVisit } from "@/tycoon/engine/staffNeeds";
import { staffTaskPlan, type StaffTask } from "@/tycoon/engine/staffTasks";
import { campusNavigation, type Cell } from "@/tycoon/engine/navigation";
import { wellnessService, lessonDesk, classroomService, gearOn, lotId, type Game, type Staff, type ProductionWork } from "@/tycoon/model";

export type StaffPresentation = {
  staffId:string; role:Staff["role"]; roomId:string|null;
  cell:Cell; target:Cell|null; path:Cell[]; remaining:Cell[];
  replayToken:string|null;
  loungeVisit?:LoungeVisit;
  pose:"walking"|"blocked"|"idle"|"waiting"|"ready"|"working"|"support"|"resting";
  stationIndex:number|null; jobId:string|null;
  /** Historical work for a bounded playback, never a current station reservation. */
  lastWork:Pick<ProductionWork,"roomId"|"stationIndex"|"jobId"|"lotId"|"phase"|"amount">|null;
};
const copy=(p:Cell):Cell=>({c:p.c,r:p.r});
const arrived=(g:Game,s:Staff)=> {
  const m=g.staffMotion?.[s.id];
  return !!s.roomId&&m?.state==="arrived"&&g.tiles[m.cell.r]?.[m.cell.c]?.roomId===s.roomId;
};
/** Renderer-only snapshot. Never mutates simulation or consumes capacity. */
export function staffPresentation(g:Game):StaffPresentation[]{
  const nav=campusNavigation(g);
  const hq=g.rooms.find(r=>r.type==="hq");
  const fallback=hq?(nav.doors.get(hq.id)?.inside??{c:hq.c,r:hq.r}):{c:0,r:0};
  const tasks=new Map(staffTaskPlan(g).map(t=>[t.staffId,t]));
  const work=g.productionReport?.week===g.week?g.productionReport.work??[]:[];
  const occupied=new Set<string>();
  const studies=new Map<string,Activity>();
  const people=[...g.staff].sort((a,b)=>a.id.localeCompare(b.id));
  const live=(s:Staff,t:StaffTask|undefined)=>{
    if(!arrived(g,s)||!t||t.stationIndex===null||!t.roomId||!t.jobId||!gearOn(g,t.roomId,t.stationIndex))return false;
    return g.jobs.some(j=>j.id===t.jobId&&j.status==="active"&&(t.intent==="check"?j.step==="rilascio":j.roomId===s.roomId&&j.step!=="rilascio"));
  };
  return people.map(s=>{
    const m=g.staffMotion?.[s.id],t=tasks.get(s.id);
    const cell=copy(m?.cell??fallback),path=(m?.traversed??[cell]).map(copy);
    const row:StaffPresentation={staffId:s.id,role:s.role,roomId:s.roomId,cell,target:m?.target?copy(m.target):null,path,remaining:(m?.remaining??[]).map(copy),replayToken:path.length>1?g.week+":"+s.id+":"+path.map(p=>p.c+","+p.r).join(";"):null,pose:"idle",stationIndex:null,jobId:null,lastWork:null};
    const visit=g.productionReport?.week===g.week?g.productionReport.staffLoungeVisits?.[s.id]:undefined;
    if(visit&&path.length>visit.arrivalStep&&visit.arrivalStep>0){
      const at=path[visit.arrivalStep]!;
      const seat=g.rooms.find(r=>r.id===visit.roomId)?.slots[visit.stationIndex]?.item;
      if(g.tiles[at.r]?.[at.c]?.roomId===visit.roomId&&Number.isInteger(visit.seat)&&visit.seat>=0&&visit.seat<welfareCapacity(seat?.defId))row.loungeVisit={...visit};
    }
    if(m?.state==="blocked"||t?.intent==="blocked"){row.pose="blocked";return row;}
    if(m?.state==="walking"){row.pose="walking";return row;}
    if(!arrived(g,s))return row;
    if(s.course){
      const room=g.rooms.find(r=>r.id===s.roomId);
      if(!room||s.course.returning||s.course.modules>=2&&!s.course.mode)return row;
      const service=classroomService(g,room);
      if(service.block){row.pose="blocked";return row;}
      if(service.occupants.some(person=>!arrived(g,person))){row.pose="waiting";return row;}
      row.stationIndex=room.slots.findIndex(slot=>slot.item?.defId===(s.course?.target?"banco-qualifiche":service.mode?lessonDesk(service.mode):service.rate===2?"simulatore":"docente"));
      row.pose="working";
      return row;
    }
    if(s.recovery){
      const room=g.rooms.find(r=>r.id===s.roomId);
      if(!room||s.recovery.returning)return row;
      const service=wellnessService(g,room);
      if(service.block){row.pose="blocked";return row;}
      row.stationIndex=room.slots.findIndex(slot=>slot.item?.defId==="postazione-recupero");
      row.pose="resting";
      return row;
    }
    const lab=g.rooms.find(r=>r.id===s.roomId&&(r.type==="proto"||r.type==="devstudio"||r.type==="preclinical"||r.type==="phase1"||r.type==="phase23"));
    if(lab){
      const clinical=lab.type==="phase1"||lab.type==="phase23";
      if(s.role!==(clinical?"clinical":"scientist"))return row;
      const activity=studies.get(lab.id)??roomActivity(g,lab);
      if(!activity)return row;
      studies.set(lab.id,activity);
      if(activity.kind==="waiting")row.pose="waiting";
      if(activity.kind==="blocked")row.pose="blocked";
      if(!activity.crewWorking)return row;
      // Reserve an active workstation once. Cabinets and beds do not need an operator.
      const places=lab.type==="proto"?["banco-prototipi","comparatore"]
        :lab.type==="devstudio"?["banco-prove","simulatore-mercato"]
        :lab.type==="phase1"?["monitor-1","pharmacy"]
        :lab.type==="phase23"?["monitor-2","biostat","pv","unitdose"]:["saggi","toss"];
      for(const id of places){
        if(!activity.machineIds.includes(id))continue;
        const index=lab.slots.findIndex(slot=>slot.item?.defId===id);
        const key=lab.id+":"+index;
        if(index<0||occupied.has(key)||!gearOn(g,lab.id,index))continue;
        occupied.add(key);
        row.pose="working";row.stationIndex=index;
        break;
      }
      return row;
    }
    const serviceRoom=g.rooms.find(r=>r.id===s.roomId&&(r.type==="cafe"||r.type==="hr"||r.type==="meeting"));
    if(serviceRoom){
      const busy=serviceRoom.type==="meeting"?g.partnership?.status==="active"&&g.partnership.roomId===serviceRoom.id:serviceRoom.type==="hr"?serviceRoom.vacancy||serviceRoom.interviewWeek===g.week:Object.values(g.productionReport?.staffLoungeVisits??{}).some(v=>v.roomId===serviceRoom.id);
      const station=serviceRoom.slots.findIndex(slot=>slot.item?.defId===(serviceRoom.type==="meeting"?"tavolo-negoziale":serviceRoom.type==="hr"?"candidature":"espresso"));
      if(busy&&station>=0&&gearOn(g,serviceRoom.id,station)){row.pose="working";row.stationIndex=station;}
      return row;
    }
    const shop=g.rooms.find(r=>r.type==="workshop"&&r.id===s.roomId);
    if(shop?.serviceLog?.week===g.week&&shop.serviceLog.worker===s.id){
      const bench=shop.slots.findIndex(slot=>slot.item?.defId==="banco-riparazioni");
      if(bench>=0&&gearOn(g,shop.id,bench)){row.pose="working";row.stationIndex=bench;}
      return row;
    }
    const selfCheck=g.productionReport?.week===g.week&&s.roomId?g.productionReport.selfChecks?.[s.roomId]:undefined;
    if(selfCheck?.staffId===s.id&&!live(s,t)&&gearOn(g,s.roomId!,selfCheck.stationIndex)){
      row.pose="working";row.stationIndex=selfCheck.stationIndex;return row;
    }
    const rest=g.productionReport?.week===g.week?g.productionReport.staffRestTime?.[s.id]??0:0;
    if(rest>0&&!(g.productionReport?.staffWorkTime?.[s.id]??0)){row.pose="resting";return row;}
    const history=work.filter(w=>w.staffId===s.id&&w.roomId===s.roomId&&w.amount>0&&gearOn(g,w.roomId,w.stationIndex)).at(-1);
    if(history)row.lastWork={roomId:history.roomId,stationIndex:history.stationIndex,jobId:history.jobId,lotId:history.lotId,phase:history.phase,amount:history.amount};
    if(live(s,t)){
      const key=t!.roomId+":"+t!.stationIndex;
      if(!occupied.has(key)){
        occupied.add(key);row.stationIndex=t!.stationIndex;row.jobId=t!.jobId;
        const job=g.jobs.find(j=>j.id===t!.jobId)!;
        row.pose=history?.jobId===job.id&&history.lotId===lotId(job)&&history.phase===job.step&&history.stationIndex===row.stationIndex?"working":"ready";
        return row;
      }
    }
    if(t?.intent==="support"&&t.jobId&&g.jobs.some(j=>j.id===t.jobId&&j.status==="active"&&j.roomId===s.roomId&&j.step!=="rilascio")){row.pose="support";row.jobId=t.jobId;}
    else if(t?.intent==="wait"||t?.intent==="check"||t?.intent==="produce")row.pose="waiting";
    return row;
  });
}
