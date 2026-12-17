import { useEffect, useRef, useState } from "react";
import { AtelierIcon, type AtelierGlyph } from "./Atelier";
import type { FirstDeliveryMilestone } from "@/tycoon/engine/session";

export type CampusEventKind="general"|"warning"|"construction"|"personnel"|"equipment"|"delivery"|"research";
export type CampusEvent={id:number;message:string;tone:"success"|"warning"|"info";kind:CampusEventKind;detail?:string;milestone?:FirstDeliveryMilestone};
const channels:Record<CampusEventKind,{label:string;glyph:AtelierGlyph}>={
 general:{label:"Campus",glyph:"info"},warning:{label:"Attenzione",glyph:"warning"},
 construction:{label:"Costruzione",glyph:"build"},personnel:{label:"Personale",glyph:"staff"},
 equipment:{label:"Attrezzature",glyph:"reactor"},delivery:{label:"Consegna",glyph:"quality"},
 research:{label:"Ricerca",glyph:"research"}
};

export function CampusFeedback({event,onDismiss,onGrowth}:{event:CampusEvent;onDismiss:()=>void;onGrowth?:()=>void}){
 const [focused,setFocused]=useState(false);
 const close=useRef(onDismiss);close.current=onDismiss;
 const duration=event.tone==="warning"?7000:event.kind==="delivery"?5600:3600;
 const channel=channels[event.kind];
 useEffect(()=>{
  // A first-delivery certificate is a milestone, not a transient toast.
  // Keep the action available until the player dismisses it or chooses growth.
  if(focused||event.milestone)return;
  const timer=window.setTimeout(()=>close.current(),duration);
  return ()=>window.clearTimeout(timer);
 },[focused,duration,event.milestone]);
 return <aside data-testid="campus-feedback" data-tone={event.tone} data-kind={event.kind}
  data-paused={focused} data-milestone={event.milestone?"first-delivery":undefined} className="aurelia-feedback absolute z-40"
  onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}>
  <span className="aurelia-feedback-emblem" aria-hidden="true"><AtelierIcon name={event.tone==="warning"?"warning":channel.glyph}/></span>
  <div role="status" aria-atomic="true" className="aurelia-feedback-message">
   <span className="aurelia-feedback-label">{event.milestone?"TRAGUARDO · PRIMA CONSEGNA":channel.label}{event.tone==="warning"&&event.kind!=="warning"?" · Attenzione":""}</span>
   <p>{event.message}</p>
   {event.milestone&&<small className="aurelia-milestone-client" data-testid="first-delivery-client">Settimana {event.milestone.week} · {event.milestone.clients.join(", ")}</small>}
   {event.detail&&<small className="aurelia-feedback-detail">{event.detail}</small>}
   {event.milestone&&<small className="aurelia-milestone-caption">Il tuo campus ha completato il primo ciclo produttivo.</small>}
  </div>
  <button type="button" aria-label="Chiudi notifica" onClick={onDismiss}><AtelierIcon name="close"/></button>
  {onGrowth&&<button type="button" className="aurelia-milestone-growth" data-testid="first-delivery-growth" onClick={onGrowth}>Valuta i miglioramenti <AtelierIcon name="arrow"/></button>}
 </aside>;
}
