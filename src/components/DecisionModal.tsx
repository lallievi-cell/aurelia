import {type ReactNode,useLayoutEffect,useMemo,useRef,useState} from "react";
import {ArrowLeft,ChevronLeft,ChevronRight,Coins,LockKeyhole,Pause,TriangleAlert,Trophy} from "lucide-react";
import {currentDecisionChoices,decisionAffordable,type Game,type PendingDecisionState} from "@/tycoon/model";
import {decisionStory} from "@/tycoon/events";
import {decisionPreview} from "@/tycoon/engine/decisionPreview";
import {signed} from "@/tycoon/engine/decisionReceipt";
import {CampusBadge} from "./atelier/CampusBadge";
import "./atelier/campusAlerts.css";

const categories={
 regulatory:["Normativa","contracts"],science:["Ricerca","research"],market:["Mercato","finance"],
 staff:["Personale","staff"],production:["Impianti","campus"],opportunity:["Opportunità","tech"]
} as const;
const cash=(n:number)=>n.toLocaleString("it-IT")+" €";
type Forecast=ReturnType<typeof decisionPreview>;

// A quick tap after a swipe can end without a synthesized click on Android.
// Only handle a stationary, single-finger release. Suppress the duplicate click.
function OptionArrow({back=false,disabled,turn}:{back?:boolean;disabled:boolean;turn:(direction:number)=>void}){
 const press=useRef<{x:number;y:number}|null>(null);
 const activate=()=>turn(back?-1:1);
 return <button type="button" aria-label={back?"Opzione precedente":"Opzione successiva"} disabled={disabled}
   onClick={activate}
   onTouchStart={e=>{
     const point=e.touches[0];
     press.current=point&&e.touches.length===1?{x:point.clientX,y:point.clientY}:null;
   }}
   onTouchCancel={()=>{press.current=null;}}
   onTouchEnd={e=>{
     const point=e.changedTouches[0],origin=press.current;
     press.current=null;
     if(!point||!origin||e.touches.length||disabled||!e.cancelable)return;
     e.preventDefault();
     if(Math.hypot(point.clientX-origin.x,point.clientY-origin.y)<12)activate();
   }}>{back?<ChevronLeft/>:<ChevronRight/>}</button>;
}

function Effects({plan}:{plan:Forecast}){
 return <span className="decision-effects" data-testid="decision-effects">
   {plan.changes.map((c,i)=><span key={i} data-good={c.good}>{c.label} <b>{c.value}</b></span>)}
 </span>;
}

function Summary({plan}:{plan:Forecast}){
 return <span className="decision-money">
   {!!plan.cost&&plan.transfer>0&&<span>Anticipi {cash(plan.cost)}</span>}
   <strong data-net={Math.sign(plan.net)}>{plan.net?(plan.transfer&&plan.cost?"Guadagno netto ":"")+signed(plan.net)+" €":plan.risk?.loss?"Nessun anticipo":"Nessuna spesa"}</strong>
   {plan.missing>0&&<span className="decision-short"><LockKeyhole size={14}/>Mancano {cash(plan.missing)}</span>}
 </span>;
}

function Settlement({plan,game}:{plan:Forecast;game:Game}){
 const {risk}=plan;
 return <div className="decision-outlook">
   <div className="alert-recap">
    <div>Cassa attuale <b>{cash(game.cash)}</b></div>
    {!!plan.cost&&<div>{plan.transfer>0?"Anticipo":"Costo"} <b>−{cash(plan.cost)}</b></div>}
    {!!plan.transfer&&<div>{plan.transfer>0?"Incasso":"Addebito"} <b>{signed(plan.transfer)} €</b></div>}
    <div className="alert-total" data-red={plan.balance<0}>{risk?.loss?"Cassa se va bene":"Cassa dopo la scelta"} <b>{cash(plan.balance)}</b></div>
   </div>
   <div className="decision-impact">
    {!!plan.changes.length&&<Effects plan={plan}/>}
    {risk&&<div className="alert-risk" data-testid="decision-risk">
      <strong><TriangleAlert size={18}/> Rischio {risk.odds}%</strong>
      <div aria-hidden="true"><i style={{width:risk.odds+"%"}}/></div>
      <span>{risk.downside}</span>
      {!!risk.loss&&<b>Cassa se paghi · {cash(plan.minimum)}</b>}
    </div>}
    {plan.minimum<0&&!plan.missing&&<strong className="decision-short">{plan.balance<0?"Cassa in rosso dopo la scelta":"Rischi di finire in rosso"}</strong>}
    {!plan.changes.length&&!risk&&!plan.net&&<p>La cassa e i valori del campus restano invariati.</p>}
   </div>
 </div>;
}

