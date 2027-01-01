import {roomDef,campusRoomName,roomOnline,roomStaffCapacity,gearOn,staffAssignBlock,type Game,type Room,type Role} from "@/tycoon/model";
export function staffVacancies(g:Game,role:Role|"tutti"="tutti"){
 const rows=g.rooms.flatMap(room=>{
  const def=roomDef(room.type);
  if(!def.role||(role!=="tutti"&&def.role!==role))return [];
  const {used,capacity,vacant,reserved,assignableVacant}=roomStaffCapacity(g,room);
  if(!vacant)return [];
  const online=roomOnline(g,room),equipment=room.slots.some((s,i)=>s.item&&gearOn(g,room.id,i));
  const sameRoleUnassigned=g.staff.filter(s=>!s.roomId&&s.role===def.role).slice().sort((a,b)=>a.name.localeCompare(b.name,"it")||a.id.localeCompare(b.id));
  const available=sameRoleUnassigned.filter(s=>!staffAssignBlock(g,s));
  const blockedAvailable=sameRoleUnassigned.flatMap(staff=>{
   const block=staffAssignBlock(g,staff);
   return block?[{staff,block}]:[];
  });
  // Name a replacement only for an unambiguous one-for-one handover.
  const leaving=room.type==="pilot"?g.staff.filter(s=>s.roomId===room.id&&s.shift&&s.shift.home!==room.id&&s.booking!==room.id):[];
  const arriving=leaving.length===1?g.staff.filter(s=>s.booking===room.id&&s.roomId!==room.id):[];
  const handover=arriving.length===1?{incoming:arriving[0]!,outgoing:leaving[0]!}:null;
  const status:"disconnected"|"paused"|"unequipped"|"empty"|"vacant"=!online?"disconnected":room.halt>0?"paused":!equipment?"unequipped":used===0?"empty":"vacant";
  return [{id:room.id,name:campusRoomName(g,room),role:def.role,used,capacity,vacant,assignableVacant,reserved,handover,status,available,blockedAvailable}];
 });
 const rank={empty:0,vacant:1,unequipped:2,paused:3,disconnected:4};
 return rows.sort((a,b)=>rank[a.status as keyof typeof rank]-rank[b.status as keyof typeof rank]||a.name.localeCompare(b.name,"it")||a.id.localeCompare(b.id));
}

/** An empty room can already have a full roster for the coming week. */
export function bookedRoomNotice(g:Game,room:Room){
 if(room.type!=="pilot")return null;
 const {used,assignableVacant,reserved}=roomStaffCapacity(g,room);
 if(used||assignableVacant||!reserved)return null;
 return {title:"Turno prenotato",detail:"Nessun addetto oggi. Turno previsto per la settimana "+(g.week+1)+"."};
}
