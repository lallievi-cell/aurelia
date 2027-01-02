import type { Game,Role,RoomType } from "../model";
import type { Cell } from "../engine/navigation";
export type StaffAttire="campus"|"lab"|"gmp";
const controlled=new Set<RoomType>(["plant","sterile"]);
const labs=new Set<RoomType>(["pilot","qc","verification","discovery","stability","preclinical","phase1","phase23","gown"]);
export function defaultStaffAttire(role:Role):StaffAttire{
 return role==="operator"?"gmp":role==="scientist"||role==="qa"||role==="clinical"?"lab":"campus";
}
/** Visual wardrobe only; physical room rather than the assigned destination.
 * This is not a validated gowning flow or a change to the simulation. */
export function staffAttire(room:RoomType|null|undefined):StaffAttire{
 return room&&controlled.has(room)?"gmp":room&&labs.has(room)?"lab":"campus";
}

/** Physical wardrobe plus the one walk from the changing room to a controlled
 * assignment. A tick can already be cleared while playback is still in HQ. */
export function staffAttireAt(
 game:Pick<Game,"tiles"|"rooms"|"staffMotion">, id:string,
 cell:Cell|undefined=game.staffMotion?.[id]?.cell, pending:readonly Cell[]=[]
):StaffAttire{
 const tile=cell&&game.tiles[cell.r]?.[cell.c];
 const motion=game.staffMotion?.[id],access=motion?.access;
 if(tile?.roomId){
  const room=game.rooms.find(r=>r.id===tile.roomId);
  if(room?.type==="gown"&&access?.stationId===room.id&&access.phase==="cleared")return "gmp";
  return staffAttire(room?.type);
 }
 if(!tile?.corridor||!motion||access?.phase!=="cleared")return "campus";
 // A break can use the same path back to work, with clearance still valid.
 // Only carry the suit forward if the last room passed was the changing room.
 for(let i=motion.traversed.length-1-pending.length;i>=0;i--){
  const p=motion.traversed[i]!;
  const previous=game.tiles[p.r]?.[p.c]?.roomId;
  if(previous)return previous===access.stationId?"gmp":"campus";
 }
 // The same square outside the door is crossed twice. Look ahead to distinguish
 // approaching the lockers from leaving them, even with multiple ticks queued.
 for(const p of pending){
  const next=game.tiles[p.r]?.[p.c]?.roomId;
  if(next)return next===access.roomId?"gmp":"campus";
 }
 // A long walk can end the week in the hall. Saves have no animation backlog.
 return "gmp";
}
