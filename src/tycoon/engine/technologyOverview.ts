import {TECH,hasTech,hasMastery,techGate,techOpens,type Game,type TechId} from "@/tycoon/model";
export function technologyGraph(){
 const byId=new Map(TECH.map(t=>[t.id,t]));
 const depths=new Map<TechId,number>(),visiting=new Set<TechId>();
 const depth=(id:TechId):number=>{
  if(depths.has(id))return depths.get(id)!;
  const tech=byId.get(id);
  if(!tech)throw new Error("Missing technology "+id);
  if(visiting.has(id))throw new Error("Cyclic technology dependency "+id);
  visiting.add(id);
  const value=tech.need.length?1+Math.max(...tech.need.map(depth)):0;
  visiting.delete(id);depths.set(id,value);return value;
 };
 const nodes=TECH.map(t=>({id:t.id,branch:t.branch,era:t.era,depth:depth(t.id),need:[...t.need],unlocks:TECH.filter(n=>n.need.includes(t.id)).map(n=>n.id)}));
 const edges=nodes.flatMap(n=>n.need.map(from=>({from,to:n.id,crossBranch:byId.get(from)!.branch!==n.branch})));
 return {nodes,edges};
}
export function technologyOverview(g:Game){
 const graph=technologyGraph();
 const rows=TECH.map(t=>{
  const owned=hasTech(g,t.id),mastered=hasMastery(g,t.id),gate=owned?null:techGate(g,t.id);
  const state=mastered?"mastered":owned?"owned":gate?"blocked":"ready";
  return {tech:t,state,gate,missing:t.need.filter(id=>!hasTech(g,id)),opens:techOpens(t.id)};
 });
 const branches=(["casa","impianto","qualita","molecole"] as const).map(branch=>{
  const list=rows.filter(r=>r.tech.branch===branch);
  return {branch,total:list.length,owned:list.filter(r=>r.state==="owned"||r.state==="mastered").length,mastered:list.filter(r=>r.state==="mastered").length,ready:list.filter(r=>r.state==="ready").length};
 });
 return {graph,rows,branches,owned:rows.filter(r=>r.state==="owned"||r.state==="mastered").length,mastered:rows.filter(r=>r.state==="mastered").length,ready:rows.filter(r=>r.state==="ready").length,blocked:rows.filter(r=>r.state==="blocked").length};
}
