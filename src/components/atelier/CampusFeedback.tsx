import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, BellRing, Clock3, Coins, Radio, Trophy, Wrench, X } from "lucide-react";
import { AtelierIcon, type AtelierGlyph } from "./Atelier";
import { CampusBadge } from "./CampusBadge";
import type { FirstDeliveryMilestone } from "@/tycoon/engine/session";
import type { LogItem } from "@/tycoon/model";
import "./campusNews.css";

export type CampusEventKind="decision"|"general"|"warning"|"construction"|"personnel"|"equipment"|"delivery"|"research"|"radio";
export type CampusEvent={id:number;week:number;message:string;tone:"success"|"warning"|"info";kind:CampusEventKind;detail?:string;decision?:LogItem["decision"];milestone?:FirstDeliveryMilestone};
const channels:Record<CampusEventKind,{label:string;glyph:AtelierGlyph}>={
 decision:{label:"Esito decisione",glyph:"quality"},
 general:{label:"Campus",glyph:"info"},warning:{label:"Attenzione",glyph:"warning"},
 construction:{label:"Costruzione",glyph:"build"},personnel:{label:"Personale",glyph:"staff"},
 equipment:{label:"Attrezzature",glyph:"reactor"},delivery:{label:"Consegna",glyph:"quality"},
 research:{label:"Ricerca",glyph:"research"},radio:{label:"Radio campus",glyph:"info"}
};

// Keep the certificate separate from replaceable hints. A lower-priority message
// is still readable in the inbox, without playing a backlog over the map.
type Feed={items:CampusEvent[];notice?:CampusEvent;certificate?:CampusEvent;readThrough:number};
const empty:Feed={items:[],readThrough:0};
export function useCampusFeed(){
 const [feed,set]=useState<Feed>(empty);
 const [open,setOpen]=useState(false);
 const sequence=useRef(0);
 function post(data:Omit<CampusEvent,"id">){
  const item={...data,id:++sequence.current};
  set(prev=>{
   const items=[item,...prev.items].slice(0,20);
   if(item.milestone)return {...prev,items,certificate:item,notice:undefined};
   // Keep the award in front. Show the decision result once on return to play.
   if(item.kind==="decision")return {...prev,items,notice:item};
   if(prev.certificate||(prev.notice&&(item.kind==="radio"||prev.notice.kind==="delivery"&&item.tone!=="warning")))return {...prev,items};
   return {...prev,items,notice:item};
  });
 }
 function dismiss(id:number){
  set(prev=>prev.certificate?.id===id?{...prev,certificate:undefined}:prev.notice?.id===id?{...prev,notice:undefined}:prev);
 }
 return {post,dismiss,open,items:feed.items,notice:feed.certificate??feed.notice,
  unread:feed.items.filter(item=>item.id>feed.readThrough).length,
  reset:()=>{set(empty);setOpen(false);},
  show:()=>{set(prev=>({...prev,notice:undefined,readThrough:prev.items[0]?.id??0}));setOpen(true);},
  close:()=>setOpen(false)};
}

function NewsDialog({title,testId,close,children}:{title:string;testId:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
  const el=ref.current!;
  el.showModal();
  return ()=>el.close();
 },[]);
 return <dialog ref={ref} aria-label={title} className="campus-news" data-testid={testId}
   onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>{e.stopPropagation();if(e.repeat&&e.key==="Escape")e.preventDefault();}}>
   {children}
 </dialog>;
}

const money=(n:number)=>Math.round(n).toLocaleString("it-IT")+" €";
function Receipt({data}:{data:FirstDeliveryMilestone}){
 return <div className="news-receipt">
  <strong data-testid="first-delivery-client">Settimana {data.week} · {data.clients.join(", ")}</strong>
  <div className="aurelia-feedback-detail">
   {data.paid>0&&<b data-paid={data.paid}><Coins/><span>Incassati <em>+{money(data.paid)}</em></span></b>}
   {data.deferred>0&&<b data-due={data.deferred}><Clock3/><span>Da incassare <em>{money(data.deferred)}</em></span></b>}
  </div>
 </div>;
}

