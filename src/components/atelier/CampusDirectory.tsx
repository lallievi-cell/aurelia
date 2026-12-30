import {useLayoutEffect,useMemo,useRef,useState} from "react";
import {ChevronRight, X, AlertTriangle, CheckCircle2} from "lucide-react";
import {type Game,roomDef} from "@/tycoon/model";
import {roomDiagnostics} from "@/tycoon/engine/roomDiagnostics";
import {CampusBadge} from "./CampusBadge";
import {OwnedRoomThumbnail} from "./AtelierBuildCatalog";

export function CampusDirectory({game,visit,close}:{game:Game;visit:(id:string)=>void;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [alerts,setAlerts]=useState(false);
 const list=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
   const el=ref.current!;
   el.showModal();
   return ()=>el.close();
 },[]);
 const entries=useMemo(()=>game.rooms.map(room=>{
   const siblings=game.rooms.filter(r=>r.type===room.type);
   const name=roomDef(room.type).name+(siblings.length>1?" "+(siblings.indexOf(room)+1):"");
   const issues=roomDiagnostics(game,room);
   const issue=issues.find(d=>d.severity==="blocked")??issues.find(d=>d.severity==="warning");
   return {room,name,issue};
 }),[game]);
 const flagged=entries.filter(item=>item.issue);
 return <dialog ref={ref} data-testid="campus-directory" className="campus-directory" aria-labelledby="room-list-title"
   onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>e.stopPropagation()}>
    <header><CampusBadge name="campus"/><h2 id="room-list-title">Stanze del campus</h2>
      <button type="button" aria-label="Chiudi elenco stanze" onClick={close}><X/></button>
    </header>
    <div role="group" aria-label="Mostra stanze">
      {[false,true].map(value=><button type="button" key={String(value)} aria-pressed={alerts===value} data-testid={value?"directory-alerts":"directory-all"}
        onClick={()=>{setAlerts(value);if(list.current)list.current.scrollTop=0;}}>
        {value?"Da controllare":"Tutte"} <b>{value?flagged.length:entries.length}</b>
      </button>)}
    </div>
    <div className="directory-list" ref={list}>
     {alerts&&!flagged.length&&<p role="status">Nessun blocco o avviso nelle stanze.</p>}
     {(alerts?flagged:entries).map(({room,name,issue})=>
      <button key={room.id} type="button" data-testid={"visit-"+room.id} data-tone={issue?.severity??"ok"} onClick={()=>visit(room.id)}>
        <span aria-hidden="true"><OwnedRoomThumbnail game={game} room={room}/></span>
        <span><strong>{name}</strong><small>Liv. {room.level} · {room.w}×{room.h} · {room.slots.filter(s=>s.item).length}/{room.slots.length} strumenti</small>
          <b>{issue?<AlertTriangle size={15} aria-hidden/>:<CheckCircle2 size={15} aria-hidden/>}{issue?.title??"Nessun avviso"}</b>
        </span>
        <ChevronRight size={20} aria-hidden/>
      </button>)}
    </div>
 </dialog>;
}
