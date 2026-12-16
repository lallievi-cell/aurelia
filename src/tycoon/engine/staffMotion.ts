import { campusNavigation, cellKey, type Cell } from "@/tycoon/engine/navigation";
import type { Game, Room } from "@/tycoon/model";

export type StaffMotion = {
  cell:Cell;
  target:Cell|null;
  state:"idle"|"walking"|"arrived"|"blocked";
  /** Future steps, excluding current cell. */
  remaining:Cell[];
  /** Last tick's path including its starting cell, for visual interpolation. */
  traversed:Cell[];
};
const STEPS_PER_WEEK=3;
const adjacent=(p:Cell):Cell[]=>[{c:p.c+1,r:p.r},{c:p.c,r:p.r+1},{c:p.c-1,r:p.r},{c:p.c,r:p.r-1}];
const same=(a:Cell,b:Cell)=>a.c===b.c&&a.r===b.r;
const validCell=(g:Game,p:unknown):p is Cell=>{
  if(!p||typeof p!=="object")return false;
  const cell=p as Cell;
  return Number.isInteger(cell.c)&&Number.isInteger(cell.r)&&!!g.tiles[cell.r]?.[cell.c];
};
const roomAt=(g:Game,p:Cell)=>g.rooms.find(r=>r.id===g.tiles[p.r]?.[p.c]?.roomId);
function insidePath(from:Cell,to:Cell):Cell[]{
  const path:Cell[]=[];let p={...from};
  while(p.c!==to.c){p={c:p.c+Math.sign(to.c-p.c),r:p.r};path.push(p);}
  while(p.r!==to.r){p={c:p.c,r:p.r+Math.sign(to.r-p.r)};path.push(p);}
  return path;
}
function route(g:Game,from:Cell,to:Cell,nav:ReturnType<typeof campusNavigation>):Cell[]|null{
  if(same(from,to))return [];
  const startRoom=roomAt(g,from),endRoom=roomAt(g,to);
  if(!endRoom)return null;
  if(startRoom?.id===endRoom.id)return insidePath(from,to);
  const targetDoor=nav.doors.get(endRoom.id);
  if(!targetDoor||!nav.rooms.has(endRoom.id))return null;
  let start=from;const prefix:Cell[]=[];
  if(startRoom){
    const exit=nav.doors.get(startRoom.id);
    if(!exit||!nav.reachable.has(cellKey(exit.outside)))return null;
    prefix.push(...insidePath(from,exit.inside),exit.outside);
    start=exit.outside;
  }else if(!nav.reachable.has(cellKey(start))){
    // Permit a single legal escape from a removed floor tile, never teleport.
    const escape=adjacent(start).find(p=>nav.reachable.has(cellKey(p)));
    if(!escape)return null;
    prefix.push(escape);start=escape;
  }
  const queue=[start],parents=new Map<string,Cell|null>([[cellKey(start),null]]);
  const goal=targetDoor.outside;
  for(let i=0;i<queue.length;i++){
    const p=queue[i]!;
    if(same(p,goal)){
      const tail:Cell[]=[];let cursor:Cell|null=p;
      while(cursor&&!same(cursor,start)){tail.push(cursor);cursor=parents.get(cellKey(cursor))??null;}
      return [...prefix,...tail.reverse(),targetDoor.inside,...insidePath(targetDoor.inside,to)];
    }
    for(const n of adjacent(p)){
      const k=cellKey(n);
      if(!nav.reachable.has(k)||parents.has(k))continue;
      parents.set(k,p);queue.push(n);
    }
  }
  return null;
}
function entrance(room:Room,nav:ReturnType<typeof campusNavigation>):Cell{
  return nav.doors.get(room.id)?.inside??{c:room.c,r:room.r};
}
/** Mutates only the optional movement dictionary. No production capacity or economic effects. */
export function refreshStaffMotion(g:Game,advance=false):void{
  const nav=campusNavigation(g),hq=g.rooms.find(r=>r.type==="hq");
  if(!hq){g.staffMotion={};return;}
  const existing=g.staffMotion??{};
  const next:Record<string,StaffMotion>={};
  for(const s of g.staff){
    const old=existing[s.id];
    const start=validCell(g,old?.cell)?{...old.cell}:entrance(hq,nav);
    const assigned=s.roomId?g.rooms.find(r=>r.id===s.roomId):hq;
    const target=assigned&&nav.rooms.has(assigned.id)?entrance(assigned,nav):null;
    const path=target?route(g,start,target,nav):null;
    const steps=advance&&path?path.slice(0,STEPS_PER_WEEK):[];
    const cell=steps.at(-1)??start;
    const remaining=path?path.slice(steps.length):[];
    // Preserve the last tick's interpolation path on reload only if it still
    // terminates at the saved position and is cardinal and legally adjacent.
    const saved=old?.traversed;
    const keepSaved=!advance&&Array.isArray(saved)&&saved.length>0&&saved.length<=STEPS_PER_WEEK+1&&saved.every((p,i)=>validCell(g,p)&&(!i||Math.abs(p.c-saved[i-1]!.c)+Math.abs(p.r-saved[i-1]!.r)===1))&&same(saved[saved.length-1]!,start);
    next[s.id]={cell,target,state:path===null?"blocked":remaining.length?"walking":s.roomId?"arrived":"idle",remaining,traversed:advance?[start,...steps]:keepSaved?saved.map(p=>({...p})):[start]};
  }
  g.staffMotion=next;
}
