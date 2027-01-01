import type { Room } from "../model";
import { MathUtils, Vector3, type Group, type Object3D } from "three";
import { createStaffRig } from "./staffRig.ts";
import { poseParcelGrip, poseWorkContact } from "./staffWorkContact.ts";

/** Only a completed receipt has a courier. This is a visual replay of an
 * existing event and must never credit a delivery or occupy a staff slot. */
export function receiptVisitor(room:Room,week:number,desk:Object3D){
  const receipt=room.receipt;
  if(room.type!=="warehouse"||!receipt||receipt.issue||receipt.week!==week||room.fault||
    room.halt>0||desk.userData.unavailable)return null;
  const id="courier/"+room.id;
  const rig=createStaffRig("operator",id,"campus","",false,"",false);
  // Keep the original baked mesh owned by the desk for batching/disposal.
  // Its local transform tracks the courier until the rollers take the load.
  const box=desk.getObjectByName("receiving-parcel");
  const reader=desk.getObjectByName("receiving-reader");
  const point=new Vector3(),center=new Vector3(),right=new Vector3();
  const home=new Vector3(-.35,.807,.132);
  const smooth=MathUtils.smoothstep,settledTime=1.31;
  function scan(t:number){
    if(!reader||!box)return;
    reader.userData.receiptScan=true;
    const pass=smooth(t,settledTime,2.38)*(1-smooth(t,2.38,3.54));
    reader.position.z=-.131+.49*pass;
  }
  return {id,rig,settledTime,name:undefined,kind:"delivery" as const,key:id+"/"+week,
    carry(group:Group,phase:string,time:number,reduced:boolean){
      if(!box)return;
      const t=reduced||phase==="leave"||phase==="done"?Infinity:phase==="service"?time:0;
      if(phase!=="service"||!time)scan(0);
      box.visible=group.visible||t>=.79;
      if(t>=settledTime){
        box.position.copy(home);box.rotation.y=0;
        return;
      }
      // Step in front of the lane, lower the box, then sidestep back to
      // the keypad. The highest point stays below the reader's crossbar.
      const place=smooth(t,.16,.63),release=smooth(t,.79,settledTime);
      const shift=place*(1-release);
      if(shift){
        right.set(1,0,0).transformDirection(desk.matrixWorld);
        group.position.addScaledVector(right,-.39*desk.scale.x*shift);
      }
      center.set(0,.859-.052*smooth(t,.51,.79),.504).multiplyScalar(desk.scale.x);
      desk.worldToLocal(group.localToWorld(point.copy(center)));
      const yaw=Math.atan2(desk.matrixWorld.elements[8]!,desk.matrixWorld.elements[10]!);
      box.rotation.y=group.rotation.y-yaw-Math.PI;
      box.position.copy(point);
      if(place){
        box.position.x=MathUtils.lerp(point.x,home.x,place);
        box.position.z=MathUtils.lerp(point.z,home.z,smooth(t,.79,1.16));
      }
      group.worldToLocal(desk.localToWorld(center.copy(box.position)));
      poseParcelGrip(rig,desk,center,1-release,.046*Math.sin(2*Math.PI*(place+release)));
    },
    serve(group:Group,stand:Vector3,time:number,reduced:boolean,weight:number){
      // Resolve the reader before the courier looks at its light, even on a
      // zero-delta rebuild where there is no previous equipment frame.
      scan(reduced?0:time);
      poseWorkContact(rig,group,stand,desk,"accettazione",time,reduced,weight);
    }};
}
