import {TECH,hasTech,hasMastery,masteryCost,masteryGate,type Game,type TechId} from "@/tycoon/model";
export function technologyMastery(g:Game,id:TechId){
 const tech=TECH.find(t=>t.id===id)!;
 const owned=hasTech(g,id),mastered=hasMastery(g,id),cost=masteryCost(id);
 const gate=masteryGate(g,id);
 const usageGate=owned&&!mastered?masteryGate({...g,cash:Math.max(g.cash,cost.cash),science:Math.max(g.science,cost.sci)},id):null;
 const state:"mastered"|"locked"|"blocked"|"ready"=mastered?"mastered":!owned?"locked":gate?"blocked":"ready";
 return {id,name:tech.name,branch:tech.branch,benefit:tech.deep,state,gate,usageGate,cost,cashMissing:Math.max(0,cost.cash-g.cash),scienceMissing:Math.max(0,cost.sci-g.science)};
}
export function masteryOverview(g:Game){
 const rows=TECH.map(t=>technologyMastery(g,t.id));
 return {rows,mastered:rows.filter(r=>r.state==="mastered").length,ready:rows.filter(r=>r.state==="ready").length,blocked:rows.filter(r=>r.state==="blocked").length,locked:rows.filter(r=>r.state==="locked").length};
}
