import type { Room } from "../model";
import type { Group, Object3D, Vector3 } from "three";
import { createStaffRig } from "./staffRig.ts";
import { poseWorkContact } from "./staffWorkContact.ts";

/** Only a completed receipt has a courier. This is a visual replay of an
 * existing event and must never credit a delivery or occupy a staff slot. */
export function receiptVisitor(room:Room,week:number,desk:Object3D){
  const receipt=room.receipt;
  if(room.type!=="warehouse"||!receipt||receipt.issue||receipt.week!==week||room.fault||
    room.halt>0||desk.userData.unavailable)return null;
  const id="courier/"+room.id;
  const rig=createStaffRig("operator",id,"campus","",false,"",false);
  return {id,rig,name:undefined,kind:"delivery" as const,key:id+"/"+week,
    serve(group:Group,stand:Vector3,time:number,reduced:boolean,weight:number){
      poseWorkContact(rig,group,stand,desk,"accettazione",time,reduced,weight);
    }};
}
