import {automationQuote,verificationQuote,marketStudyQuote} from "@/tycoon/engine/technologyOffer";
import {FirstRoomQuote} from "./FirstRoomQuote";
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,RotateCw,Undo2,Info,X,Check,Minus,Plus,ChevronDown,ChevronUp} from "lucide-react";
import "./buildDock.css";
import { ROOM_EXAMPLES } from "@/tycoon/art/roomExamples";
import { ownedRoomView } from "@/tycoon/art/ownedRoomPreview";
import { useState,useRef,useEffect,useLayoutEffect,useMemo } from "react";
import { type Game,type Room,roomDef,roomInitialPlaces,euro,gearDef,techDef,hasTech,roomSizeAllowed,roomSizeLimits,type RoomDef,type RoomType,type RoomBuildQuote,type RoomSize } from "@/tycoon/model";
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
const roomFamily:Record<RoomType,Family>={wellness:"welfare",arcade:"welfare",hr:"welfare",cafe:"welfare",lounge:"welfare",canteen:"welfare",classroom:"welfare",hq:"infrastructure",meeting:"infrastructure",gown:"infrastructure",warehouse:"logistics",quarantine:"logistics",cold:"logistics",shipping:"logistics",pilot:"production",plant:"production",pack:"production",sterile:"production",qc:"quality",verification:"quality",stability:"quality",discovery:"science",proto:"science",devstudio:"science",preclinical:"science",phase1:"clinic",phase23:"clinic",regulatory:"science",workshop:"infrastructure",automation:"production",energycenter:"infrastructure",power:"infrastructure",water:"infrastructure"};
type Entry={def:RoomDef;block:string|null};
type ThumbnailProps={def:RoomDef;furnished?:boolean;size?:RoomSize};
export function RoomThumbnail(props:ThumbnailProps){
 return <RoomImage {...props}/>;
}
export function OwnedRoomThumbnail({game,room}:{game:Game;room:Room}){
 // Remount only when the visible layout changes. Game ticks may otherwise
 // invalidate a request still queued behind other rooms in the directory.
 return useMemo(()=>{
   const view=ownedRoomView(game,room);
   return <RoomImage key={JSON.stringify(view)} def={roomDef(room.type)} size={room} furnished={false} initialView={view}/>;
 },[game,room]);
}

function RoomImage({def,furnished=true,size,initialView}:ThumbnailProps & {initialView?:ReturnType<typeof ownedRoomView>}){
 const [owned]=useState(initialView);
 const {w,h}=size??def,level=owned?.level,count=owned?.installed.stations.length;
 const host=useRef<HTMLDivElement>(null);
 const [src,setSrc]=useState<string|undefined>();
 const [state,setState]=useState<"loading"|"ready"|"unavailable">("loading");
 useEffect(()=>{
  const request=new AbortController();let started=false;
  setSrc(undefined);setState("loading");
  const load=()=>{
   if(request.signal.aborted||started)return;started=true;
   const resized=def.w!==w||def.h!==h;
   const preview=resized?{...def,w,h}:def;
   const exampleSize=resized&&furnished?{w:def.w,h:def.h}:undefined;
   import("@/tycoon/art/catalogPreviews").then(m=>m.roomCatalogPreview(preview,furnished,owned??{exampleSize},request.signal)).then(image=>{
    if(!request.signal.aborted){setSrc(image);setState(image?"ready":"unavailable");}
   }).catch(()=>{if(!request.signal.aborted)setState("unavailable");});
  };
  let observer:IntersectionObserver|undefined;
  if(host.current&&typeof IntersectionObserver!=="undefined"){
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{rootMargin:"48px"});
   observer.observe(host.current);
  }else load();
  return()=>{request.abort();observer?.disconnect();};
 },[def,furnished,w,h,owned]);
 const description=owned?"livello "+level+" · "+(count===1?"1 strumento":count+" strumenti"):
   furnished?"esempio con "+ROOM_EXAMPLES[def.type].map(id=>gearDef(id).name).join(", "):"struttura vuota";
 return <div ref={host} className="atelier-room-thumbnail" data-testid={"room-thumbnail-"+def.type} data-preview-state={state} data-furnished={owned?!!count:furnished} data-size={w+"x"+h} data-level={level} data-installed-count={count}>
   {src&&state==="ready"?<img src={src} width={240} height={180} alt={def.name+" · "+w+" × "+h+" · "+description} onError={()=>setState("unavailable")}/>:<div className="atelier-room-thumbnail-fallback"><AtelierIcon name={families[roomFamily[def.type]].glyph}/><small>{state==="unavailable"?"Anteprima non disponibile":"Anteprima 3D"}</small></div>}
 </div>;
}

