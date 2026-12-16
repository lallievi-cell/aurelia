import { Pause, Play, SkipForward } from "lucide-react";
import { AtelierCommand, AtelierIcon } from "./Atelier";

type Props={
 company:string;chapter:string;year:number;week:number;cash:string;net:string;negative:boolean;
 running:boolean;blocked:boolean;speed:1|2|4;science:number;api:string;energy:string;energyWarning:boolean;
 onFinance:()=>void;onStep:()=>void;onPlay:()=>void;onSpeed:()=>void;
};
export function AtelierCommandDeck(p:Props){
 const status=p.blocked?"BLOCCATA":p.running?"IN CORSO":"IN PAUSA";
 return <header className="aurelia-header atelier-deck hud safe-top z-20" data-running={p.running} data-testid="atelier-command-deck" data-simulation={p.blocked?"blocked":p.running?"running":"paused"}>
  <div className="aurelia-identity atelier-deck-identity">
   <div className="aurelia-crest"><img src={`${import.meta.env.BASE_URL}aurelia/crest.png`} alt="Aurelia CDMO"/></div>
   <div className="atelier-company"><p className="aurelia-chapter">{p.chapter}</p><strong title={p.company}>{p.company}</strong><p className="aurelia-year">Anno {p.year}</p></div>
  </div>
  <div data-testid="deck-resources" className="atelier-deck-resources" aria-label="Risorse operative">
   <div data-resource="api"><AtelierIcon name="warehouse"/><div><span>API</span><strong>{p.api}</strong></div></div>
   <div data-resource="science"><AtelierIcon name="research"/><div><span>Conoscenza</span><strong>{p.science}</strong></div></div>
   <div data-resource="power" data-warning={p.energyWarning}><AtelierIcon name="utilities"/><div><span>Energia · kW</span><strong>{p.energy}</strong></div></div>
  </div>
  <div className="aurelia-command atelier-deck-controls">
   <button type="button" className="cash aurelia-cash atelier-cash" aria-label="Apri bilancio" onClick={p.onFinance} title="Apri Bilancio & Finanza Industriale">
    <span className="aurelia-cash-caption">LIQUIDITÀ</span><strong className="aurelia-cash-value" data-testid="deck-cash">{p.cash}</strong><span className="atelier-net" data-negative={p.negative}>{p.net}<span className="atelier-net-unit">/sett.</span><span className="aurelia-inline-week"> · S{p.week}</span></span>
   </button>
   <div className="aurelia-clock atelier-clock" data-testid="deck-clock"><span className="aurelia-clock-label">SETTIMANA {p.week}</span><span className="aurelia-clock-status">{status}</span></div>
   <div className="aurelia-time atelier-transport" role="group" aria-label="Tempo di simulazione">
    <AtelierCommand variant="deck" iconOnly aria-label="Avanza di una settimana" disabled={p.running||p.blocked} onClick={p.onStep} title="Avanza di una settimana mentre sei in pausa"><SkipForward/></AtelierCommand>
    <AtelierCommand variant="deck" iconOnly aria-label={p.running?"Metti in pausa":"Fai scorrere le settimane"} disabled={p.blocked} aria-pressed={p.running} onClick={p.onPlay} title={p.running?"Pausa (Spazio)":"Avvia simulazione (Spazio)"}>{p.running?<Pause/>:<Play/>}</AtelierCommand>
    <AtelierCommand variant="deck" data-testid="simulation-speed" aria-label={`Velocità ${p.speed}×`} title="Velocità simulazione: 1x, 2x, 4x (tasti 1, 2, 4)" onClick={p.onSpeed}><span className="atelier-speed-value">{p.speed}×</span></AtelierCommand>
   </div>
  </div>
 </header>;
}
