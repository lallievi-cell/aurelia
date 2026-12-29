import { TECHNOLOGY_AREAS, technologyArea } from "@/tycoon/engine/technologyAreas";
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

/** Atlas and catalogue share a classification independent of legacy save branches. */
export function technologyAtlasLayout(graph=technologyGraph(),compact=false){
 // Two full columns including their link must fit a 320 px portrait screen.
 const nodeWidth=compact?128:210,nodeHeight=compact?132:90,gapX=compact?32:58,gapY=18,pad=compact?16:26,header=38;
 const depthCount=Math.max(0,...graph.nodes.map(n=>n.depth))+1;
 const width=pad*2+depthCount*nodeWidth+(depthCount-1)*gapX;

 let y=pad;
 const lanes=TECHNOLOGY_AREAS.map(area=>{
  const columns=Array.from({length:depthCount},(_,depth)=>graph.nodes.filter(n=>technologyArea[n.id]===area&&n.depth===depth));
  const rows=Math.max(1,...columns.map(c=>c.length));
  const height=header+rows*nodeHeight+(rows-1)*gapY+pad;
  const lane={area,x:pad/2,y,width:width-pad,height,nodes:columns.flatMap((column,depth)=>column.map((node,row)=>({...node,area,x:pad+depth*(nodeWidth+gapX),y:y+header+(rows-column.length)*(nodeHeight+gapY)/2+row*(nodeHeight+gapY),width:nodeWidth,height:nodeHeight})))};
  y+=height+12;return lane;
 });
 const nodes=lanes.flatMap(l=>l.nodes),byId=new Map(nodes.map(n=>[n.id,n]));
 const edges=graph.edges.map(edge=>{
  const from=byId.get(edge.from)!,to=byId.get(edge.to)!;
  const x1=from.x+from.width,y1=from.y+from.height/2,x2=to.x,y2=to.y+to.height/2,bend=(x2-x1)*.5;
  // Long links cross intervening columns in the empty strip below the source lane.
  const rail=lanes.find(l=>l.area===from.area)!;
  const path=to.depth>from.depth+1
   ? `M ${x1} ${y1} H ${x1+gapX/2} V ${rail.y+rail.height-10} H ${x2-gapX/2} V ${y2} H ${x2}`
   : `M ${x1} ${y1} C ${x1+bend} ${y1}, ${x2-bend} ${y2}, ${x2} ${y2}`;
  return {...edge,crossBranch:from.area!==to.area,path};
 });
 return {nodes,edges,lanes,width,height:y+pad-12};
}
export function atlasZoomAround(anchor:{x:number;y:number},point:{x:number;y:number},zoom:number){
 return {left:Math.max(0,anchor.x*zoom-point.x),top:Math.max(0,anchor.y*zoom-point.y)};
}
