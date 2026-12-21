import {useState} from "react";
import {compatiblePartner,jointQuote,lessonDesk,lessonPartner,roomDecorState,startJointCourse,type LessonMode,classroomService,courseQuote,courseStatus,euro,roomDef,ROLE_LABEL,startCourse,trainCost,withdrawCourse,type Game,type Room,type Staff} from "@/tycoon/model";
import "./classroom.css";

const price=(amount:number)=>amount.toLocaleString("it-IT")+" €";
type Props={game:Game;apply:(value:Game|string)=>void};
export function CourseProgress({game,member,apply}:Props&{member:Staff}){
  const course=member.course;
  if(!course)return null;
  const partner=lessonPartner(game,member);
  const home=game.rooms.find(r=>r.id===course.home);
  return <section className="campus-course" data-testid="course-progress">
    <div className="course-heading"><strong>{member.name}</strong><span>{course.modules}/2 moduli</span></div>
    <div className="course-steps" aria-hidden="true">{[1,2].map(n=><i key={n} data-done={course.modules>=n}/>)}</div>
    {partner&&<small>{course.mode==="pair"?"Esercizi a coppie":course.second?"Tutor":"Allievo"} · con {partner.name}</small>}
    <p>{courseStatus(game,member)}</p>
    <small>Destinazione · {home?roomDef(home.type).name:"Direzione"}{home?" se c’è posto":""}</small>
    {course.modules<2&&!course.returning&&<details><summary>{partner?"Interrompi per entrambi":"Interrompi corso"}</summary>
      <button type="button" className="course-back" onClick={()=>apply(withdrawCourse(game,member.id))}>{partner?"Ritira entrambi senza rimborso":"Ritira senza rimborso"}</button>
    </details>}
  </section>;
}
function JointOffer({game,room,member,apply,mode}:Props&{room:Room;member:Staff;mode:LessonMode}){
  const [picked,setPicked]=useState("");
  const tutor=mode==="tutor";
  const choices=game.staff.filter(p=>compatiblePartner(member,p,mode));
  const other=choices.find(p=>p.id===picked);
  const quote=other&&jointQuote(game,room,member,other,mode);
  return <section className="campus-course" data-testid="joint-offer">
    <div className="course-heading"><strong>{tutor?"Tutoraggio":"Esercizi a coppie"}</strong><span>{tutor?"1 lezione":"2 lezioni"} + viaggio</span></div>
    <p>{tutor?"Scegli un tutor assegnato a un reparto, almeno di livello 4 e più esperto. Solo l’allievo sale di livello, con stipendio +8%.":"Scegli un altro ruolo. Entrambi guadagnano un livello e l’8% di stipendio."}</p>
    {!choices.length&&<small>Nessun collega compatibile disponibile.</small>}
    {choices.map(p=><button type="button" className="course-candidate" key={p.id} data-testid={"partner-"+p.id} aria-pressed={p.id===picked} onClick={()=>setPicked(p.id)}>
      <span><strong>{p.name}</strong><small>{ROLE_LABEL[p.role]} · Liv. {p.skill}</small></span><b>{p.id===picked?"Scelto":"Scegli"}</b>
    </button>)}
    {other&&quote&&<>
      <strong>{member.name} · Liv. {member.skill} → {member.skill+1}</strong>
      {!tutor&&<strong>{other.name} · Liv. {other.skill} → {other.skill+1}</strong>}
      {quote.absent.map((a,i)=><p key={i} className={a.empty?"course-warning":""}>{a.name} · {a.count} in aula{a.empty?" · reparto scoperto":""}</p>)}
      <button type="button" data-testid="enrol-joint" className="course-enrol" disabled={!!quote.reason} onClick={()=>apply(startJointCourse(game,room.id,member.id,other.id,mode))}>{quote.reason??("Conferma per due · "+price(quote.cost))}</button>
    </>}
  </section>;
}
export function CourseOffer({game,apply,member,room}:Props&{member:Staff;room:Room}){
  const q=courseQuote(game,room,member);
  if(q.reason&&(!q.shortfall||classroomService(game,room).student))return <p className="text-sm">{q.reason}</p>;
  const mode=(["tutor","pair"] as const).find(m=>room.slots.some(s=>s.item?.defId===lessonDesk(m)));
  return <>
    {mode&&<JointOffer key={member.id+mode} game={game} room={room} member={member} apply={apply} mode={mode}/>}
    <section className="campus-course" data-testid="course-offer">
    <div className="course-heading"><strong>Corso interno</strong><span>{q.rate===2?"1 lezione":"2 lezioni"} + viaggio</span></div>
    <p>Abilità {member.skill} → {member.skill+1} · +{q.xp} XP</p>
    <small>Nuovo stipendio {euro(q.salary)}/sett. · Risparmi {price(trainCost(game,member.skill)-q.cost)} rispetto alla formazione immediata.</small>
    {q.home&&<p className={q.uncovered?"course-warning":""} data-testid="course-cover">{roomDef(q.home.type).name}{q.uncovered?" resterà senza personale fino al rientro o alla sostituzione.":" avrà una persona in meno durante il corso."}</p>}
    <button type="button" data-testid={"enrol-"+member.id} disabled={!!q.reason} className="course-enrol" onClick={()=>apply(startCourse(game,room.id,member.id))}>{q.reason??("Iscrivi · "+price(q.cost))}</button>
  </section></>;
}
export function Classroom({game,room,apply}:Props&{room:Room}){
  const [picked,setPicked]=useState("");
  const {student,occupants,block,rate}=classroomService(game,room);
  const candidates=game.staff.filter(s=>!s.course&&s.skill<6);
  const selected=candidates.find(s=>s.id===picked);
  if(student)return <div className="grid gap-2">{occupants.map(s=><CourseProgress key={s.id} game={game} member={s} apply={apply}/>)}</div>;
  const decor=roomDecorState(game,room).decor;
  const tutors=game.staff.filter(p=>candidates.some(s=>compatiblePartner(s,p,"tutor")));
  const roles=[...new Set(candidates.map(s=>ROLE_LABEL[s.role]))];
  const two=room.slots.some(s=>["postazione-tutor","banco-coppie"].includes(s.item?.defId??""));
  return <section className="aurelia-inspector-section grid gap-2" data-testid="classroom">
    <div className="course-heading"><strong>Aula di formazione</strong><span>{two?"2 posti":"1 posto"}</span></div>
    {decor.includes("portabadge-tutor")&&<small>Tutor disponibili · {tutors.map(s=>s.name).join(", ")||"nessuno"}</small>}
    {decor.includes("portadispense")&&<small>Ruoli abbinabili · {roles.length>=2?roles.join(", "):"servono due ruoli diversi"}</small>}
    {block?<p className="text-sm">{block}</p>:selected?<><button className="course-back" type="button" onClick={()=>setPicked("")}>‹ {selected.name} · Cambia persona</button>
      <CourseOffer game={game} apply={apply} room={room} member={selected}/></>:<>
      <small>{two?"Scegli un allievo, poi il collega o il corso singolo.":rate===2?"Simulatore attivo · una lezione":"Due lezioni · con il simulatore ne basta una"}</small>
      {!candidates.length&&<p>Non ci sono persone da formare.</p>}
      {candidates.map(s=><button type="button" key={s.id} data-testid={"choose-student-"+s.id} className="course-candidate" onClick={()=>setPicked(s.id)}>
        <span><strong>{s.name}</strong><small>{ROLE_LABEL[s.role]} · {s.roomId?"In servizio":"Disponibile"}</small></span><b>Liv. {s.skill} → {s.skill+1} ›</b>
      </button>)}
    </>}
  </section>;
}
