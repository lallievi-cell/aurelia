import {useEffect,useRef,useState} from "react";
import {euro,gearDef,productionStatus,roomBuildQuote,roomDef,type Game} from "@/tycoon/model";
import {INTRO_OBJECTIVES,type CampusHint} from "@/tycoon/engine/guidance";
import {AtelierCommand,AtelierIcon} from "./Atelier";
import {CampusBadge} from "./CampusBadge";

const lessons=[
 "Collega la porta del locale pilota alla Direzione con un corridoio.",
 "Nel pilota, scegli il reattore da banco e conferma il prezzo.",
 "Assegna al pilota un operatore libero.",
 "Tieni il laboratorio di controllo vicino al pilota per accorciare il tragitto dei lotti.",
 "Installa la bilancia. Se manca un analista, puoi assumerlo dal laboratorio.",
 "Apri Contratti. Controlla quanto paga il cliente e quando vuole la consegna.",
 "Avvia il tempo. Il lotto passa dal pilota al controllo qualità prima della consegna.",
 "Per produrre più in fretta installa il filtro. Per ridurre gli scarti calibra la bilancia."
] as const;

function Illustration({step,hint}:{step:number;hint:CampusHint}){
 const [image,setImage]=useState<string>();
 useEffect(()=>{
   const request=new AbortController();
   const room=step===1?"pilot":step===4?"qc":null;
   const gear=step===2?"reattore":step===5?"bilancia":step===8?"filtro-pilota":null;
   if(room||gear)void import("@/tycoon/art/catalogPreviews")
     .then(art=>room?art.roomCatalogPreview(roomDef(room),true,{},request.signal):art.catalogPreview(gear!,1,undefined,request.signal))
     .then(url=>{if(!request.signal.aborted)setImage(url);}).catch(()=>{/* Keep the illustrated badge. */});
   return ()=>{request.abort();};
 },[step]);
 const badge=step===3||step===5?"staff":step===6||step===7?"contracts":step===8?"tech":
   hint.tab==="world"?"finance":hint.tab==="tech"?"tech":hint.tab==="deals"?"contracts":"campus";
 return <div className="journey-art" aria-hidden="true">{image?<img alt="" src={image}/>:<CampusBadge name={badge}/>}</div>;
}

function fact(game:Game,hint:CampusHint){
 if(hint.cell&&hint.suggestedRoom){
   const q=roomBuildQuote(game,hint.suggestedRoom,hint.cell.c,hint.cell.r);
   return q.w+"×"+q.h+" · Solo struttura "+euro(q.cost);
 }
 if(hint.gearId){
   const gear=gearDef(hint.gearId);
   return euro(gear.cost)+" · "+gear.kw+" kW";
 }
 if(hint.step===6){
   const offer=game.offers.find(o=>o.intro);
   if(offer)return "Primo ordine · "+offer.client;
 }
 return null;
}

type Props={game:Game;hint:CampusHint;mask:number;resume:number|null;onAction:()=>void;draft:boolean};
export function FirstJourney({game,hint,mask,resume,onAction,draft}:Props){
 const [preview,setPreview]=useState<number|null>(null);
 const [expanded,setExpanded]=useState(false);
 // Readiness can fall again after a move. Keep the recap folded after a delivery.
 const recap=game.guideHidden||game.stats.batches>0;
 const folded=recap&&!expanded;
 const showCard=!game.guideHidden||!folded||hint.tone==="warning";
 const panel=useRef<HTMLElement>(null);
 const active=hint.step??0,step=preview??active;
 const complete=(n:number)=>!!(mask&(1<<(n-1)));
 const done=INTRO_OBJECTIVES.filter((_,i)=>complete(i+1)).length;
 const job=!preview&&hint.jobId?game.jobs.find(j=>j.id===hint.jobId):null;
 const status=job&&productionStatus(game,job);
 const detail=preview?lessons[preview-1]:hint.cell?"Controlla la posizione e il prezzo prima di costruire.":status?.detail??hint.detail;
 const title=preview?INTRO_OBJECTIVES[preview-1]!.description:hint.title;
 const label=preview?(complete(preview)?"Completato":"Anteprima"):hint.tone==="warning"?"Attenzione":active?"Obiettivo":"Campus";
 const info=preview?null:job?job.client+" · Scadenza S"+job.due:fact(game,hint);
 const action=draft?"Torna alla modifica":hint.intent==="play"?resume?"Segui l’ordine":"Avvia il tempo":
   hint.intent==="upgrade"?"Confronta i miglioramenti":hint.cell?"Vedi la proposta":hint.action;
 function inspect(n:number|null){
   setPreview(n);
   panel.current?.scrollIntoView({block:"start"});
 }
 return <section ref={panel} className="first-journey" data-testid="first-journey" aria-label="Guida al primo lotto">
   {showCard&&<div className="journey-card" data-preview={!!preview} data-warning={!preview&&hint.tone==="warning"}>
     <div className="journey-copy" aria-live="polite">
       <small>{label}{step?" · "+step+"/8":""}</small>
       <h3>{title}</h3>
       <p>{detail}</p>
     </div>
     <Illustration key={step} step={step} hint={hint}/>
     {info&&<strong className="journey-fact">{info}</strong>}
     {status&&<div className="journey-lot" data-testid="guide-lot">
       <progress value={status.progress} max={1} aria-label="Avanzamento del lotto"/>
       <b>{Math.floor(status.progress*100)}%</b>
     </div>}
     <AtelierCommand variant="primary" data-testid="guide-action" glyph={preview?"focus":"arrow"} onClick={()=>preview?inspect(null):onAction()}>
       {preview?"Torna all’obiettivo":action}
     </AtelierCommand>
   </div>}
   <div className="journey-path">
     {recap?<button type="button" className="journey-recap" data-testid="guide-recap" aria-expanded={!folded} aria-controls="guide-journey"
       onClick={()=>{setPreview(null);setExpanded(folded);}}>
       Il primo lotto <b>{done}/8</b><AtelierIcon name="arrow"/>
     </button>:<h3>Il primo lotto <b>{done}/8</b></h3>}
     <div role="group" id="guide-journey" data-testid="guide-journey" aria-label="Esplora le tappe" hidden={folded}>
       {INTRO_OBJECTIVES.map(({label,description},i)=>{
         const n=i+1,ready=complete(n);
         return <button type="button" key={label} aria-current={active===n?"step":undefined}
           aria-pressed={preview===n} data-complete={ready} aria-label={description+(ready?", completato":", da completare")}
           onClick={()=>inspect(preview===n?null:n)}>
           <span>{ready?<AtelierIcon name="check"/>:n}</span>{label}
         </button>;
       })}
     </div>
     {(resume||!folded)&&<p><AtelierIcon name="clock"/>{resume?"In pausa · Alla chiusura riprendi a "+resume+"×":"In pausa · Tocca una tappa per i consigli"}</p>}
   </div>
 </section>;
}
