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

/** Personal accessories stay in the civilian campus; no jewellery or exposed
 * footwear changes inside controlled or laboratory clothing. */
export function staffWardrobeDetails(attire:StaffAttire,index:number){
 if(attire!=="campus")return {shoe:"work-shoe",accessory:"none"} as const;
 return {shoe:(["loafer","trainer","trainer","formal"] as const)[index%4]??"loafer",accessory:(["watch","none","watch","none"] as const)[index%4]??"none"};
}

/** Distinct large-scale costume cuts, using shared normalized primitives.
 * Top edge stays at the shoulder line; no rig anchor is changed. */
export function staffGarmentProfile(outfit:StaffOutfit){
 const profiles={
  shirt:{width:.94,height:.385,depth:.96,shoulder:.94,collar:.95},
  polo:{width:.96,height:.355,depth:.97,shoulder:.93,collar:.76},
  knit:{width:1.075,height:.410,depth:1.04,shoulder:1.04,collar:1},
  jacket:{width:1.085,height:.425,depth:1.04,shoulder:1.10,collar:1.30},
  "lab-coat":{width:1.015,height:.425,depth:1.01,shoulder:1.02,collar:1.22},
  scrubs:{width:1.035,height:.395,depth:1.02,shoulder:.98,collar:1},
  "gmp-suit":{width:1.045,height:.415,depth:1.03,shoulder:1.04,collar:1}
 } as const;
 return profiles[outfit];
}
