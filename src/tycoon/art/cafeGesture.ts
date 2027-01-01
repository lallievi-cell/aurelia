import { MathUtils, Matrix4, Quaternion, Vector3, type Group, type Mesh, type Object3D, type Skeleton } from "three";
import { CUP_BASE, CUP_RADIUS, CUP_RIM } from "./cafeCup.ts";
import { bend } from "./seatPerformance.ts";
import { WELFARE_ASSET_SCALE } from "./staffSeat.ts";
import type { StaffRig } from "./staffRig.ts";

export type CafeGesture={
  kind:"order"|"prepare"|"carry"|"handoff"|"drink";
  role:"barista"|"guest";
  progress:number;
  cup:Mesh;
  /** World point of the partner, the handover, or the tabletop centre. */
  target?:Vector3;
  side?:number;
};
type Arm={pivot:Object3D;joint:Object3D;end:Object3D;finger?:Object3D};
type Action={cue:CafeGesture;group:Group;seat:number};
const smooth=MathUtils.smoothstep;
const pulse=(t:number,a:number,b:number,c:number,d:number)=>smooth(t,a,b)*(1-smooth(t,c,d));
const centre=new Vector3(),target=new Vector3(),lip=new Vector3();
const axis=new Vector3(),pole=new Vector3(),goal=new Vector3(),along=new Vector3();
const inverse=new Matrix4(),delta=new Quaternion(),turn=new Quaternion();
const owners=new WeakMap<Mesh,StaffRig>();

/** Solve the elbow in shoulder space, then point the fingers along the
 * tangent to the bowl. No scaling, pinning of feet or editing the walk clip. */
function grip(frame:Object3D,arm:Arm,sign:number,w:number,order:boolean){
  if(w<=0)return;
  const {pivot,joint,end,finger}=arm;
  pivot.updateWorldMatrix(true,false);
  axis.set(-sign*.35,order?.94:.11,order?.29:1).normalize();
  goal.copy(centre).addScaledVector(axis,-(finger?.position.length()??.038));
  if(!order){
    goal.x+=sign*.076;
    goal.z-=.013;
  }
  goal.applyMatrix4(frame.matrixWorld);
  pole.set(.56*sign,-1,-.28).transformDirection(frame.matrixWorld);
  bend(pivot,joint,end,goal,pole,w);
  axis.transformDirection(frame.matrixWorld).transformDirection(inverse.copy(joint.matrixWorld).invert());
  if(finger)along.copy(finger.position).normalize();
  else along.set(0,-1,0);
  delta.setFromUnitVectors(along.applyQuaternion(end.quaternion),axis);
  end.quaternion.premultiply(turn.identity().slerp(delta,w));
  if(finger)finger.rotation.z=MathUtils.lerp(finger.rotation.z,order?-.1:.46,w);
}

