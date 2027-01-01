import { dealText } from "@/tycoon/engine/clientOffers";
import { promiseFor, promiseTerms } from "@/tycoon/engine/clientPromise";
import {useMemo} from "react";
import {renewalPreview} from "@/tycoon/engine/dispatchDesk";
import {exactPay} from "./StaffDecisions";
import {reservedRenewal,roomDecorState,signRenewal,type Game,type Room,type Job} from "@/tycoon/model";
import "./classroom.css";

export function RenewalPanel({game,job,apply}:{game:Game;job:Job;apply:(value:Game|string)=>void}){
  const quote=useMemo(()=>game.tech.includes("rinnovi")&&!job.renewed?renewalPreview(game,job.id):null,[game,job]);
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
      ?"La data include due settimane in più, una per il rinnovo con Siena e una per la continuità del rapporto."
      :"La data include una settimana in più per la continuità del rapporto."}</p>}
    <p>Il compenso include un premio del {quote.premium}%. Incassi alla consegna di ogni lotto.</p>
    {quote.expectedCost!==null&&quote.profit!==null?
      <p data-testid="renewal-estimate">Costi stimati {exactPay(quote.expectedCost)} · {quote.profit<0?"perdita prevista":"guadagno previsto"} {exactPay(Math.abs(quote.profit))}</p>:
      <p>Costi da stimare. {quote.blockedReason}</p>}
    <p>{quote.latePenalty?`In ritardo paghi ${exactPay(quote.latePenalty)}.`:"Nessuna penale per il ritardo."} Firmando dai la precedenza al rinnovo, anche sulle urgenze.</p>
    {!(quote.relationshipWeeks&&quote.offer.clientDeal==="recurring")&&<p>{quote.offer.clientDeal==="recurring"?"Siena ti lascia una settimana in più sul rinnovo.":dealText(quote.offer.clientDeal)??promiseTerms(promiseFor(quote.offer)!)}</p>}
    <p data-testid="renewal-impact">{quote.affected.length?"Ordini che potrebbero slittare · "+quote.affected.join(", "):"Nessun altro ordine in coda su questa linea."}</p>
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
