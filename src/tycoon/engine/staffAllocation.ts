import type { Role, Staff } from "@/tycoon/model";

export type WorkStation={roomId:string;slot:number;role:Role;demand:number;label:string};
export type StationReservation={staffId:string;roomId:string;slot:number};
const key=(s:WorkStation)=>s.roomId+":"+s.slot;
const staffOrder=(a:Staff,b:Staff)=>b.skill-a.skill||a.id.localeCompare(b.id);
const stationOrder=(a:WorkStation,b:WorkStation)=>b.demand-a.demand||a.roomId.localeCompare(b.roomId)||a.slot-b.slot;
/** Reservation snapshot for existing assignments. No station is claimed by two workers. */
export function reserveStations(staff:readonly Staff[],stations:readonly WorkStation[]):StationReservation[]{
  const available=stations.slice().sort(stationOrder);
  const out:StationReservation[]=[],taken=new Set<string>();
  for(const person of staff.slice().sort(staffOrder)){
    const station=available.find(s=>s.roomId===person.roomId&&s.role===person.role&&!taken.has(key(s)));
    if(!station)continue;
    taken.add(key(station));out.push({staffId:person.id,roomId:station.roomId,slot:station.slot});
  }
  return out;
}
/** Only automatic workers are movable; manual staff occupy seats even if gear is absent. */
export function allocateStaff(staff:readonly Staff[],stations:readonly WorkStation[],roomLimits:ReadonlyMap<string,number>):Map<string,string|null>{
  const manual=staff.filter(s=>!s.autoAssign),auto=staff.filter(s=>s.autoAssign);
  const occupied=new Map<string,number>(),taken=new Set<string>();
  for(const s of manual)if(s.roomId)occupied.set(s.roomId,(occupied.get(s.roomId)??0)+1);
  for(const r of reserveStations(manual,stations))taken.add(r.roomId+":"+r.slot);
  const result=new Map<string,string|null>();
  // Stable existing placement wins among equal demand, then skill and ID.
  for(const s of auto.slice().sort((a,b)=>Number(!!b.roomId)-Number(!!a.roomId)||staffOrder(a,b))){
    const choices=stations.filter(w=>w.role===s.role&&!taken.has(key(w))&&(occupied.get(w.roomId)??0)<(roomLimits.get(w.roomId)??0))
      .sort((a,b)=>b.demand-a.demand||Number(b.roomId===s.roomId)-Number(a.roomId===s.roomId)||stationOrder(a,b));
    const selected=choices[0];
    result.set(s.id,selected?.roomId??null);
    if(selected){taken.add(key(selected));occupied.set(selected.roomId,(occupied.get(selected.roomId)??0)+1);}
  }
  return result;
}
