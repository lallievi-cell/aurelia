import {useLayoutEffect,useRef,useState} from "react";
import {ArrowLeft,ChevronRight} from "lucide-react";
import {currentDecisionChoices,decisionAffordable,type Game,type PendingDecisionState} from "@/tycoon/model";
import {CampusBadge} from "./atelier/CampusBadge";
import "./atelier/campusAlerts.css";

const categories={
 regulatory:["Qualità","contracts"],science:["Ricerca","research"],market:["Mercato","finance"],
 staff:["Personale","staff"],production:["Impianti","campus"],opportunity:["Opportunità","tech"]
} as const;
const cash=(n:number)=>n.toLocaleString("it-IT")+" €";

export function DecisionModal({game,decision,onSelect,onDefer}:{
 game:Game;decision:PendingDecisionState;onSelect:(id:string)=>void;onDefer:()=>void;
}){
 const ref=useRef<HTMLDialogElement>(null);
 const [selection,select]=useState<string|null>(null);
 const trigger=useRef<HTMLButtonElement|null>(null);
 const choices=currentDecisionChoices(game);
 const choice=choices.find(c=>c.id===selection);
 const [category,badge]=categories[decision.category]??["Campus","campus"];
 useLayoutEffect(()=>{
   const el=ref.current!;
   el.showModal();
   return ()=>el.close();
 },[]);
 useLayoutEffect(()=>{
   const el=ref.current!;
   if(!selection&&trigger.current?.isConnected)trigger.current.focus();
   else{el.scrollTop=0;el.querySelector("h2")?.focus({preventScroll:true});}
 },[selection]);
 return <dialog ref={ref} className="campus-alert-card" aria-labelledby="decision-title" data-testid="campus-event"
   onCancel={e=>{e.preventDefault();select(null);}}
   onClose={e=>{const el=e.currentTarget;if(el.isConnected&&!el.open)el.showModal();}}
   onKeyDown={e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();select(null);}}}>
   <header><CampusBadge name={badge}/><div><small>{category} · Settimana {game.week}</small>
    <h2 id="decision-title" tabIndex={-1}>{choice?choice.label:decision.title}</h2></div></header>
   <div className="alert-content">
     <p>{choice?choice.blurb:decision.description}</p>
     {choice?<><div className="alert-recap">
       <div>Cassa attuale <b>{cash(game.cash)}</b></div>
       <div>Costo iniziale <b>{cash(choice.cost??0)}</b></div>
       {!!choice.cost&&<div>Dopo il costo <b>{cash(game.cash-choice.cost)}</b></div>}
      </div>
      <small>Gli effetti della scelta si applicano alla conferma.</small>
      <div className="alert-actions">
       <button type="button" onClick={()=>select(null)}><ArrowLeft size={17}/> Indietro</button>
       <button type="button" className="alert-primary" data-testid="confirm-event" onClick={()=>onSelect(choice.id)}>Conferma</button>
      </div></>:<>
      <div className="alert-context"><span>In pausa</span><strong>Cassa · {cash(game.cash)}</strong></div>
      {choices.map(c=>{
        const cost=c.cost??0;
        const blocked=cost>0&&game.cash<cost;
        return <button type="button" className="event-option" key={c.id} data-testid="event-choice" disabled={blocked}
          onClick={e=>{trigger.current=e.currentTarget;select(c.id);}}>
          <strong>{c.label}</strong><span>{c.blurb}</span>
          <b>{blocked?"Mancano "+cash(cost-game.cash):cost?"Costo · "+cash(cost):"Senza anticipo"}{!blocked&&<ChevronRight size={17}/>}</b>
        </button>;
      })}
      {!decisionAffordable(choices,game.cash)&&<>
       <p>Nessuna opzione disponibile. Puoi rinviare la decisione senza costi né ricompense.</p>
       <button type="button" className="alert-primary" data-testid="defer-event" onClick={onDefer}>Rinvia e torna al campus</button>
      </>}
     </>}
   </div>
 </dialog>;
}
