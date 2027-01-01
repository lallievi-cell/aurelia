import {useHireOffer} from "./StaffDecisions";
import {useLayoutEffect,useRef,type ReactNode} from "react";
import {assign,ROLE_LABEL,TRAIT_LABEL,TRAIT_NOTE,type Game,type Staff} from "@/tycoon/model";
import {recruitmentOverview} from "@/tycoon/engine/recruitmentOverview";
import {roomHireQuote} from "@/tycoon/engine/roomHire";
import {staffVacancies} from "@/tycoon/engine/staffVacancies";

import "./staffCampus.css";

export function weeklyPay(amount:number){
 return Math.round(amount).toLocaleString("it-IT")+" €";
}

type Vacancy=ReturnType<typeof staffVacancies>[number];

/** The vacancy is derived afresh each turn. Both direct room-hire (when valid)
 * and separate team-only hire remain available, preserving full player choice. */
export function RoomRecruitment({game,job,portrait,apply,onStaff,onManage,onTeam,onRoom}:{
  game:Game;job:Vacancy;portrait:(member:Staff)=>ReactNode;apply:(value:Game|string,inlineHire?:boolean)=>void;
  onRoom:(id:string)=>void;onStaff:(id:string)=>void;onManage:()=>void;onTeam:()=>void;
}){
 const makeOffer=useHireOffer(game,next=>apply(next,true));
 const office=game.rooms.find(r=>r.type==="hq");
 const roomObj=game.rooms.find(r=>r.id===job.id);
 const available=job.available;
 const reserved=job.assignableVacant===0;
 const hiring=reserved||available.length===0;
 const options=recruitmentOverview(game,job.role,"skill").rows;
 const members=hiring?options.map(row=>row.member):available;
 const list=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
   if(list.current)list.current.scrollLeft=0;
 },[hiring,job.id]);
 function place(member:Staff){
   const next=assign(game,member.id,job.id);
   if(typeof next==="string"){apply(next);return;}
   if(next.staff.some(s=>s.id===member.id&&s.roomId===job.id)){
     apply(next);
     onStaff(member.id);
   }
 }
 return <section className="aurelia-personnel-deck staff-call" data-testid="staff-console" data-view="deck" data-room={job.id}>
   <header>
    <div><small>{ROLE_LABEL[job.role]} · {reserved?"Posti prenotati":job.assignableVacant===1?"1 posto libero":job.assignableVacant+" posti liberi"}</small><strong>{job.name}</strong></div>
    <button type="button" onClick={onTeam}>Squadra</button>
    <button type="button" data-testid="personnel-management" onClick={onManage}>Gestione</button>
   </header>
   <div className="staff-stage" role="status">{reserved?"Assumi ora e scegli dopo il reparto":hiring?(members.length>1?"Confronta i candidati":"Selezione del personale"):"In squadra · scegli chi assegnare"}</div>
   <div ref={list} data-testid="staff-call-list" className="staff-lineup" data-count={members.length} data-hiring={hiring} aria-label={hiring?"Candidati":"Personale disponibile"} role="region" tabIndex={0}>
    {members.map(m=>{
      const offer=hiring?options.find(r=>r.member.id===m.id):undefined;
      const reason=offer?.reason==="cash"?"Mancano "+weeklyPay(-offer.remainingCash):offer?.reason==="capacity"?"Direzione piena":"";
      const canHireForRoom=!!offer&&!reserved&&!reason&&!!roomObj&&typeof roomHireQuote(game,m.id,roomObj.id)!=="string";
      return <article key={(hiring?"offer-":"member-")+m.id} data-testid={"staff-choice-"+m.id} data-role={m.role}>
       <div className="staff-bio" tabIndex={0} role="region" aria-label={m.name}>
        <div className="staff-photo">{portrait(m)}<b>Liv. {m.skill}</b></div>
        <div className="staff-identity"><strong>{m.name}</strong><span>{TRAIT_LABEL[m.trait]}</span></div>
        <div className="staff-skill" aria-label={"Abilità "+m.skill+" su 6"}>{Array.from({length:6},(_,i)=><i key={i} data-filled={i<m.skill}/>)}</div>
        <p>{TRAIT_NOTE[m.trait]}</p>
        <dl>
         {offer?<><div><dt>Cassa dopo l’assunzione</dt><dd>{weeklyPay(offer.remainingCash)}</dd></div>
           <div><dt>Candidatura valida per</dt><dd>{offer.weeks} sett.</dd></div></>:<div><dt>Disponibilità</dt><dd>Immediata</dd></div>}
        </dl>
       </div>
       <footer className={canHireForRoom?"staff-dual-actions":undefined}>
        <strong className="staff-joined">{offer?weeklyPay(m.salary)+"/sett.":"In squadra · "+job.name}</strong>
        {reason&&<span role="status">{reason}</span>}
        {offer?.reason==="capacity"&&office?<button type="button" onClick={()=>onRoom(office.id)}>Apri Direzione</button>:offer?<>
          {canHireForRoom&&<button type="button" className="staff-hire-primary" data-testid={"staff-hire-room-"+m.id} onClick={()=>makeOffer(m,()=>onStaff(m.id),roomObj)}>Assumi per {job.name}</button>}
          <button type="button" data-testid={"staff-hire-"+m.id} disabled={!!reason} onClick={()=>makeOffer(m)}>{canHireForRoom||reserved?"Assumi in squadra · ":"Assumi · "}{weeklyPay(offer.cost)}</button>
        </>:
        <button data-testid={"staff-place-"+m.id} disabled={!!reason} onClick={()=>place(m)}>Assegna e segui</button>}
       </footer>
      </article>;
    })}
    {!members.length&&<div role="status" className="staff-no-choice"><strong>Nessun candidato per questo ruolo</strong><p>{reserved?"I posti sono già prenotati. Controlla i prossimi arrivi.":"Controlla i prossimi arrivi o sposta un dipendente dalla squadra."}</p><button onClick={onTeam}>Apri squadra</button></div>}
   </div>
 </section>;
}
