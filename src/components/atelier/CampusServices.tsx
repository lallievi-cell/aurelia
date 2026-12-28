import {useHireOffer,exactPay} from "./StaffDecisions";
import {candidateDeadline,recruitmentOverview} from "@/tycoon/engine/recruitmentOverview";
import {useState} from "react";
import {ROLE_LABEL,TRAIT_LABEL,serviceBlock,requestCandidates,searchFee,euro,roomDecorState,type Role,type Room,type Game} from "@/tycoon/model";
import {PersonnelPortrait} from "./PersonnelPortrait";
import {ServiceTitle} from "./ServiceTitle";
import "./classroom.css";

export function CampusServices({game,room,apply,onRecruitment}:{onRecruitment:(ids:string[])=>void;game:Game;room:Room;apply:(value:Game|string)=>void}){
  const makeOffer=useHireOffer(game,apply);
  const [role,setRole]=useState<Role>("operator");
  if(room.type!=="hr"&&room.type!=="cafe")return null;
  const block=serviceBlock(game,room);
  const decor=roomDecorState(game,room).decor;
  if(room.type==="cafe"){
    const report=game.productionReport?.week===game.week?game.productionReport:undefined;
    const visitor=game.staff.find(s=>report?.staffLoungeVisits?.[s.id]?.roomId===room.id);
    return <section className="campus-course" data-testid="espresso-service">
      <ServiceTitle symbol="cafe" title="Servizio rapido" status="1 persona per turno"/>
      <p>{block??"Fino al 30% del turno al banco, più il viaggio. Le pause lunghe convengono in Mensa."}</p>
      {visitor&&<p>Ultimo caffè · {visitor.name}</p>}
      {decor.includes("mensola-tazze")&&<p>Richieste senza posto · {report?.loungeMisses?.[room.id]??0}</p>}
    </section>;
  }
  const fee=searchFee(game),list=recruitmentOverview(game).rows.filter(row=>row.member.shortlist);
  return <section className="campus-course" data-testid="hr-service">
    <ServiceTitle symbol="team" title={decor.includes("bacheca-posizioni")?"Bacheca posizioni":"Selezione mirata"} status={room.vacancy?ROLE_LABEL[room.vacancy]:list.length?"Colloqui":"Nuova ricerca"}/>
    <div className="hr-links">
      <button type="button" data-testid="hr-candidates" onClick={()=>onRecruitment([])}>‹ Candidati</button>
      {list.length>0&&<button type="button" className="is-gold" data-testid="hr-compare" onClick={()=>onRecruitment(list.slice(0,2).map(row=>row.member.id))}>{list.length>1?"Confronta":"Vedi profilo"} ›</button>}
    </div>
    {block&&<p className="course-warning">{block}</p>}
    {room.vacancy?<p>{block?"Ricerca sospesa. Riprende senza altri costi.":"Due candidati al prossimo cambio turno."}</p>:list.length?
      list.map(({member:c,cost,reason})=><button type="button" disabled={!!reason} className="course-candidate" key={c.id} data-testid={"interview-"+c.id} onClick={()=>makeOffer(c)}>
        <PersonnelPortrait game={game} member={c}/><span><strong>{c.name} · Liv. {c.skill}</strong><small>{ROLE_LABEL[c.role]} · {TRAIT_LABEL[c.trait]}</small><small>{exactPay(c.salary)}/sett. · {candidateDeadline(c.leave,game.week)}</small></span>
        <b>{reason==="cash"?"Fondi insufficienti":reason?"Direzione piena":"Assumi"}<br/>{exactPay(cost)}</b>
      </button>):
      <><p>Ricevi due profili in un turno. Le candidature spontanee in Staff restano gratuite.</p>
        <div className="service-picks" role="group" aria-label="Ruolo cercato">
          {(Object.keys(ROLE_LABEL) as Role[]).map(id=><button key={id} type="button" data-testid={"hr-role-"+id} aria-pressed={id===role} onClick={()=>setRole(id)}>{ROLE_LABEL[id]}</button>)}
        </div>
        {game.cash<fee&&<small className="course-warning">Mancano {euro(fee-game.cash)} per la ricerca.</small>}
        <button type="button" data-testid="hr-search" className="course-enrol" disabled={!!block||game.cash<fee} onClick={()=>apply(requestCandidates(game,room.id,role))}>Cerca candidati · {euro(fee)}</button>
      </>}
  </section>;
}
