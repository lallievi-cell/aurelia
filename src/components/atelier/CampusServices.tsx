import {useState} from "react";
import {ROLE_LABEL,TRAIT_LABEL,serviceBlock,requestCandidates,searchFee,hireCost,hire,euro,roomDecorState,type Role,type Room,type Game} from "@/tycoon/model";
import "./classroom.css";

export function CampusServices({game,room,apply}:{game:Game;room:Room;apply:(value:Game|string)=>void}){
  const [role,setRole]=useState<Role>("operator");
  if(room.type!=="hr"&&room.type!=="cafe")return null;
  const block=serviceBlock(game,room);
  const decor=roomDecorState(game,room).decor;
  if(room.type==="cafe"){
    const report=game.productionReport?.week===game.week?game.productionReport:undefined;
    const visitor=game.staff.find(s=>report?.staffLoungeVisits?.[s.id]?.roomId===room.id);
    return <section className="campus-course" data-testid="espresso-service">
      <strong>Servizio rapido · 1 persona per turno</strong>
      <p>{block??"Fino al 30% del turno al banco, più il viaggio. Le pause lunghe convengono in Mensa."}</p>
      {visitor&&<p>Ultimo caffè · {visitor.name}</p>}
      {decor.includes("mensola-tazze")&&<p>Richieste senza posto · {report?.loungeMisses?.[room.id]??0}</p>}
    </section>;
  }
  const fee=searchFee(game),list=game.candidates.filter(c=>c.shortlist);
  return <section className="campus-course" data-testid="hr-service">
    <strong>{decor.includes("bacheca-posizioni")?"Bacheca posizioni":"Selezione mirata"} · {room.vacancy?ROLE_LABEL[room.vacancy]:list.length?"Colloqui":"Nuova ricerca"}</strong>
    {block&&<p className="course-warning">{block}</p>}
    {room.vacancy?<p>{block?"Ricerca sospesa. Riprende senza altri costi.":"Due candidati al prossimo cambio turno."}</p>:list.length?
      list.map(c=><button type="button" className="course-candidate" key={c.id} data-testid={"interview-"+c.id} onClick={()=>apply(hire(game,c.id))}>
        <span><strong>{c.name} · Liv. {c.skill}</strong><small>{ROLE_LABEL[c.role]} · {TRAIT_LABEL[c.trait]}</small><small>{euro(c.salary)}/sett. · fino alla sett. {c.leave}</small></span>
        <b>Assumi<br/>{euro(hireCost(c.skill))}</b>
      </button>):
      <><p>Ricevi due profili in un turno. Le candidature spontanee in Staff restano gratuite.</p>
        <select className="course-back" data-testid="hr-role" aria-label="Ruolo cercato" value={role} onChange={e=>setRole(e.target.value as Role)}>
          {Object.entries(ROLE_LABEL).map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select>
        <button type="button" data-testid="hr-search" className="course-enrol" disabled={!!block||game.cash<fee} onClick={()=>apply(requestCandidates(game,room.id,role))}>Cerca candidati · {euro(fee)}</button>
      </>}
  </section>;
}
