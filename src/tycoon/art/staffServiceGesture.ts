import { MathUtils, Matrix4, Quaternion, Vector3, type Object3D, type Skeleton } from "three";
import { EQUIPMENT_WORLD_SCALE } from "../engine/interiorGeometry.ts";
import { bend } from "./seatPerformance.ts";
import type { StaffRig } from "./staffRig.ts";

export type ServiceGesture = {
  kind: "greet" | "invite" | "confirm" | "wait";
  progress: number;
  /** Horizontal direction to the other person in the actor's local frame. */
  side?: number;
};

type Arm = {pivot:Object3D; joint:Object3D; end:Object3D; finger?:Object3D};
type Stance = {seatKind?:string; seatBlend?:number; workContact?:{lean:number}; counterKind?:string};

const smooth = MathUtils.smoothstep;
function beat(t:number,a:number,b:number,c:number,d:number){
  return smooth(t,a,b)*(1-smooth(t,c,d));
}

const goal=new Vector3(),pole=new Vector3(),along=new Vector3(),palm=new Vector3();
const inverse=new Matrix4(),delta=new Quaternion(),weight=new Quaternion();

/** Both rigs face +Z. Work in the actor frame so quarter-turn furniture
 * and the body proportions of the GLB never affect the tabletop targets. */
function reach(frame:Object3D,arm:Arm,sign:number,t:number,greet:boolean,seat=0){
  const w=seat?smooth(seat,.25,.365):beat(t,.09,.34,.64,.97);
  if(!w)return;
  const {pivot,joint,end,finger}=arm;
  pivot.updateWorldMatrix(true,false);
  if(seat){
    // Keep the hands close to the chest until they clear the lip of the
    // desk, then reach across it. Reverse on the way out.
    const extend=smooth(seat,.65,.965);
    goal.set(sign*.181,.72+.125*(1-extend),.042+.256*extend).multiplyScalar(EQUIPMENT_WORLD_SCALE).divide(frame.scale);
    palm.set(-sign*.18,-.21,1);
  }else{
    inverse.copy(frame.matrixWorld).invert();
    goal.setFromMatrixPosition(pivot.matrixWorld).applyMatrix4(inverse);
    // A short wave above shoulder height, or a low open sweep towards the seat.
    const beatPhase=Math.sin((t-.34)*Math.PI*5.4);
    const out=smooth(t,.23,.69);
    goal.x+=sign*(greet?.093+.039*beatPhase:-.055+.165*out);
    goal.y+=greet?.112+.015*beatPhase:-.025+.055*Math.sin(Math.PI*out);
    goal.z+=greet?.17:.269-.053*out;
    palm.set(sign*(greet?.32*beatPhase:.25+.44*out),greet?1:.18,greet?.2:1);
  }
  goal.applyMatrix4(frame.matrixWorld);
  pole.set(.54*sign,-1,-.38).transformDirection(frame.matrixWorld);
  bend(pivot,joint,end,goal,pole,w);
  palm.transformDirection(frame.matrixWorld).transformDirection(inverse.copy(joint.matrixWorld).invert());
  if(finger)along.copy(finger.position).normalize();
  else along.set(0,-1,0);
  delta.setFromUnitVectors(along.applyQuaternion(end.quaternion),palm);
  end.quaternion.premultiply(weight.identity().slerp(delta,w));
  if(finger)finger.rotation.z*=1-w;
}

