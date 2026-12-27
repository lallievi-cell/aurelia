import { OrderPanel } from "./OrderPanel";
import { ROOM_EXAMPLES } from "@/tycoon/art/roomExamples";
import { useState,useRef,useEffect,useLayoutEffect } from "react";
import { euro,gearDef,techDef,roomSizeAllowed,roomSizeLimits,type RoomDef,type RoomType,type RoomBuildQuote,type RoomSize } from "@/tycoon/model";
import { RoomFootprint } from "../AureliaCatalog";
import { AtelierCommand,AtelierIcon,AtelierEmpty,type AtelierGlyph } from "./Atelier";

const families={
 production:{label:"Produzione",glyph:"reactor"},
 logistics:{label:"Logistica",glyph:"warehouse"},
 quality:{label:"Qualità",glyph:"quality"},
 science:{label:"Ricerca",glyph:"research"},
 clinic:{label:"Clinica",glyph:"clinical"},
 infrastructure:{label:"Servizi",glyph:"utilities"},
 welfare:{label:"Benessere",glyph:"clinical"},
} as const satisfies Record<string,{label:string;glyph:AtelierGlyph}>;
type Family=keyof typeof families;
const roomFamily:Record<RoomType,Family>={wellness:"welfare",arcade:"welfare",hr:"welfare",cafe:"welfare",lounge:"welfare",canteen:"welfare",classroom:"welfare",hq:"infrastructure",meeting:"infrastructure",gown:"infrastructure",warehouse:"logistics",quarantine:"logistics",cold:"logistics",shipping:"logistics",pilot:"production",plant:"production",pack:"production",sterile:"production",qc:"quality",stability:"quality",discovery:"science",proto:"science",devstudio:"science",preclinical:"science",phase1:"clinic",phase23:"clinic",regulatory:"science",workshop:"infrastructure",power:"infrastructure",water:"infrastructure"};
type Entry={def:RoomDef;block:string|null};
export function RoomThumbnail({def,furnished=true}:{def:RoomDef;furnished?:boolean}){
 const host=useRef<HTMLDivElement>(null);
 const [src,setSrc]=useState<string|undefined>();
 const [state,setState]=useState<"loading"|"ready"|"unavailable">("loading");
 useEffect(()=>{
  let active=true,started=false;
  setSrc(undefined);setState("loading");
  const load=()=>{
   if(!active||started)return;started=true;
   import("@/tycoon/art/catalogPreviews").then(m=>m.roomCatalogPreview(def,furnished)).then(image=>{
    if(active){setSrc(image);setState(image?"ready":"unavailable");}
   }).catch(()=>{if(active)setState("unavailable");});
  };
  let observer:IntersectionObserver|undefined;
  if(host.current&&typeof IntersectionObserver!=="undefined"){
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{rootMargin:"48px"});
   observer.observe(host.current);
  }else load();
  return()=>{active=false;observer?.disconnect();};
 },[def,furnished]);
 return <div ref={host} className="atelier-room-thumbnail" data-testid={"room-thumbnail-"+def.type} data-preview-state={state} data-furnished={furnished}>
   {src&&state==="ready"?<img src={src} width={240} height={180} alt={def.name+(furnished?" · esempio con "+ROOM_EXAMPLES[def.type].map(id=>gearDef(id).name).join(", "):" · struttura vuota")} onError={()=>setState("unavailable")}/>:<div className="atelier-room-thumbnail-fallback"><AtelierIcon name={families[roomFamily[def.type]].glyph}/><small>{state==="unavailable"?"Anteprima non disponibile":"Anteprima 3D"}</small></div>}
 </div>;
}

