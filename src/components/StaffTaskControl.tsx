import {setAutoAssignment,supportsAutoAssignment,type Game,type Staff,type StaffTask} from "@/tycoon/model";

/** Small gameplay-owned control. Keep visual theme/outer layout in the Team view. */
export function StaffTaskControl({game,member,task,apply}:{game:Game;member:Staff;task:StaffTask|undefined;apply:(g:Game|string)=>void}){
  if(!supportsAutoAssignment(member.role))return null;
  const auto=!!member.autoAssign;
  return <div className="mt-2 rounded-xl border border-line bg-paper p-2 text-sm" data-testid={`staff-task-${member.role}`}>
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="font-medium">{auto?"Assegnazione automatica":"Assegnazione manuale"}</p>
        <p className="text-xs text-mist">{task?.label??"In attesa di assegnazione"}</p>
      </div>
      <button type="button" aria-pressed={auto} data-testid={`auto-staff-${member.role}`} className={`min-h-11 shrink-0 rounded-xl px-3 text-sm font-medium border border-line ${auto?"bg-teal text-card":"bg-card"}`} onClick={()=>apply(setAutoAssignment(game,member.id,!auto))}>{auto?"Disattiva":"Automatico"}</button>
    </div>
    {auto&&<p className="mt-1 text-xs text-mist">Cerca postazioni compatibili libere. Puoi sempre scegliere una stanza manualmente.</p>}
  </div>;
}
