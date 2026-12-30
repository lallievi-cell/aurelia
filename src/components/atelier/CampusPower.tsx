import {useLayoutEffect,useRef} from "react";
import {ShieldAlert,ShieldCheck,ChevronRight,PlugZap,PowerOff,Snowflake,X,Zap} from "lucide-react";
import {gridCoverage,campusRoomName,capOf,gearDef,powerReport,productionStatus,roomOnline,type Game,type Room,type PowerReport} from "@/tycoon/model";
import {coldStorageStatus} from "@/tycoon/art/coldStorage";
import {OwnedRoomThumbnail} from "./AtelierBuildCatalog";
import "./campusPower.css";

export function gridName(game:Game,room:Room){
 return campusRoomName(game,room);
}

function loads(game:Game,report:PowerReport){
 return report.off.flatMap(({roomId,index})=>{
  const room=game.rooms.find(r=>r.id===roomId);
  const item=room?.slots[index]?.item;
  return room&&item?[{key:roomId+":"+index,room,name:gearDef(item.defId).name,position:index+1}]:[];
 });
}

export function PowerChanges({game,preview}:{game:Game;preview:Game}){
 const now=powerReport(game),nextReport=powerReport(preview);
 const before=loads(game,now),after=loads(preview,nextReport);
 const from=gridCoverage(game,now),to=gridCoverage(preview,nextReport);
 const restored=before.filter(a=>!after.some(b=>a.key===b.key));
 const cut=after.filter(a=>!before.some(b=>a.key===b.key));
 const still=after.filter(a=>before.some(b=>a.key===b.key));
 const stalled=game.jobs.filter(job=>job.status==="active"&&cut.some(load=>load.room.id===job.roomId)
  &&!productionStatus(game,job).blocked&&productionStatus(preview,job).blocked);
 const describe=(group:typeof before)=>group.map(a=>a.name+" · "+gridName(game,a.room)+" #"+a.position).join(", ");
 const vials=capOf(game,"vials"),next=capOf(preview,"vials");
 return <div role="status" data-testid="power-preview" className="network-change">
  <strong>Se confermi la priorità</strong>
  <div className="network-delta" data-testid="power-delta">
    <span>Riserva in uso<b>{from.reserve} → {to.reserve} kW</b></span>
    <span>Senza corrente<b>{from.missing} → {to.missing} kW</b></span>
  </div>
  {restored.length>0&&<p data-change="on"><PlugZap/>{restored.length===1?"Riparte":"Ripartono"} · {describe(restored)}</p>}
  {cut.length>0&&<p data-change="off"><PowerOff/>{cut.length===1?"Si spegne":"Si spengono"} · {describe(cut)}
   {stalled.map(job=><b key={job.id}>Si ferma il lotto di {job.client}.</b>)}</p>}
  {still.length>0&&<p>Restano spente · {describe(still)}</p>}
  {!restored.length&&!cut.length&&<p>Nessun cambio di alimentazione.</p>}
  {vials!==next&&<p><Snowflake/>Capacità flaconi · {vials} → {next}</p>}
 </div>;
}

export function ColdStatus({game,room,visit}:{game:Game;room:Room;visit:(id:string)=>void}){
 const power=game.rooms.find(r=>r.type==="power");
 const {freezer,alarm,localCapacity,capacity}=coldStorageStatus(game,room);
 const offline=!roomOnline(game,room)?"Scollegato":room.fault||room.halt?"Fermo":"Senza corrente";
 const status={missing:"Da installare",offline,online:"Acceso"};
 const Shield=alarm==="missing"?ShieldAlert:ShieldCheck;
 const outage=powerReport(game).off.some(hit=>hit.roomId===room.id);
 return <>
  <div className="cold-state" data-testid="cold-state">
   <span data-on={freezer==="online"} data-testid="cold-freezer">
    <b><Snowflake aria-hidden size={18}/>Freezer</b>
    <strong>{localCapacity} {localCapacity>0&&localCapacity!==capacity?"posti base":"posti attivi"}</strong>
    <small>{status[freezer]}</small>
   </span>
   <span data-on={alarm==="online"} data-testid="cold-alarm">
    <b><Shield aria-hidden size={18}/>Allarme</b>
    <strong>{alarm==="missing"?"Senza protezione":"Scorte protette"}</strong>
    <small>{status[alarm]}</small>
   </span>
  </div>
  {outage&&power&&<button type="button" className="ops-rail" onClick={()=>visit(power.id)}><Zap/><span>Apri la centralina</span><ChevronRight/></button>}
 </>;
}

export function CampusPower({game,report,visit,close}:{game:Game;report:PowerReport;visit:(id:string)=>void;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
  const el=ref.current!;
  el.showModal();
  return ()=>el.close();
 },[]);
 const off=loads(game,report);
 const rooms=Array.from(new Set(off.map(o=>o.room)));
 const panel=game.rooms.find(r=>r.type==="power");
 const center=game.rooms.find(r=>r.type==="energycenter");
 const {served,grid,reserve,missing}=gridCoverage(game,report);
 return <dialog ref={ref} data-testid="power-outage" className="network-dialog" aria-labelledby="outage-title"
  onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>e.stopPropagation()}>
  <header><span><Zap/></span><h2 id="outage-title">Rete elettrica</h2><button aria-label="Chiudi rete elettrica" onClick={close}><X/></button></header>
  <div className="network-body">
   <div className="network-gauge">
    <strong>{served} kW <small>su {report.demand} richiesti</small></strong>
    <div aria-hidden><i style={{width:100*grid/report.demand+"%"}}/><i style={{width:100*reserve/report.demand+"%"}}/></div>
    <p data-testid="power-split">Rete {grid} kW · Riserva {reserve} kW · Mancano {missing} kW</p>
    {report.supply>grid&&<p>{report.supply-grid} kW liberi, insufficienti per le utenze spente.</p>}
   </div>
   {center&&!rooms.includes(center)&&<button type="button" data-testid="outage-network" onClick={()=>visit(center.id)}>
    <OwnedRoomThumbnail game={game} room={center}/>
    <span><strong>Gestione energetica</strong>
     <b>{report.sharing?"Riserva condivisa":center.networkEnabled?"Condivisione sospesa":"Riserva locale"}</b>
    </span><ChevronRight aria-hidden/>
   </button>}
   <h3>Senza corrente · {off.length}</h3>
   {rooms.map(room=><button type="button" key={room.id} data-testid={"outage-"+room.id} onClick={()=>visit(room.id)}>
    <OwnedRoomThumbnail game={game} room={room}/>
    <span><strong>{gridName(game,room)}</strong>
     {off.filter(hit=>hit.room===room).map(hit=><small key={hit.key}>{hit.position} · {hit.name}</small>)}
     {room.type==="cold"&&<b>Flaconi · {game.vials} in scorta, {capOf(game,"vials")} posti attivi</b>}
     {game.jobs.some(job=>job.roomId===room.id)&&<b>Lotto in corso</b>}
    </span><ChevronRight/>
   </button>)}
   {!panel&&<p>Costruisci una Centralina e installa un generatore o un trasformatore. La tecnologia Energia del campus sblocca la stanza.</p>}
  </div>
  {panel&&<button type="button" className="network-action" data-testid="outage-grid" onClick={()=>visit(panel.id)}><PlugZap/>Apri la centralina<ChevronRight/></button>}
 </dialog>;
}
