import { useMemo,useState } from "react";
import {changedSuppliers} from "@/tycoon/engine/lineSupplies";
import { MAT_LABEL,setRoomDoor,type Game,type Room } from "@/tycoon/model";
import { campusNavigation,doorCandidates,doorPreferenceOf,doorRoute,cellKey,type DoorPreference,type Door } from "@/tycoon/engine/navigation";
import { DoorOpen, Route, RotateCcw, Check } from "lucide-react";
import {hasLineRoutes,lineRoutes} from "@/tycoon/engine/lineRoutes";
import "./roomDoorEditor.css";

const sideName={N:"Nord",E:"Est",S:"Sud",W:"Ovest"} as const;
const key=(p:DoorPreference)=>p.side+":"+p.offset;
export function RoomDoorEditor({game,room,apply}:{game:Game;room:Room;apply:(g:Game|string)=>void}){
 const nav=campusNavigation(game),active=nav.doors.get(room.id),hq=game.rooms.find(r=>r.type==="hq");
 const options=doorCandidates(game,room).filter(d=>nav.reachable.has(cellKey(d.outside))).map(d=>({door:d,pref:doorPreferenceOf(room,d)}));
 const [selected,setSelected]=useState<string|null>(null);

 const activeKey=active?key(doorPreferenceOf(room,active)):null;
 const preference=room.doorPreference;
 const fallback=!!preference&&activeKey!==key(preference);
 const distance=(door:Door)=>{
  if(!hq)return null;
  const doors=new Map(nav.doors);doors.set(room.id,door);
  const route=doorRoute({...nav,doors},hq.id,room.id);
  return route.length?route.length-1:null;
 };
 const chosen=options.find(x=>key(x.pref)===selected);
 const preview=chosen?.door??active;
 const current=active?distance(active):null;
 const steps=preview?distance(preview):null;
 const delta=current!==null&&steps!==null?steps-current:null;
 const different=chosen&&key(chosen.pref)!==activeKey;
 const canPin=chosen&&(!preference||key(preference)!==key(chosen.pref));
 const routing=useMemo(()=>{
  if(!selected||!hasLineRoutes(game,room))return null;
  const pref=options.find(o=>key(o.pref)===selected)?.pref;
  if(!pref)return null;
  const next=setRoomDoor(game,room.id,pref);
  if(typeof next==="string")return next;
  const before=lineRoutes(game,room)?.routes??[];
  const after=lineRoutes(next,next.rooms.find(r=>r.id===room.id)!)?.routes??[];
  const distances=Array.from(new Set([...before,...after].map(r=>r.otherId))).map(id=>{
   const from=before.find(r=>r.otherId===id),to=after.find(r=>r.otherId===id);
   return {id,name:(from??to)!.name,from:from?from.cells.length-1:null,to:to?to.cells.length-1:null};
  });
  return {distances,changes:changedSuppliers(game,next,room)};
 },[game,room,selected]);
 const unit=40,margin=22,w=room.w*unit,h=room.h*unit;
 const label=(p:DoorPreference)=>sideName[p.side]+" "+(p.offset+1);
 const select=(pref:DoorPreference)=>setSelected(key(pref));
 const save=(value:DoorPreference|null)=>{
  const result=setRoomDoor(game,room.id,value);
  apply(result);
  if(typeof result!=="string")setSelected(null);
 };
 return <section className="aurelia-door-editor" data-testid="room-door-editor" data-active={activeKey??""}>
  <header><DoorOpen aria-hidden size={24}/><strong>Ingresso</strong>
    <span>{fallback?"Alternativo":preference?"Manuale":"Automatico"}</span>
  </header>
  {options.length>0?<><div className="door-chart">
   <svg className="aurelia-door-plan" viewBox={`0 0 ${w+margin*2} ${h+margin*2}`} role="img" aria-label="Pianta con porte numerate, nord in alto">
    <rect x={margin} y={margin+4} width={w} height={h} rx="5" fill="#0b334f"/>
    <rect x={margin} y={margin} width={w} height={h} rx="4" fill="#e9faff" stroke="#96d5ef" strokeWidth="4"/>
    {Array.from({length:room.w*room.h},(_,i)=><rect key={i} x={margin+(i%room.w)*unit+1} y={margin+Math.floor(i/room.w)*unit+1} width={unit-2} height={unit-2} rx="3" fill="#badff0" />)}
    <text x="7" y="13" fill="#dcfaff" fontSize="10" fontWeight="bold">N ↑</text>
    {options.map(({door,pref},i)=>{
      const x=margin+(door.inside.c-room.c+.5)*unit,y=margin+(door.inside.r-room.r+.5)*unit;
      const isActive=activeKey===key(pref),picked=selected===key(pref);
      const cx=pref.side==="W"?margin-4:pref.side==="E"?margin+w+4:x;
      const cy=pref.side==="N"?margin-4:pref.side==="S"?margin+h+4:y;
      const color=picked?"#ffcd48":isActive?"#44ecc3":"#f5fcff";
      return <g key={key(pref)} style={{cursor:"pointer"}} onClick={()=>select(pref)}>
       <path d={`M${x} ${y} L${cx} ${cy}`} stroke="#4588af" strokeWidth="14" strokeLinecap="round"/>
       <path d={`M${x} ${y} L${cx} ${cy}`} stroke={color} strokeWidth="9" strokeLinecap="round"/>
       <circle cx={cx} cy={cy} r="19" fill="transparent"/>
       <circle cx={cx} cy={cy} r="13" fill={color} stroke="#0a3854" strokeWidth="2"/>
       <text x={cx} y={cy+5} textAnchor="middle" fontSize="14" fontWeight="1000" fill="#123d56" pointerEvents="none">{i+1}</text>
      </g>;
    })}
   </svg>
   <div role="status" data-testid="door-distance"><Route size={22} aria-hidden/>Dalla Direzione
    <strong>{steps===null?"—":steps+" "+(steps===1?"tratto":"tratti")}</strong>
    {different&&delta!==null?<b>{delta===0?"Stessa distanza":(delta>0?"+":"")+delta+" "+(Math.abs(delta)===1?"tratto":"tratti")}</b>
      :<small>{active?"In uso · "+label(doorPreferenceOf(room,active)):"Scegli una porta"}</small>}
   </div>
  </div>
  <div className="aurelia-door-options" role="group" aria-label="Ingressi collegati">
   {options.map(({pref},i)=><button type="button" key={key(pref)} data-testid={"door-option-"+pref.side+"-"+pref.offset} data-active={String(activeKey===key(pref))} aria-pressed={selected===key(pref)} onClick={()=>select(pref)}>
    <b>{i+1}</b>{label(pref)}{activeKey===key(pref)&&<Check size={16} aria-label="In uso"/>}
   </button>)}
  </div></>:<p role="status">Nessun ingresso collegato. Costruisci prima un corridoio.</p>}
  {fallback&&<p role="status">La porta scelta non è raggiungibile. Il campus cerca un accesso alternativo.</p>}
  {typeof routing==="string"?<p className="course-warning" role="status">{routing}</p>:
   different&&routing&&routing.distances.length>0&&<div className="door-impact" role="status" data-testid="door-impact">
    <strong>{label(chosen.pref)} · passi sulla mappa</strong>
    {routing.changes.map(c=><section className="door-switch" key={c.key} data-testid={"supplier-change-"+c.key}>
      <strong>{MAT_LABEL[c.key]} · cambio fornitore</strong>
      <span>{c.from} → {c.to}</span>
      <small>{c.stepsBefore} → {c.stepsAfter} passi</small>
    </section>)}
    {routing.distances.map(({id,name,from,to})=><div key={id} data-testid={"door-impact-"+id}
      data-delta={from===null||to===null?"swap":to===from?"same":to<from?"shorter":"longer"}>
      <span>{name}</span><b>{from===null?"Nuova · "+to:to===null?"Non più usata":from+" → "+to}</b>
    </div>)}
   </div>}
  <div className="door-save">
   {preference&&<button type="button" data-testid="reset-room-door" onClick={()=>save(null)}><RotateCcw size={16} aria-hidden/>Automatico</button>}
   {options.length>0&&<button type="button" data-testid="confirm-room-door" disabled={!canPin||typeof routing==="string"} onClick={()=>chosen&&save(chosen.pref)}>
    {canPin?"Conferma · "+label(chosen.pref):chosen?"Ingresso scelto":"Scegli una porta"}
   </button>}
  </div>
 </section>;
}
