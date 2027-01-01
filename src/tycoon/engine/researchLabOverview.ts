import {researchArrival,studyDemand,gearOn,roomOnline,researchPlan,roomDef,staffIn,type Game} from "@/tycoon/model";
export function researchLabOverview(g:Game,plan=researchPlan(g)){
 const labs=g.rooms.filter(r=>r.type==="discovery").map(room=>{
  const allocation=plan.labs.find(l=>l.roomId===room.id);
  const crew=staffIn(g,room.id,"scientist");
  const bench=room.slots.some(s=>s.item?.defId==="banco");
  const powered=room.slots.some((s,i)=>s.item?.defId==="banco"&&gearOn(g,room.id,i));
  const project=g.pipeline.find(p=>p.id===allocation?.projectId);
  const scientist=crew.find(s=>s.id===allocation?.scientistId);
  const state=allocation?.ideating?"ideation":allocation?(project?"project":"knowledge"):!roomOnline(g,room)?"connection":room.halt>0?"paused":room.fault?"fault":!bench?"bench":!powered?"power":!crew.length?"staff":"unavailable";
  const arrival = (allocation || state==="unavailable") ? researchArrival(g,room) : undefined;
  return {id:room.id,arrival,name:roomDef(room.type).name,state,crew:crew.length,scientist:scientist?.name??null,project:project?{id:project.id,code:project.code}:null,archiveBonus:allocation?.archiveBonus??0,science:allocation?.science??0,work:allocation?.projectWork??0};
 });
 const demand=studyDemand(g);
 const queued=demand.filter(p=>!plan.projects[p.id]).map(p=>({id:p.id,code:p.code}));
 return {labs,operational:plan.labs.length,knowledge:plan.labs.filter(l=>!l.projectId&&!l.ideating).length,projects:Object.keys(plan.projects).length,science:plan.science,queued,freeScientists:g.staff.filter(s=>availableScientist(s)).length};
}

export function availableScientist(s:Game["staff"][number]){
 return s.role==="scientist"&&!s.roomId&&!s.booking&&!s.course&&!s.recovery;
}
