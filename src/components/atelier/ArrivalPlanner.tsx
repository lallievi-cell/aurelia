import {useState} from "react";
import {bookReceipt,cancelReceipt,capOf,MAT_LABEL,matPrice,receiptBlock,receiptQuote,roomDecorState,type Game,type Room,type MatKey} from "@/tycoon/model";
import {Minus,Plus,FlaskConical,Droplets,Boxes} from "lucide-react";
import {ServiceTitle} from "./ServiceTitle";
import "./classroom.css";

const materials={api:FlaskConical,solvent:Droplets,eccipient:Boxes};

const price=(v:number)=>v.toLocaleString("it-IT")+" €";
export function ArrivalPlanner({game,room,apply}:{game:Game;room:Room;apply:(value:Game|string)=>void}){
  const [key,setKey]=useState<MatKey>("api");
  const [units,setUnits]=useState(2);
  if(room.type!=="warehouse"||!game.tech.includes("ricevimento"))return null;
  const block=receiptBlock(game,room),slot=room.inbound,last=room.receipt;
  const board=roomDecorState(game,room).decor.includes("tabella-finestre");
  const weeks=[1,2] as const;
  const instant=matPrice(game,key)*units;
  return <section className="campus-course" data-testid="arrival-planner">
    <ServiceTitle symbol="stock" title="Ricevimento" status="1 scarico / sett."/>
    {last&&<p data-testid="last-receipt">Sett. {last.week} · {last.issue?"Scarico saltato senza spese. "+last.issue:"Ricevuti "+last.units+" "+MAT_LABEL[last.key]+" · "+price(last.cost)}</p>}
    {block&&<p className="course-warning">{block}</p>}
    {slot?<><p data-testid="pending-receipt">In arrivo · {slot.units} {MAT_LABEL[slot.key]} · sett. {slot.due} · {price(slot.cost)}</p>
      {game.cash<slot.cost&&<p className="course-warning">Liquidità attuale insufficiente.</p>}
      {game[slot.key]+slot.units>capOf(game,slot.key)&&<p className="course-warning">Libera spazio prima dello scarico.</p>}
      <button type="button" className="course-back" data-testid="cancel-receipt" onClick={()=>apply(cancelReceipt(game,room.id))}>Libera la finestra senza spese</button></>:!block&&<>
      <div className="service-picks delivery-stock" role="group" aria-label="Materiale in arrivo">
        {(Object.keys(materials) as MatKey[]).map(k=>{
          const Icon=materials[k];
          return <button type="button" key={k} data-testid={"arrival-key-"+k} aria-pressed={key===k} onClick={()=>setKey(k)}>
            <Icon aria-hidden="true" size={20}/>{MAT_LABEL[k]}<small>{game[k]}/{capOf(game,k)}</small>
          </button>;
        })}
      </div>
      <div className="delivery-count" role="group" aria-label="Quantità">
        <button type="button" aria-label="Riduci quantità" data-testid="arrival-minus" disabled={units===1} onClick={()=>setUnits(n=>n-1)}><Minus size={20}/></button>
        <output data-testid="arrival-units">{units} unità<small>Subito · {price(instant)}</small></output>
        <button type="button" aria-label="Aumenta quantità" data-testid="arrival-plus" disabled={units===8} onClick={()=>setUnits(n=>n+1)}><Plus size={20}/></button>
      </div>
      <div className="delivery-quotes">{weeks.map(n=>{
        const q=receiptQuote(game,room.id,key,units,n);
        return <button type="button" className="course-back delivery-date" key={n} data-testid={"arrival-week-"+n} disabled={typeof q==="string"} onClick={()=>apply(bookReceipt(game,room.id,key,units,n))}>
          <strong>Sett. {game.week+n}{typeof q!=="string"?" · −"+q.discount+"%":""}</strong>
          {typeof q==="string"?<small className="block">{q}</small>:<><small className="block">Risparmi {price(instant-q.cost)}</small><b className="block">Prenota {price(q.cost)}</b></>}
        </button>;
      })}</div>
    </>}
    {board&&<div className="delivery-windows" data-testid="delivery-windows">{weeks.map(n=>{
      const due=game.week+n;
      const order=game.rooms.find(r=>r.inbound?.due===due)?.inbound;
      return <span key={n}><strong>S{due} · </strong>{order?MAT_LABEL[order.key]+" × "+order.units:"Libera"}</span>;
    })}</div>}
    {(!block||slot)&&<small>Paghi all’arrivo. Se mancano spazio, liquidità o postazioni attive, lo scarico salta. Riordino automatico {game.autoBuy?"attivo":"disattivato"}.</small>}
  </section>;
}
