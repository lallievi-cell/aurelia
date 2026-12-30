import {doorRoute,type Navigation} from "@/tycoon/engine/navigation";
import {gearOn,serviceBlock,type Game,type Room,type Staff} from "@/tycoon/model";

// Choosing where to wait never books a service or replaces a real break.
const venues={
  lounge:["angolo-lettura","poltrona","divano"],
  arcade:["tavolo-gioco","cabinato"],
  canteen:["tavolo-mensa"],
  cafe:["espresso"],
};
function number(key:string){
  let h=0;
  for(let i=0;i<key.length;i++)h=(Math.imul(h,31)+key.charCodeAt(i))>>>0;
  return h;
}
function preference(person:Staff,room:Room,round:number){
  const quiet=(person.energy??100)<50||person.trait==="calmo";
  const social=(person.morale??75)<65||person.trait==="negoziatore"||person.trait==="chiaro";
  const interest=room.type==="lounge"?(quiet?6:person.trait==="preciso"?3:1):
    room.type==="arcade"?(quiet?0:social||person.trait==="curioso"?5:1):
    room.type==="cafe"?(person.trait==="svelto"?4:2):social?4:2;
  return interest+(number(person.id+"/"+room.id)+round*13)%31/9;
}

/** Free staff alternate short visits with time at HQ. Pick once on a tick,
 * never when loading a save, rotating the map or making a UI selection.
 * The next assignment starts at the real cell, using normal access rules. */
export function freeTimeDestinations(g:Game,nav:Navigation,hq:Room,advance:boolean){
  const choices=new Map<string,Room>();
  const free=g.staff.filter(s=>!s.roomId&&!s.course&&!s.recovery&&!s.shift&&!s.booking&&!(s.leave>0));
  if(!free.length)return choices;
  const rooms=g.rooms.flatMap(room=>{
    if(!Object.hasOwn(venues,room.type)||room.controlledAccess||room.fault||room.halt>0||!nav.rooms.has(room.id))return [];
    const trip=doorRoute(nav,hq.id,room.id);
    if(!trip.length||trip.length+1>12)return [];
    const ids=venues[room.type as keyof typeof venues] as readonly string[];
    if(!room.slots.some(({item},i)=>item&&ids.includes(item.defId)&&gearOn(g,room.id,i)))return [];
    if(room.type==="cafe"&&serviceBlock(g,room))return [];
    return [{room,distance:trip.length+1,space:room.w*room.h>=6?2:1}];
  }).sort((a,b)=>a.room.id.localeCompare(b.room.id));
  if(!rooms.length)return choices;
  const pending:Staff[]=[];
  // Existing visitors get to finish. Stable order avoids picking a different
  // winner just because the roster is displayed in a different order.
  for(const person of free.sort((a,b)=>a.id.localeCompare(b.id))){
    const old=g.staffMotion?.[person.id];
    if(!old||old.state!=="idle")continue;
    const here=g.tiles[old.cell?.r]?.[old.cell?.c]?.roomId;
    const phase=(g.week+number(person.id))%6;
    if(advance&&phase>=3)continue;
    const slot=rooms.find(s=>s.room.id===here&&s.space>0);
    if(slot){choices.set(person.id,slot.room);slot.space--;continue;}
    if(advance&&here===hq.id&&phase<=1)pending.push(person);
  }
  const round=Math.floor(g.week/6);
  const priority=(s:Staff)=>(s.energy??100)+(s.morale??75)*.5;
  pending.sort((a,b)=>priority(a)-priority(b)||number(a.id+"-"+round)%97-number(b.id+"-"+round)%97);
  for(const person of pending){
    let best:typeof rooms[number]|undefined,score=-Infinity;
    for(const slot of rooms){
      if(!slot.space)continue;
      const value=preference(person,slot.room,round)-slot.distance*.12;
      if(value>score){best=slot;score=value;}
    }
    if(best){choices.set(person.id,best.room);best.space--;}
  }
  return choices;
}
