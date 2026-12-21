import {useMemo} from "react";
import {deskLines,euro,renewalQuote,reservedRenewal,roomDecorState,signRenewal,type Game,type Room,type Job} from "@/tycoon/model";
import "./classroom.css";

export function RenewalPanel({game,job,apply}:{game:Game;job:Job;apply:(value:Game|string)=>void}){
  const quote=useMemo(()=>game.tech.includes("rinnovi")&&!job.renewed?renewalQuote(game,job.id):null,[game,job]);
  if(job.renewed)return <p className="mt-2 text-sm text-white">Rinnovo firmato · prossima finestra riservata</p>;
  if(!quote)return null;
  if(typeof quote==="string")return <p className="mt-2 text-sm text-white/80">Rinnovo · {quote}</p>;
  const name=deskLines(game,job.tier).find(l=>l.id===quote.lineId)?.name;
  return <section data-testid="renewal-quote" className="campus-course mt-3 bg-card text-ink">
    <strong>Rinnovo · {quote.offer.batches} lotti · {euro(quote.offer.pay)}</strong>
    <p>{name} · avvio stimato sett. {quote.start} · consegna entro la {quote.due}</p>
    <p>+{quote.premium}% sul listino. Incasso alla consegna. La firma impegna la prossima finestra, anche se arriva un’urgenza.</p>
    <p data-testid="renewal-impact">{quote.affected.length?"Potrebbero slittare · "+quote.affected.join(", "):"Nessuna altra commessa prevista su questa linea."}</p>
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
    <p>{room.slots.some(s=>s.item?.defId==="agenda")?"Apri una commessa in produzione in Contratti per proporre un rinnovo.":"Installa l’Agenda rinnovi accanto alla Sala contratti."}</p>
  </section>;
}