export function DecisionModal({game,decision,onSelect,onDefer,deliveryWaiting,recovery}:{
 recovery?:ReactNode;
 deliveryWaiting?:boolean;
 game:Game;decision:PendingDecisionState;onSelect:(id:string)=>void;onDefer:()=>void;
}){
 const ref=useRef<HTMLDialogElement>(null);
 const [selection,select]=useState<number|null>(null);
 const trigger=useRef<{id:string;top:number}|null>(null);
 const start=useRef<{x:number;y:number}|null>(null);
 const story=decisionStory(decision);
 const choices=currentDecisionChoices(game);
 const plans=useMemo(()=>choices.map(c=>decisionPreview(game,c)),[game,choices]);
 const choice=selection===null?undefined:choices[selection];
 const plan=selection===null?undefined:plans[selection];
 const [category,badge]=categories[decision.category]??["Campus","campus"];
 const turn=(direction:number)=>{
   if(selection===null)return;
   const index=selection+direction;
   if(choices[index])select(index);
 };
 useLayoutEffect(()=>{
   const el=ref.current!;
   el.showModal();
   return ()=>el.close();
 },[]);
 useLayoutEffect(()=>{
   const el=ref.current!;
   if(selection===null&&trigger.current){
     const {id,top}=trigger.current;
     el.scrollTop=top;
     el.querySelector<HTMLButtonElement>(`[data-choice-id="${id}"]`)?.focus({preventScroll:true});
   }
   else{el.scrollTop=0;el.querySelector("h2")?.focus({preventScroll:true});}
 },[selection]);
 return <dialog ref={ref} className="campus-alert-card" aria-labelledby="decision-title" data-testid="campus-event"
   onCancel={e=>{e.preventDefault();select(null);}}
   onClose={e=>{const el=e.currentTarget;if(el.isConnected&&!el.open)el.showModal();}}
   onKeyDown={e=>{
     e.stopPropagation();
     if(e.key==="Escape"){e.preventDefault();select(null);}
     if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();turn(e.key==="ArrowRight"?1:-1);}
   }}
   onTouchStart={e=>{
     const p=e.touches[0];
     start.current=p&&selection!==null&&e.touches.length===1&&!(e.target as Element).closest("button")?{x:p.clientX,y:p.clientY}:null;
   }}
   onTouchCancel={()=>{start.current=null;}}
   onTouchEnd={e=>{
     const p=e.changedTouches[0],origin=start.current;
     start.current=null;
     if(!origin||!p||e.touches.length)return;
     const dx=p.clientX-origin.x;
     if(Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(p.clientY-origin.y)*1.6)turn(dx<0?1:-1);
   }}>
   <header><CampusBadge name={badge}/><div><small>{category} · Sett. {game.week} <Pause size={12} fill="currentColor"/> In pausa</small>
    <h2 id="decision-title" tabIndex={-1}>{story.title}</h2></div></header>
   <div className="alert-content">
     {recovery}
     {deliveryWaiting&&<div className="alert-next"><Trophy size={17}/> A seguire · Prima consegna</div>}
     {selection!==null&&choice&&plan?<div className="decision-review" data-selected={choice.id} aria-live="polite">
       <div className="decision-turn">
         <OptionArrow back disabled={selection===0} turn={turn}/>
         <div><small>Opzione {selection+1} di {choices.length}</small><h3>{String.fromCharCode(65+selection)} · {choice.label}</h3></div>
         <OptionArrow disabled={selection===choices.length-1} turn={turn}/>
       </div>
       <Summary plan={plan}/>
       {choice.id==="trust_team"&&<p>{plan.transfer<0?"Paghi la multa. La qualità è sotto 55 e manca un analista di livello 4 o più.":"Nessuna multa. Basta qualità 55 o un analista di livello 4 o più."}</p>}
       <Settlement plan={plan} game={game}/>
     </div>:<>
       <p className="decision-story">{story.description}</p>
       <div className="alert-context"><span>Confronta le opzioni</span><strong><Coins size={16}/> {cash(game.cash)}</strong></div>
       {choices.map((c,i)=>{
         const forecast=plans[i]!;
         return <button type="button" className="event-option" key={c.id} data-testid="event-choice" data-choice-id={c.id} disabled={forecast.missing>0}
           onClick={()=>{trigger.current={id:c.id,top:ref.current!.scrollTop};select(i);}}>
           <Summary plan={forecast}/>
           <span className="decision-option-title"><i>{String.fromCharCode(65+i)}</i><strong>{c.label}</strong>{forecast.missing?<LockKeyhole size={18}/>:<ChevronRight size={20}/>}</span>
           <Effects plan={forecast}/>
           {forecast.risk&&<small><TriangleAlert size={16}/> {forecast.risk.odds}% · {forecast.risk.downside}</small>}
         </button>;
       })}
       {!decisionAffordable(choices,game.cash)&&<>
         <p>Nessuna opzione disponibile. Puoi rinviare la decisione senza costi né ricompense.</p>
         <button type="button" className="alert-primary" data-testid="defer-event" onClick={onDefer}>Rinvia e torna al campus</button>
       </>}
     </>}
   </div>
   {selection!==null&&choice&&plan&&<div className="alert-actions">
     <button type="button" onClick={()=>select(null)}><ArrowLeft size={17}/> Indietro</button>
     <button type="button" className="alert-primary" disabled={!!plan.missing} data-testid="confirm-event" onClick={()=>onSelect(choice.id)}>{choice.label}</button>
   </div>}
 </dialog>;
}
