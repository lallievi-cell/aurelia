import { Vector3,type Group,type Object3D } from "three";
import type { Role } from "../model";
import { createStaffRig,poseSeatedStaff } from "./staffRig.ts";

/** Only the anchor follows the scale of the authored chair. The guest
 * has the same world-space height in the corridor and at the table. */
export function createOfficeGuest(desk:Object3D,kind:"interview"|"meeting",role:Role,person:string,name:string,key:string){
 const id=kind+"/"+person;
 const rig=createStaffRig(role,person,"campus",name,false,"",false);
 rig.head.name="visitor-head";
 rig.root.userData.visitorIdentity=person;
 const chair=desk.localToWorld(new Vector3(0,.14,.49));
 const meeting=kind==="meeting";
 function serve(group:Group,stand:Vector3,time:number,reduced:boolean,weight:number){
  group.position.lerpVectors(stand,chair,weight);
  poseSeatedStaff(rig,"lesson",(.417-.14)*desk.scale.y,weight,time,reduced);
  rig.root.userData.seatedActivity=kind;
  const t=time*(meeting?1.54:1.83)+rig.seed*6.28;
  const speak=reduced?0:Math.pow(Math.max(0,Math.sin(t)),3);
  const nod=reduced?0:Math.max(0,-Math.sin(t))*Math.sin(4*t);
  rig.head.rotation.x=.075+.083*nod-.046*speak;
  rig.head.rotation.y=reduced?0:.092*Math.sin(.82*t);
  for(let i=0;i<2;i++){
   const arm=rig.arms[i]!,lift=(meeting?i===1:i===0)?speak:0;
   arm.pivot.rotation.set((-.82-.17*lift)*weight,0,(i===0?1:-1)*.055);
   arm.joint.rotation.x=(-.78-.38*lift)*weight;
  }
 }
 return {id,rig,name,kind,key,serve};
}
