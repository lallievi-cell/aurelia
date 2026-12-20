import {useState} from "react";
import {classroomService,courseQuote,courseStatus,euro,roomDef,ROLE_LABEL,startCourse,trainCost,withdrawCourse,type Game,type Room,type Staff} from "@/tycoon/model";
import "./classroom.css";

const price=(amount:number)=>amount.toLocaleString("it-IT")+" €";
type Props={game:Game;apply:(value:Game|string)=>void};
export function CourseProgress({game,member,apply}:Props&{member:Staff}){
  const course=member.course;
  if(!course)return null;
  const home=game.rooms.find(r=>r.id===course.home);
  return <section className="campus-course" data-testid="course-progress">
    <div className="course-heading"><strong>{member.name}</strong><span>{course.modules}/2 moduli</span></div>
    <div className="course-steps" aria-hidden="true">{[1,2].map(n=><i key={n} data-done={course.modules>=n}/>)}</div>
    <p>{courseStatus(game,member)}</p>
    <small>Destinazione · {home?roomDef(home.type).name:"Direzione"}{home?" se c’è posto":""}</small>
    {course.modules<2&&!course.returning&&<details><summary>Interrompi corso</summary>
      <button type="button" className="course-back" onClick={()=>apply(withdrawCourse(game,member.id))}>Ritira senza rimborso</button>
    </details>}
  </section>;
}
export function CourseOffer({game,apply,member,room}:Props&{member:Staff;room:Room}){
  const q=courseQuote(game,room,member);
  if(q.reason&&!q.shortfall)return <p className="text-sm">{q.reason}</p>;
  return <section className="campus-course" data-testid="course-offer">
    <div className="course-heading"><strong>Corso interno</strong><span>{q.rate===2?"1 lezione":"2 lezioni"} + viaggio</span></div>
    <p>Abilità {member.skill} → {member.skill+1} · +{q.xp} XP</p>
    <small>Nuovo stipendio {euro(q.salary)}/sett. · Risparmi {price(trainCost(game,member.skill)-q.cost)} rispetto alla formazione immediata.</small>
    {q.home&&<p className={q.uncovered?"course-warning":""} data-testid="course-cover">{roomDef(q.home.type).name}{q.uncovered?" resterà senza personale fino al rientro o alla sostituzione.":" avrà una persona in meno durante il corso."}</p>}
    <button type="button" data-testid={"enrol-"+member.id} disabled={!!q.reason} className="course-enrol" onClick={()=>apply(startCourse(game,room.id,member.id))}>{q.reason??("Iscrivi · "+price(q.cost))}</button>
  </section>;
}
export function Classroom({game,room,apply}:Props&{room:Room}){
  const [picked,setPicked]=useState("");
  const {student,block,rate}=classroomService(game,room);
  const candidates=game.staff.filter(s=>!s.course&&s.skill<6);
  const selected=candidates.find(s=>s.id===picked);
  if(student)return <CourseProgress game={game} member={student} apply={apply}/>;
  return <section className="aurelia-inspector-section grid gap-2" data-testid="classroom">
    <div className="course-heading"><strong>Aula di formazione</strong><span>1 posto</span></div>
    {block?<p className="text-sm">{block}</p>:selected?<><button className="course-back" type="button" onClick={()=>setPicked("")}>‹ {selected.name} · Cambia persona</button>
      <CourseOffer game={game} apply={apply} room={room} member={selected}/></>:<>
      <small>{rate===2?"Simulatore attivo · una lezione":"Due lezioni · con il simulatore ne basta una"}</small>
      {!candidates.length&&<p>Non ci sono persone da formare.</p>}
      {candidates.map(s=><button type="button" key={s.id} data-testid={"choose-student-"+s.id} className="course-candidate" onClick={()=>setPicked(s.id)}>
        <span><strong>{s.name}</strong><small>{ROLE_LABEL[s.role]} · {s.roomId?"In servizio":"Disponibile"}</small></span><b>Liv. {s.skill} → {s.skill+1} ›</b>
      </button>)}
    </>}
  </section>;
}
