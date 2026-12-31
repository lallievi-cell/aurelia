import {useCampusConfirm} from "./CampusConfirm";
import {useState} from "react";
import {bookShift,campusRoomName,shiftBlock,slotsFor,hasMastery,qualificationTypes,qualificationFee,qualificationsFor,startQualification,compatiblePartner,jointQuote,lessonDesk,lessonPartner,roomDecorState,startJointCourse,type LessonMode,classroomService,courseQuote,courseStatus,euro,roomDef,ROLE_LABEL,startCourse,trainCost,withdrawCourse,type Game,type Room,type Staff} from "@/tycoon/model";
import {PersonnelPortrait} from "./PersonnelPortrait";
import {ServiceTitle} from "./ServiceTitle";
import "./classroom.css";

const price=(amount:number)=>amount.toLocaleString("it-IT")+" €";
type Props={game:Game;apply:(value:Game|string)=>void};
function homeCoverageNote(game:Game,home:Room,excludeId:string,role:Staff["role"]){
  const peers=game.staff.filter(other=>other.id!==excludeId&&other.roomId===home.id&&other.role===role&&!other.course&&!other.recovery);
  const name=campusRoomName(game,home);
  if(peers.some(other=>game.staffMotion?.[other.id]?.state==="arrived")){
    return {uncovered:false,text:"Sostituto già al lavoro in "+name+"."};
  }
  if(peers.length>0){
    return {uncovered:false,text:"Sostituto in viaggio verso "+name+"."};
  }
  return {uncovered:true,text:name+" resterà senza personale fino al rientro o alla sostituzione."};
}
export function ShiftPanel({game,room,apply}:Props&{room:Room}){
  const booked=game.staff.filter(s=>s.booking===room.id);
  const onDuty=game.staff.filter(s=>s.shift?.room===room.id);
  const specialists=game.staff.filter(s=>s.qualification===room.type&&s.roomId===room.id);
  const board=room.type==="pilot"&&room.slots.some(s=>s.item?.defId==="tabellone-turni");
  const clock=room.type==="pilot"&&roomDecorState(game,room).decor.includes("orologio-reparto");
  if(!board&&!clock&&!specialists.length)return null;
  return <div className="grid gap-1 text-sm">
    {specialists.map(s=><strong key={s.id} data-testid={"specialist-"+s.id}>◆ {s.name} · Qualifica {roomDef(room.type).name}</strong>)}
    {clock&&<span>Cambio turno · sett. {game.week+1} · {booked.length} prenotati, {onDuty.length} in turno</span>}
    {board&&<details className="campus-course" data-testid="shift-board">
      <summary><ServiceTitle symbol="shift" title={"Turno · sett. "+(game.week+1)} status={booked.length+"/"+slotsFor(room)+" prenotati"}/></summary>
      <p>+{hasMastery(game,"turni")?9:6}% al contributo individuale per un turno. Viaggio e pause consumano tempo. Rientro automatico se c’è posto.</p>
      {onDuty.length>0&&<strong>In turno · {onDuty.map(s=>s.name).join(", ")}</strong>}
      {game.staff.filter(s=>s.role==="operator").map(s=>{
        const reserved=s.booking===room.id;
        const reason=reserved?null:shiftBlock(game,room,s);
        const home=game.rooms.find(r=>r.id===(s.shift?s.shift.home:s.roomId));
        return <button type="button" className="course-candidate" key={s.id} data-testid={"book-shift-"+s.id} aria-pressed={reserved} disabled={!!reason} onClick={()=>apply(bookShift(game,room.id,s.id))}>
          <PersonnelPortrait game={game} member={s}/><span><strong>{s.name} · Liv. {s.skill}</strong><small>{home?campusRoomName(game,home):"Disponibile"}{home&&home.id!==room.id?" · assente per il turno":""}</small></span>
          <b>{reserved?"Annulla":reason??"Prenota"}</b>
        </button>;
      })}
    </details>}
  </div>;
}

function QualificationOffer({game,room,member,apply}:Props&{room:Room;member:Staff}){
  const targets=qualificationsFor(member).filter(t=>t!==member.qualification);
  const home=game.rooms.find(r=>r.id===member.roomId);
  if(!targets.length)return null;
  return <section className="campus-course" data-testid="qualification-offer">
    <ServiceTitle symbol="award" title="Qualifica di reparto" status="2 lezioni + viaggio"/>
    <p>+{hasMastery(game,"specializzazione")?15:10}% al contributo in reparto. Livello e stipendio invariati.</p>
    {member.qualification&&<p className="course-warning">La nuova qualifica sostituirà quella per {roomDef(member.qualification).name} al termine.</p>}
    {home&&<small className="course-warning">{campusRoomName(game,home)} · assente fino al rientro.</small>}
    {game.cash<qualificationFee&&<small className="course-warning">Mancano {price(qualificationFee-game.cash)} per la qualifica.</small>}
    {targets.map(target=><button type="button" key={target} className="course-enrol" data-testid={"qualify-"+target} disabled={game.cash<qualificationFee} onClick={()=>apply(startQualification(game,room.id,member.id,target))}>{roomDef(target).name} · {price(qualificationFee)}</button>)}
  </section>;
}
function SpecialistList({game}:{game:Game}){
  const [filter,setFilter]=useState("");
  const names=game.staff.filter(s=>s.qualification===filter).map(s=>s.name);
  return <details className="campus-course" data-testid="specialist-list">
    <summary>Albo competenze</summary>
    <div className="service-picks" role="group" aria-label="Filtra qualifiche">
      {qualificationTypes.map(t=><button type="button" key={t} aria-pressed={filter===t} onClick={()=>setFilter(filter===t?"":t)}>
        {roomDef(t).name} · {game.staff.filter(s=>s.qualification===t).length}
      </button>)}
    </div>
    <p role="status">{filter?names.join(", ")||"Nessuno specialista":"Scegli il reparto per vedere i nomi."}</p>
  </details>;
}

