import {labPace,researchPlan,roomDef,type Game,type Stage} from "@/tycoon/model";
import {projectAdvanceGate} from "@/tycoon/engine/researchDossier";
export type ResearchStatus="decision"|"blocked"|"queued"|"working"|"review"|"approved"|"archived";
export function researchOverview(game:Game){
 const plan=researchPlan(game);
 const rows=game.pipeline.map(program=>{
  const pace=labPace(game,program,plan);
  const gate=projectAdvanceGate(game,program);
  const allocation=plan.projects[program.id];
  const room=allocation?game.rooms.find(r=>r.id===allocation.roomId):undefined;
  const scientist=allocation?game.staff.find(s=>s.id===plan.labs.find(l=>l.projectId===program.id)?.scientistId):undefined;
  let status:ResearchStatus;
  let reason:string;
  if(["failed","launched","licensed"].includes(program.stage)){status="archived";reason=pace.text;}
  else if(program.stage==="approved"){status="approved";reason="Pronto per il lancio commerciale.";}
  else if(program.stage==="review"){status="review";reason=pace.text;}
  else if(program.waiting){status=gate?"blocked":"decision";reason=gate??"Scegli il prossimo passaggio.";}
  else if(pace.speed>0){status="working";reason=pace.text;}
  else if((program.stage==="discovery"||program.stage==="lead")&&plan.labs.length){status="queued";reason=pace.text;}
  else{status="blocked";reason=pace.text;}
  return {program,status,reason,roomId:room?.id??null,roomName:room?roomDef(room.type).name:null,scientistName:scientist?.name??null};
 });
 const order:Record<ResearchStatus,number>={decision:0,approved:1,blocked:2,queued:3,working:4,review:5,archived:6};
 rows.sort((a,b)=>order[a.status]-order[b.status]||a.program.code.localeCompare(b.program.code,"it"));
 return {rows,plan,counts:{decision:rows.filter(r=>r.status==="decision"||r.status==="approved").length,blocked:rows.filter(r=>r.status==="blocked").length,queued:rows.filter(r=>r.status==="queued").length,working:rows.filter(r=>r.status==="working").length,review:rows.filter(r=>r.status==="review").length}};
}

/** Ordered game stages, grouped by the real development lifecycle.
 * Failed/licensed have no known exit stage: keep them in the archive. */
export const PIPELINE_GROUPS=[
 {id:"discovery",label:"Scoperta",stages:["discovery","lead"]},
 {id:"preclinical",label:"Validazione",stages:["preclinical","patent"]},
 {id:"clinical",label:"Clinica",stages:["phase1","phase2","phase3"]},
 {id:"regulatory",label:"Autorizzazione",stages:["dossier","review"]},
 {id:"market",label:"Mercato",stages:["approved","launched"]}
] as const satisfies readonly {id:string;label:string;stages:readonly Stage[]}[];
export function pipelineBoard(game:Pick<Game,"pipeline">){
 return PIPELINE_GROUPS.map(group=>({...group,stages:group.stages.map(stage=>({stage,programs:game.pipeline.filter(p=>p.stage===stage).map(p=>({id:p.id,code:p.code}))}))}));
}
