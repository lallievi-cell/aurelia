import {useLayoutEffect,useRef,useState} from "react";
import {ArrowLeft,ChevronRight,TriangleAlert,Trophy} from "lucide-react";
import {currentDecisionChoices,decisionAffordable,type Game,type PendingDecisionState} from "@/tycoon/model";
import {decisionCash} from "@/tycoon/events";
import {CampusBadge} from "./atelier/CampusBadge";
import "./atelier/campusAlerts.css";

const categories={
 regulatory:["Normativa","contracts"],science:["Ricerca","research"],market:["Mercato","finance"],
 staff:["Personale","staff"],production:["Impianti","campus"],opportunity:["Opportunità","tech"]
} as const;
const cash=(n:number)=>n.toLocaleString("it-IT")+" €";

type Risk=NonNullable<ReturnType<typeof currentDecisionChoices>[number]["risk"]>;
const odds=(risk:Risk)=>Math.round((1-risk.threshold)*100);
const consequence=(risk:Risk)=>risk.effect+(risk.loss?" −"+cash(risk.loss):"");

export function DecisionModal({game,decision,onSelect,onDefer,deliveryWaiting}:{
 deliveryWaiting?:boolean;
 game:Game;decision:PendingDecisionState;onSelect:(id:string)=>void;onDefer:()=>void;
}){
 const ref=useRef<HTMLDialogElement>(null);
 const [selection,select]=useState<string|null>(null);
 const trigger=useRef<{id:string;top:number}|null>(null);
 const choices=currentDecisionChoices(game);
 const choice=choices.find(c=>c.id===selection);
 const preview=choice&&decisionCash(game,choice);
 const [category,badge]=categories[decision.category]??["Campus","campus"];
 useLayoutEffect(()=>{
   const el=ref.current!;
   el.showModal();
   return ()=>el.close();
 },[]);
 useLayoutEffect(()=>{
   const el=ref.current!;
   if(!selection&&trigger.current){
     const {id,top}=trigger.current;
     el.scrollTop=top;
     el.querySelector<HTMLButtonElement>(`[data-choice-id="${id}"]`)?.focus({preventScroll:true});
   }
   else{el.scrollTop=0;el.querySelector("h2")?.focus({preventScroll:true});}
 },[selection]);
 return <dialog ref={ref} className="campus-alert-card" aria-labelledby="decision-title" data-testid="campus-event"
   onCancel={e=>{e.preventDefault();select(null);}}
   onClose={e=>{const el=e.currentTarget;if(el.isConnected&&!el.open)el.showModal();}}
   onKeyDown={e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();select(null);}}}>
   <header><CampusBadge name={badge}/><div><small>{category} · Settimana {game.week}</small>
    <h2 id="decision-title" tabIndex={-1}>{choice?choice.label:decision.title}</h2></div></header>
   <div className="alert-content">
     {deliveryWaiting&&<div className="alert-next"><Trophy size={17}/> A seguire · Prima consegna</div>}
     <p>{choice?choice.blurb:decision.description}</p>
     {choice&&preview?<><div className="alert-recap">
       <div>Cassa attuale <b>{cash(game.cash)}</b></div>
       <div>Costo iniziale <b>{cash(choice.cost??0)}</b></div>
       {!!preview.transfer&&<div>{preview.transfer>0?"Incasso":"Addebito"} <b>{cash(preview.transfer)}</b></div>}
       {(!!choice.cost||!!preview.transfer)&&<div className="alert-total">Saldo finale <b>{cash(preview.balance)}</b></div>}
      </div>
      {choice.risk&&<div className="alert-risk" data-testid="decision-risk">
        <strong><TriangleAlert size={18}/> Rischio {odds(choice.risk)}%</strong>
        <div aria-hidden="true"><i style={{width:odds(choice.risk)+"%"}}/></div>
        <span>{consequence(choice.risk)}</span>
        {!!choice.risk.loss&&<b>Saldo se paghi · {cash(preview.minimum)}</b>}
      </div>}
      <small>Gli effetti della scelta si applicano alla conferma.</small>
      <div className="alert-actions">
       <button type="button" onClick={()=>select(null)}><ArrowLeft size={17}/> Indietro</button>
       <button type="button" className="alert-primary" data-testid="confirm-event" onClick={()=>onSelect(choice.id)}>Conferma</button>
      </div></>:<>
      <div className="alert-context"><span>In pausa</span><strong>Cassa · {cash(game.cash)}</strong></div>
      {choices.map(c=>{
        const cost=c.cost??0;
        const {transfer}=decisionCash(game,c);
        const blocked=cost>0&&game.cash<cost;
        return <button type="button" className="event-option" key={c.id} data-testid="event-choice" data-choice-id={c.id} disabled={blocked}
          onClick={()=>{trigger.current={id:c.id,top:ref.current!.scrollTop};select(c.id);}}>
          <strong>{c.label}</strong><span>{c.blurb}</span>
          {c.risk&&<small><TriangleAlert size={15}/> {odds(c.risk)}% · {consequence(c.risk)}</small>}
          <b>{blocked?"Mancano "+cash(cost-game.cash):cost?"Costo · "+cash(cost):transfer<0?"Addebito · "+cash(-transfer):"Senza anticipo"}{!blocked&&<ChevronRight size={17}/>}</b>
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
