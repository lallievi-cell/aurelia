import { weekDurationMs } from "@/tycoon/engine/session";
import { useEffect, useRef, useState, type Ref } from "react";
import { Radio, ChevronDown, Pause, Play, SkipForward } from "lucide-react";
import { AtelierCommand, AtelierIcon } from "./Atelier";
import { GAME_TITLE } from "@/tycoon/brand";
import { brandAsset } from "./BrandLogo";

type Props={
 weekMeter?:Ref<HTMLSpanElement>;
 company:string;chapter:string;year:number;week:number;cash:string;net:string;negative:boolean;
 running:boolean;building?:boolean;blocked:boolean;speed:1|2|4;science:number;api:string;energy:string;energyWarning:boolean;
 unread:number;onNews:()=>void;onFinance:()=>void;onStep:()=>void;onPlay:()=>void;onSpeed:()=>void;
};
export function AtelierCommandDeck(p:Props){
 const interval=(weekDurationMs(p.speed)/1000).toLocaleString("it-IT")+" secondi per settimana";
 const status=p.building?"IN PAUSA":p.blocked?"BLOCCATA":p.running?"IN CORSO":"IN PAUSA";
 const [resourcesOpen,setResourcesOpen]=useState(false);
 const toggle=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!resourcesOpen)return;
  const dismiss=(e:PointerEvent)=>{if(e.target instanceof Node&&!toggle.current?.contains(e.target)&&!panel.current?.contains(e.target))setResourcesOpen(false);};
  const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();setResourcesOpen(false);toggle.current?.focus();}};
  const wide=window.matchMedia("(min-width:1120px)");
  const resize=()=>{if(wide.matches)setResourcesOpen(false);};
  document.addEventListener("pointerdown",dismiss,true);window.addEventListener("keydown",key,true);wide.addEventListener("change",resize);
  return()=>{document.removeEventListener("pointerdown",dismiss,true);window.removeEventListener("keydown",key,true);wide.removeEventListener("change",resize);};
 },[resourcesOpen]);
 return <header data-resources-open={resourcesOpen} className="aurelia-header atelier-deck hud safe-top z-20" data-running={p.running} data-testid="atelier-command-deck" data-simulation={p.blocked?"blocked":p.running?"running":"paused"}>
  <div className="aurelia-identity atelier-deck-identity">
   <div className="aurelia-crest"><img src={brandAsset("emblem-compact.png")} alt={GAME_TITLE} width={44} height={44}/></div>
   <div className="atelier-company"><p className="aurelia-chapter">{p.chapter==="CDMO"?"Produzione per clienti":p.chapter}</p><strong title={p.company}>{p.company}</strong><p className="aurelia-year">Anno {p.year}</p><span className="atelier-resource-hint" data-warning={p.energyWarning} data-news={p.unread>0}>Risorse <ChevronDown size={11}/></span></div>
   <button ref={toggle} type="button" className="atelier-resource-toggle" data-testid="deck-resource-toggle" aria-label="Risorse operative del campus" aria-expanded={resourcesOpen} aria-controls="aurelia-deck-resources" onClick={()=>setResourcesOpen(v=>!v)}/>
  </div>
  <div ref={panel} id="aurelia-deck-resources" data-testid="deck-resources" className="atelier-deck-resources" role="region" aria-label="Risorse operative">
   <div data-resource="api"><AtelierIcon name="warehouse"/><div><span>Materiali base</span><strong>{p.api}</strong></div></div>
   <div data-resource="science"><AtelierIcon name="research"/><div><span>Conoscenza</span><strong>{p.science}</strong></div></div>
   <div data-resource="power" data-warning={p.energyWarning}><AtelierIcon name="utilities"/><div><span>Energia · kW</span><strong>{p.energy}</strong></div></div>
   <button className="news-open" type="button" aria-label="Radio campus" data-testid="deck-news" title="Radio campus" aria-haspopup="dialog"
    onClick={()=>{if(resourcesOpen)toggle.current?.focus();setResourcesOpen(false);p.onNews();}}>
     <Radio/><span>Radio campus</span>{p.unread>0&&<b>{p.unread}</b>}
   </button>
  </div>
  <div className="aurelia-command atelier-deck-controls">
   <button type="button" className="cash aurelia-cash atelier-cash" aria-label="Apri bilancio" onClick={p.onFinance} title="Apri Bilancio & Finanza Industriale">
    <span className="aurelia-cash-caption">LIQUIDITÀ</span><strong className="aurelia-cash-value" data-testid="deck-cash">{p.cash}</strong><span className="atelier-net" data-negative={p.negative}>{p.net}<span className="atelier-net-unit">/sett.</span><span className="aurelia-inline-week"> · S{p.week}</span></span>
   </button>
   <div className="aurelia-clock atelier-clock" data-testid="deck-clock"><span className="aurelia-clock-label">SETTIMANA {p.week}</span><span className="aurelia-clock-status">{status}</span></div>
   <div className="aurelia-time atelier-transport" role="group" aria-label="Tempo di simulazione">
    <AtelierCommand variant="deck" iconOnly aria-label="Avanza di una settimana" disabled={p.running||p.blocked} onClick={p.onStep} title="Avanza di una settimana mentre sei in pausa"><SkipForward/></AtelierCommand>
    <AtelierCommand variant="deck" iconOnly aria-label={p.running?"Metti in pausa":"Fai scorrere le settimane"} disabled={p.blocked} aria-pressed={p.running} onClick={p.onPlay} title={p.running?"Pausa (Spazio)":"Avvia simulazione (Spazio)"}>{p.running?<Pause/>:<Play/>}</AtelierCommand>
    <AtelierCommand variant="deck" data-testid="simulation-speed" aria-label={`Velocità ${p.speed}×`} aria-description={interval} title={interval+" · Cambia velocità (1, 2, 4)"} onClick={p.onSpeed}><span className="atelier-speed-value">{p.speed}×<span className="week-progress" aria-hidden="true"><span ref={p.weekMeter} data-testid="week-progress"/></span></span></AtelierCommand>
   </div>
  </div>
 </header>;
}
