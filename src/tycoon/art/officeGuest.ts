import type { Object3D } from "three";
import type { Role } from "../model";
import { createStaffRig,poseSeatedStaff } from "./staffRig.ts";

/** Seat coordinates in the authored desk space. Keep the guest life-sized,
 * transforming only the anchor and the distance from the plinth to the cushion. */
export function createOfficeGuest(desk:Object3D,kind:"interview"|"meeting",role:Role,id:string,name:string){
 const rig=createStaffRig(role,id,"campus",name,false,"",false);
 rig.marker.visible=false;
 rig.head.name="visitor-head";
 desk.updateMatrix();
 rig.root.position.set(0,.14,.49).applyMatrix4(desk.matrix);
 rig.root.rotation.y=desk.rotation.y+Math.PI;
 poseSeatedStaff(rig,"lesson",(.417-.14)*desk.scale.y,1,0,true);
 rig.root.userData.seatedActivity=kind;
 const meeting=kind==="meeting";
 function pose(time:number,reduced:boolean){
  const t=time*(meeting?1.54:1.83)+rig.seed*6.28;
  const speak=reduced?0:Math.pow(Math.max(0,Math.sin(t)),3);
  const nod=reduced?0:Math.max(0,-Math.sin(t))*Math.sin(4*t);
  rig.head.rotation.x=.075+.083*nod-.046*speak;
  rig.head.rotation.y=reduced?0:.092*Math.sin(.82*t);
  for(let i=0;i<2;i++){
   const arm=rig.arms[i]!,lift=(meeting?i===1:i===0)?speak:0;
   arm.pivot.rotation.set(-.82-.17*lift,0,(i===0?1:-1)*.055);
   arm.joint.rotation.x=-.78-.38*lift;
  }
 }
 pose(0,true);
 return {root:rig.root,pose};
}