export function CourseProgress({game,member,apply}:Props&{member:Staff}){
  const confirm=useCampusConfirm();
  const course=member.course;
  if(!course)return null;
  const partner=lessonPartner(game,member);
  const home=game.rooms.find(r=>r.id===course.home);
  return <section className="campus-course" data-testid="course-progress">
    <div className="course-student"><PersonnelPortrait game={game} member={member}/><strong>{member.name}</strong><b>{course.modules}/2 moduli</b></div>
    <div className="course-steps" aria-hidden="true">{[1,2].map(n=><i key={n} data-done={course.modules>=n}/>)}</div>
    {course.target&&<small>Qualifica · {roomDef(course.target).name}</small>}
    {partner&&<small>{course.mode==="pair"?"Esercizi a coppie":course.second?"Tutor":"Allievo"} · con {partner.name}</small>}
    <p>{courseStatus(game,member)}</p>
    <small>Destinazione · {home?campusRoomName(game,home):"Direzione"}{home?" se c’è posto":""}</small>
    {course.modules<2&&!course.returning&&<button type="button" className="course-back course-cancel" data-testid={"withdraw-"+member.id} onClick={()=>confirm({
       icon:"staff",title:partner?"Interrompere il corso per entrambi?":"Interrompere il corso?",amount:0,
       detail:(partner?member.name+" e "+partner.name+" lasceranno il corso insieme.":member.name+" lascerà il corso prima del termine.")+" La quota versata non viene rimborsata."+(home?" Destinazione di rientro: "+campusRoomName(game,home)+".":""),
       action:partner?"Ritira entrambi":"Ritira senza rimborso",commit:()=>apply(withdrawCourse(game,member.id))
     })}>{partner?"Interrompi per entrambi":"Interrompi corso"}</button>}
  </section>;
}
function JointOffer({game,room,member,apply,mode}:Props&{room:Room;member:Staff;mode:LessonMode}){
  const [picked,setPicked]=useState("");
  const tutor=mode==="tutor";
  const choices=game.staff.filter(p=>compatiblePartner(member,p,mode));
  const other=choices.find(p=>p.id===picked);
  const quote=other&&jointQuote(game,room,member,other,mode);
  const veteranRisk=(member.skill===5&&!member.veteran)||(!tutor&&!!other&&other.skill===5&&!other.veteran);
  return <section className="campus-course" data-testid="joint-offer">
    <ServiceTitle symbol="team" title={tutor?"Tutoraggio":"Esercizi a coppie"} status={tutor?"1 lezione + viaggio":"2 lezioni + viaggio"}/>
    <p>{tutor?"Scegli un tutor assegnato a un reparto, almeno di livello 4 e più esperto. Solo l’allievo sale di livello, con stipendio +8%.":"Scegli un altro ruolo. Entrambi guadagnano un livello e l’8% di stipendio."}</p>
    {!choices.length&&<small>Nessun collega compatibile disponibile.</small>}
    {choices.map(p=><button type="button" className="course-candidate" key={p.id} data-testid={"partner-"+p.id} aria-pressed={p.id===picked} onClick={()=>setPicked(p.id)}>
      <PersonnelPortrait game={game} member={p}/><span><strong>{p.name}</strong><small>{ROLE_LABEL[p.role]} · Liv. {p.skill}</small></span><b>{p.id===picked?"Scelto":"Scegli"}</b>
    </button>)}
    {other&&quote&&<>
      <div className="lesson-gain" role="status"><strong>{member.name} · Liv. {member.skill} → {member.skill+1}</strong>
      {!tutor&&<strong>{other.name} · Liv. {other.skill} → {other.skill+1}</strong>}</div>
      {veteranRisk&&<p className="course-warning" data-testid="veteran-last-chance">Attenzione: se sale ora al livello 6 in aula, non potrà più ottenere il titolo di veterano sul campo.</p>}
      {quote.absent.map((a,i)=><p key={i} className={a.empty?"course-warning":""}>{a.name} · {a.count} in aula{a.empty?" · reparto scoperto":""}</p>)}
      <button type="button" data-testid="enrol-joint" className="course-enrol" disabled={!!quote.reason} onClick={()=>apply(startJointCourse(game,room.id,member.id,other.id,mode))}>{quote.reason??("Conferma per due · "+price(quote.cost))}</button>
    </>}
  </section>;
}
export function CourseOffer({game,apply,member,room}:Props&{member:Staff;room:Room}){
  const q=courseQuote(game,room,member);
  if(q.reason&&(!q.shortfall||classroomService(game,room).student))return <p className="text-sm">{q.reason}</p>;
  const mode=(["tutor","pair"] as const).find(m=>room.slots.some(s=>s.item?.defId===lessonDesk(m)));
  const cover=q.home?homeCoverageNote(game,q.home,member.id,member.role):null;
  return <>
    {mode&&<JointOffer key={member.id+mode} game={game} room={room} member={member} apply={apply} mode={mode}/>}
    <section className="campus-course" data-testid="course-offer">
    <ServiceTitle symbol="school" title="Corso interno" status={q.rate===2?"1 lezione + viaggio":"2 lezioni + viaggio"}/>
    <p className="lesson-gain">Abilità {member.skill} → {member.skill+1} · +{q.xp} XP</p>
    <small>Nuovo stipendio {euro(q.salary)}/sett. · Risparmi {price(trainCost(game,member.skill)-q.cost)} rispetto alla formazione immediata.</small>
    {member.skill===5&&!member.veteran&&<p className="course-warning" data-testid="veteran-last-chance">Attenzione: se sale ora al livello 6 in aula, non potrà più ottenere il titolo di veterano sul campo.</p>}
    {cover&&<p className={cover.uncovered?"course-warning":""} data-testid="course-cover">{cover.text}</p>}
    <button type="button" data-testid={"enrol-"+member.id} disabled={!!q.reason} className="course-enrol" onClick={()=>apply(startCourse(game,room.id,member.id))}>{q.shortfall?"Mancano "+price(q.cost-game.cash):q.reason??("Iscrivi · "+price(q.cost))}</button>
  </section></>;
}
export function Classroom({game,room,apply}:Props&{room:Room}){
  const [picked,setPicked]=useState("");
  const {student,occupants,block,rate}=classroomService(game,room);
  const desk=room.slots.some(s=>s.item?.defId==="banco-qualifiche");
  const candidates=game.staff.filter(s=>!s.course&&!s.recovery&&!s.booking&&!s.shift&&(s.skill<6||desk&&qualificationsFor(s).some(t=>t!==s.qualification)));
  const selected=candidates.find(s=>s.id===picked);
  if(student)return <div className="grid gap-2">{occupants.map(s=><CourseProgress key={s.id} game={game} member={s} apply={apply}/>)}</div>;
  const decor=roomDecorState(game,room).decor;
  const tutors=game.staff.filter(p=>candidates.some(s=>compatiblePartner(s,p,"tutor")));
  const roles=[...new Set(candidates.map(s=>ROLE_LABEL[s.role]))];
  const two=room.slots.some(s=>["postazione-tutor","banco-coppie"].includes(s.item?.defId??""));
  return <section className="campus-course" data-testid="classroom">
    <ServiceTitle symbol="school" title={selected?"Piano di studio":"Scegli l’allievo"} status={two?"2 posti":"1 posto"}/>
    {decor.includes("albo-competenze")&&<SpecialistList game={game}/>}
    {decor.includes("portabadge-tutor")&&<small>Tutor disponibili · {tutors.map(s=>s.name).join(", ")||"nessuno"}</small>}
    {decor.includes("portadispense")&&<small>Ruoli abbinabili · {roles.length>=2?roles.join(", "):"servono due ruoli diversi"}</small>}
    {block?<p className="text-sm">{block}</p>:selected?<><button className="course-candidate" type="button" onClick={()=>setPicked("")}><PersonnelPortrait game={game} member={selected}/><strong>{selected.name}</strong><b>Cambia</b></button>
      {desk&&<QualificationOffer game={game} apply={apply} room={room} member={selected}/>}
      {selected.skill<6&&<CourseOffer game={game} apply={apply} room={room} member={selected}/>}</>:<>
      <small>{desk?"Scegli una persona per la qualifica o il corso individuale.":two?"Abbina un collega o scegli il corso singolo.":rate===2?"Simulatore attivo · una lezione":"Due lezioni · con il simulatore ne basta una"}</small>
      {!candidates.length&&<p>Non ci sono persone da formare.</p>}
      {candidates.map(s=><button type="button" key={s.id} data-testid={"choose-student-"+s.id} className="course-candidate" onClick={()=>setPicked(s.id)}>
        <PersonnelPortrait game={game} member={s}/><span><strong>{s.name}</strong><small>{ROLE_LABEL[s.role]} · {s.roomId?"In servizio":"Disponibile"}</small></span><b>Liv. {s.skill}{desk?s.qualification?" · "+roomDef(s.qualification).name:"":" → "+(s.skill+1)} ›</b>
      </button>)}
    </>}
  </section>;
}
