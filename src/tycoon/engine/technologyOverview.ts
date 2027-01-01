import { TECHNOLOGY_AREAS, technologyArea, type TechnologyArea } from "@/tycoon/engine/technologyAreas";
import {TECH,hasTech,hasMastery,techGate,techOpens,type Game,type TechId} from "@/tycoon/model";
type TechEntry = { id: TechId; branch: typeof TECH[number]["branch"]; era: typeof TECH[number]["era"]; need: readonly TechId[] };
let cachedGraph: {
  nodes: { id: TechId; branch: typeof TECH[number]["branch"]; era: typeof TECH[number]["era"]; depth: number; need: TechId[]; unlocks: TechId[] }[];
  edges: { from: TechId; to: TechId; crossBranch: boolean }[];
} | undefined;
function buildGraph(catalog: readonly TechEntry[]) {
 const byId=new Map(catalog.map(t=>[t.id,t]));
 const unlocks=new Map<TechId,TechId[]>();
 for(const t of catalog)for(const need of t.need){
  const list=unlocks.get(need);
  if(list)list.push(t.id);else unlocks.set(need,[t.id]);
 }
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
 const nodes=catalog.map(t=>({id:t.id,branch:t.branch,era:t.era,depth:depth(t.id),need:[...t.need],unlocks:[...(unlocks.get(t.id)??[])]}));
 const edges=nodes.flatMap(n=>n.need.map(from=>({from,to:n.id,crossBranch:byId.get(from)!.branch!==n.branch})));
 return {nodes,edges};
}
export function technologyGraph(catalog:readonly TechEntry[]=TECH){
 if(catalog===TECH)return (cachedGraph??=buildGraph(TECH));
 return buildGraph(catalog);
}
export function technologyOverview(g:Game){
 const graph=technologyGraph();
 const rows=TECH.map(t=>{
  const owned=hasTech(g,t.id),mastered=hasMastery(g,t.id),gate=owned?null:techGate(g,t.id);
  const funded=g.adoption?.queue.some(p=>p.id===t.id);
  const state:"mastered"|"owned"|"planned"|"blocked"|"ready"=mastered?"mastered":owned?"owned":funded?"planned":gate?"blocked":"ready";
  return {tech:t,state,gate,missing:t.need.filter(id=>!hasTech(g,id)),opens:techOpens(t.id)};
 });
 const branches=(["casa","impianto","qualita","molecole"] as const).map(branch=>{
  const list=rows.filter(r=>r.tech.branch===branch);
  return {branch,total:list.length,owned:list.filter(r=>r.state==="owned"||r.state==="mastered").length,mastered:list.filter(r=>r.state==="mastered").length,ready:list.filter(r=>r.state==="ready").length};
 });
 return {graph,rows,branches,owned:rows.filter(r=>r.state==="owned"||r.state==="mastered").length,mastered:rows.filter(r=>r.state==="mastered").length,ready:rows.filter(r=>r.state==="ready").length,blocked:rows.filter(r=>r.state==="blocked").length};
}

/** Stable topological columns. No new edges; all coordinates are presentation only. */
export function technologyLayout(graph=technologyGraph()){
 const width=166,height=70,gapX=42,gapY=16,pad=14;
 const columns=Array.from({length:Math.max(0,...graph.nodes.map(n=>n.depth))+1},(_,i)=>graph.nodes.filter(n=>n.depth===i));
 const maxRows=Math.max(1,...columns.map(c=>c.length));
 const nodes=columns.flatMap((column,depth)=>column.map((node,row)=>({...node,x:pad+depth*(width+gapX),y:pad+(maxRows-column.length)*(height+gapY)/2+row*(height+gapY),width,height})));
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const edges=graph.edges.map(edge=>{
  const from=byId.get(edge.from)!,to=byId.get(edge.to)!;
  const x1=from.x+width,y1=from.y+height/2,x2=to.x,y2=to.y+height/2;
  const bend=(x2-x1)*.5;
  return {...edge,path:`M ${x1} ${y1} C ${x1+bend} ${y1}, ${x2-bend} ${y2}, ${x2} ${y2}`};
 });
 return {nodes,edges,width:pad*2+columns.length*width+Math.max(0,columns.length-1)*gapX,height:pad*2+maxRows*height+(maxRows-1)*gapY};
}

/** Keep the seven areas in catalogue order for navigation, but flow them in
 * two stacks, three on wide screens, four on the widest maps. Column numbers are local to the area. Graph depth,
 * research order and IDs never depend on the layout. */
