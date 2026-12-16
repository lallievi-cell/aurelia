import type { Role,RoomType } from "../model";
export type StaffAttire="campus"|"lab"|"gmp";
const controlled=new Set<RoomType>(["plant","sterile"]);
const labs=new Set<RoomType>(["pilot","qc","discovery","stability","preclinical","phase1","phase23","gown"]);
export function defaultStaffAttire(role:Role):StaffAttire{
 return role==="operator"?"gmp":role==="scientist"||role==="qa"||role==="clinical"?"lab":"campus";
}
/** Visual wardrobe only; physical room rather than the assigned destination.
 * This is not a validated gowning flow or a change to the simulation. */
export function staffAttire(room:RoomType|null|undefined):StaffAttire{
 return room&&controlled.has(room)?"gmp":room&&labs.has(room)?"lab":"campus";
}
