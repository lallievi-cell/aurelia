import { campusNavigation, doorRoute, type Cell } from "../engine/navigation.ts";
import type { Game, PowerReport, Room } from "../model";
import type { MaintenanceTrip } from "../engine/coordinatedMaintenance";
import type { StaffTrace } from "../engine/staffJourney";

export type NetworkPath = {kind:"power"|"service"; cells: Cell[]};
type Overlay = "normal"|"power"|"quality"|"staff";
type Signal = {room:Room; label:string; color:string};

/** Arrows follow connected doors. Read the planner for a preview or the
 * technician's recorded walk for a completed call. Never book a second trip. */
export function networkSignals(
  game:Game, power:PowerReport, overlay:Overlay, selectedId:string|null,
  trace:StaffTrace|null, preview:(shop:Room)=>MaintenanceTrip|null,
) {
  const paths:NetworkPath[]=[], badges:Signal[]=[];
  const selected=game.rooms.find(r=>r.id===selectedId);
  if(!trace && (overlay==="power" || (overlay==="normal" && selected?.type==="energycenter"))){
    // The energy layer is always prospective. In the control room the last
    // actual delivery is still visible even when the battery just emptied.
    const logged=overlay==="normal" && selected?.networkLog?.week===game.week ? selected.networkLog : null;
    const allocations=logged?.allocations ?? (power.sharing ? power.allocations : undefined);
    if(allocations?.length){
      const nav=campusNavigation(game);
      const bank=game.rooms.find(r=>r.type==="power" && !r.halt && nav.rooms.has(r.id) &&
        r.slots.some(s=>s.item?.defId==="accumulatore"));
      const start=bank && nav.doors.get(bank.id)?.inside;
      for(const {roomId,kw} of allocations){
        const room=game.rooms.find(r=>r.id===roomId);
        if(!room || !Number.isFinite(kw) || kw<=0)continue;
        const verb=logged ? (kw===1?"erogato":"erogati") : (kw===1?"previsto":"previsti");
        badges.push({room,label:"+"+kw+" kW "+verb,color:"#995e0c"});
        const end=nav.doors.get(roomId)?.inside;
        if(!start || !bank || !end || room===bank)continue;
        const cells=doorRoute(nav,bank.id,roomId);
        if(cells.length)paths.push({kind:"power",cells:[start,...cells,end]});
      }
    }
  }else if(trace || overlay==="staff" || (overlay==="normal" && selected?.type==="workshop")){
    const shop=game.rooms.find(r=>r.type==="workshop");
    if(!shop)return {paths,badges};
    const log=shop.serviceLog;
    const done=log?.week===game.week && !!log.secondTargetId;
    if(trace && (!done || trace.id!==log.worker))return {paths,badges};
    const trip=!done && shop.coordinated ? preview(shop) : null;
    if(!done && !trip?.secondTarget)return {paths,badges};
    const ids=done?[log.targetId,log.secondTargetId]:[trip?.target.id,trip?.secondTarget?.id];
    const stops=ids.map(id=>game.rooms.find(r=>r.id===id));
    const [first,second]=stops;
    if(!first || !second || first===second)return {paths,badges};
    const history=done ? game.staffMotion?.[log.worker]?.traversed : undefined;
    const cells=trace?.cells ?? history ?? (trip ? [trip.path.at(-1)!,...trip.path] : []);
    // Changes to the map can invalidate an old route, including a walk
    // replaced by the technician's next assignment or a newly chosen door.
    const at=(room:Room)=>cells.findIndex(p=>game.tiles[p.r]?.[p.c]?.roomId===room.id);
    const a=at(first), b=at(second);
    if(a<0 || b<=a || !cells.every((p,i)=>{
      const tile=game.tiles[p.r]?.[p.c];
      return (tile?.roomId || tile?.corridor) && (!i || Math.abs(cells[i-1].c-p.c)+Math.abs(cells[i-1].r-p.r)===1);
    }))return {paths,badges};
    for(const [i,room] of [first,second].entries()){
      badges.push({room,label:(i+1)+" · "+(done?"Riparata":"In programma"),color:"#146c69"});
    }
    if(!trace)paths.push({kind:"service",cells});
  }
  return {paths,badges};
}
