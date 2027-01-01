import {Vector3,type Object3D} from "three";
import {diningTravel,pullDiningChair} from "./diningChair.ts";
import {welfareSeat} from "./staffSeat.ts";
import {STAFF_CLEARANCE,type BoundsXZ} from "./staffStance.ts";
import {idleSegmentClear,type IdleRoute} from "./staffIdleRoutes.ts";
import {poseCounterStaff,poseSeatedStaff,type StaffRig} from "./staffRig.ts";

type LeisureGear="divano"|"poltrona"|"angolo-lettura"|"tavolo-mensa"|"tavolo-gioco"|"cabinato"|"banco-rapido";
export type LeisureSpot={kind:LeisureGear;index:number;model:Object3D;approach:Vector3;target:Vector3;yaw:number;height:number};

/** A local animation only. Use the same authored sockets as a scheduled
 * visit, but keep the approach outside the full collision hull. */
export function leisureSpots(kind:string,model:Object3D,box:BoundsXZ):LeisureSpot[]{
  if(kind!=="divano"&&kind!=="poltrona"&&kind!=="angolo-lettura"&&kind!=="tavolo-mensa"&&
     kind!=="tavolo-gioco"&&kind!=="cabinato"&&kind!=="banco-rapido")return [];
  const spots:LeisureSpot[]=[];
  for(let index=0;index<4;index++){
    const spec=welfareSeat(kind,index);
    if(!spec)break;
    const target=model.localToWorld(new Vector3(spec.x,0,spec.z));
    const approach=model.localToWorld(new Vector3(spec.approachX,0,spec.approachZ));
    const gap=STAFF_CLEARANCE+.045;
    // All placement turns are multiples of 90 degrees.
    if(Math.abs(approach.x-target.x)>Math.abs(approach.z-target.z)){
      approach.x=approach.x>target.x?Math.max(approach.x,box.maxX+gap):Math.min(approach.x,box.minX-gap);
    }else{
      approach.z=approach.z>target.z?Math.max(approach.z,box.maxZ+gap):Math.min(approach.z,box.minZ-gap);
    }
    spots.push({kind,index,model,target,approach,yaw:model.rotation.y+spec.yaw,height:spec.y*model.scale.y});
  }
  return spots;
}

/** Only the last seated movement can enter the chosen furnishing's hull.
 * The final sweep still excludes every other object, wall, route and person. */
export function leisureClear(spot:LeisureSpot,own:BoundsXZ,room:BoundsXZ,blocks:readonly BoundsXZ[],reserved:readonly IdleRoute[]){
  if(spot.kind==="tavolo-mensa"&&!diningTravel(spot.model,spot.index))return false;
  return idleSegmentClear(spot.approach,spot.target,room,blocks.filter(b=>b!==own),reserved);
}

const ease=(t:number,a:number,b:number)=>{
  const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return x*x*(3-2*x);
};

/** Resolve the same physical seat after a rebuild. A slot may now hold a
 * different object or a moved table, so its slot number alone isn't enough. */
export function rebindLeisure(spot:LeisureSpot,model?:Object3D,box?:BoundsXZ){
  if(!model||!box||model.userData.stationDefId!==spot.kind)return;
  const next=leisureSpots(spot.kind,model,box)[spot.index];
  if(!next||next.target.distanceToSquared(spot.target)>1e-8||next.approach.distanceToSquared(spot.approach)>1e-8)return;
  if(next.kind==="tavolo-mensa"&&!diningTravel(model,next.index))return;
  return next;
}

/** Reapply just the rail offset on a paused frame, without stepping
 * the animation or rotating the guest a second time. */
export function positionLeisureChair(spot:LeisureSpot,blend:number){
  if(spot.kind!=="tavolo-mensa")return 0;
  const shift=diningTravel(spot.model,spot.index)*ease(blend,.20,.415)*(1-ease(blend,.798,1));
  pullDiningChair(spot.model,spot.index,shift);
  return shift;
}

export function poseLeisure(rig:StaffRig,group:Object3D,spot:LeisureSpot,blend:number,time:number,progress:number,reduced=false,drink=false){
  const {kind,index,model,target,approach,yaw}=spot;
  const counter=kind==="banco-rapido"||kind==="cabinato";
  const meal=kind==="tavolo-mensa";
  let face=yaw,sit=blend;
  if(meal){
    // Step to the outer corner and draw the chair straight back. Walk
    // through the gap in front of the cushion before lowering the hips.
    const side=index%2===0?-1:1,back=index<2?-1:1;
    const reach=ease(blend,0,.235),pull=ease(blend,.20,.415);
    const across=ease(blend,.42,.675),lower=ease(blend,.628,.806);
    const travel=diningTravel(model,index);
    const shift=positionLeisureChair(spot,blend);
    const x=side*(.36+.443*(1-across));
    const front=.64+travel-.322;
    const z=back*(.68+.081*pull+(front-.761)*ease(blend,.368,.479)+(.64+shift-front)*lower);
    model.localToWorld(group.position.set(x,0,z));
    group.position.lerp(approach,1-reach);
    face+=side*back*(1.68+.21*pull)*(1-ease(blend,.44,.642));
    sit=ease(blend,.614,.791);
  }else{
    // At fixed seats keep both feet under the actor until the last step.
    const board=kind==="tavolo-gioco";
    const step=counter?blend:ease(blend,0,board?.85:.89);
    group.position.copy(approach).lerp(target,step);
    if(!counter){
      sit=ease(blend,board?.569:.46,.961);
      if(board)face+=Math.PI/2*(1-ease(blend,.18,.61));
    }
  }
  const delta=face-group.rotation.y;
  group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(counter?blend:ease(blend,0,.315));
  if(counter)poseCounterStaff(rig,kind,blend,time,reduced,progress,index);
  else poseSeatedStaff(rig,kind,spot.height,sit,time,reduced,progress,drink,index);

  const data=rig.root.userData;
  if(meal&&blend>0&&blend<.678){
    const side=index%2===0?-1:1,back=index<2?-1:1;
    const shift=diningTravel(model,index)*ease(blend,.20,.415);
    const grip=model.localToWorld(new Vector3(side*.567,.708,back*(.807+shift)));
    data.chairGrip={grip,hand:side*back>0?0:1,weight:ease(blend,.018,.20)*(1-ease(blend,.413,.525)),
      tuck:ease(blend,0,.116)*(1-ease(blend,.61,.678)),
      stride:.051*Math.sin(Math.PI*2*ease(blend,0,.235))+.06*Math.sin(Math.PI*2*ease(blend,.405,.662))};
  }
  data.intention="rest";data.subject=kind;data.workMotion=null;
}