export function AtelierBuildCatalog({game,onSite,onExit,entries,suggested,initialRoom,onBuild,onPreview,furnished,onFurnished,target,origin,onTarget,getQuote,onSize}:{game:Game;onSite:()=>void;onExit:()=>void;entries:Entry[];suggested?:RoomType;initialRoom?:RoomType;onBuild:(type:RoomType,equipped?:boolean)=>void;onPreview:(type:RoomType|null)=>void;furnished:boolean;onFurnished:(show:boolean)=>void;target:{c:number;r:number};origin:{c:number;r:number};onTarget:(cell:{c:number;r:number})=>void;getQuote:(type:RoomType)=>RoomBuildQuote;onSize:(size:RoomSize|null)=>void}){
 const [family,setFamily]=useState<Family|"all">("all"),[query,setQuery]=useState(""),[readyOnly,setReadyOnly]=useState(false),[selected,setSelected]=useState<RoomType|null>(initialRoom??null);
 const [info,setInfo]=useState(false),[mini,setMini]=useState(false),[nudge,setNudge]=useState(false);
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
 const verification=entry?.def.type==="verification"&&quote?verificationQuote(game,quote):null;
 const study=entry?.def.type==="devstudio"&&quote&&hasTech(game,"scenari-mercato")?marketStudyQuote(game,quote):null;
 const block=quote?.block??null;
 const [adjust,setAdjust]=useState(false);
 const guided=!!initialRoom&&initialRoom===selected;
 const first=game.stats.batches===0&&(selected==="pilot"||selected==="qc");
 const compact=guided&&!adjust;
 const groups=(Object.keys(families) as Family[]).filter(f=>entries.some(e=>roomFamily[e.def.type]===f));
 const filtered=entries.filter(e=>(family==="all"||roomFamily[e.def.type]===family)&&(!readyOnly||!e.block)&&(!query.trim()||[e.def.name,e.def.blurb,families[roomFamily[e.def.type]].label].join(" ").toLocaleLowerCase("it").includes(query.trim().toLocaleLowerCase("it"))));
 useLayoutEffect(()=>{
   if(selected)return;
   const body=host.current?.closest(".aurelia-sheet-body");
   if(!body||!host.current)return;
   const start=body.scrollTop+host.current.getBoundingClientRect().top-body.getBoundingClientRect().top-6;
   body.scrollTop=pair?start:(browseTop.current??start);
 },[selected,pair]);
 useLayoutEffect(()=>{onPreview(entry?.def.type??null);return ()=>onPreview(null);},[entry?.def.type,onPreview]);
 function back(){
   setInfo(false);setMini(false);setNudge(false);setSelected(null);
   requestAnimationFrame(()=>host.current?.querySelector<HTMLButtonElement>('[data-testid="'+(pair?"choose-":"build-room-")+selected+'"]')?.focus({preventScroll:true}));
 }
 return <div ref={host} className="atelier-build-catalog" data-testid="room-catalog" data-view={entry?"detail":"browse"}>
  {entry&&quote?<section className="build-board" data-testid="room-build-detail" data-mini={mini} data-compact={compact}>
   <header>
    <button data-testid={guided?"change-project":undefined} aria-label={guided?"Altre costruzioni":pair?"Torna al confronto":"Torna al catalogo"} onClick={guided?onSite:back}><ArrowLeft/></button>
    <div><strong>{entry.def.name}</strong><small data-testid="build-position">{guided?quote.w+" × "+quote.h:"Casella "+target.c+", "+target.r}<span> · {quote.upkeep.toLocaleString("it-IT")} €/sett.</span></small></div>
    {guided&&!mini&&<button className="first-adjust" aria-expanded={adjust} onClick={()=>{setAdjust(!adjust);setInfo(false);}}>{adjust?"Fine":"Modifica"}</button>}
    <button aria-label={mini?"Espandi scheda":"Riduci scheda"} onClick={()=>setMini(!mini)}>{mini?<ChevronUp/>:<ChevronDown/>}</button>
    <button aria-label="Annulla costruzione" onClick={onExit}><X/></button>
   </header>
   {!mini&&<>
    {info&&<div className="build-notes">
     <strong>{entry.def.blurb}</strong>
     <p>{roomInitialPlaces(game,entry.def)} postazioni · {entry.def.roleLabel||"Nessun addetto"} · {entry.def.tech?techDef(entry.def.tech).name:"Nessuna tecnologia richiesta"}</p>
     {quote.flexible&&<p>Da {roomSizeLimits(entry.def.type).minArea} a {roomSizeLimits(entry.def.type).maxArea} caselle. Trascina i bordi gialli per ridimensionare. Ruota scambia larghezza e profondità. Il numero di postazioni resta fisso.</p>}
     <p data-testid="room-example-legend">Acquisti solo la struttura. {furnished&&example.length>0&&"Esempio escluso · "+example.map(d=>d.name).join(", ")+" ("+euro(example.reduce((sum,d)=>sum+d.cost,0))+")"}</p>
    </div>}
    <div className="build-adjust" data-testid="build-placement" data-valid={String(!block)}>
     {!compact&&<div className="build-tools" data-testid={entry.def.type==="pilot"?"pilot-size-editor":"room-size-editor"}>
      <div className="build-mode">
       <button aria-label="Dettagli stanza" aria-pressed={info} onClick={()=>setInfo(!info)}><Info/></button>
       <button aria-label={furnished?"Vedi vuota":"Vedi allestita"} data-testid="toggle-room-example" aria-pressed={furnished} onClick={()=>onFurnished(!furnished)}>
        <RoomThumbnail key={entry.def.type+":"+quote.w+"x"+quote.h+":"+furnished} def={entry.def} size={quote} furnished={furnished}/>
       </button>
       <button className="mode-toggle" aria-pressed={nudge} disabled={!quote.flexible} onClick={()=>setNudge(!nudge)}>
        <span data-testid="pilot-size-value">{quote.w} × {quote.h} · {quote.w*quote.h} caselle</span>
        <small>{!quote.flexible?"Misura fissa":nudge?"Modifica misure":"Sposta a passi"}</small>
       </button>
       {quote.flexible&&<button aria-label="Ruota stanza" disabled={quote.w===quote.h||!roomSizeAllowed(entry.def.type,{w:quote.h,h:quote.w})} onClick={()=>onSize({w:quote.h,h:quote.w})}><RotateCw/></button>}
      </div>
      {quote.flexible&&!nudge?<div className="build-steps" role="group" aria-label="Dimensioni stanza">
       {(["w","h"] as const).map(axis=><div key={axis}>
        {[-1,1].map(delta=>{
          const next={w:quote.w,h:quote.h,[axis]:quote[axis]+delta};
          return <button key={delta} disabled={!roomSizeAllowed(entry.def.type,next)} aria-label={(delta<0?"Riduci ":"Aumenta ")+(axis==="w"?"larghezza":"profondità")} onClick={()=>onSize(next)}>{delta<0?<Minus/>:<Plus/>}</button>;
        })}
        <b>{axis==="w"?"Larg.":"Prof."}<br/>{quote[axis]}</b>
       </div>)}
       <button aria-label="Dimensioni iniziali" onClick={()=>onSize(null)}><Undo2/></button>
      </div>:<div className="build-arrows" role="group" aria-label="Sposta anteprima sulla griglia">
       {([[-1,0,"Colonna precedente",ArrowLeft],[0,-1,"Riga precedente",ArrowUp],[0,1,"Riga successiva",ArrowDown],[1,0,"Colonna successiva",ArrowRight]] as const).map(([dc,dr,label,Icon])=>
        <button key={label} aria-label={label} onClick={()=>onTarget({c:target.c+dc,r:target.r+dr})}><Icon/></button>)}
       <button disabled={target.c===origin.c&&target.r===origin.r} aria-label="Ripristina" onClick={()=>onTarget(origin)}><Undo2/></button>
      </div>}
     </div>}
     {!compact&&<small data-testid="build-editability-note" className="text-xs font-medium text-[#e4f6f4] block px-1">{game.layoutVersion===2&&(entry.def.type==="pilot"||entry.def.type==="qc")?"Dimensioni e perimetro modificabili anche dopo la costruzione.":quote.flexible&&entry.def.expand?"Ridimensionabile ora; dopo la costruzione ampliabile di 1 fascia dalla scheda stanza.":quote.flexible?"Scegli ora le dimensioni: dopo la costruzione potrai spostarla o cambiare ingresso, non ridimensionarla.":entry.def.expand?"Misura fissa in costruzione; ampliabile di 1 fascia dalla scheda stanza.":"Misura fissa: dopo la costruzione potrai spostarla o cambiare ingresso, non ridimensionarla."}</small>}
     <div role="status" data-testid="build-connection" data-state={block?"blocked":quote.connected?"ready":"warning"}>{block||(quote.connected?"Collegata al corridoio":"Senza accesso · Servirà un corridoio")}</div>
    </div>
    {entry.def.type==="plant"&&<small data-testid="plant-build-cost" className="block text-xs text-white font-bold px-1">
     Con reattore {euro(quote.cost+gearDef("reattore-gmp").cost)} · {euro(quote.upkeep+gearDef("reattore-gmp").upkeep)}/sett. anche senza ordini. Servono anche operatore e spogliatoio.
    </small>}
    {study&&!study.studio&&<small data-testid="market-study-build-cost" className="block text-xs text-white font-bold px-1">
     Con i tre strumenti e il proiettore {euro(study.cost)} · {euro(study.upkeep)}/sett. più un ricercatore · {study.kw} kW
    </small>}
    {verification&&<small data-testid="verification-build-cost" className="block text-xs text-white font-bold px-1">
     Con stazione {euro(verification.cost)} · {euro(verification.upkeep)}/sett. più un analista · {verification.kw} kW
    </small>}
    {entry.def.type==="automation"&&<small data-testid="automation-build-cost" className="block text-xs text-white font-bold px-1">
     Con console e ripetitore {euro(quote.cost+automationQuote(game).cost-entry.def.shell)} · {euro(quote.upkeep+automationQuote(game).upkeep-entry.def.upkeep)}/sett. più un operatore · {automationQuote(game).kw} kW
    </small>}
    {guided&&(block||!quote.connected)&&<button data-testid="reset-site" onClick={()=>{onSize(null);onTarget(origin);}}>Ripristina proposta</button>}
    {first?<FirstRoomQuote game={game} quote={quote} furnished={furnished}
      onBuild={compact&&!furnished?equipped=>onBuild(entry.def.type,equipped):undefined}>
      <footer><span>{furnished?"Arredi esclusi":"Strumenti a parte"}</span>
       <button data-testid="confirm-room-build" disabled={!!block} onClick={()=>onBuild(entry.def.type)}><Check/> <span>Stanza vuota <b>{quote.cost.toLocaleString("it-IT")} €</b></span></button>
      </footer>
    </FirstRoomQuote>:<footer><span>Cassa senza premi <b>{euro(quote.cashAfter)}</b></span>
     <button data-testid="confirm-room-build" disabled={!!block} onClick={()=>onBuild(entry.def.type)}><Check/> <span>Costruisci <b>{quote.cost.toLocaleString("it-IT")} €</b></span></button>
    </footer>}
   </>}
  </section>:pair?<div className="room-pair" data-testid="compare-rooms" role="region" aria-label="Confronto stanze">
    <AtelierCommand glyph="arrow" onClick={()=>{setComparing(false);setPinned([]);}}>Torna al catalogo</AtelierCommand>
    <div>{compare.map(({def,block})=>{
      const q=getQuote(def.type);
      return <article key={def.type}>
        <RoomThumbnail def={def}/>
        <strong>{def.name}</strong>
        <dl>{[["Struttura",euro(q.cost)],["A settimana",euro(q.upkeep)],["Ingombro",q.w+" × "+q.h],["Postazioni",String(roomInitialPlaces(game,def))],["Personale",def.roleLabel||"Non richiesto"]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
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
      <div className="atelier-build-card-info"><strong>{def.name}</strong>{def.type===suggested&&<span className="atelier-build-recommended">Obiettivo attuale</span>}<small>{roomInitialPlaces(game,def)} postazioni · {families[roomFamily[def.type]].label}</small><div className="atelier-card-price"><b>{euro(def.shell)}<small>Struttura</small></b><div className="atelier-room-size"><RoomFootprint def={{...def,anchors:roomInitialPlaces(game,def)}}/></div></div>{block?<span className="aurelia-catalog-block">{block}</span>:<span className="aurelia-catalog-ready">Posiziona in mappa</span>}</div>
    </button>
    <button type="button" className="compare-room" data-testid={"compare-"+def.type} aria-pressed={pinned.includes(def.type)} aria-label={"Confronta "+def.name} onClick={()=>pin(def.type)}>
      {pinned.includes(def.type)?"Selezionata":"Confronta"}
    </button></article>)}
   </div>
   {!filtered.length&&<AtelierEmpty glyph="search" title="Nessuna stanza corrisponde" action={<AtelierCommand onClick={()=>{setFamily("all");setQuery("");setReadyOnly(false);}}>Azzera filtri</AtelierCommand>}>Prova un’altra categoria o ricerca.</AtelierEmpty>}
  </>}
 </div>;
}
