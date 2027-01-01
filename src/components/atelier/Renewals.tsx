import { Commitment } from "./Portfolio";
import { renewalImpact } from "@/tycoon/engine/clientPortfolio";
import { dealText } from "@/tycoon/engine/clientOffers";
import { promiseFor, promiseTerms } from "@/tycoon/engine/clientPromise";
import {useMemo} from "react";
import {renewalPreview} from "@/tycoon/engine/dispatchDesk";
import {exactPay} from "./StaffDecisions";
import {reservedRenewal,roomDecorState,signRenewal,type Game,type Room,type Job} from "@/tycoon/model";
import "./classroom.css";

export function RenewalPanel({game,job,apply}:{game:Game;job:Job;apply:(value:Game|string)=>void}){
  const quote=useMemo(()=>game.tech.includes("rinnovi")&&!job.renewed?renewalPreview(game,job.id):null,[game,job]);
  const impact=useMemo(()=>quote&&typeof quote!=="string"?renewalImpact(game,job.id):undefined,[game,job,quote]);
  if(job.renewed){
    const renewal=game.jobs.find(j=>j.renewalOf===job.id);
    return <p className="mt-2 text-sm text-white">Rinnovo firmato{renewal&&reservedRenewal(renewal)?" · linea riservata":""}</p>;
  }
  if(!quote)return null;
  if(typeof quote==="string")return <p className="mt-2 text-sm text-white/80">Rinnovo · {quote}</p>;
  return <section data-testid="renewal-quote" className="campus-course mt-3 bg-card text-ink">
    <strong>Rinnovo · {quote.offer.batches} lotti · {exactPay(quote.offer.pay)}</strong>
    <p>{quote.lineName} · inizio previsto S{quote.start} · consegna entro S{quote.due}</p>
    {quote.relationshipWeeks>0&&<p data-testid="renewal-loyalty">{quote.offer.clientDeal==="recurring"
      ?"Due settimane in più · una da Siena e una per la fedeltà."
      :"Una settimana in più per la fedeltà."}</p>}
    <Commitment impact={impact}/>
    {quote.expectedCost!==null&&quote.profit!==null?
      <p data-testid="renewal-estimate">Costi stimati {exactPay(quote.expectedCost)} · {quote.profit<0?"perdita":"guadagno"} {exactPay(Math.abs(quote.profit))}</p>:
      <p>Costi da stimare. {quote.blockedReason}</p>}
    <p>Precedenza anche sulle urgenze · premio del {quote.premium}% incluso. Prima dell’avvio puoi liberare la linea per {exactPay(quote.releaseFee)}. L’ordine resta.</p>
    {quote.latePenalty>0&&<p>In ritardo paghi {exactPay(quote.latePenalty)}.</p>}
    {!(quote.relationshipWeeks&&quote.offer.clientDeal==="recurring")&&<p>{quote.offer.clientDeal==="recurring"?"Siena ti lascia una settimana in più sul rinnovo.":dealText(quote.offer.clientDeal)??promiseTerms(promiseFor(quote.offer)!)}</p>}
    <button className="course-enrol" type="button" data-testid="sign-renewal" onClick={()=>apply(signRenewal(game,job.id))}>Firma e riserva la linea</button>
  </section>;
}
export function RenewalCalendar({game,room}:{game:Game;room:Room}){
  if(room.type!=="hq"||!game.tech.includes("rinnovi"))return null;
  const jobs=game.jobs.filter(j=>j.renewalOf).sort((a,b)=>a.due-b.due);
  const calendar=roomDecorState(game,room).decor.includes("calendario-clienti");
  return <section className="campus-course" data-testid="renewal-calendar">
    <strong>Agenda rinnovi · {jobs.length} in corso</strong>
    {calendar&&<p>{jobs.length?"Prossima scadenza · "+jobs[0].client+" · sett. "+jobs[0].due:"Calendario libero"}</p>}
    {jobs.map(j=><p key={j.id}>{j.client} · {reservedRenewal(j)?"Linea riservata":j.status==="active"?"In produzione":"In coda"} · sett. {j.due}</p>)}
    <p>{room.slots.some(s=>s.item?.defId==="agenda")?"In Contratti, apri un ordine in produzione per rinnovarlo.":"Installa Sala contratti e Agenda rinnovi in Direzione."}</p>
  </section>;
}