function layer(frame:Object3D,head:Object3D,eyes:Object3D[],right:Arm,left:Arm,skinned:boolean){
  const nodes=[head,right.pivot,right.joint,right.end,right.finger,left.pivot,left.joint,left.end,left.finger]
    .filter((obj):obj is Object3D=>!!obj)
    .map(node=>({node,base:new Quaternion(),applied:new Quaternion()}));
  const gaze=eyes.map(node=>({node,x:0,y:0,dx:0,dy:0}));
  let active=false;
  function reset(){
    if(!active)return;
    for(const {node,base,applied} of nodes){
      if(node.quaternion.equals(applied))node.quaternion.copy(base);
    }
    for(const {node,x,y,dx,dy} of gaze){
      if(node.position.x===dx)node.position.x=x;
      if(node.position.y===dy)node.position.y=y;
    }
    active=false;
  }
  function pose(cue:ServiceGesture|null,data:Stance,loaded:"L"|"R"|null){
    const seated=data.seatBlend??0;
    for(const entry of nodes)entry.base.copy(entry.node.quaternion);
    if(skinned&&seated&&data.seatKind==="lesson"&&!data.workContact){
      reach(frame,left,1,0,false,seated);
      reach(frame,right,-1,0,false,seated);
    }
    for(const eye of gaze){
      eye.x=eye.dx=eye.node.position.x;
      eye.y=eye.dy=eye.node.position.y;
    }
    if(cue)acknowledge(cue,data,loaded,seated);
    for(const entry of nodes)entry.applied.copy(entry.node.quaternion);
    active=true;
  }
  function acknowledge(cue:ServiceGesture,data:Stance,loaded:"L"|"R"|null,seated:number){
    const {progress:t,kind}=cue;
    const side=MathUtils.clamp(cue.side??0,-1,1);
    const greet=kind==="greet",waiting=kind==="wait",confirm=kind==="confirm";
    const focus=beat(t,0,.19,.61,.94);
    const turn=beat(t,.045,.30,.68,.99);
    const nod=beat(t,.19,.43,.48,.78)-.3*beat(t,.55,.75,.78,.96);
    for(const eye of gaze){
      const p=eye.node.position;
      eye.dx=p.x=MathUtils.lerp(p.x,(skinned?.0055:.18)*side,focus);
      eye.dy=p.y=MathUtils.lerp(p.y,(skinned?.0035:.10)*(seated-(waiting?.35:0)),focus);
    }
    // A courier looks up from the reader without breaking either IK grip.
    const called=data.seatKind==="poltrona";
    const facing=side*(called?.56:waiting?.39:.30);
    const pitch=-(data.workContact?.lean??0)-.14*seated;
    head.rotation.y=MathUtils.lerp(head.rotation.y,facing,turn);
    head.rotation.x=MathUtils.lerp(head.rotation.x,pitch,turn)
      +(called?.25*beat(t,.34,.55,.60,.82)-.11*beat(t,.07,.23,.26,.45)
        :nod*(confirm?.245:greet?-.083:waiting?.072:.09));
    head.rotation.z+=turn*(waiting?-.082:greet?.056:.032)*(side||1);
    if((greet||kind==="invite")&&!seated&&!data.workContact&&!data.counterKind){
      const useLeft=loaded?loaded==="R":side>0;
      reach(frame,useLeft?left:right,useLeft?1:-1,t,greet);
    }
  }
  return {reset,pose};
}

const procedural=new WeakMap<StaffRig,ReturnType<typeof layer>>();

/** Apply after the base pose. Clear before the next blend snapshot. */
export function poseServiceGesture(rig:StaffRig,cue:ServiceGesture|null){
  let actor=procedural.get(rig);
  actor?.reset();
  const data=rig.root.userData;
  data.serviceGesture=null;
  if(!cue||!(cue.progress>0&&cue.progress<1)||!Number.isFinite(cue.side??0))return;
  if(data.pose==="walking"||data.passing||data.socialGesture||data.gestureCue)return;
  if(data.workContact&&data.workContact.id!=="accettazione")return;
  if(data.seatKind&&(!data.visitor||(data.seatKind!=="lesson"&&
      !(data.seatKind==="poltrona"&&cue.kind==="confirm"))))return;
  if(!actor){
    const eyes=rig.face.eyes.flatMap(e=>e.children.filter(n=>n.name==="staff-eye-pupil"));
    actor=layer(rig.root,rig.head,eyes,rig.arms[0],rig.arms[1],false);
    procedural.set(rig,actor);
  }
  const loaded=data.repairKit?"R":!data.visitor&&rig.role!=="operator"&&data.attire!=="gmp"?"L":null;
  data.serviceGesture=cue;
  actor.pose(cue,data,loaded);
}

export function servicePerformance(frame:Object3D,skin:Skeleton,gaze?:Object3D){
  const bone=(name:string)=>skin.getBoneByName(name)!;
  const arm=(s:string)=>({pivot:bone("UpperArm"+s),joint:bone("Forearm"+s),end:bone("Hand"+s),finger:bone("Fingers"+s)});
  return layer(frame,bone("Head"),gaze?[gaze]:[],arm("R"),arm("L"),true);
}
