import { campusNavigation, doorRoute, type Cell } from "@/tycoon/engine/navigation";
import { gearOn, productionStatus, qcRoomCapacity, type Game, type Job, type Room, type Staff } from "@/tycoon/model";

/**
 * M2.2a — deterministic task INTENT snapshot, not an additional work budget.
 * The weekly production engine remains authoritative. Never persist these derived
 * reservations or use them to pay, consume stock, or advance a lot.
 */
export type StaffIntent = "idle" | "wait" | "blocked" | "produce" | "check" | "support";
export type StaffTask = {
  staffId: string;
  roomId: string | null;
  intent: StaffIntent;
  reason: "unassigned" | "other-duty" | "no-job" | "room-offline" | "line-blocked" |
    "no-station" | "qc-queue" | "production" | "quality" | "crew-support";
  stationIndex: number | null;
  jobId: string | null;
  /** Planned sample route, NOT the worker's current position or elapsed travel. */
  sampleRoute: Cell[];
};
const lineTypes = new Set(["pilot", "plant", "sterile"]);
const byId = <T extends {id:string}>(a:T,b:T) => a.id.localeCompare(b.id);
const byDue = (a:Job,b:Job) => a.due-b.due || byId(a,b);
function stationIndices(g:Game,room:Room,ids:readonly string[]) {
  return room.slots.flatMap((s,i)=>s.item && ids.includes(s.item.defId) && gearOn(g,room.id,i) ? [i] : []);
}
function productionStation(g:Game,room:Room,job:Job):number|null {
  const reactor=room.type==="pilot"?"reattore":room.type==="plant"?"reattore-gmp":"bioreattore";
  const filter=room.type==="pilot"?"filtro-pilota":room.type==="plant"?"filtro":"isolatore";
  // A line without an optional filter still runs the slower manual phase.
  const preferred=job.step==="filtro"?stationIndices(g,room,[filter])[0]:undefined;
  return preferred ?? stationIndices(g,room,[reactor])[0] ?? null;
}
export function staffTaskPlan(g:Game): StaffTask[] {
  const nav=campusNavigation(g);
  const people=[...g.staff].sort(byId);
  const rooms=[...g.rooms].sort(byId);
  const tasks=new Map<string,StaffTask>();
  const set=(s:Staff,intent:StaffIntent,reason:StaffTask["reason"],stationIndex:number|null=null,jobId:string|null=null,sampleRoute:Cell[]=[])=>{
    tasks.set(s.id,{staffId:s.id,roomId:s.roomId,intent,reason,stationIndex,jobId,sampleRoute});
  };
  const inRoom=(room:Room,role:Staff["role"])=>people.filter(s=>s.roomId===room.id && s.role===role);
  for(const s of people) {
    const room=rooms.find(r=>r.id===s.roomId);
    if(!room) set(s,"idle","unassigned");
    else if(!nav.rooms.has(room.id)||room.halt>0) set(s,"blocked","room-offline");
    else set(s,"idle","other-duty");
  }
  for(const room of rooms.filter(r=>lineTypes.has(r.type)&&nav.rooms.has(r.id)&&r.halt<=0)) {
    const crew=inRoom(room,"operator");
    if(!crew.length)continue;
    const job=g.jobs.filter(j=>j.status==="active"&&j.roomId===room.id).sort(byDue)[0];
    if(!job){for(const s of crew)set(s,"idle","no-job");continue;}
    const status=productionStatus(g,job);
    if(status.blocked){for(const s of crew)set(s,"blocked","line-blocked",null,job.id);continue;}
    if(job.step==="rilascio"){for(const s of crew)set(s,"wait","qc-queue",null,job.id);continue;}
    const station=productionStation(g,room,job);
    if(station===null){for(const s of crew)set(s,"blocked","no-station",null,job.id);continue;}
    set(crew[0]!,"produce","production",station,job.id);
    // Existing aggregate crew contribution remains unchanged; do not put two people on one machine.
    for(const s of crew.slice(1))set(s,"support","crew-support",null,job.id);
  }
  // One available analyst per physical powered QC station. Capacity is still
  // measured by the existing finite shared QC engine, not by this visual intent.
  const available:{room:Room;staff:Staff;index:number}[]=[];
  for(const room of rooms.filter(r=>r.type==="qc"&&nav.rooms.has(r.id)&&r.halt<=0)){
    const crew=inRoom(room,"qa");
    const stations=stationIndices(g,room,["bilancia","hplc"]);
    if(qcRoomCapacity(g,room)<=0){for(const s of crew)set(s,"blocked","no-station");continue;}
    for(const s of crew)set(s,"wait","no-job");
    crew.slice(0,stations.length).forEach((staff,i)=>available.push({room,staff,index:stations[i]!}));
  }
  const queue=g.jobs.filter(j=>j.status==="active"&&j.step==="rilascio"&&j.roomId&&!productionStatus(g,j).blocked).sort(byDue);
  const reservedJobs=new Set<string>();
  for(const job of queue){
    if(reservedJobs.has(job.id))continue;
    const candidates=available.map((entry,i)=>({entry,i,route:doorRoute(nav,job.roomId!,entry.room.id)}))
      .filter(c=>c.route.length>0)
      .sort((a,b)=>a.route.length-b.route.length||byId(a.entry.room,b.entry.room)||a.entry.index-b.entry.index||byId(a.entry.staff,b.entry.staff));
    const selected=candidates[0];
    if(!selected)continue;
    const {entry,route,i}=selected;
    set(entry.staff,"check","quality",entry.index,job.id,route);
    reservedJobs.add(job.id);available.splice(i,1);
  }
  return people.map(s=>tasks.get(s.id)!);
}
