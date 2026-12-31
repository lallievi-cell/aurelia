import {roomDef,campusRoomName,roomOnline,staffIn,slotsFor,gearOn,staffAssignBlock,type Game,type Role} from "@/tycoon/model";
export function staffVacancies(g:Game,role:Role|"tutti"="tutti"){
 const rows=g.rooms.flatMap(room=>{
  const def=roomDef(room.type);
  if(!def.role||(role!=="tutti"&&def.role!==role))return [];
  const used=staffIn(g,room.id).length,capacity=slotsFor(room),vacant=Math.max(0,capacity-used);
  if(!vacant)return [];
  const online=roomOnline(g,room),equipment=room.slots.some((s,i)=>s.item&&gearOn(g,room.id,i));
  const sameRoleUnassigned=g.staff.filter(s=>!s.roomId&&s.role===def.role).slice().sort((a,b)=>a.name.localeCompare(b.name,"it")||a.id.localeCompare(b.id));
  const available=sameRoleUnassigned.filter(s=>!staffAssignBlock(g,s));
  const blockedAvailable=sameRoleUnassigned.flatMap(staff=>{
   const block=staffAssignBlock(g,staff);
   return block?[{staff,block}]:[];
  });
  const reserved=room.type==="pilot"?Math.min(vacant,g.staff.filter(s=>s.booking===room.id&&s.roomId!==room.id).length):0;
  const assignableVacant=Math.max(0,vacant-reserved);
  const status:"disconnected"|"paused"|"unequipped"|"empty"|"vacant"=!online?"disconnected":room.halt>0?"paused":!equipment?"unequipped":used===0?"empty":"vacant";
  return [{id:room.id,name:campusRoomName(g,room),role:def.role,used,capacity,vacant,assignableVacant,reserved,status,available,blockedAvailable}];
 });
 const rank={empty:0,vacant:1,unequipped:2,paused:3,disconnected:4};
 return rows.sort((a,b)=>rank[a.status as keyof typeof rank]-rank[b.status as keyof typeof rank]||a.name.localeCompare(b.name,"it")||a.id.localeCompare(b.id));
}