export function technologyAtlasLayout(
 graph=technologyGraph(),
 compact=false,
 landscape:boolean|"wide"=false,
 areaOf:(id:TechId)=>TechnologyArea=(id)=>technologyArea[id],
){
 const width=compact?136:216, height=compact?132:94;
 const gap=compact?26:44, pitch=width+gap, step=height+18, header=50;
 // Adjacent areas share many prerequisites. Keep the stacks stable even
 // when a technology is acquired or a filter changes.
 const stacks:TechnologyArea[][]=landscape==="wide"?[
  ["Qualità","Produzione"],["Logistica","Infrastrutture","Commerciale"],
  ["Ricerca e sviluppo","Personale"],
 ]:landscape?[
  ["Qualità","Produzione"],["Logistica","Infrastrutture"],
  ["Personale","Commerciale"],["Ricerca e sviluppo"],
 ]:[
  ["Qualità","Produzione","Ricerca e sviluppo"],
  ["Logistica","Infrastrutture","Personale","Commerciale"],
 ];
 type Node=typeof graph.nodes[number];
 const panels=TECHNOLOGY_AREAS.map(area=>{
  const members=graph.nodes.filter(n=>areaOf(n.id)===area);
  const columns:Node[][]=[];
  const ranks=new Map<TechId,number>();
  for(const node of [...members].sort((a,b)=>a.depth-b.depth)){
   // Advance past local parents. Roots entered from another branch can
   // start here too, without reserving all preceding global levels.
   const parents=node.need.filter(id=>ranks.has(id));
   let column=parents.length?1+Math.max(...parents.map(id=>ranks.get(id)!)):0;
   const limit=area==="Ricerca e sviluppo"?4:area==="Personale"?3:2;
   if(!parents.length&&node.depth>1)column=Math.min(node.depth,Math.max(0,columns.length-1));
   while((columns[column]?.length??0)>=limit)column++;
   (columns[column]??=[]).push(node);
   ranks.set(node.id,column);
  }
  const rows=Math.max(1,...columns.map(c=>c.length));
  return {area,columns,rows};
 });
 const panelByArea=new Map(panels.map(p=>[p.area,p]));
 const panelsFor=(areas:TechnologyArea[])=>areas.map(a=>panelByArea.get(a)!);
 let left=0, bottom=0;
 const gutter=gap+8;
 const placed=stacks.flatMap(areas=>{
  const stack=panelsFor(areas);
  const count=Math.max(2,...stack.map(p=>p.columns.length));
  const span=count*pitch;
  const x=left+gutter/2;
  left+=span+gutter;
  let y=gutter/2;
  return stack.map(({area,columns,rows})=>{
   const panelHeight=header+rows*step+6;
   const nodes=columns.flatMap((column,col)=>column.map((node,row)=>({
    ...node,area,col,x:x+gap/2+col*pitch,y:y+header+(row+(rows-column.length)/2)*step,width,height,
   })));
   const lane={area,x,y,width:span,height:panelHeight,nodes};
   y+=panelHeight+14;
   bottom=Math.max(bottom,y-14+gutter/2);
   return lane;
  });
 });
 const laneByArea=new Map(placed.map(l=>[l.area,l]));
 const lanes=TECHNOLOGY_AREAS.map(area=>laneByArea.get(area)!);
 const nodes=lanes.flatMap(l=>l.nodes);
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const edges=graph.edges.map((edge,index)=>{
  const from=byId.get(edge.from)!,to=byId.get(edge.to)!;
  const x1=from.x+width,y1=from.y+height/2,x2=to.x,y2=to.y+height/2;
  const crossBranch=from.area!==to.area;
  const a=laneByArea.get(from.area)!,b=laneByArea.get(to.area)!;
  const pathStart="M "+x1+" "+y1;
  if(!crossBranch&&to.col===from.col+1){
   const mid=(x1+x2)/2;
   return {...edge,crossBranch,path:pathStart+" C "+mid+" "+y1+", "+mid+" "+y2+", "+x2+" "+y2};
  }
  // Longer links only turn in unoccupied gutters. Stagger the buses a
  // little so two routes don't mask each other completely.
  const offset=(index%3-1)*3;
  const exit=x1+gap/2+offset,entry=x2-gap/2+offset;
  const rail=a.y+a.height-8+offset;
  const right=a.x<b.x;
  const near=(right?a.x+a.width+gutter/2:a.x-gutter/2)+offset;
  const far=(right?b.x-gutter/2:b.x+b.width+gutter/2)+offset;
  const bypass=near===far?"":" V "+(bottom-gutter/4+offset)+" H "+far;
  const bridge=a.x===b.x?"":" H "+near+bypass+" V "+(b.y+b.height-8+offset);
  const path=pathStart+" H "+exit+" V "+rail+bridge+" H "+entry+" V "+y2+" H "+x2;
  return {...edge,crossBranch,path};
 });
 return {nodes,edges,lanes,width:left,height:bottom};
}
export function atlasZoomAround(anchor:{x:number;y:number},point:{x:number;y:number},zoom:number){
 return {left:Math.max(0,anchor.x*zoom-point.x),top:Math.max(0,anchor.y*zoom-point.y)};
}
