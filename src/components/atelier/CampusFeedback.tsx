import { useEffect, useRef, useState } from "react";
import { AtelierIcon, type AtelierGlyph } from "./Atelier";

export type CampusEventKind="general"|"warning"|"construction"|"personnel"|"equipment"|"delivery"|"research";
export type CampusEvent={id:number;message:string;tone:"success"|"warning"|"info";kind:CampusEventKind;detail?:string};
const channels:Record<CampusEventKind,{label:string;glyph:AtelierGlyph}>={
 general:{label:"Campus",glyph:"info"},warning:{label:"Attenzione",glyph:"warning"},
 construction:{label:"Costruzione",glyph:"build"},personnel:{label:"Personale",glyph:"staff"},
 equipment:{label:"Attrezzature",glyph:"reactor"},delivery:{label:"Consegna",glyph:"quality"},
 research:{label:"Ricerca",glyph:"research"}
};

export function CampusFeedback({event,onDismiss}:{event:CampusEvent;onDismiss:()=>void}){
 const [focused,setFocused]=useState(false);
 const close=useRef(onDismiss);close.current=onDismiss;
 const duration=event.tone==="warning"?7000:event.kind==="delivery"?5600:3600;
 const channel=channels[event.kind];
 useEffect(()=>{
  if(focused)return;
  const timer=window.setTimeout(()=>close.current(),duration);
  return ()=>window.clearTimeout(timer);
 },[focused,duration]);
 return <aside data-testid="campus-feedback" data-tone={event.tone} data-kind={event.kind}
  data-paused={focused} className="aurelia-feedback absolute z-40"
  onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}>
  <span className="aurelia-feedback-emblem" aria-hidden="true"><AtelierIcon name={event.tone==="warning"?"warning":channel.glyph}/></span>
  <div role="status" aria-atomic="true" className="aurelia-feedback-message">
   <span className="aurelia-feedback-label">{channel.label}{event.tone==="warning"&&event.kind!=="warning"?" · Attenzione":""}</span>
   <p>{event.message}</p>
   {event.detail&&<small className="aurelia-feedback-detail">{event.detail}</small>}
  </div>
  <button type="button" aria-label="Chiudi notifica" onClick={onDismiss}><AtelierIcon name="close"/></button>
 </aside>;
}
