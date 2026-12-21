import {useState} from "react";
import {bookReceipt,cancelReceipt,capOf,MAT_LABEL,matPrice,receiptBlock,receiptQuote,roomDecorState,type Game,type Room,type MatKey} from "@/tycoon/model";
import "./classroom.css";

const price=(v:number)=>v.toLocaleString("it-IT")+" €";
export function ArrivalPlanner({game,room,apply}:{game:Game;room:Room;apply:(value:Game|string)=>void}){
  const [key,setKey]=useState<MatKey>("api");
  const [units,setUnits]=useState(2);
  if(room.type!=="warehouse"||!game.tech.includes("ricevimento"))return null;
  const block=receiptBlock(game,room),slot=room.inbound,last=room.receipt;
  const board=roomDecorState(game,room).decor.includes("tabella-finestre");
  const weeks=[1,2] as const;
  const instant=matPrice(game,key)*units;
  return <section className="campus-course" style={{padding:8,gap:5}} data-testid="arrival-planner">
    <div className="course-heading"><strong>Ricevimento</strong><span>1 scarico a settimana</span></div>
    {last&&<p data-testid="last-receipt">Sett. {last.week} · {last.issue?"Scarico saltato senza spese. "+last.issue:"Ricevuti "+last.units+" "+MAT_LABEL[last.key]+" · "+price(last.cost)}</p>}
    {block&&<p className="course-warning">{block}</p>}
    {slot?<><p data-testid="pending-receipt">In arrivo · {slot.units} {MAT_LABEL[slot.key]} · sett. {slot.due} · {price(slot.cost)}</p>
      {game.cash<slot.cost&&<p className="course-warning">Liquidità attuale insufficiente.</p>}
      {game[slot.key]+slot.units>capOf(game,slot.key)&&<p className="course-warning">Libera spazio prima dello scarico.</p>}
      <button type="button" className="course-back" data-testid="cancel-receipt" onClick={()=>apply(cancelReceipt(game,room.id))}>Libera la finestra senza spese</button></>:!block&&<>
      <div className="grid grid-cols-[2fr_1fr] gap-2">
        <select className="course-back" aria-label="Materiale in arrivo" data-testid="arrival-key" value={key} onChange={e=>setKey(e.target.value as MatKey)}>
          {(["api","solvent","eccipient"] as const).map(k=><option key={k} value={k}>{MAT_LABEL[k]}</option>)}
        </select>
        <select className="course-back" aria-label="Quantità" data-testid="arrival-units" value={units} onChange={e=>setUnits(Number(e.target.value))}>
          {Array.from({length:8},(_,i)=><option key={i} value={i+1}>× {i+1}</option>)}
        </select>
      </div>
      <p>Scorte {game[key]}/{capOf(game,key)} · acquisto immediato {price(instant)}</p>
      <div className="grid grid-cols-2 gap-2">{weeks.map(n=>{
        const q=receiptQuote(game,room.id,key,units,n);
        return <button type="button" className="course-back disabled:opacity-70" key={n} data-testid={"arrival-week-"+n} disabled={typeof q==="string"} onClick={()=>apply(bookReceipt(game,room.id,key,units,n))}>
          <strong>Sett. {game.week+n}{typeof q!=="string"?" · −"+q.discount+"%":""}</strong>
          {typeof q==="string"?<small className="block">{q}</small>:<><small className="block">Risparmi {price(instant-q.cost)}</small><b className="block">Prenota {price(q.cost)}</b></>}
        </button>;
      })}</div>
    </>}
    {board&&<div className="grid grid-cols-2 gap-2" data-testid="delivery-windows">{weeks.map(n=>{
      const due=game.week+n;
      const order=game.rooms.find(r=>r.inbound?.due===due)?.inbound;
      return <div key={n} className="rounded-lg border p-2"><strong>Sett. {due}</strong><p>{order?MAT_LABEL[order.key]+" × "+order.units:"Libera"}</p></div>;
    })}</div>}
    {(!block||slot)&&<small>Paghi all’arrivo. Se mancano spazio, liquidità o postazioni attive, lo scarico salta. Riordino automatico {game.autoBuy?"attivo":"disattivato"}.</small>}
  </section>;
}
