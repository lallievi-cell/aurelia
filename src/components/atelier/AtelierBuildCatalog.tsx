import { ROOM_EXAMPLES } from "@/tycoon/art/roomExamples";
import { useState,useRef,useEffect } from "react";
import { euro,gearDef,techDef,roomSizeAllowed,roomSizeLimits,type RoomDef,type RoomType,type RoomBuildQuote,type RoomSize } from "@/tycoon/model";
import { RoomFootprint } from "../AureliaCatalog";
import { AtelierCommand,AtelierIcon,AtelierStatus,AtelierEmpty,type AtelierGlyph } from "./Atelier";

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
 const host=useRef<HTMLDivElement>(null),detail=useRef<HTMLDivElement>(null);
 const entry=entries.find(e=>e.def.type===selected);
 const example=entry?ROOM_EXAMPLES[entry.def.type].map(id=>gearDef(id)):[];
 const quote=entry?getQuote(entry.def.type):null;
 const block=quote?.block??null;
 const groups=(Object.keys(families) as Family[]).filter(f=>entries.some(e=>roomFamily[e.def.type]===f));
 const filtered=entries.filter(e=>(family==="all"||roomFamily[e.def.type]===family)&&(!readyOnly||!e.block)&&(!query.trim()||[e.def.name,e.def.blurb,families[roomFamily[e.def.type]].label].join(" ").toLocaleLowerCase("it").includes(query.trim().toLocaleLowerCase("it"))));
 useEffect(()=>{
   if(!selected||!detail.current)return;
   detail.current.focus({preventScroll:true});
   detail.current.scrollIntoView({block:"start"});
 },[selected]);
 useEffect(()=>{onPreview(entry?.def.type??null);return ()=>onPreview(null);},[entry?.def.type,onPreview]);
 function back(){setSelected(null);requestAnimationFrame(()=>host.current?.querySelector<HTMLButtonElement>('[data-testid="build-room-'+selected+'"]')?.focus());}
 return <div ref={host} className="atelier-build-catalog" data-testid="room-catalog" data-view={entry?"detail":"browse"}>
  {entry&&quote?<div className="atelier-build-detail" ref={detail} tabIndex={-1} data-testid="room-build-detail">
   <AtelierCommand onClick={back} glyph="arrow" className="atelier-build-back">Torna al catalogo</AtelierCommand>
   <div className="atelier-build-blueprint">
    <RoomThumbnail def={entry.def} furnished={furnished}/>
    <div className="atelier-example-options">
     <RoomFootprint def={{...entry.def,w:quote.w,h:quote.h}}/>
     <button type="button" data-testid="toggle-room-example" aria-pressed={furnished} onClick={()=>onFurnished(!furnished)}>{furnished?"Vedi vuota":"Vedi allestita"}</button>
    </div>
    <div className="atelier-example-legend" data-testid="room-example-legend">
     <strong>{furnished?"Esempio · dotazioni escluse":"Acquisti solo la struttura"}</strong>
     {furnished&&<><span>+ {euro(example.reduce((sum,d)=>sum+d.cost,0))}</span>
     <small>{example.map(d=>d.name).join(" · ")}. Acquisto separato dopo gli eventuali sblocchi.</small></>}
    </div>
   </div>
   <div className="atelier-build-detail-head"><span>{families[roomFamily[entry.def.type]].label}</span><h3>{entry.def.name}</h3><p>{entry.def.blurb}</p></div>
   <div className="atelier-build-costs"><div><span>Costruzione</span><strong>{euro(quote.cost)}</strong></div><div><span>Mantenimento</span><strong>{euro(quote.upkeep)}/sett.</strong></div><div><span>Cassa dopo costruzione</span><strong>{euro(quote.cashAfter)}</strong><small>Premi esclusi</small></div></div>
   <dl className="atelier-build-specs"><div><dt>Ingombro</dt><dd>{quote.w} × {quote.h}</dd></div><div><dt>Postazioni</dt><dd>{entry.def.anchors}</dd></div><div><dt>Personale</dt><dd>{entry.def.roleLabel||"Non richiesto"}</dd></div><div><dt>Tecnologia</dt><dd>{entry.def.tech?techDef(entry.def.tech).name:"Nessuna"}</dd></div></dl>
   {quote.flexible&&<section data-testid={entry.def.type==="pilot"?"pilot-size-editor":"room-size-editor"} className="atelier-build-placement">
    <strong>Dimensioni della stanza</strong>
    <p>Da {roomSizeLimits(entry.def.type).minArea} a {roomSizeLimits(entry.def.type).maxArea} caselle. {entry.def.role?"Più spazio può consentire un secondo dipendente. ":""}Le {entry.def.anchors} postazioni restano fisse in questa fase.</p>
    <div className="atelier-build-position"><span data-testid="pilot-size-value">{quote.w} × {quote.h} · {quote.w*quote.h} caselle</span><AtelierCommand onClick={()=>onSize(null)}>Dimensioni iniziali</AtelierCommand></div>
    <div className="atelier-build-nudge" role="group" aria-label="Dimensioni stanza">
      {([{dw:-1,dh:0,label:"Riduci larghezza",symbol:"L −"},{dw:1,dh:0,label:"Aumenta larghezza",symbol:"L +"},{dw:0,dh:-1,label:"Riduci profondità",symbol:"P −"},{dw:0,dh:1,label:"Aumenta profondità",symbol:"P +"}]).map(d=>{const next={w:quote.w+d.dw,h:quote.h+d.dh};return <AtelierCommand key={d.label} aria-label={d.label} disabled={!roomSizeAllowed(entry.def.type,next)} onClick={()=>onSize(next)}>{d.symbol}</AtelierCommand>})}
    </div>
    <AtelierCommand onClick={()=>onSize({w:quote.h,h:quote.w})} disabled={quote.w===quote.h||!roomSizeAllowed(entry.def.type,{w:quote.h,h:quote.w})}>Ruota stanza</AtelierCommand>
   </section>}
   <div className="atelier-build-placement" data-testid="build-placement" data-valid={String(!block)}>
    <strong>Scegli dove costruire</strong><p>Tocca la mappa per spostare la sagoma, oppure usa le frecce. Nessun acquisto fino alla conferma.</p>
    <div className="atelier-build-position"><span data-testid="build-position">Casella {target.c}, {target.r}</span><AtelierCommand onClick={()=>onTarget(origin)} disabled={target.c===origin.c&&target.r===origin.r}>Ripristina</AtelierCommand></div>
    <div className="atelier-build-nudge" role="group" aria-label="Sposta anteprima sulla griglia">{([{dc:-1,dr:0,label:"Colonna precedente",symbol:"←"},{dc:0,dr:-1,label:"Riga precedente",symbol:"↑"},{dc:0,dr:1,label:"Riga successiva",symbol:"↓"},{dc:1,dr:0,label:"Colonna successiva",symbol:"→"}]).map(d=><AtelierCommand key={d.label} aria-label={d.label} onClick={()=>onTarget({c:target.c+d.dc,r:target.r+d.dr})}>{d.symbol}</AtelierCommand>)}</div>
   </div>
   <p data-testid="build-connection" className="atelier-build-note">{block?"Verifica prima la posizione.":quote.connected?"Accesso collegato alla rete del campus.":"La stanza sarà scollegata: aggiungi un corridoio prima di utilizzarla."}</p>
   <p className="atelier-build-note">La stanza viene costruita vuota. Attrezzature e personale hanno costi separati.</p>
   {block?<AtelierStatus tone="blocked">{block}</AtelierStatus>:<AtelierStatus tone="ready">Posizione disponibile</AtelierStatus>}
   <AtelierCommand data-testid="confirm-room-build" variant="primary" glyph="build" disabled={!!block} onClick={()=>onBuild(entry.def.type)}>Costruisci · {euro(quote.cost)}</AtelierCommand>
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
   <div className="atelier-build-list">
    {filtered.map(({def,block})=><button type="button" className="aurelia-catalog-card atelier-build-card" key={def.type} data-testid={"build-room-"+def.type} data-availability={block?"blocked":"available"} data-recommended={String(def.type===suggested)} disabled={!!block} onClick={()=>setSelected(def.type)}>
      <div className="atelier-build-card-art"><RoomThumbnail def={def}/></div>
      <div className="atelier-build-card-info">{def.type===suggested&&<span className="atelier-build-recommended">Obiettivo attuale</span>}<strong>{def.name}</strong><small>{def.anchors} postazioni · {families[roomFamily[def.type]].label}</small><div className="atelier-card-price"><b>{euro(def.shell)}<small>Struttura</small></b><div className="atelier-room-size"><RoomFootprint def={def}/></div></div>{block?<span className="aurelia-catalog-block">{block}</span>:<span className="aurelia-catalog-ready">Dettagli e costruzione</span>}</div>
    </button>)}
   </div>
   {!filtered.length&&<AtelierEmpty glyph="search" title="Nessuna stanza corrisponde" action={<AtelierCommand onClick={()=>{setFamily("all");setQuery("");setReadyOnly(false);}}>Azzera filtri</AtelierCommand>}>Prova un’altra categoria o ricerca.</AtelierEmpty>}
  </>}
 </div>;
}
