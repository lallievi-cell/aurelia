import { gearOn, gearOperational, productionStatus, qcRoomCapacity, roomOnline, researchPlan, type Game, type Room } from "@/tycoon/model";
import { roomIssue } from "@/tycoon/engine/guidance";
export type Activity = {kind:"idle"|"making"|"checking"|"waiting"|"blocked";label:string;machineIds:string[];crewWorking:boolean};
const productionRooms = ["pilot","plant","sterile"];
export function roomActivity(g:Game,room:Room):Activity|null{
  const idle:Activity={kind:"idle",label:"Pronta",machineIds:[],crewWorking:false};
  if(!productionRooms.includes(room.type)&&room.type!=="qc"&&room.type!=="discovery")return null;
  const issue=roomIssue(g,room);
  if(room.type==="discovery"){
    const lab=researchPlan(g).labs.find(l=>l.roomId===room.id);
    if(!lab)return {...idle,kind:"blocked",label:issue.title};
    return {kind:"making",label:lab.projectId?"Ricerca progetto":"Nuove conoscenze",machineIds:room.slots.filter((s,i)=>s.item&&["banco","lcms","sintetizzatore"].includes(s.item.defId)&&gearOperational(g,room.id,i)).map(s=>s.item!.defId),crewWorking:true};
  }
  if(room.type==="qc"){
    const ready=qcRoomCapacity(g,room)>0;
    if(!ready)return {kind:"blocked",label:issue.title==="Stanza operativa"?"Controllo non pronto":issue.title,machineIds:[],crewWorking:false};
    const report=g.productionReport;
    const worked=report?.week===g.week&&(report.qcByRoom?.[room.id]??0)>1e-9;
    if(worked)return {kind:"checking",label:"Controlli in corso",machineIds:room.slots.filter((s,i)=>s.item&&["bilancia","hplc"].includes(s.item.defId)&&gearOn(g,room.id,i)).map(s=>s.item!.defId),crewWorking:true};
    const waiting=g.jobs.some(j=>j.status==="active"&&j.step==="rilascio");
    return waiting?{...idle,kind:"waiting",label:"Lotti in attesa"}:idle;
  }
  const job=g.jobs.find(j=>j.status==="active"&&j.roomId===room.id);
  if(!job)return issue.tone==="warning"?{...idle,kind:"blocked",label:issue.title}:idle;
  const state=productionStatus(g,job);
  if(job.step==="rilascio")return {...idle,kind:"waiting",label:state.blocked?state.label:"Al controllo"};
  if(state.blocked||!roomOnline(g,room)||room.halt>0)return {...idle,kind:"blocked",label:state.label};
  const reactor=room.type==="pilot"?"reattore":room.type==="plant"?"reattore-gmp":"bioreattore";
  const filter=room.type==="pilot"?"filtro-pilota":room.type==="plant"?"filtro":"isolatore";
  const equipped=room.slots.some((s,i)=>s.item?.defId===filter&&gearOn(g,room.id,i));
  return {kind:"making",label:"Produzione",machineIds:[job.step==="filtro"&&equipped?filter:reactor],crewWorking:true};
}
export type Cell={c:number;r:number};
const key=({c,r}:Cell)=>c+","+r;
function neighbors({c,r}:Cell):Cell[]{return [{c:c+1,r},{c:c-1,r},{c,r:r+1},{c,r:r-1}];}
function adjacentCorridors(g:Game,room:Room):Cell[]{
  const cells:Cell[]=[];
  for(let c=room.c;c<room.c+room.w;c++)cells.push({c,r:room.r-1},{c,r:room.r+room.h});
  for(let r=room.r;r<room.r+room.h;r++)cells.push({c:room.c-1,r},{c:room.c+room.w,r});
  return cells.filter(({c,r})=>g.tiles[r]?.[c]?.corridor&&!g.tiles[r]?.[c]?.roomId);
}
/** Visual handoff only. Never travel through walls or change production timing. */
export function corridorRoute(g:Game,from:Room,to:Room):Cell[]{
  const starts=adjacentCorridors(g,from),ends=new Set(adjacentCorridors(g,to).map(key));
  const queue=starts.map(c=>[c]);const seen=new Set(starts.map(key));
  for(let i=0;i<queue.length;i++){
    const path=queue[i]!,last=path[path.length-1]!;
    if(ends.has(key(last)))return path;
    for(const n of neighbors(last)){
      const tile=g.tiles[n.r]?.[n.c];
      if(!tile?.corridor||tile.roomId||seen.has(key(n)))continue;
      seen.add(key(n));queue.push([...path,n]);
    }
  }
  return [];
}
