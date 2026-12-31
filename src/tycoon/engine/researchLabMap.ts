import {studyDemand,setStudyPreference,labPace,gearOn,researchPlan,setResearchPriority,staffIn,type Game} from "@/tycoon/model";
import {availableScientist,researchLabOverview} from "@/tycoon/engine/researchLabOverview";
/** Discovery-only allocation map. Later research stages use shared capacity in the engine, not reserved labs. */
export function researchLabMap(game:Game){
 const plan=researchPlan(game),overview=researchLabOverview(game,plan);
 const rooms=overview.labs.map(lab=>{
  const room=game.rooms.find(r=>r.id===lab.id)!;
  const allocation=plan.labs.find(l=>l.roomId===lab.id);
  const crew=staffIn(game,room.id,"scientist").map(s=>({id:s.id,name:s.name,skill:s.skill,active:s.id===allocation?.scientistId}));
  const gear=room.slots.flatMap((s,index)=>s.item?[{id:s.item.defId,index,level:s.item.level,powered:gearOn(game,room.id,index)}]:[]);
  return {...lab,level:room.level,crewMembers:crew,gear};
 });
 const priority=game.researchPriority??"projects",alternative=priority==="projects"?"knowledge":"projects";
 const preview=researchLabOverview(setResearchPriority(game,alternative));
 const codes=(labs:typeof overview.labs)=>labs.flatMap(l=>l.project?[l.project.code]:[]);
 const affected=codes(priority==="projects"?overview.labs:preview.labs);
 const demand=studyDemand(game);
 const preferred=game.pipeline.find(p=>p.id===game.preferredStudyId);
 // Simulate the command, so even a board using this turn cannot displace a project.
 const displacedBy=(id:string|null)=>{
  if(!overview.projects||!id&&!preferred)return [];
  const change=setStudyPreference(game,id);
  if(typeof change==="string")return [];
  const after=researchPlan(change);
  return demand.filter(p=>plan.projects[p.id]&&!after.projects[p.id]).map(p=>p.code);
 };
 const scienceSacrificed=Math.max(0,Math.round((priority==="projects"?preview.science-overview.science:overview.science-preview.science)*100)/100);
 const studies=demand.map(program=>{
  const pace=labPace(game,program,plan);
  const index=rooms.findIndex(r=>r.project?.id===program.id);
  const queueKind=index>=0?"active":!rooms.length||!overview.operational?"blocked_lab":priority==="knowledge"?"paused_by_priority":!overview.projects?"ideation_turn":"auto_queue";
  const reason=index>=0?null:!rooms.length?"Costruisci il primo laboratorio.":!overview.operational?
    "Nessun laboratorio operativo. Controlla le stanze qui sotto.":priority==="knowledge"?
    "Seleziona Progetti per riprendere.":!overview.projects?"Turno dedicato alla Lavagna idee.":
    "Posti occupati da "+affected.join(", ")+".";
  return {program,index,reason,pace,queueKind,displaced:index>=0?[]:displacedBy(program.id)};
 });
 return {...overview,rooms,priority,alternative,affected,studies,preferred,scienceSacrificed,
  resetDisplaces:preferred?displacedBy(null):[],
  preview:{projects:preview.projects,knowledge:preview.knowledge,science:preview.science,queued:preview.queued.length},
  freeCrew:game.staff.filter(availableScientist).map(s=>({id:s.id,name:s.name,skill:s.skill}))};
}
