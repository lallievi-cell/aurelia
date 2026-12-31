import {deskLines,dispatchQueue,materialReadiness,productionQueuePlan,releaseReady,reservedRenewal,type Game,type Job} from "@/tycoon/model";

export function dispatchDesk(game:Game){
 const {queue,starts}=dispatchQueue(game);
 const plan=productionQueuePlan(game),qc=releaseReady(game);
 const active=game.jobs.filter(j=>j.status==="active");
 const types=(["pilota","standard","premium","sterile"] as const).map(tier=>({tier,options:deskLines(game,tier)}));
 const lines=types[0]!.options.map(line=>{
   const compatible=types.flatMap(({tier,options})=>{
       const option=options.find(l=>l.id===line.id);
       return option?.fit?[{tier,option}]:[];
     });
   const running=active.find(j=>j.roomId===line.id);
   const next=queue.find(j=>starts.get(j.id)===line.id);
   // Longer-term workload can include orders that cannot start this turn.
   const planned=queue.filter(j=>(j.prefer??plan.assignments[j.id])===line.id);
   const load=plan.loads.get(line.id);
   return {...(compatible[0]?.option??line),tiers:compatible.map(x=>x.tier),running,next,planned,
     load:qc&&load!==undefined&&Number.isFinite(load)?load:null};
 });
 const cards=queue.map(job=>{
   const assigned=starts.get(job.id);
   const target=assigned??job.prefer??plan.assignments[job.id];
   const options=lines.filter(l=>l.tiers.includes(job.tier)&&(!job.prefer||job.prefer===l.id));
   const line=options.find(l=>l.id===target)??options.find(l=>l.operational)??options[0];
   const ahead=!assigned&&line?.operational?(line.running??line.next):undefined;
   const material=materialReadiness(game,job);
   const priority=reservedRenewal(job)?"Rinnovo riservato":job.prefer?"Solo questa linea":"Automatica";
   const reason=assigned?(!material.ready?material.detail:"Linea libera"):
     !line?"Nessuna linea compatibile":!line.operational?line.why:
     ahead?precedence(ahead,job):"Attende una linea libera";
   return {job,priority,assigned,line,reason,ahead,material};
 });
 return {lines,cards,starts,qc};
}

function precedence(first:Job,waiting:Job){
 if(first.status==="active")return first.client+" è in lavorazione";
 if(reservedRenewal(first)&&!reservedRenewal(waiting))return first.client+" ha un rinnovo riservato";
 if(first.prefer&&!waiting.prefer)return first.client+" ha la priorità di linea";
 return first.client+(first.due===waiting.due?" precede a parità di scadenza":" scade prima");
}

/** Preview only a legal preference. No healing, cloning the campus or advancing the clock. */
export function previewDispatch(game:Game,desk:ReturnType<typeof dispatchDesk>,id:string,roomId:string|null){
 const chosen=desk.cards.find(c=>c.job.id===id);
 if(!chosen||reservedRenewal(chosen.job))return null;
 if(roomId&&!desk.lines.some(l=>l.id===roomId&&l.tiers.includes(chosen.job.tier)))return null;
 const jobs=game.jobs.map(j=>j.id===id?{...j,prefer:roomId}:j);
 const {starts}=dispatchQueue({...game,jobs});
 const effects=desk.cards.flatMap(({job})=>{
   const from=desk.starts.get(job.id),to=starts.get(job.id);
   return from===to?[]:[{job,from,to}];
 });
 return {assigned:starts.get(id),effects};
}
