import {selectorStatus,lineSwitchSource,contractForecast,latePenaltyFor,renewalQuote,deskLines,orderedQueue,previewLineTurn,materialReadiness,productionQueuePlan,releaseReady,reservedRenewal,type Game,type Job} from "@/tycoon/model";

export function dispatchDesk(game:Game,turn=previewLineTurn(game)){
 const queue=orderedQueue(game);
 const {starts}=turn;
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
   const planned=queue.filter(j=>(lineSwitchSource(game,j.id)?.roomId??j.prefer??plan.assignments[j.id])===line.id);
   if(running?.handoff)planned.sort((a,b)=>Number(b.id===running.handoff!.jobId)-Number(a.id===running.handoff!.jobId));
   const load=plan.loads.get(line.id);
   return {...(compatible[0]?.option??line),tiers:compatible.map(x=>x.tier),running,next,planned,
     load:(qc||releaseReady(game,running??next))&&load!==undefined&&Number.isFinite(load)?load:null};
 });
 const selected=game.rooms.filter(r=>r.linePolicy).map(r=>selectorStatus(game,r.id)?.choice);
 const cards=queue.map(job=>{
   const assigned=starts.get(job.id);
   const source=lineSwitchSource(game,job.id);
   const target=source?.roomId??assigned??job.prefer??plan.assignments[job.id];
   const options=lines.filter(l=>l.tiers.includes(job.tier)&&(!job.prefer||job.prefer===l.id));
   const line=options.find(l=>l.id===target)??options.find(l=>l.operational)??options[0];
   const ahead=!assigned&&line?.operational?(line.running??line.next):undefined;
   const material=turn.materials.get(job.id)??materialReadiness(game,job);
   const working=turn.working.has(job.id);
   const pick=selected.find(c=>c?.target.id===job.id);
   const priority=pick?"Selettore di linea":source?"Cambio programmato":reservedRenewal(job)?"Linea riservata al rinnovo":job.prefer?"Solo questa linea":"Scelta automatica";
   const reason=pick?"Dopo il lotto di "+pick.current.client:source?"Dopo il lotto di "+source.client:assigned?(!material.ready?material.detail:working?"Parte questa settimana":"Linea assegnata, lavoro in attesa"):
     !line?job.prefer?"La linea scelta non è adatta. Cambia linea.":"Prepara una linea adatta a questo ordine.":!line.operational?line.why:
     ahead?precedence(ahead,job):"Attende una linea libera";
   return {job,priority,assigned,line,reason,ahead,material,working};
 });
 return {lines,cards,starts,qc,turn};
}

function precedence(first:Job,waiting:Job){
 if(first.status==="active")return "La linea sta lavorando per "+first.client;
 if(reservedRenewal(first)&&!reservedRenewal(waiting))return "Prima il rinnovo di "+first.client;
 if(first.prefer&&!waiting.prefer)return "Hai dato la precedenza a "+first.client;
 return first.due===waiting.due?"Stessa scadenza. Prima "+first.client:"L’ordine di "+first.client+" scade prima";
}

/** Show changes in work and resource availability even when assignments stay put. */
export function previewDispatch(game:Game,desk:ReturnType<typeof dispatchDesk>,id:string,roomId:string|null){
 const chosen=desk.cards.find(c=>c.job.id===id);
 if(!chosen||reservedRenewal(chosen.job)||lineSwitchSource(game,id))return null;
 if(roomId&&!desk.lines.some(l=>l.id===roomId&&l.tiers.includes(chosen.job.tier)))return null;
 const jobs=game.jobs.map(j=>j.id===id?{...j,prefer:roomId}:j);
 const turn=previewLineTurn({...game,jobs});
 const effects=desk.cards.flatMap(({job,working})=>{
   const from=desk.starts.get(job.id),to=turn.starts.get(job.id);
   const before=desk.turn.materials.get(job.id),after=turn.materials.get(job.id);
   const willWork=turn.working.has(job.id);
   if(from===to&&working===willWork&&before?.reason===after?.reason&&before?.cost===after?.cost)return [];
   return [{job,from,to,willWork,material:after}];
 });
 return {assigned:turn.starts.get(id),effects};
}

// A renewal reserves the current line. Its own calendar already accounts for
// the active lot and its priority over other queued orders.
export function renewalPreview(game: Game, jobId: string) {
 const quote = renewalQuote(game, jobId);
 if (typeof quote === "string") return quote;
 const {offer, lineId} = quote;
 const line = deskLines(game, offer.tier).find(row => row.id === lineId);
 const {expectedCost, profit, blockedReason} = contractForecast(game, offer, lineId);
 return { ...quote, lineName: line?.name, expectedCost, profit, blockedReason,
   latePenalty: latePenaltyFor(offer, game) };
}