function layer(head:Object3D,mouth:Object3D|undefined,eyes:Object3D[],right:Arm,left:Arm,skinned:boolean,spine?:Object3D){
  const nodes=[spine,head,right.pivot,right.joint,right.end,right.finger,left.pivot,left.joint,left.end,left.finger]
    .filter((obj):obj is Object3D=>!!obj)
    .map(node=>({node,base:new Quaternion(),applied:new Quaternion()}));
  const gaze=eyes.map(node=>({node,home:new Vector3(),applied:new Vector3()}));
  // Existing work props are baked into the procedural batches. Collapse
  // only those props, leaving palms, thumbs and the uniform untouched.
  const props=skinned?[]:[right,left].flatMap(a=>a.end.children)
    .filter(o=>o.name!=="staff-hand-palm"&&o.name!=="staff-hand-thumb")
    .map(node=>({node,home:new Vector3()}));
  let active=false;
  function reset(){
    if(!active)return;
    for(const {node,base,applied} of nodes){
      if(node.quaternion.equals(applied))node.quaternion.copy(base);
    }
    for(const {node,home,applied} of gaze){
      if(node.position.equals(applied))node.position.copy(home);
    }
    for(const {node,home} of props)if(!node.scale.x)node.scale.copy(home);
    active=false;
  }
  function pose(rig:StaffRig){
    const action=actions.get(rig);
    if(!action)return;
    const {cue,group,seat}=action;
    const {kind,role,cup}=cue,t=MathUtils.clamp(cue.progress,0,1);
    const barista=role==="barista",sign=(cue.side??1)<0?-1:1;
    const serving=kind==="handoff",order=kind==="order",sip=kind==="drink",brew=kind==="prepare";
    const own=!order&&(!serving||(t<.5)===barista);
    const arm=sign>0?left:right;
    for(const e of nodes)e.base.copy(e.node.quaternion);
    for(const e of props){e.home.copy(e.node.scale);e.node.scale.setScalar(0)}
    group.updateWorldMatrix(true,false);
    inverse.copy(group.matrixWorld).invert();
    if(cue.target)target.copy(cue.target).applyMatrix4(inverse);
    else target.set(0,.70,.35);
    const lift=sip?pulse(t,.18,.45,.62,.86):0;
    const tilt=sip?pulse(t,.4,.52,.57,.72)*.43:0;
    const look=order?pulse(t,0,.2,.6,1):serving?pulse(t,0,.18,.81,1):brew?1-smooth(t,.54,1):lift;
    const side=order&&cue.target?MathUtils.clamp(Math.atan2(target.x,target.z),-.75,.75):0;
    const dip=order?.115*pulse(t,.24,.43,.48,.74):serving?.105*pulse(t,.21,.40,.55,.88):0;
    if(serving&&spine)spine.rotation.x+=.169*pulse(t,.05,.38,.62,.95);
    head.rotation.y=MathUtils.lerp(head.rotation.y,side,look);
    head.rotation.x=MathUtils.lerp(head.rotation.x,brew?.145:sip?.055-tilt*.46:0,look)+dip;
    for(const eye of gaze){
      const p=eye.node.position;
      eye.home.copy(p);
      p.x=MathUtils.lerp(p.x,side*(skinned?.006:.18),look);
      p.y=MathUtils.lerp(p.y,order?0:skinned?-.0038:-.12,look);
      eye.applied.copy(p);
    }
    // Both actors use the same release plateau. The guest closes their hand
    // before the barista opens theirs. Ownership changes only at mid-beat.
    let w=1;
    centre.set(sign*.108,.689-seat*.085,.239+seat*.017);
    if(order){
      centre.set(sign*.194,.862,.224);
      w=barista?0:pulse(t,.12,.37,.52,.94);
    }else if(brew){
      const take=smooth(t,.50,.96);
      // The service cup rests on the cream enamel lip, in front of the
      // fixed display cups. Heights in the Blender model are unscaled.
      centre.lerp(target.set(.143*sign,.826*WELFARE_ASSET_SCALE+CUP_BASE,
        (.83-.437)*WELFARE_ASSET_SCALE),1-take);
      centre.y+=.021*Math.sin(Math.PI*take);
      w=smooth(t,.20,.48);
    }else if(serving){
      const travel=barista?smooth(t,.02,.4):1-smooth(t,.60,.98);
      centre.lerp(target,travel);
      centre.y+=.018*Math.sin(Math.PI*travel);
      w=barista?1-smooth(t,.58,.89):smooth(t,.11,.42);
    }else if(sip){
      if(seat>.5&&cue.target){
        const rest=pulse(t,.01,.14,.86,.99)*(1-lift);
        target.z=MathUtils.clamp(target.z,.25,.33);
        target.x+=sign*.078;
        target.y+=CUP_BASE;
        centre.lerp(target,rest);
      }
      if(lift){
        if(mouth)mouth.getWorldPosition(lip);
        else head.localToWorld(lip.set(0,-.062,.128));
        lip.applyMatrix4(inverse);
        // Keep the near rim at the mouth throughout the tip and recovery.
        const c=Math.cos(tilt),s=Math.sin(tilt);
        lip.x+=sign*.012;
        lip.y+=CUP_RADIUS*s-CUP_RIM*c;
        lip.z+=CUP_RADIUS*c+CUP_RIM*s+.006;
        centre.lerp(lip,lift);
      }
    }
    if(own){
      owners.set(cup,rig);
      cup.visible=true;
      cup.userData.holder=role;
      cup.userData.phase=kind;
      cup.position.copy(centre).applyMatrix4(group.matrixWorld);
      const reverse=barista===(sign>0);
      group.getWorldQuaternion(cup.quaternion);
      turn.setFromAxisAngle(axis.set(1,0,0),-tilt);
      cup.quaternion.multiply(turn);
      if(reverse)cup.rotateY(Math.PI);
      if(cup.parent){
        cup.parent.worldToLocal(cup.position);
        cup.quaternion.premultiply(cup.parent.getWorldQuaternion(turn).invert());
      }
    }
    grip(group,arm,sign,w,order);
    for(const e of nodes)e.applied.copy(e.node.quaternion);
    active=true;
  }
  return {reset,pose};
}

const procedural=new WeakMap<StaffRig,ReturnType<typeof layer>>();
const actions=new WeakMap<StaffRig,Action>();

/** Apply over an already posed actor. Clear before the next blend snapshot
 * and on interruption. Never put scene objects into serializable userData. */
export function poseCafe(rig:StaffRig,group:Group,cue:CafeGesture|null){
  let actor=procedural.get(rig);
  actor?.reset();
  const data=rig.root.userData;
  const old=actions.get(rig)?.cue.cup;
  if(old&&owners.get(old)===rig){
    old.visible=false;
    old.userData.holder=old.userData.phase=null;
    owners.delete(old);
  }
  actions.delete(rig);
  data.cafeGesture=null;
  if(!cue||!Number.isFinite(cue.progress)||data.workContact||data.seatKind==="lesson"||data.visitor)return;
  if(!actor){
    const eyes=rig.face.eyes.flatMap(e=>e.children.filter(n=>n.name==="staff-eye-pupil"));
    actor=layer(rig.head,rig.face.mouth[0],eyes,rig.arms[0],rig.arms[1],false);
    procedural.set(rig,actor);
  }
  data.cafeGesture={kind:cue.kind,role:cue.role,progress:cue.progress,side:cue.side??1};
  actions.set(rig,{cue,group,seat:data.seatBlend??0});
  actor.pose(rig);
}

export function cafePerformance(skeleton:Skeleton,gaze?:Object3D){
  const bone=(name:string)=>skeleton.getBoneByName(name)!;
  const arm=(s:string)=>({pivot:bone("UpperArm"+s),joint:bone("Forearm"+s),end:bone("Hand"+s),finger:bone("Fingers"+s)});
  return layer(bone("Head"),bone("Mouth"),gaze?[gaze]:[],arm("R"),arm("L"),true,bone("Spine"));
}