export function CampusNews({items,log,close,onGrowth,resumeSpeed}:{resumeSpeed:number|null;items:CampusEvent[];log:LogItem[];close:()=>void;onGrowth?:()=>void}){
 const [journal,setJournal]=useState(!items.length);
 const scroll=useRef<HTMLDivElement>(null);
 const [onlyDecisions,filterDecisions]=useState(false);
 const offsets=useRef([0,0,0]);
 const swipe=useRef<{x:number;y:number}|null>(null);
 const view=journal?(onlyDecisions?2:1):0;
 useLayoutEffect(()=>{
   scroll.current!.scrollTop=offsets.current[view]??0;
 },[view]);
 function switchPage(next:boolean){
   if(next===journal)return;
   offsets.current[view]=scroll.current!.scrollTop;
   setJournal(next);
 }
 const decisions=log.filter(entry=>entry.decision);
 const messages:CampusEvent[]=journal?(onlyDecisions?decisions:log).map((entry,i)=>({
   id:i,week:entry.week,message:entry.text,kind:entry.decision?"decision":"general",
   decision:entry.decision,detail:entry.decision?.detail,
   tone:entry.tone==="bad"?"warning":entry.tone==="good"?"success":"info"})):items;
 return <NewsDialog testId="campus-news" title="Radio campus" close={close}>
  <header><Radio/><h2>Radio campus</h2><button aria-label="Chiudi notizie" onClick={close}><X/></button></header>
  <div className="news-switch" role="group" aria-label="Notizie da mostrare">
   <button aria-pressed={!journal} onClick={()=>switchPage(false)}>Avvisi · {items.length}</button>
   <button aria-pressed={journal} onClick={()=>switchPage(true)}>Diario · {log.length}</button>
  </div>
  <p>{resumeSpeed?`In pausa · Alla chiusura riprendi a ${resumeSpeed}×`:journal?"Dal salvataggio della tua azienda":"Ultimi avvisi di questa sessione"}</p>
  {journal&&decisions.length>0&&<button type="button" className="news-choices" data-testid="journal-decisions"
    aria-pressed={onlyDecisions} onClick={()=>{
      offsets.current[view]=scroll.current!.scrollTop;
      filterDecisions(!onlyDecisions);
    }}>
    <AtelierIcon name="quality"/>{onlyDecisions?"Mostra tutto il diario":"Solo decisioni · "+decisions.length}
  </button>}
  <div className="news-scroll" ref={scroll} key={view} tabIndex={0}
   onTouchStart={e=>{
    const point=e.touches[0];
    swipe.current=point&&e.touches.length===1&&!(e.target as Element).closest("button")?{x:point.clientX,y:point.clientY}:null;
   }}
   onTouchCancel={()=>{swipe.current=null;}}
   onTouchEnd={e=>{
    const origin=swipe.current,point=e.changedTouches[0];
    swipe.current=null;
    if(!origin||!point||e.touches.length)return;
    const dx=point.clientX-origin.x;
    if(Math.abs(dx)>=48&&Math.abs(dx)>Math.abs(point.clientY-origin.y)*1.6)switchPage(dx<0);
   }}>
   {!messages.length&&<p>Ancora tutto tranquillo nel campus.</p>}
   {messages.map(item=><article key={item.id} data-tone={item.tone} data-kind={item.kind}>
    <i>{item.milestone?<Trophy/>:item.kind==="radio"?<Radio/>:<AtelierIcon name={item.tone==="warning"?"warning":channels[item.kind].glyph}/>}</i>
    <div><small>{item.milestone?"Prima consegna":channels[item.kind].label} · S{item.week}</small>
     {item.decision?<><h3>{item.decision.title}</h3><b className="news-choice">{item.decision.choice}</b>
       <div className="news-outcome">{item.message}</div></>:<h3>{item.message}</h3>}
     {item.milestone?<Receipt data={item.milestone}/>:item.detail&&<p>{item.detail}</p>}
    </div>
    {item.milestone&&onGrowth&&<button className="news-growth" onClick={onGrowth}>Valuta i miglioramenti <ArrowRight/></button>}
   </article>)}
  </div>
 </NewsDialog>;
}