export function AtelierBuildCatalog({entries,suggested,initialRoom,onBuild,onPreview,furnished,onFurnished,target,origin,onTarget,getQuote,onSize}:{entries:Entry[];suggested?:RoomType;initialRoom?:RoomType;onBuild:(type:RoomType)=>void;onPreview:(type:RoomType|null)=>void;furnished:boolean;onFurnished:(show:boolean)=>void;target:{c:number;r:number};origin:{c:number;r:number};onTarget:(cell:{c:number;r:number})=>void;getQuote:(type:RoomType)=>RoomBuildQuote;onSize:(size:RoomSize|null)=>void}){
 const [family,setFamily]=useState<Family|"all">("all"),[query,setQuery]=useState(""),[readyOnly,setReadyOnly]=useState(false),[selected,setSelected]=useState<RoomType|null>(initialRoom??null);
 const host=useRef<HTMLDivElement>(null);
 const [pinned,setPinned]=useState<RoomType[]>([]);
 const compare=pinned.flatMap(type=>entries.filter(e=>e.def.type===type));
 const [comparing,setComparing]=useState(false);
 const pair=comparing&&compare.length===2;
 function pin(type:RoomType){
   if(pinned.includes(type)){setPinned(pinned.filter(t=>t!==type));return;}
   const next=[...pinned.slice(-1),type];
   setPinned(next);
   if(next.length===2){
     browseTop.current=host.current?.closest(".aurelia-sheet-body")?.scrollTop??0;
     setComparing(true);
   }
 }
 const browseTop=useRef<number|null>(null);
 function choose(type:RoomType){
   if(!pair)browseTop.current=host.current?.closest(".aurelia-sheet-body")?.scrollTop??0;
   setSelected(type);
 }
 const entry=entries.find(e=>e.def.type===selected);
 const example=entry?ROOM_EXAMPLES[entry.def.type].map(id=>gearDef(id)):[];
 const quote=entry?getQuote(entry.def.type):null;
 const block=quote?.block??null;
 const groups=(Object.keys(families) as Family[]).filter(f=>entries.some(e=>roomFamily[e.def.type]===f));
 const filtered=entries.filter(e=>(family==="all"||roomFamily[e.def.type]===family)&&(!readyOnly||!e.block)&&(!query.trim()||[e.def.name,e.def.blurb,families[roomFamily[e.def.type]].label].join(" ").toLocaleLowerCase("it").includes(query.trim().toLocaleLowerCase("it"))));
 useLayoutEffect(()=>{
   if(selected)return;
   const body=host.current?.closest(".aurelia-sheet-body");
   if(!body||!host.current)return;
   const start=body.scrollTop+host.current.getBoundingClientRect().top-body.getBoundingClientRect().top-6;
   body.scrollTop=pair?start:(browseTop.current??start);
 },[selected,pair]);
 useEffect(()=>{onPreview(entry?.def.type??null);return ()=>onPreview(null);},[entry?.def.type,onPreview]);
 function back(){
   setSelected(null);
   requestAnimationFrame(()=>host.current?.querySelector<HTMLButtonElement>('[data-testid="'+(pair?"choose-":"build-room-")+selected+'"]')?.focus({preventScroll:true}));
 }
 return <div ref={host} className="atelier-build-catalog" data-testid="room-catalog" data-view={entry?"detail":"browse"}>
  {entry&&quote?<OrderPanel kind="room" title={entry.def.name} price={quote.cost} balance={quote.cashAfter}
    upkeep={quote.upkeep} backLabel={pair?"Torna al confronto":"Torna al catalogo"} back={back} reason={block} warning={!quote.connected}
    notice={quote.connected?"Accesso collegato · Solo struttura":"Senza accesso · Servirà un corridoio"}
    confirm={()=>onBuild(entry.def.type)}>
   <div className="order-blueprint">
     <button type="button" className="order-sample" data-testid="toggle-room-example" aria-pressed={furnished}
       aria-label={furnished?"Vedi vuota":"Vedi allestita"} onClick={()=>onFurnished(!furnished)}>
       <RoomThumbnail def={entry.def} furnished={furnished}/>
       <span>{furnished?"Vedi vuota":"Vedi allestita"}</span>
     </button>
     <div className="order-footprint">
       <span>{families[roomFamily[entry.def.type]].label}</span>
       <strong>{quote.w} × {quote.h} · {quote.w*quote.h} caselle</strong>
       <small>{entry.def.anchors} postazioni</small>
       <small>{entry.def.roleLabel||"Nessun addetto"}</small>
     </div>
   </div>
   <div className="order-parts" data-testid="room-example-legend">
     <strong>{furnished?"Esempio · dotazioni escluse":"Acquisti solo la struttura"}</strong>
     {furnished&&example.length>0&&<span>+ {euro(example.reduce((sum,d)=>sum+d.cost,0))}</span>}
   </div>
   {quote.flexible&&<section data-testid={entry.def.type==="pilot"?"pilot-size-editor":"room-size-editor"} className="atelier-build-placement">
    <div className="order-size-actions">
     <AtelierCommand onClick={()=>onSize({w:quote.h,h:quote.w})} disabled={quote.w===quote.h||!roomSizeAllowed(entry.def.type,{w:quote.h,h:quote.w})}><span aria-hidden="true">↻</span> Ruota stanza</AtelierCommand>
     <AtelierCommand onClick={()=>onSize(null)}>Dimensioni iniziali</AtelierCommand>
    </div>
    <div className="atelier-build-position"><strong>Dimensioni</strong><span data-testid="pilot-size-value">{quote.w} × {quote.h} · {quote.w*quote.h} caselle</span></div>
    <div className="atelier-build-nudge" role="group" aria-label="Dimensioni stanza">
      {([{dw:-1,dh:0,label:"Riduci larghezza",symbol:"Larg. −"},{dw:1,dh:0,label:"Aumenta larghezza",symbol:"Larg. +"},{dw:0,dh:-1,label:"Riduci profondità",symbol:"Prof. −"},{dw:0,dh:1,label:"Aumenta profondità",symbol:"Prof. +"}]).map(d=>{const next={w:quote.w+d.dw,h:quote.h+d.dh};return <AtelierCommand key={d.label} aria-label={d.label} disabled={!roomSizeAllowed(entry.def.type,next)} onClick={()=>onSize(next)}>{d.symbol}</AtelierCommand>})}
    </div>
    <p>Da {roomSizeLimits(entry.def.type).minArea} a {roomSizeLimits(entry.def.type).maxArea} caselle. {entry.def.role?"Più spazio può consentire un secondo dipendente. ":""}Le {entry.def.anchors} postazioni restano fisse in questa fase.</p>
   </section>}
   <div className="atelier-build-placement" data-testid="build-placement" data-valid={String(!block)}>
    <strong>Posizione</strong><p>Tocca la mappa o usa le frecce per spostare la sagoma.</p>
    <div className="atelier-build-position"><span data-testid="build-position">Casella {target.c}, {target.r}</span><AtelierCommand onClick={()=>onTarget(origin)} disabled={target.c===origin.c&&target.r===origin.r}>Ripristina</AtelierCommand></div>
    <div className="atelier-build-nudge" role="group" aria-label="Sposta anteprima sulla griglia">{([{dc:-1,dr:0,label:"Colonna precedente",symbol:"←"},{dc:0,dr:-1,label:"Riga precedente",symbol:"↑"},{dc:0,dr:1,label:"Riga successiva",symbol:"↓"},{dc:1,dr:0,label:"Colonna successiva",symbol:"→"}]).map(d=><AtelierCommand key={d.label} aria-label={d.label} onClick={()=>onTarget({c:target.c+d.dc,r:target.r+d.dr})}>{d.symbol}</AtelierCommand>)}</div>
   </div>
   <section className="order-info">
     <strong>{entry.def.blurb}</strong>
     <p>Tecnologia richiesta · {entry.def.tech?techDef(entry.def.tech).name:"Nessuna"}</p>
     {furnished&&example.length>0&&<p>Nell’esempio · {example.map(d=>d.name).join(", ")}. Acquisto separato dopo eventuali sblocchi.</p>}
     <p>La cassa prevista esclude premi, attrezzature e personale.</p>
   </section>
  </OrderPanel>:pair?<div className="room-pair" data-testid="compare-rooms" role="region" aria-label="Confronto stanze">
    <AtelierCommand glyph="arrow" onClick={()=>{setComparing(false);setPinned([]);}}>Torna al catalogo</AtelierCommand>
    <div>{compare.map(({def,block})=>{
      const q=getQuote(def.type);
      return <article key={def.type}>
        <RoomThumbnail def={def}/>
        <strong>{def.name}</strong>
        <dl>{[["Struttura",euro(q.cost)],["A settimana",euro(q.upkeep)],["Ingombro",q.w+" × "+q.h],["Postazioni",String(def.anchors)],["Personale",def.roleLabel||"Non richiesto"]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <p>{block||def.blurb}</p>
        <AtelierCommand variant="primary" disabled={!!block} data-testid={"choose-"+def.type} onClick={()=>choose(def.type)}>Anteprima</AtelierCommand>
      </article>
    })}</div>
  </div>:<>
   <div className="atelier-build-filters">
    <label className="atelier-build-search"><AtelierIcon name="search"/><input type="search" aria-label="Cerca stanza" placeholder="Cerca stanza..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <AtelierCommand aria-pressed={readyOnly} onClick={()=>setReadyOnly(v=>!v)} glyph="check">Disponibili</AtelierCommand>
   </div>
   <div className="atelier-build-families" role="group" aria-label="Categorie stanze">
    <AtelierCommand aria-pressed={family==="all"} onClick={()=>setFamily("all")}>Tutte <small>{entries.length}</small></AtelierCommand>
    {groups.map(f=><AtelierCommand key={f} glyph={families[f].glyph} aria-pressed={family===f} onClick={()=>setFamily(f)}>{families[f].label}</AtelierCommand>)}
   </div>
   <div className="atelier-build-count" role="status">{filtered.length} stanze · {filtered.filter(e=>!e.block).length} disponibili · Dotazioni escluse</div>
   {compare.length===1&&<button type="button" className="order-pin" aria-label="Annulla confronto" onClick={()=>setPinned([])}>
     <span>{compare[0]!.def.name} · Scegli un’altra stanza da confrontare</span><AtelierIcon name="close"/>
   </button>}
   <div className="atelier-build-list">
    {filtered.map(({def,block})=><article key={def.type} className="room-choice"><button type="button" className="aurelia-catalog-card atelier-build-card" data-testid={"build-room-"+def.type} data-availability={block?"blocked":"available"} data-recommended={String(def.type===suggested)} disabled={!!block} onClick={()=>choose(def.type)}>
      <div className="atelier-build-card-art"><RoomThumbnail def={def}/></div>
      <div className="atelier-build-card-info"><strong>{def.name}</strong>{def.type===suggested&&<span className="atelier-build-recommended">Obiettivo attuale</span>}<small>{def.anchors} postazioni · {families[roomFamily[def.type]].label}</small><div className="atelier-card-price"><b>{euro(def.shell)}<small>Struttura</small></b><div className="atelier-room-size"><RoomFootprint def={def}/></div></div>{block?<span className="aurelia-catalog-block">{block}</span>:<span className="aurelia-catalog-ready">Dettagli e costruzione</span>}</div>
    </button>
    <button type="button" className="compare-room" data-testid={"compare-"+def.type} aria-pressed={pinned.includes(def.type)} aria-label={"Confronta "+def.name} onClick={()=>pin(def.type)}>
      {pinned.includes(def.type)?"Selezionata":"Confronta"}
    </button></article>)}
   </div>
   {!filtered.length&&<AtelierEmpty glyph="search" title="Nessuna stanza corrisponde" action={<AtelierCommand onClick={()=>{setFamily("all");setQuery("");setReadyOnly(false);}}>Azzera filtri</AtelierCommand>}>Prova un’altra categoria o ricerca.</AtelierEmpty>}
  </>}
 </div>;
}
