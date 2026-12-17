import type { Focus } from "@/tycoon/model";
import { AtelierIcon } from "./Atelier";
import "./foundationCampaign.css";

const routes=[
 {id:"sintesi",title:"Sintesi",asset:"pilot",kicker:"Percorso classico",description:"La chimica è il tuo punto di partenza. Sviluppa le tecnologie man mano."},
 {id:"biologici",title:"Biologici",asset:"sterile",kicker:"GMP già sbloccata",description:"Parti con la tecnologia GMP. Anche qui il primo lotto nasce dal pilota."},
] as const;
type Props={company:string;focus:Focus;onCompany:(value:string)=>void;onFocus:(value:Focus)=>void;onFound:()=>void};
const art=(name:string)=>import.meta.env.BASE_URL+"aurelia/"+name+".png";

export function FoundationCampaign({company,focus,onCompany,onFocus,onFound}:Props){
 return <main className="aurelia-foundation" data-testid="foundation-campaign">
  <div className="aurelia-foundation-frame">
   <section className="aurelia-foundation-poster" aria-label="Capitolo uno: Fondazione">
    <div className="aurelia-foundation-masthead"><img src={art("crest")} alt="" width={60} height={60}/><div><span>LA TUA AZIENDA FARMACEUTICA</span><h1>Aurelia</h1></div></div>
    <div className="aurelia-foundation-art"><img data-testid="foundation-hero" src={art("hq")} alt="" /><span aria-hidden="true">01</span></div>
    <div className="aurelia-foundation-brief">
     <span className="aurelia-foundation-eyebrow">CAPITOLO I · FONDAZIONE</span>
     <h2>Da un lotto a un impero.</h2>
     <p>Un piccolo campus, grandi ambizioni. Trasforma un terreno e una squadra in un'azienda che sa mantenere le promesse.</p>
     <div className="aurelia-foundation-journey" aria-label="Costruisci, produci, consegna"><span><AtelierIcon name="build"/>Costruisci</span><AtelierIcon name="arrow"/><span><AtelierIcon name="reactor"/>Produci</span><AtelierIcon name="arrow"/><span><AtelierIcon name="quality"/>Consegna</span></div>
    </div>
   </section>
   <form className="aurelia-foundation-setup" onSubmit={e=>{e.preventDefault();onFound();}}>
    <div className="aurelia-foundation-heading"><span className="aurelia-foundation-eyebrow">IL TUO PRIMO CAMPUS</span><h2>Scrivi il tuo nome.</h2></div>
    <label className="aurelia-foundation-name"><span>Nome dell'azienda</span><input value={company} maxLength={22} onChange={e=>onCompany(e.target.value)} placeholder="Aurelia" autoComplete="off"/></label>
    <fieldset className="aurelia-foundation-routes"><legend>Scegli la tua vocazione</legend>
     <div className="aurelia-foundation-route-grid">
      {routes.map(route=><button type="button" key={route.id} data-testid={"foundation-focus-"+route.id} aria-label={route.title} aria-pressed={focus===route.id} onClick={()=>onFocus(route.id)} className="aurelia-foundation-route">
       <div className="aurelia-foundation-route-art"><img src={art(route.asset)} alt=""/><span className="aurelia-foundation-selection" aria-hidden="true">{focus===route.id?<AtelierIcon name="check"/>:null}</span></div>
       <div className="aurelia-foundation-route-copy"><strong>{route.title}</strong><span>{route.kicker}</span><p>{route.description}</p></div>
      </button>)}
     </div>
    </fieldset>
    <div className="aurelia-foundation-launch">
     <p><AtelierIcon name="info"/>Obiettivo: consegnare il primo lotto. Il tempo parte quando lo decidi tu.</p>
     <button type="submit" className="aurelia-foundation-start" aria-label="Apri il lotto">Apri il lotto <AtelierIcon name="arrow"/></button>
    </div>
   </form>
  </div>
 </main>;
}
