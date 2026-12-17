import type { Role } from "../model";
import type { StaffAttire } from "./staffAttire";
export const CAMPUS_OUTFITS=["shirt","polo","knit","jacket"] as const;
export type StaffOutfit=typeof CAMPUS_OUTFITS[number]|"lab-coat"|"scrubs"|"gmp-suit";
/** Visual wardrobe only: never changes skills, protection logic, movement or savings. */
export function staffOutfit(role:Role,attire:StaffAttire,index:number):StaffOutfit{
 if(attire==="gmp")return "gmp-suit";
 if(attire==="lab")return role==="operator"||role==="clinical"?"scrubs":"lab-coat";
 return CAMPUS_OUTFITS[index%4]??"shirt";
}
