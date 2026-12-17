import {gearOn,researchPlan,setResearchPriority,staffIn,type Game} from "@/tycoon/model";
import {researchLabOverview} from "@/tycoon/engine/researchLabOverview";
/** Discovery-only allocation map. Later research stages use shared capacity in the engine, not reserved labs. */
export function researchLabMap(game:Game){
 const overview=researchLabOverview(game),plan=researchPlan(game);
 const rooms=overview.labs.map(lab=>{
  const room=game.rooms.find(r=>r.id===lab.id)!;
  const allocation=plan.labs.find(l=>l.roomId===lab.id);
  const crew=staffIn(game,room.id,"scientist").map(s=>({id:s.id,name:s.name,skill:s.skill,active:s.id===allocation?.scientistId}));
  const gear=room.slots.flatMap((s,index)=>s.item?[{id:s.item.defId,index,level:s.item.level,powered:gearOn(game,room.id,index)}]:[]);
  return {...lab,level:room.level,crewMembers:crew,gear};
 });
 const priority=game.researchPriority??"projects",alternative=priority==="projects"?"knowledge":"projects";
 const preview=researchLabOverview(setResearchPriority(game,alternative));
 return {...overview,rooms,priority,alternative,preview:{projects:preview.projects,knowledge:preview.knowledge,science:preview.science,queued:preview.queued.length},freeCrew:game.staff.filter(s=>s.role==="scientist"&&!s.roomId).map(s=>({id:s.id,name:s.name,skill:s.skill}))};
}
