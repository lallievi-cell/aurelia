import { OrderPanel } from "./atelier/OrderPanel";
import { useEffect,useState,useRef } from "react";
import type { RoomDef,GearDef,MatKey } from "@/tycoon/model";
import { euro, gearUpgradeNote, MAT_LABEL, techDef } from "@/tycoon/model";
import { ROOM_ART } from "@/tycoon/art/direction";
import { Box,Check,LockKeyhole,Plug,Zap,Users,Grid2X2,Layers } from "lucide-react";

import { AtelierCommand, AtelierEmpty } from "./atelier/Atelier";

const KIND:Record<GearDef["kind"],string>={machine:"Macchinario",furn:"Arredo",util:"Impianto",supply:"Servizio"};

export function RoomFootprint({def}:{def:RoomDef}){
  const art=ROOM_ART[def.type],n=Math.max(1,def.w*def.h);
  return <div className="aurelia-footprint" aria-hidden="true">
    <div style={{display:"grid",gridTemplateColumns:`repeat(${def.w}, 1fr)`,gridTemplateRows:`repeat(${def.h}, 1fr)`,width:`${Math.min(56,def.w*14)}px`,height:`${Math.min(48,def.h*14)}px`,gap:2,padding:3,border:`1px solid ${art.sign}`,borderRadius:5,background:art.floor}}>
      {Array.from({length:n},(_,i)=><span key={i} style={{background:i<def.anchors?art.trim:"rgba(255,255,255,.55)",borderRadius:2,opacity:.88}}/>)}
    </div>
    <small>{def.w} × {def.h}</small>
  </div>;
}

export function RoomCatalogCard({def,block,recommended,onBuy}:{def:RoomDef;block:string|null;recommended:boolean;onBuy:()=>void}){
  return <button type="button" className="aurelia-catalog-card" data-testid={`build-room-${def.type}`} data-availability={block?"blocked":"available"} data-recommended={recommended?"true":"false"} disabled={!!block} onClick={onBuy}>
    <RoomFootprint def={def}/>
    <div className="aurelia-catalog-main">
      {recommended&&<span className="aurelia-catalog-recommended">Consigliato per l'obiettivo</span>}
      <strong>{def.name}</strong>
      <p>{def.blurb}</p>
      <div className="aurelia-catalog-facts"><span><Grid2X2 size={12}/>{def.anchors} postazioni</span>{def.role&&<span><Users size={12}/>{def.roleLabel}</span>}</div>
      <div className="aurelia-catalog-price"><strong>{euro(def.shell)}</strong><small>{euro(def.upkeep)}/sett.</small></div>
      {block?<span className="aurelia-catalog-block"><LockKeyhole size={13}/>{block}</span>:<span className="aurelia-catalog-ready"><Check size={13}/> Costruisci</span>}
    </div>
  </button>;
}

function GearFacts({item}:{item:GearDef}){
  return <div className="aurelia-catalog-facts">
    <span><Layers size={12}/>Max liv. {item.maxLevel}</span>
    <span>{item.supply>0?<Zap size={12}/>:<Plug size={12}/>}
      {item.supply>0?`+${item.supply} kW/liv.`:item.kw>0?`${item.id==="reattore"?"3–5":item.kw} kW`:"0 kW"}
    </span>
  </div>;
}
// Baked with scripts/qc-catalog.mjs from the same Three.js level-one models.
// Load individual image URLs on demand without creating a catalog GPU context.
const qcPhotos=import.meta.glob<string>("../tycoon/art/qc-catalog/*.png",{eager:true,query:"?url",import:"default"});
function GearPreview({id,name,mat}:{id:string;name:string;mat?:MatKey}){
 const host=useRef<HTMLDivElement>(null);
 const [src,setSrc]=useState<string|undefined>();
 const [state,setState]=useState<"loading"|"ready"|"unavailable">("loading");
 useEffect(()=>{
  const photo=qcPhotos["../tycoon/art/qc-catalog/"+id+".png"];
  if(photo){setSrc(photo);setState("ready");return;}
  let active=true,started=false;
  setSrc(undefined);setState("loading");
  const load=()=>{
   if(started||!active)return;started=true;
   import("@/tycoon/art/catalogPreviews").then(m=>m.catalogPreview(id,1,mat)).then(image=>{
    if(active){setSrc(image);setState(image?"ready":"unavailable");}
   }).catch(()=>{if(active)setState("unavailable");});
  };
  let observer:IntersectionObserver|undefined;
  if(host.current&&typeof IntersectionObserver!=="undefined"){
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load();}},{rootMargin:"80px"});
   observer.observe(host.current);
  }else load();
  return ()=>{active=false;observer?.disconnect();};
 },[id,mat]);
 return <div ref={host} className="aurelia-gear-preview" data-testid={`gear-preview-${id}`} data-preview-state={state}>
  {src&&state==="ready"?<img src={src} width={240} height={180} alt={`Modello 3D di ${name}, livello 1`} onError={()=>setState("unavailable")}/>:<span>{state==="unavailable"?"Anteprima non disponibile":"Modello 3D"}</span>}
  {state==="ready"&&<small>Modello di gioco · Liv. 1</small>}
 </div>;
}

