import { freeTimeDestinations } from "@/tycoon/engine/staffFreeTime";
import { campusNavigation, cellKey, type Cell } from "@/tycoon/engine/navigation";
import type { Game, Room } from "@/tycoon/model";

export type StaffMotion = {
  access?:{roomId:string;stationId:string;phase:"approach"|"queue"|"cleared"};
  cell:Cell;
  target:Cell|null;
  state:"idle"|"walking"|"arrived"|"blocked";
  /** Future steps, excluding current cell. */
  remaining:Cell[];
  /** Last tick's path including its starting cell, for visual interpolation. */
  traversed:Cell[];
};
export const STEPS_PER_WEEK=24;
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
/** Update route state. A tick's traversed steps define the remaining service time. */
export function refreshStaffMotion(g:Game,advance=false,station?:{room:Room;capacity:number}):void{
  const nav=campusNavigation(g),hq=g.rooms.find(r=>r.type==="hq");
  if(!hq){g.staffMotion={};return;}
  const existing=g.staffMotion??{};
  const next:Record<string,StaffMotion>={};
  const door=station&&nav.doors.get(station.room.id);
  // One step inside the changing room beyond the threshold, then back out.
  const change=door&&adjacent(door.inside).find(p=>roomAt(g,p)?.id===station?.room.id);
  const arrivals:{id:string;distance:number;waiting:boolean}[]=[];
  const free=freeTimeDestinations(g,nav,hq,advance);
  const plans=g.staff.map(s=>{
    const old=existing[s.id];
    const start=validCell(g,old?.cell)?{...old.cell}:entrance(hq,nav);
    const destination=s.course?.returning?s.course.home:s.recovery?.returning?s.recovery.home:s.roomId;
    const assigned=destination?g.rooms.find(r=>r.id===destination):free.get(s.id)??hq;
    const target=assigned&&nav.rooms.has(assigned.id)?entrance(assigned,nav):null;
    let access:StaffMotion["access"];
    let path:Cell[]|null=null;
    if(assigned?.controlledAccess){
      if(target&&station&&change&&door){
        const previous=old?.access?.roomId===assigned.id&&old.access.stationId===station.room.id?old.access.phase:null;
        if(previous==="cleared"){
          path=route(g,start,target,nav);
          if(path)access={roomId:assigned.id,stationId:station.room.id,phase:"cleared"};
        }else{
          const approach=route(g,start,change,nav),onward=route(g,change,target,nav);
          if(approach&&onward){
            path=[...approach,...onward];
            access={roomId:assigned.id,stationId:station.room.id,phase:previous==="queue"&&same(start,door.outside)?"queue":"approach"};
            if(advance&&approach.length<=STEPS_PER_WEEK)
              arrivals.push({id:s.id,distance:approach.length,waiting:access.phase==="queue"});
          }
        }
      }
    }else if(target)path=route(g,start,target,nav);
    return {s,start,target,path,access};
  });
  arrivals.sort((a,b)=>Number(b.waiting)-Number(a.waiting)||a.distance-b.distance||a.id.localeCompare(b.id));
  const admitted=new Set(arrivals.slice(0,station?.capacity??0).map(a=>a.id));
  for(const {s,start,target,path,access} of plans){
    let budget=advance?STEPS_PER_WEEK:0;
    if(advance&&access&&access.phase!=="cleared"&&path&&door){
      if(admitted.has(s.id))access.phase="cleared";
      else{
        // Never start a change that cannot finish this week. Keep the whole future path.
        const threshold=path.findIndex(p=>same(p,door.inside));
        if(threshold>=0&&threshold<=budget){
          budget=threshold;
          access.phase=threshold+2<=STEPS_PER_WEEK?"queue":"approach";
        }
      }
    }
    const steps=path?path.slice(0,budget):[];
    const cell=steps.at(-1)??start;
    const remaining=path?path.slice(steps.length):[];
    // Commands and loading replan but never replay the previous tick's animation.
    next[s.id]={cell,target,state:path===null?"blocked":remaining.length?"walking":s.roomId?"arrived":"idle",remaining,traversed:advance?[start,...steps]:[start],...(access?{access}:{})};
  }
  g.staffMotion=next;
}

/** Only call after advancing motion at the start of the weekly tick. */
export function staffWorkFraction(g:Game,staffId:string):number{
  const m=g.staffMotion?.[staffId];
  if(!m||m.state!=="arrived")return 0;
  return Math.max(0,Math.min(1,1-Math.max(0,m.traversed.length-1)/STEPS_PER_WEEK));
}

/** A same-week rest trip starts and ends at the assigned room entrance. */
export function staffRestRoundTrip(g:Game,id:string,roomId:string):Cell[]|null{
  const m=g.staffMotion?.[id];if(!m||m.state!=="arrived")return null;
  const nav=campusNavigation(g),room=g.rooms.find(r=>r.id===roomId);
  if(!room||!nav.rooms.has(roomId))return null;
  const to=entrance(room,nav);
  const outbound=route(g,m.cell,to,nav),inbound=route(g,to,m.cell,nav);
  if(!outbound||!inbound||!outbound.length||!inbound.length)return null;
  return [...outbound,...inbound];
}
export function recordStaffRestTrip(g:Game,id:string,path:Cell[]):boolean{
  const m=g.staffMotion?.[id];
  if(!m||!path.length||!same(path.at(-1)!,m.cell)||m.traversed.length-1+path.length>STEPS_PER_WEEK)return false;
  m.traversed.push(...path.map(p=>({...p})));
  return true;
}
