import {useLayoutEffect,useRef} from "react";
import {BellRing,ChevronRight,PlugZap,PowerOff,Snowflake,X,Zap} from "lucide-react";
import {capOf,gearDef,gearOn,powerReport,productionStatus,roomDef,roomOnline,type Game,type Room,type PowerReport} from "@/tycoon/model";
import {RoomThumbnail} from "./AtelierBuildCatalog";
import "./campusPower.css";

export function gridName(game:Game,room:Room){
 const peers=game.rooms.filter(r=>r.type===room.type);
 return roomDef(room.type).name+(peers.length>1?" "+(peers.indexOf(room)+1):"");
}

function loads(game:Game,report:PowerReport){
 return report.off.flatMap(({roomId,index})=>{
  const room=game.rooms.find(r=>r.id===roomId);
  const item=room?.slots[index]?.item;
  return room&&item?[{key:roomId+":"+index,room,name:gearDef(item.defId).name,position:index+1}]:[];
 });
}

export function PowerChanges({game,preview}:{game:Game;preview:Game}){
 const before=loads(game,powerReport(game)),after=loads(preview,powerReport(preview));
 const restored=before.filter(a=>!after.some(b=>a.key===b.key));
 const cut=after.filter(a=>!before.some(b=>a.key===b.key));
 const still=after.filter(a=>before.some(b=>a.key===b.key));
 const stalled=game.jobs.filter(job=>job.status==="active"&&cut.some(load=>load.room.id===job.roomId)
  &&!productionStatus(game,job).blocked&&productionStatus(preview,job).blocked);
 const describe=(group:typeof before)=>group.map(a=>a.name+" · "+gridName(game,a.room)+" #"+a.position).join(", ");
 const vials=capOf(game,"vials"),next=capOf(preview,"vials");
 return <div role="status" data-testid="power-preview" className="network-change">
  <strong>Se confermi la priorità</strong>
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
 const status=(id:string)=>{
  const index=room.slots.findIndex(s=>s.item?.defId===id);
  if(index<0)return "Da installare";
  if(!roomOnline(game,room))return "Scollegato";
  if(room.fault||room.halt)return "Fermo";
  return gearOn(game,room.id,index)?"Acceso":"Senza corrente";
 };
 const outage=powerReport(game).off.some(hit=>hit.roomId===room.id);
 return <>
  <div className="cold-state" data-testid="cold-state">
   {["freezer","allarme"].map(id=>{
    const state=status(id);
    return <span key={id} data-on={state==="Acceso"}>{id==="freezer"?<Snowflake/>:<BellRing/>}{gearDef(id).name}<b>{state}</b></span>;
   })}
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
 const gap=Math.max(0,report.demand-report.supply);
 return <dialog ref={ref} data-testid="power-outage" className="network-dialog" aria-labelledby="outage-title"
  onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>e.stopPropagation()}>
  <header><span><Zap/></span><h2 id="outage-title">Rete elettrica</h2><button aria-label="Chiudi rete elettrica" onClick={close}><X/></button></header>
  <div className="network-body">
   <div className="network-gauge">
    <strong>{report.supply} kW <small>su {report.demand} richiesti</small></strong>
    <div><i style={{width:100*report.supply/Math.max(1,report.demand)+"%"}}/></div>
    <p>Per alimentare tutto senza riserva servono altri {gap} kW.</p>
    {!!report.reserveUsed&&<p>Riserva in uso · {report.reserveUsed} kW</p>}
   </div>
   <h3>Senza corrente · {off.length}</h3>
   {rooms.map(room=><button type="button" key={room.id} data-testid={"outage-"+room.id} onClick={()=>visit(room.id)}>
    <RoomThumbnail def={roomDef(room.type)}/>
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