export function GearCatalogInfo({item,note}:{item:GearDef;note:string}){
  return <>
    <span className="aurelia-gear-kind"><Box size={13}/>{KIND[item.kind]}</span>
    <strong className="aurelia-gear-name">{item.name}</strong>
    <GearPreview id={item.id} name={item.name}/>
    <p>{note}</p>
    <GearFacts item={item}/>
    <div className="aurelia-catalog-price"><strong>{euro(item.cost)}</strong><small>{euro(item.upkeep)}/sett.</small></div>
  </>;
}
export function GearCatalogCard({item,note,block,onBuy}:{item:GearDef;note:string;block:string|null;onBuy:()=>void}){
  return <button type="button" data-testid={`install-gear-${item.id}`} data-availability={block?"blocked":"available"} className="aurelia-catalog-card aurelia-catalog-gear" disabled={!!block} onClick={onBuy}>
    <div className="aurelia-catalog-main"><GearCatalogInfo item={item} note={note}/>
    {block?<span className="aurelia-catalog-block"><LockKeyhole size={13}/>{block}</span>:<span className="aurelia-catalog-ready"><Check size={13}/> Installa</span>}</div>
  </button>;
}

type GearEntry={item:GearDef;note:string;block:string|null;quickBlock?:string|null;variants:{mat:MatKey;block:string|null;quickBlock?:string|null}[]};
export function GearBrowser({entries,index,cash,onInstall,onPreview,onPlace}:{entries:GearEntry[];index:number;cash:number;onInstall:(id:string,mat?:MatKey)=>void;onPreview:(id:string|null,mat?:MatKey)=>void;onPlace?:(id:string,mat?:MatKey)=>void}){
 const [query,setQuery]=useState(""),[kind,setKind]=useState<GearDef["kind"]|"all">("all"),[available,setAvailable]=useState(false);
 const [selected,setSelected]=useState<string|null>(null),[material,setMaterial]=useState<MatKey|null>(null);
 const host=useRef<HTMLDivElement>(null);
 const entry=entries.find(e=>e.item.id===selected);
 const groups=(Object.keys(KIND) as GearDef["kind"][]).filter(k=>entries.some(e=>e.item.kind===k));
 const term=query.trim().toLocaleLowerCase("it");
 const filtered=entries.filter(e=>(kind==="all"||e.item.kind===kind)&&(!available||!e.block)&&(!term||[e.item.name,e.note,KIND[e.item.kind]].join(" ").toLocaleLowerCase("it").includes(term)));
 const selectedVariant=entry?.variants.find(v=>v.mat===material);
 const reason=entry?.block??(entry?.item.mats?(selectedVariant?selectedVariant.block:"Scegli il materiale da conservare."):null);
 const quickReason=reason??(entry?.item.mats?selectedVariant?.quickBlock:entry?.quickBlock);
 useEffect(()=>{
   if(!selected)host.current?.scrollIntoView({block:"start"});
 },[selected]);
 useEffect(()=>{onPreview(entry?.item.id??null,material??undefined);return()=>onPreview(null);},[entry?.item.id,material,onPreview]);
 function back(){const id=selected;setSelected(null);setMaterial(null);requestAnimationFrame(()=>host.current?.querySelector<HTMLButtonElement>('[data-testid="install-gear-'+id+'"]')?.focus());}
 return <div ref={host} data-testid="gear-catalog" data-view={entry?"detail":"browse"} className="atelier-gear-browser">
   <div className="aurelia-catalog-header"><div><span className="aurelia-room-kicker">Postazione {index+1}</span><strong>Attrezzature</strong></div><small>{entries.filter(g=>!g.block).length}/{entries.length} disponibili</small></div>
   {entry?<OrderPanel kind="gear" title={entry.item.name} back={back} backLabel="Torna alle attrezzature"
     price={entry.item.cost} upkeep={entry.item.upkeep} balance={cash-entry.item.cost}
     reason={quickReason} notice={"Postazione "+(index+1)+" · Pronta per l’installazione"}
     manual={onPlace?{blocked:!!reason,place:()=>onPlace(entry.item.id,material??undefined)}:undefined}
     confirm={()=>onInstall(entry.item.id,material??undefined)}>
     <div className="order-blueprint">
       <GearPreview mat={material??undefined} id={entry.item.id} name={entry.item.name}/>
       <div className="order-footprint">
         <span>{KIND[entry.item.kind]}</span>
         <strong>Postazione {index+1}</strong>
         <GearFacts item={entry.item}/>
       </div>
     </div>
     {entry.item.mats&&<div className="atelier-gear-variants" role="group" aria-label="Materiale da conservare"><strong>Materiale da conservare</strong>{entry.variants.map(({mat,block})=><button type="button" className="aurelia-material-choice" key={mat} data-testid={"gear-material-"+mat} disabled={!!block} aria-pressed={material===mat} onClick={()=>setMaterial(mat)}><strong>{MAT_LABEL[mat]}</strong><small>{block??(material===mat?"Selezionato":"Scegli")}</small></button>)}</div>}
     <section className="order-info">
       <strong>{entry.note}</strong>
       {entry.item.maxLevel>1&&<p data-testid="gear-catalog-upgrade-preview">Fino al livello {entry.item.maxLevel} · {gearUpgradeNote({defId:entry.item.id,level:1})}</p>}
       <p>Tecnologia richiesta · {entry.item.tech?techDef(entry.item.tech).name:"Nessuna"}</p>
       {onPlace&&<p>Posiziona per scegliere il punto sulla mappa. Installa per acquistare nella posizione proposta.</p>}
     </section>
   </OrderPanel>:<>
     <div className="atelier-build-filters"><label className="atelier-build-search"><input type="search" aria-label="Cerca attrezzatura" placeholder="Cerca attrezzatura..." value={query} onChange={e=>setQuery(e.target.value)}/></label><AtelierCommand glyph="check" aria-pressed={available} onClick={()=>setAvailable(v=>!v)}>Disponibili</AtelierCommand></div>
     {groups.length>1&&<div className="atelier-build-families" role="group" aria-label="Categorie attrezzature"><AtelierCommand aria-pressed={kind==="all"} onClick={()=>setKind("all")}>Tutte</AtelierCommand>{groups.map(k=><AtelierCommand key={k} aria-pressed={kind===k} onClick={()=>setKind(k)}>{KIND[k]}</AtelierCommand>)}</div>}
     <div className="atelier-build-count" role="status">{filtered.length} attrezzature</div>
     <div className="atelier-gear-grid">{filtered.map(({item,note,block})=><button key={item.id} type="button" data-testid={"install-gear-"+item.id} data-availability={block?"blocked":"available"} className="aurelia-catalog-card atelier-gear-card" disabled={!!block} onClick={()=>{setMaterial(null);setSelected(item.id);}}>
       <GearPreview id={item.id} name={item.name}/>
       <div className="atelier-gear-card-info"><span className="aurelia-room-kicker">{KIND[item.kind]}</span><strong>{item.name}</strong><p>{note}</p><GearFacts item={item}/><div className="aurelia-catalog-price"><strong>{euro(item.cost)}</strong><small>{euro(item.upkeep)}/sett.</small></div>{block?<span className="aurelia-catalog-block"><LockKeyhole size={13}/>{block}</span>:<span className="aurelia-catalog-ready"><Check size={13}/> Dettagli e acquisto</span>}</div>
     </button>)}</div>
     {!filtered.length&&<AtelierEmpty glyph="search" title="Nessuna attrezzatura corrisponde" action={<AtelierCommand onClick={()=>{setQuery("");setKind("all");setAvailable(false);}}>Azzera filtri</AtelierCommand>}>Prova un’altra ricerca o categoria.</AtelierEmpty>}
   </>}
 </div>;
}
