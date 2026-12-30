import {serviceBlock,type Game} from "@/tycoon/model";
import type {StaffPresentation} from "@/tycoon/engine/staffPresentation";

export type CafeOrder={roomId:string;hostId:string;guestId:string;quick:boolean;espresso:number;counter:number};

/** Presentation only. The game has already accounted for the single quick
 * break. A visitor on free time may chat at an otherwise idle counter, but
 * never displaces a booking or earns another recovery reward. */
export function cafeOrders(game:Game,rows:StaffPresentation[]){
  const orders:CafeOrder[]=[];
  for(const room of game.rooms){
    if(room.type!=="cafe"||room.fault||serviceBlock(game,room))continue;
    const host=rows.find(p=>p.roomId===room.id&&p.role==="operator"&&game.staffMotion?.[p.staffId]?.state==="arrived");
    if(!host)continue;
    const quick=rows.find(p=>p.loungeVisit?.quick&&p.loungeVisit.roomId===room.id);
    // A booking takes precedence even if its owner cannot replay the walk
    // (for example after loading a save halfway through a week).
    if(!quick&&room.coffeeWeek===game.week)continue;
    const visitors=rows.filter(p=>p.roomId===null&&p.pose==="idle"&&
      game.tiles[p.cell.r]?.[p.cell.c]?.roomId===room.id&&game.staffMotion?.[p.staffId]?.state==="idle"&&
      game.staff.some(s=>s.id===p.staffId&&!s.leave&&!s.shift&&!s.booking&&!s.course&&!s.recovery));
    const guest=quick??(visitors.length?visitors[game.week%visitors.length]:undefined);
    if(!guest)continue;
    const espresso=room.slots.findIndex(s=>s.item?.defId==="espresso");
    const counter=room.slots.findIndex(s=>s.item?.defId==="banco-rapido");
    if(espresso<0||counter<0)continue;
    orders.push({roomId:room.id,hostId:host.staffId,guestId:guest.staffId,quick:!!quick,espresso,counter});
  }
  return orders;
}
