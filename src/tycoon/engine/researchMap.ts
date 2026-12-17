import {labPace,type Game,type Stage} from "@/tycoon/model";
import {researchOverview,PIPELINE_GROUPS} from "@/tycoon/engine/researchOverview";
export function researchMap(game:Game,overview=researchOverview(game)){
 const active=overview.rows.filter(r=>r.status!=="archived");
 const stages=PIPELINE_GROUPS.flatMap(group=>group.stages.map(stage=>({stage:stage as Stage,group:group.id,label:group.label})));
 const rows=active.map(row=>{
  const p=row.program,pace=labPace(game,p,overview.plan);
  const progress=p.stage==="review"||p.stage==="approved"?null:p.waiting?100:pace.need>0?Math.max(0,Math.min(100,p.progress/pace.need*100)):null;
  return {...row,index:stages.findIndex(s=>s.stage===p.stage),progress};
 });
 return {stages,rows,archived:overview.rows.filter(r=>r.status==="archived"),counts:overview.counts};
}
