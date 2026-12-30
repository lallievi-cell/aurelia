import {doorRoute,type Navigation} from "@/tycoon/engine/navigation";
import {energyOf,moraleOf} from "@/tycoon/engine/staffNeeds";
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
// A personal interest can be outweighed by a good conversation or a long walk.
const interests:Record<keyof typeof venues,{base:number}&Partial<Record<Staff["trait"],number>>>={
  lounge:{base:1,preciso:4},
  arcade:{base:1,curioso:5,chiaro:5,negoziatore:4},
  cafe:{base:2,svelto:5},
  canteen:{base:2,chiaro:4,negoziatore:5},
};
type Venue={room:Room;distance:number;space:number;workers:number;guest?:Staff};
const wantsQuiet=(s:Staff)=>energyOf(s)<50||s.trait==="calmo";
const outgoing=(s:Staff)=>s.trait==="chiaro"||s.trait==="negoziatore";

function preference(person:Staff,{room,distance,workers,guest}:Venue){
  const tired=energyOf(person)<50,quiet=wantsQuiet(person);
  const appeal=interests[room.type as keyof typeof venues];
  let interest=appeal[person.trait]??appeal.base;
  if(quiet&&room.type==="lounge")interest=7;
  if(quiet&&room.type==="arcade")interest=0;
  // Only another free visitor can keep us company. An attendant is busy
  // and someone heading back to HQ this week has already left the group.
  let company=0;
  if(guest){
    if(quiet||wantsQuiet(guest))company=-3;
    else if(moraleOf(person)<65||moraleOf(guest)<65)company=4;
    else if(outgoing(person)||outgoing(guest))company=2;
    else if(person.trait==="curioso")company=1;
  }
  const crowd=(workers+(guest?1:0))*3/(room.w*room.h);
  return interest+company-crowd-distance*(tired ? .36 : .14);
}

/** Free staff alternate short visits with time at HQ. Pick once on a tick,
 * never when loading a save, rotating the map or making a UI selection.
 * The next assignment starts at the real cell, using normal access rules. */
export function freeTimeDestinations(g:Game,nav:Navigation,hq:Room,advance:boolean){
  const choices=new Map<string,Room>();
  const free=g.staff.filter(s=>!s.roomId&&!s.course&&!s.recovery&&!s.shift&&!s.booking&&!(s.leave>0));
  if(!free.length)return choices;
  const rooms:Venue[]=g.rooms.flatMap(room=>{
    if(!Object.hasOwn(venues,room.type)||room.controlledAccess||room.fault||room.halt>0||!nav.rooms.has(room.id))return [];
    const trip=doorRoute(nav,hq.id,room.id);
    if(!trip.length||trip.length+1>12)return [];
    const ids=venues[room.type as keyof typeof venues] as readonly string[];
    if(!room.slots.some(({item},i)=>item&&ids.includes(item.defId)&&gearOn(g,room.id,i)))return [];
    if(room.type==="cafe"&&serviceBlock(g,room))return [];
    const workers=advance?g.staff.filter(s=>s.roomId===room.id&&g.staffMotion?.[s.id]?.state==="arrived").length:0;
    return [{room,distance:trip.length+1,space:room.w*room.h>=6?2:1,workers}];
  }).sort((a,b)=>a.room.id.localeCompare(b.room.id));
  if(!rooms.length)return choices;
  const pending:Staff[]=[];
  function visit(person:Staff,slot:Venue){
    choices.set(person.id,slot.room);
    slot.guest=person;
    slot.space--;
  }
  // Existing visitors get to finish. Stable order avoids picking a different
  // winner just because the roster is displayed in a different order.
  for(const person of free.sort((a,b)=>a.id.localeCompare(b.id))){
    const old=g.staffMotion?.[person.id];
    if(!old||old.state!=="idle")continue;
    const here=g.tiles[old.cell?.r]?.[old.cell?.c]?.roomId;
    const phase=(g.week+number(person.id))%6;
    if(advance&&phase>=3)continue;
    const slot=rooms.find(s=>s.room.id===here&&s.space>0);
    if(slot){visit(person,slot);continue;}
    if(advance&&here===hq.id&&phase<=1)pending.push(person);
  }
  const round=Math.floor(g.week/6);
  const priority=(s:Staff)=>energyOf(s)+moraleOf(s)*.5;
  pending.sort((a,b)=>priority(a)-priority(b)||number(a.id+"-"+round)%97-number(b.id+"-"+round)%97);
  for(const person of pending){
    const scores=rooms.filter(slot=>slot.space>0)
      .map(slot=>({slot,value:preference(person,slot)}))
      .sort((a,b)=>b.value-a.value);
    if(!scores.length)break;
    // Rotate only among close matches. Given the same options each cycle
    // this visits every suitable room before returning to the first, with
    // no history in saves and no dependence on the order of the roster.
    // Well-rested staff can trade one interest point and two extra steps.
    const margin=energyOf(person)<50?0:1.3;
    const matches=scores.filter(s=>s.value>=scores[0]!.value-margin);
    // The remainder modulo six is already used for departure times.
    const offset=Math.floor(number(person.id)/6);
    visit(person,matches[(offset+round)%matches.length]!.slot);
  }
  return choices;
}
