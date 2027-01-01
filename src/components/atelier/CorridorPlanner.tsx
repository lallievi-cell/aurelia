import {useMemo,useState} from "react";
import {Building2,Check,CornerUpLeft,Leaf,LockKeyhole,Plus,Route,Trash2,Undo2} from "lucide-react";
import {campusNavigation,cellKey,type Cell} from "@/tycoon/engine/navigation";
import {corridorCost,previewCorridors,corridorRefund,parcelAt,placeCorridors,roomDef,type Game} from "@/tycoon/model";
import {soundBuild,soundClick} from "@/tycoon/audio";
import {AtelierCommand} from "./Atelier";

export function connectionChanges(before:Game,after:Game){
 const old=campusNavigation(before).rooms,next=campusNavigation(after).rooms;
 const gained:string[]=[],lost:string[]=[];
 for(const r of after.rooms){
   if(old.has(r.id)!==next.has(r.id))(next.has(r.id)?gained:lost).push(roomDef(r.type).name);
 }
 return {gained,lost};
}

const money=(n:number)=>n.toLocaleString("it-IT")+" €";
// Only taps on existing roads are waypoints. The engine receives a list of new tiles.
type Step=Cell&{via?:true};
type Props={game:Game;start:Cell;initialStroke?:Cell[];apply:(g:Game|string)=>void;close:()=>void;remove:(at:Cell)=>void;back?:()=>void};

/** Fixed north, centred on the last tap. Only new cells are billable. */
export function CorridorPlanner({game,start,initialStroke,apply,close,remove,back}:Props){
 const [anchor,setAnchor]=useState(start);
 const [steps,setSteps]=useState<Step[]>(()=>initialStroke?.length?[...initialStroke]:game.tiles[start.r]?.[start.c]?.corridor?[]:[start]);
 const stroke=useMemo(()=>steps.filter(s=>!s.via),[steps]);
 const tip=steps.at(-1)??anchor;
 const selectedRoad=!!game.tiles[anchor.r]?.[anchor.c]?.corridor;
 const plan=useMemo(()=>stroke.length?previewCorridors(game,stroke):null,[game,stroke]);
 const valid=plan&&typeof plan!=="string"?plan:null;
 const nav=campusNavigation(valid?.draft??game);
 const connected=nav.reachable.has(cellKey(tip));
 const changes=valid?connectionChanges(game,valid.draft):null;
 const refund=corridorRefund(game,anchor.c,anchor.r);
 const affordable=Math.floor(game.cash/corridorCost);
 const partialFunds=stroke.length>1&&typeof plan==="string"&&affordable>0&&affordable<stroke.length;
 const hint=!steps.length&&!selectedRoad?"Nessun tratto selezionato.":typeof plan==="string"?plan:changes?.lost.length?"Si isolano · "+changes.lost.join(", "):
   !connected?"Tratto isolato. Collegalo alla Direzione.":changes?.gained.length?"Colleghi · "+changes.gained.join(", "):
   "Collegato alla Direzione";
 const commit=()=>{
   const result=placeCorridors(game,stroke);
   apply(result);
   if(typeof result!=="string"){soundBuild();close();}
 };
 return <section className="campus-path" data-testid="corridor-planner">
   <header><Route aria-hidden="true"/><strong>{stroke.length?"Da posare · "+stroke.length:"Rete del campus"}</strong>
    <span>{tip.c}, {tip.r}</span>
    {stroke.length>0&&<AtelierCommand data-testid="path-undo" aria-label="Annulla ultimo tratto" disabled={!!back&&steps.length===1}
      onClick={()=>setSteps(s=>s.slice(0,-1))}><Undo2 aria-hidden="true"/></AtelierCommand>}
   </header>
   <div className="path-layout">
    <div className="path-grid" role="group" aria-label="Pianta dei corridoi">
     {Array.from({length:25},(_,i)=>{
       const dx=i%5-2,dy=Math.floor(i/5)-2,c=tip.c+dx,r=tip.r+dy;
       const at={c,r},key=cellKey(at),tile=game.tiles[r]?.[c],land=parcelAt(c,r,game);
       const room=tile?.roomId?game.rooms.find(x=>x.id===tile.roomId):null;
       const step=stroke.findIndex(x=>x.c===c&&x.r===r);
       const adjacent=Math.abs(dx)+Math.abs(dy)===1;
       const reused=!!valid?.reused.has(key)||steps.some(s=>s.via&&cellKey(s)===key);
       const kind=!tile?"outside":!land||!game.owned.includes(land.id)?"locked":room?"room":tile.ground==="garden"?"garden":
         step>=0?"planned":tile.corridor?"road":adjacent?"add":"empty";
       const title=room?roomDef(room.type).name:kind==="garden"?"Giardino":kind==="locked"?"Terreno da acquistare":kind==="planned"?"Tratto "+(step+1):
         kind==="road"?(reused?"Tratto già costruito":stroke.length?"Prosegui sul corridoio":"Corridoio"):kind==="add"?"Aggiungi":"";
       const action=kind==="add"||(kind==="road"&&i!==12&&(!stroke.length||adjacent));
       return <button key={i} type="button" disabled={!action} data-testid={"path-cell-"+key} data-kind={kind} data-reused={reused} aria-current={i===12?"location":undefined}
         aria-label={(title||"Casella")+" "+key} title={title||undefined}
         onClick={()=>{
           soundClick();
           if(kind==="road"&&!stroke.length)setAnchor(at);
           else setSteps(s=>[...s,kind==="road"?{...at,via:true}:at]);
         }}>
         {room?<><Building2 size={16}/><small>{room.type==="hq"?"HQ":roomDef(room.type).name.slice(0,3)}</small></>:kind==="garden"?<Leaf/>:
           kind==="locked"?<LockKeyhole size={15}/>:kind==="add"?<Plus/>:kind==="planned"?step+1:kind==="road"?(reused?<Check aria-hidden="true" size={21}/>:<i/>):null}
       </button>;
     })}
    </div>
    <div className="path-summary">
     <p>{stroke.length
       ? valid?.reused.size?"Paghi solo i tratti numerati.":"Tocca + o segui il corridoio blu."
       :"Tocca un tratto blu o aggiungine uno con +."} {money(corridorCost)} a casella.</p>
     <strong role="status" data-testid="path-impact" data-warning={!connected||!!changes?.lost.length||typeof plan==="string"}>{hint}</strong>
     {partialFunds&&<small data-testid="path-partial-funds">Fondi per {affordable} di {stroke.length} tratti. Accorcia il percorso.</small>}
     {valid&&<div className="path-balance">Cassa dopo · {money(valid.balance)}{valid.reward>0&&<small className="site-award">Premi inclusi +{money(valid.reward)}</small>}</div>}
     {stroke.length?<AtelierCommand variant="primary" data-testid="path-build" disabled={!valid} onClick={commit}>
       <Check/>Posa · {money(corridorCost*stroke.length)}
     </AtelierCommand>:selectedRoad?<AtelierCommand variant="danger" data-testid="path-remove" onClick={()=>remove(anchor)}>
       <Trash2/>Togli · {refund?"+"+money(refund):"nessun rimborso"}
     </AtelierCommand>:initialStroke?.length?<AtelierCommand data-testid="path-restore" onClick={()=>setSteps([...initialStroke])}>
       <Route/>Ripristina percorso
     </AtelierCommand>:null}
     {back&&<AtelierCommand onClick={back}><CornerUpLeft/>Torna alle costruzioni</AtelierCommand>}
    </div>
   </div>
 </section>;
}
