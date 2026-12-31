import { campusRoomName, type Game, type Staff } from "@/tycoon/model";
import { STEPS_PER_WEEK } from "@/tycoon/engine/staffMotion";
import type { Cell } from "@/tycoon/engine/navigation";

export type StaffTrace={id:string;kind:"trip"|"break"|"course";cells:Cell[]};
const percent=(n:number)=>Math.round(n*100)+"%";

/** Read only the movement plan and this week's actual report. A selection
 * never reserves a seat, recomputes routes or changes the week's budget. */
export function staffJourney(g:Game,s:Staff){
  const m=g.staffMotion?.[s.id];
  if(!m)return null;
  const report=g.productionReport?.week===g.week?g.productionReport:undefined;
  const homeId=s.course?.home??s.recovery?.home;
  const home=homeId?g.rooms.find(r=>r.id===homeId):undefined;
  const arrivedCover=!!home&&g.staff.some(other=>other.id!==s.id&&other.roomId===home.id&&other.role===s.role&&
    !other.course&&!other.recovery&&g.staffMotion?.[other.id]?.state==="arrived");
  const travellingCover=!!home&&!arrivedCover&&g.staff.some(other=>other.id!==s.id&&other.roomId===home.id&&other.role===s.role&&
    !other.course&&!other.recovery&&g.staffMotion?.[other.id]?.state==="walking");
  const uncovered=!!home&&!arrivedCover;
  const cover=home?campusRoomName(g,home)+(arrivedCover?" · sostituto già al lavoro":travellingCover?" · sostituto in viaggio":" · turno scoperto"):"";
  const blocked=m.state==="blocked";
  const upcoming=!blocked&&m.remaining.length>0;
  const cells=blocked?[]:upcoming?[m.cell,...m.remaining]:m.traversed;
  const steps=Math.max(0,cells.length-1);
  const roomAt=(p?:Cell)=>p&&g.rooms.find(r=>r.id===g.tiles[p.r]?.[p.c]?.roomId);
  const visit=report?.staffLoungeVisits?.[s.id];
  const stop=!upcoming&&visit?roomAt(cells[visit.arrivalStep]):undefined;
  const pause=stop&&stop.id===visit?.roomId&&(stop.type==="lounge"||stop.type==="canteen"||stop.type==="cafe"||stop.type==="arcade")?stop:null;
  const from=roomAt(cells[0]),to=roomAt(cells.at(-1));
  const returning=s.course?.returning||s.recovery?.returning||(!s.course&&from?.type==="classroom")||(!s.recovery&&from?.type==="wellness");
  const kind=pause||s.recovery?"break":s.course||returning?"course":"trip";
  const valid=steps>0&&cells.every((p,i)=>{
    const t=g.tiles[p.r]?.[p.c];
    return !!(t?.roomId||t?.corridor)&&(!i||Math.abs(cells[i-1].c-p.c)+Math.abs(cells[i-1].r-p.r)===1);
  });
  const trace:StaffTrace|null=valid?{id:s.id,kind,cells}:null;
  const work=report?.staffWorkTime?.[s.id]??0,rest=report?.staffRestTime?.[s.id]??0;
  const destination=to?campusRoomName(g,to):"Corridoio";
  const title=blocked?"Percorso interrotto":pause?"Pausa · "+campusRoomName(g,pause)+" e ritorno":
    returning?"Rientro · "+destination:s.recovery?"Recupero · "+destination:upcoming?"Verso "+destination:trace?"Arrivo · "+destination:"Ultimo turno";
  const times:string[]=[];
  if(trace){
    times.push(steps+(steps===1?" passo":" passi")+(upcoming?" da fare":steps===1?" percorso":" percorsi"));
    times.push("Viaggio "+percent(steps/STEPS_PER_WEEK)+(upcoming?" di una settimana":""));
  }
  if(!upcoming&&!blocked){
    if(work>0)times.push((s.course?"Lezione ":"Attività ")+percent(work));
    if(rest>0)times.push("Pausa "+percent(rest));
  }
  const access=blocked?"Verifica corridoi, porte e accessi.":m.access?.phase==="queue"?"In coda allo spogliatoio. Attesa esclusa.":
    m.access?.phase==="approach"?"Passaggio dallo spogliatoio. Attesa esclusa.":"";
  if(!trace&&!access&&!cover&&!times.length)return null;
  return {trace,title,times,access,cover,uncovered,upcoming};
}
