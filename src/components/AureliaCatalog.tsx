import { useEffect,useState } from "react";
import { hasStarterAsset } from "@/tycoon/art/starterAssets";
import type { RoomDef,GearDef } from "@/tycoon/model";
import { euro } from "@/tycoon/model";
import { ROOM_ART } from "@/tycoon/art/direction";
import { Box,Check,LockKeyhole,Plug,Zap,Users,Grid2X2,Layers } from "lucide-react";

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
function GearPreview({id,name}:{id:string;name:string}){
  const [src,setSrc]=useState<string|undefined>();
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;setSrc(undefined);setFailed(false);
    if(hasStarterAsset(id)){
      import("@/tycoon/art/catalogPreviews").then(m=>m.catalogPreviews()).then(images=>{
        if(active){setSrc(images[id]);setFailed(!images[id]);}
      }).catch(()=>{if(active)setFailed(true);});
    }
    return ()=>{active=false;};
  },[id]);
  if(!hasStarterAsset(id))return null;
  if(failed)return <span className="aurelia-preview-unavailable" data-preview-state="unavailable">Anteprima non disponibile su questo dispositivo</span>;
  return <div className="aurelia-gear-preview" data-testid={`gear-preview-${id}`} data-preview-state={src?"ready":"loading"}>
    {src?<img src={src} width={240} height={180} alt={`Modello 3D di ${name}, livello 1`} onError={()=>setFailed(true)}/>:<span>Anteprima del modello 3D</span>}
    {src&&<small>Modello di gioco · Liv. 1</small>}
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
