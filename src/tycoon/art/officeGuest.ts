import { MathUtils,Vector3,type Group,type Object3D } from "three";
import type { Role } from "../model";
import { createStaffRig,poseSeatedStaff } from "./staffRig.ts";

/** Only the anchor follows the scale of the authored chair. The guest
 * has the same world-space height in the corridor and at the table. */
export function createOfficeGuest(desk:Object3D,kind:"interview"|"meeting",role:Role,person:string,name:string,key:string){
 const id=kind+"/"+person;
 const rig=createStaffRig(role,person,"campus",name,false,"",false);
 rig.head.name="visitor-head";
 rig.root.userData.visitorIdentity=person;
 const meeting=kind==="meeting";
 const chair=desk.localToWorld(new Vector3(0,.14,.462));
 const front=desk.getWorldDirection(new Vector3()),offset=new Vector3();
 function serve(group:Group,stand:Vector3,time:number,reduced:boolean,weight:number){
  // Pass the outer corner of the backrest before settling back against it.
  const forward=MathUtils.smoothstep(weight,.31,.50)*(1-MathUtils.smoothstep(weight,.66,.99));
  const mount=offset.subVectors(stand,chair).dot(front);
  const settle=MathUtils.smoothstep(weight,0,.4);
  const rim=MathUtils.smoothstep(weight,0,.112)*(1-MathUtils.smoothstep(weight,.31,.41));
  const z=mount*(1-settle)+desk.scale.z*(.052*rim-.030*forward);
  const across=MathUtils.smoothstep(weight,.18,1);
  group.position.lerpVectors(stand,chair,across).addScaledVector(front,z-mount*(1-across));
  group.position.y=MathUtils.lerp(stand.y,chair.y,MathUtils.smoothstep(weight,0,.38));
  poseSeatedStaff(rig,"lesson",(.417-.14)*desk.scale.y,weight,time,reduced);
  // The working clip would draw a clipboard just before the Sit blend.
  if(weight<=.25)rig.root.userData.pose="idle";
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
