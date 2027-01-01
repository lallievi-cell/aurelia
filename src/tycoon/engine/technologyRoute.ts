import {TECH,hasTech,techGate,type Game,type TechId} from "@/tycoon/model";
import {technologyGraph} from "@/tycoon/engine/technologyOverview";
const TECH_BY_ID=new Map(TECH.map(t=>[t.id,t]));
const DEPTH_BY_ID=new Map(technologyGraph().nodes.map(n=>[n.id,n.depth]));
/** Research-only dependency closure, excluding already acquired technologies. */
export function technologyRoute(g:Game,target:TechId){
 const closure=new Set<TechId>();
 const visit=(id:TechId)=>{if(closure.has(id)||hasTech(g,id))return;const t=TECH_BY_ID.get(id)!;for(const need of t.need)visit(need);closure.add(id);};
 visit(target);
 const steps=[...closure].map(id=>{
  const tech=TECH_BY_ID.get(id)!;
  const paid=g.adoption?.queue.some(p=>p.id===id);
  const cash=paid?0:tech.cash, science=paid?0:tech.sci;
  const missing=tech.need.filter(n=>!hasTech(g,n));
  // Do not fabricate a future campus to evaluate milestone requirements.
  // With real prerequisites satisfied, remove only resource shortfalls from the read-only gate check.
  const milestone=missing.length?null:techGate({...g,cash:Math.max(g.cash,tech.cash),science:Math.max(g.science,tech.sci)},id);
  return {id,name:tech.name,branch:tech.branch,depth:DEPTH_BY_ID.get(id)!,cash,science,missing,gate:techGate(g,id),milestone,milestoneDeferred:missing.length>0,cashMissing:Math.max(0,cash-g.cash),scienceMissing:Math.max(0,science-g.science)};
 });
 const cash=steps.reduce((n,s)=>n+s.cash,0),science=steps.reduce((n,s)=>n+s.science,0);
 return {target,steps,cash,science,cashMissing:Math.max(0,cash-Math.max(0,g.cash)),scienceMissing:Math.max(0,science-g.science),ready:steps.filter(s=>!s.gate).length};
}

/** One actionable prerequisite, even when a sibling branch still needs a milestone.
 * The order in the dossier stays topological and the totals include the target. */
export function routeFocus(route:ReturnType<typeof technologyRoute>){
 const frontier=route.steps.filter(step=>!step.missing.length);
 return frontier.find(step=>!step.gate)??frontier.find(step=>!step.milestone)??frontier[0]??null;
}
