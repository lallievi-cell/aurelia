import { useState } from "react";
import { setRoomDoor,type Game,type Room } from "@/tycoon/model";
import { campusNavigation,doorCandidates,doorPreferenceOf,doorRoute,cellKey,type DoorPreference,type Door } from "@/tycoon/engine/navigation";
import { AtelierCommand } from "./Atelier";
import "./roomDoorEditor.css";

const sideName={N:"Nord",E:"Est",S:"Sud",W:"Ovest"} as const;
const key=(p:DoorPreference)=>p.side+":"+p.offset;
export function RoomDoorEditor({game,room,apply}:{game:Game;room:Room;apply:(g:Game|string)=>void}){
 const nav=campusNavigation(game),active=nav.doors.get(room.id),hq=game.rooms.find(r=>r.type==="hq");
 const options=doorCandidates(game,room).filter(d=>nav.reachable.has(cellKey(d.outside))).map(d=>({door:d,pref:doorPreferenceOf(room,d)}));
 const [selected,setSelected]=useState<string|null>(null);
 const chosen=options.find(x=>key(x.pref)===selected);
 const activeKey=active?key(doorPreferenceOf(room,active)):null;
 const preference=room.doorPreference;
 const fallback=!!preference&&activeKey!==key(preference);
 const distance=(door:Door)=>{
  if(!hq)return null;
  const doors=new Map(nav.doors);doors.set(room.id,door);
  const route=doorRoute({...nav,doors},hq.id,room.id);
  return route.length?route.length-1:null;
 };
 const unit=36,margin=26,w=room.w*unit,h=room.h*unit;
 const mark=(door:Door)=>{
  const x=margin+(door.inside.c-room.c+.5)*unit,y=margin+(door.inside.r-room.r+.5)*unit;
  return {x:door.side==="W"?margin:door.side==="E"?margin+w:x,y:door.side==="N"?margin:door.side==="S"?margin+h:y};
 };
 return <section className="aurelia-door-editor" data-testid="room-door-editor" data-active={activeKey??""}>
  <header><span>ACCESSI E COLLEGAMENTI</span><strong>Ingresso della stanza</strong><small>Seleziona un ingresso raggiungibile. Le modifiche sono gratuite.</small></header>
  <svg className="aurelia-door-plan" viewBox={`0 0 ${w+margin*2} ${h+margin*2}`} role="img" aria-label="Pianta della stanza, porte numerate e corridoi accessibili">
   <rect x={margin} y={margin} width={w} height={h} fill="#e2e8d9" stroke="#688374" strokeWidth="2"/>
   {Array.from({length:room.w*room.h},(_,i)=><rect key={i} x={margin+(i%room.w)*unit} y={margin+Math.floor(i/room.w)*unit} width={unit} height={unit} fill="none" stroke="#9aafa0" strokeWidth=".7"/>)}
   {options.map(({door,pref},i)=>{
    const p=mark(door),active=activeKey===key(pref),preview=selected===key(pref);
    return <g key={key(pref)} style={{cursor:"pointer"}} onClick={()=>setSelected(key(pref))}><circle cx={p.x} cy={p.y} r="16" fill="transparent"/><circle cx={p.x} cy={p.y} r="11" fill={preview?"#e6c17b":active?"#34795b":"#c5d5c3"} stroke={preview?"#89632f":"#496b56"} strokeWidth={preview?2:1.5}/><text x={p.x} y={p.y+4} textAnchor="middle" fontSize="11" fontWeight="bold" fill={active&&!preview?"#fff":"#203b30"} pointerEvents="none">{i+1}</text></g>;
   })}
   <text x="8" y="13" fill="#62766a" fontSize="10" fontWeight="bold">N ↑</text>
  </svg>
  <div className="aurelia-door-options" role="group" aria-label="Ingressi collegati">
   {options.map(({door,pref},i)=><button type="button" key={key(pref)} data-testid={"door-option-"+pref.side+"-"+pref.offset} data-active={String(activeKey===key(pref))} aria-pressed={selected===key(pref)} onClick={()=>setSelected(key(pref))}><b>{i+1}</b><span>{sideName[pref.side]} · {pref.offset+1}<small>{distance(door)??"—"} tratti dalla direzione{activeKey===key(pref)?" · Attuale":""}</small></span></button>)}
  </div>
  {!options.length&&<p role="status">Nessun ingresso collegato. Costruisci prima un corridoio.</p>}
  {fallback&&<p role="status">L'ingresso preferito non è raggiungibile. Il campus usa un accesso alternativo, se disponibile.</p>}
  <AtelierCommand variant="primary" data-testid="confirm-room-door" disabled={!chosen||key(chosen.pref)===key(preference??{side:"N",offset:-1})} onClick={()=>{if(chosen){apply(setRoomDoor(game,room.id,chosen.pref));setSelected(null);}}}>Conferma ingresso</AtelierCommand>
  {preference&&<AtelierCommand data-testid="reset-room-door" onClick={()=>{apply(setRoomDoor(game,room.id,null));setSelected(null);}}>Ingresso automatico</AtelierCommand>}
 </section>;
}