export function CampusFeedback({event,onDismiss,onGrowth,onOrders,onNews}:{event:CampusEvent;onNews:()=>void;onDismiss:()=>void;onGrowth?:()=>void;onOrders?:()=>void}){
 const [focused,setFocused]=useState(false);
 const [reading,setReading]=useState(false);
 const start=useRef<{x:number;y:number}|null>(null);
 const close=useRef(onDismiss);close.current=onDismiss;
 const duration=event.tone==="warning"?7000:event.kind==="decision"?7500:event.kind==="delivery"?5600:3600;
 const channel=channels[event.kind];
 useEffect(()=>{
  if(focused||reading||event.milestone)return;
  const timer=window.setTimeout(()=>close.current(),duration);
  return ()=>window.clearTimeout(timer);
 },[focused,reading,duration,event.milestone]);
 if(event.milestone)return <NewsDialog title="Prima consegna" testId="campus-award" close={onDismiss}>
  <section className="news-award" data-testid="campus-feedback" data-tone={event.tone} data-kind="delivery" data-milestone="first-delivery">
   <header><span>Prima consegna</span><button aria-label="Chiudi notifica" onClick={onDismiss}><X/></button></header>
   <div className="news-prize"><Trophy strokeWidth={2.5}/></div>
   <h2>{event.message}</h2>
   <Receipt data={event.milestone}/>
   {(onGrowth||onOrders)&&<div className="news-next">
    {onGrowth&&<button type="button" className="news-growth" data-testid="first-delivery-growth" onClick={onGrowth}>
     <Wrench aria-hidden="true"/><span>Valuta i miglioramenti</span>
    </button>}
    {onOrders&&<button type="button" data-testid="first-delivery-orders" onClick={onOrders}>
     <CampusBadge name="contracts"/><span>Vedi le offerte</span>
    </button>}
   </div>}
   <button type="button" className="news-return" onClick={onDismiss}>Torna alla partita</button>
  </section>
 </NewsDialog>;
 return <aside data-testid="campus-feedback" data-tone={event.tone} data-kind={event.kind}
  data-paused={focused||reading} className="aurelia-feedback absolute z-40"
  onTouchStart={e=>{
    const point=e.touches[0];
    start.current=point&&e.touches.length===1?{x:point.clientX,y:point.clientY}:null;
    setReading(!!start.current);
  }}
  onTouchCancel={()=>{start.current=null;setReading(false);}}
  onTouchEnd={e=>{
    const origin=start.current,point=e.changedTouches[0];
    start.current=null;setReading(false);
    if(!origin||!point||e.touches.length)return;
    const dx=Math.abs(point.clientX-origin.x);
    if(dx>=48&&dx>Math.abs(point.clientY-origin.y)*1.6)onDismiss();
  }}
  onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}>
  <button type="button" className="aurelia-feedback-emblem" aria-label="Apri Radio campus" data-testid="notice-news" onClick={onNews}>{event.kind==="radio"?<BellRing/>:<AtelierIcon name={event.tone==="warning"?"warning":channel.glyph}/>}</button>
  <div role="status" aria-atomic="true" className="aurelia-feedback-message">
   <span className="aurelia-feedback-label">{channel.label}{event.tone==="warning"&&event.kind!=="warning"?" · Attenzione":""}</span>
   <p>{event.message}</p>
   {event.detail&&<small className="aurelia-feedback-detail">{event.detail}</small>}
  </div>
  <button type="button" aria-label="Chiudi notifica" onClick={onDismiss}><AtelierIcon name="close"/></button>
 </aside>;
}
