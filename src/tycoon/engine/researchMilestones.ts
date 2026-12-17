import type {Program,Stage} from "@/tycoon/model";
export type ResearchMilestone={id:string;code:string;from:Stage|null;to:Stage;kind:"created"|"completed"|"advanced";modality:Program["modality"]};
const terminal=["failed","launched","licensed","approved"];
/** Compare snapshots, never predict trial success or replay existing state on mount. */
export function researchMilestones(before:readonly Program[],after:readonly Program[]):ResearchMilestone[]{
 const old=new Map(before.map(p=>[p.id,p]));
 return after.flatMap((p):ResearchMilestone[]=>{
  const prev=old.get(p.id);
  if(terminal.includes(p.stage)||prev?.stage==="review")return [];
  const kind=!prev?"created":prev.stage!==p.stage?"advanced":!prev.waiting&&p.waiting?"completed":null;
  return kind?[{id:p.id,code:p.code,from:prev?.stage??null,to:p.stage,kind,modality:p.modality??"chimica"}]:[];
 });
}
