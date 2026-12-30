import { gearDef } from "@/tycoon/model";

// The two larger pilot reactors change name when upgraded.
export function gearDisplayName(id:string,level:number){
 if(id==="reattore"&&level===2)return "Reattore 50 L";
 if(id==="reattore"&&level===3)return "Reattore 200 L";
 return gearDef(id).name;
}
