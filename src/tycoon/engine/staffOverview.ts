import {ROLE_LABEL,TRAIT_LABEL,campusRoomName,staffAssignBlock,type Game,type Role} from "@/tycoon/model";
import {staffPresentation} from "@/tycoon/engine/staffPresentation";
import {energyOf,NEEDS} from "@/tycoon/engine/staffNeeds";
export type RosterFilter="all"|"unassigned"|"attention";
const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("it-IT").trim();
export function staffOverview(g:Game,role:Role|"tutti"="tutti",filter:RosterFilter="all",query=""){
 const snapshots=new Map(staffPresentation(g).map(p=>[p.staffId,p]));
 const roomNames=new Map(g.rooms.map(r=>[r.id,campusRoomName(g,r)]));
 const hasAttention=(s:Game["staff"][number])=>snapshots.get(s.id)?.pose==="blocked"||energyOf(s)<=NEEDS.breakStart;
 const onBench=g.staff.filter(s=>!s.roomId);
 const unassigned=onBench.filter(s=>!staffAssignBlock(g,s));
 const attention=g.staff.filter(hasAttention);
 const terms=normalize(query).split(/\s+/).filter(Boolean);
 const visible=g.staff.filter(s=>(role==="tutti"||s.role===role)&&
   (filter==="all"||(filter==="unassigned"?!s.roomId&&!staffAssignBlock(g,s):hasAttention(s)))&&
   terms.every(t=>normalize([s.name,ROLE_LABEL[s.role],TRAIT_LABEL[s.trait],roomNames.get(s.roomId??"")??""].join(" ")).includes(t)));
 return {snapshots,visible,assigned:g.staff.length-onBench.length,unassigned:unassigned.length,benchCost:onBench.reduce((n,s)=>n+s.salary,0),attention:attention.length,travelling:g.staff.filter(s=>snapshots.get(s.id)?.pose==="walking").length,blocked:g.staff.filter(s=>snapshots.get(s.id)?.pose==="blocked").length};
}
