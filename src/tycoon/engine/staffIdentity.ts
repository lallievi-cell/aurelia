import { seedFromString } from "@/tycoon/engine/foundation";
import type { Staff, Role, Trait } from "@/tycoon/model";

const SKIN=[0xf1c7a6,0xe5b18d,0xc58a60,0xa46d46,0x805136,0x593b2b] as const;
const HAIR=[0x302721,0x4c3226,0x74503a,0xb0834d,0x9a9994,0x202530] as const;
const BADGE=[0x276d70,0xb48745,0x405e83,0x85546a,0x567957,0x805737] as const;
export type HairStyle="crop"|"side"|"rounded"|"bun";
const STYLES:readonly HairStyle[]=["crop","side","rounded","bun"];
export type StaffIdentity={skin:number;hair:number;badge:number;style:HairStyle;glasses:boolean;key:string};
/** Identity depends only on stable employee ID, not name, job, skill, assignment,
 * week, save RNG, or camera. No extra save fields or random sequence mutations. */
export function staffIdentity(id:string):StaffIdentity{
  const pick=<T>(values:readonly T[],salt:string):T=>values[seedFromString(id+":"+salt)%values.length]!;
  const skin=pick(SKIN,"skin"),hair=pick(HAIR,"hair"),badge=pick(BADGE,"badge"),style=pick(STYLES,"style"),glasses=seedFromString(id+":glasses")%4===0;
  return {skin,hair,badge,style,glasses,key:[skin,hair,badge,style,Number(glasses)].join(":")};
}
export function staffWorkGesture(role:Role,trait:Trait){
  // Presentation cadence only: never changes route speed or work capacity.
  const careful=trait==="preciso",quick=trait==="svelto",calm=trait==="calmo";
  return {cadence:quick?1.22:calm?.82:careful?.9:1,amplitude:careful?.72:calm?.78:1,offset:role==="qa"||role==="scientist"?-.3:-.2};
}
export function staffIdentityLabel(staff:Pick<Staff,"name"|"id">):string{
  return staff.name;
}
