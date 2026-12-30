import {Group,Vector3,type Object3D} from "three";
import type {Room} from "../model";
import {createStaffRig} from "./staffRig.ts";
import {poseWorkContact,workContactApproach} from "./staffWorkContact.ts";
import {isStaffStanceClear,type BoundsXZ} from "./staffStance.ts";
import {interiorWalkGraph} from "../engine/interiorCirculation.ts";

/** A successful scheduled receipt has an external courier, never a new
 * employee. Only use the desk if its controls can be reached from the door. */
export function receiptVisitor(room:Room,week:number,desk:Object3D,entrance:Vector3,bounds:BoundsXZ,obstacles:BoundsXZ[]){
  const receipt=room.receipt;
  if(room.type!=="warehouse"||!receipt||receipt.issue||receipt.week!==week||room.fault||
    room.halt>0||desk.userData.unavailable)return null;
  const front=workContactApproach("accettazione",desk)!;
  const options=[front,front.clone().addScaledVector(desk.getWorldDirection(new Vector3()),.068)];
  const graph=interiorWalkGraph(bounds,obstacles.map((b,i)=>({id:String(i),bounds:b})),entrance,options);
  const position=options.find(p=>isStaffStanceClear(p,bounds,obstacles)&&graph?.route(p));
  if(!position)return null;
  const group=new Group(),id="courier/"+room.id;
  const rig=createStaffRig("operator",id,"campus","",false,"",false);
  rig.root.userData.visitor=true;
  rig.marker.visible=false;
  group.name="aurelia-receipt-courier";
  group.add(rig.root);
  const pose=(t:number,reduced:boolean)=>poseWorkContact(rig,group,position,desk,"accettazione",t,reduced);
  pose(0,true);
  return {id,group,rig,pose,role:rig.role};
}
