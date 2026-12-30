import * as T from "three";
import {bend,type SeatItems} from "./seatPerformance.ts";
import type {AmbientActivity} from "./staffIdleActivities.ts";
import type {StaffRig} from "./staffRig.ts";

export type GestureName="point"|"nod"|"sleeves"|"jot";
type Cue={activity:GestureName;side:1|-1;phase:number;strength:number;flair:number};
type Arm={pivot:T.Object3D;joint:T.Object3D;end:T.Object3D;finger?:T.Bone};

export function gestureCue(task:AmbientActivity|null|undefined,style:number):Cue|null{
 if(!task||!(task.strength>0)||!Number.isFinite(task.phase))return null;
 const {activity,phase}=task;
 if(activity!=="point"&&activity!=="nod"&&activity!=="sleeves"&&activity!=="jot")return null;
 return {activity,phase,side:task.side??1,strength:Math.min(1,task.strength),flair:style};
}

// Targets are in the actor's frame, not world space. Keep the elbow out
// from the body, solve to wrist height, then direct the fingers separately.
const goal=new T.Vector3(),pole=new T.Vector3(),tip=new T.Vector3(),dir=new T.Vector3();
const inv=new T.Matrix4(),turn=new T.Quaternion(),mix=new T.Quaternion();
function reach(root:T.Object3D,arm:Arm,sign:number,w:number,x:number,y:number,z:number,u:number,v:number,t:number){
 const {pivot,joint,end,finger}=arm;
 pole.set(sign*.59,-1,-.28).transformDirection(root.matrixWorld);
 goal.set(x,y,z).applyMatrix4(root.matrixWorld);
 bend(pivot,joint,end,goal,pole,w);
 inv.copy(joint.matrixWorld).invert();
 dir.set(u,v,t).transformDirection(root.matrixWorld).transformDirection(inv);
 if(finger)tip.copy(finger.position).normalize();
 else tip.set(0,-1,0);
 turn.setFromUnitVectors(tip.applyQuaternion(end.quaternion),dir);
 end.quaternion.premultiply(mix.identity().slerp(turn,w));
}

const pen=new T.Vector3(),grip=new T.Vector3(),slope=new T.Euler(-.48,0,.61);
function perform(c:Cue,frame:T.Object3D,head:T.Object3D,right:Arm,left:Arm,book?:T.Object3D,pencil?:T.Object3D){
 const {activity,phase:p,side:s,flair}=c;
 const w=T.MathUtils.smoothstep(c.strength,0,.96);
 const emph=.6+.4*flair;
 if(activity==="nod"){
  // A short dip, slower recovery and a smaller follow-through.
  const beat=Math.sin(p*1.17);
  head.rotateX((.245*Math.max(0,beat)**2+.066*Math.min(0,beat))*emph*w);
  head.rotateZ(.056*s*w);
  return;
 }
 const main=s===1?left:right,other=s===1?right:left;
 frame.updateWorldMatrix(true,true);
 if(activity==="point"){
  const beat=Math.sin(p*.95);
  head.rotateY(s*(.19+.078*beat)*emph*w);
  head.rotateX(-.055*w);
  reach(frame,main,s,w,s*(.212+.045*emph),.774+.041*beat*emph,.252,.36*s,.12+.17*beat,1);
  if(main.finger)main.finger.rotation.z+=(-.31*s-main.finger.rotation.z)*w;
 }else if(activity==="sleeves"){
  const pull=.022*Math.sin(p*1.7);
  head.rotateX(.29*w);
  head.rotateY(-.09*s*w);
  reach(frame,other,-s,w,-.018*s,.683,.207,.89*s,.07,.45);
  reach(frame,main,s,w,(.033+pull)*s,.617,.171+pull,-.79*s,.71,.22);
 }else{
  // Write on the near page. Both the tip and the writing hand follow
  // one stroke in the notebook's tilted frame, even on a turned actor.
  const x=-.053+.027*Math.sin(2.42*p),z=.014+.028*Math.sin(.63*p);
  head.rotateX(.31*w);
  head.rotateY((-.069+.037*Math.sin(p))*w);
  pen.set(x,.023,z).applyAxisAngle(axis,-.39).add(center);
  grip.set(0,.068,0).applyEuler(slope).add(pen);
  reach(frame,left,1,w,.136,.628,.209,-.38,.57,.72);
  reach(frame,right,-1,w,grip.x-.031,grip.y-.022,grip.z-.038,.031,.022,.038);
  if(book&&pencil){
   const show=T.MathUtils.smoothstep(w,.37,.86);
   book.position.copy(center);book.rotation.x=-.39;book.scale.setScalar(.76*show);
   pencil.position.copy(pen);pencil.rotation.copy(slope);pencil.scale.setScalar(.82*show);
  }
 }
}
const axis=new T.Vector3(1,0,0),center=new T.Vector3(0,.666,.258);

export function poseGesture(rig:StaffRig,c:Cue){
 const loaded=rig.root.userData.repairKit?0:1;
 if(c.activity!=="nod"&&(c.activity!=="point"||c.side===(loaded?1:-1)))for(const child of rig.arms[loaded].end.children){
  if(child.name.startsWith("staff-hand-"))continue;
  child.userData.restoreAfterContact=child.scale.clone();
  child.scale.setScalar(0);
 }
 perform(c,rig.body,rig.head,rig.arms[0],rig.arms[1],rig.notes?.book,rig.notes?.pencil);
}

export function gesturePerformance(clone:T.Group,skeleton:T.Skeleton,pool:SeatItems){
 const bone=(name:string)=>skeleton.getBoneByName(name)!;
 const head=bone("Head"),chest=bone("Chest");
 const arm=(s:string)=>({pivot:bone("UpperArm"+s),joint:bone("Forearm"+s),end:bone("Hand"+s),finger:bone("Fingers"+s)});
 const left=arm("L"),right=arm("R");
 const saved=[head,chest,...Object.values(left),...Object.values(right)].map(b=>({b,q:new T.Quaternion()}));
 let book:T.Mesh|undefined,pencil:T.Mesh|undefined,posed=false;
 function reset(){
  if(!posed)return;
  for(const {b,q} of saved)b.quaternion.copy(q);
  posed=false;
 }
 function pose(c:Cue|null){
  if(c?.activity!=="jot"&&book?.parent){book.removeFromParent();pencil?.removeFromParent()}
  if(!c)return;
  for(const {b,q} of saved)q.copy(b.quaternion);
  posed=true;
  const w=T.MathUtils.smoothstep(c.strength,0,1);
  if(c.activity==="jot"&&!book?.parent){
   book??=pool.get("book");book.name="gesture-book";
   pencil??=pool.get("pencil");pencil.name="gesture-pencil";
   clone.add(book,pencil);
  }
  if(c.activity==="point")chest.rotateY(-c.side*.095*w);
  if(c.activity==="jot"||c.activity==="sleeves")chest.rotateX(.062*w);
  perform(c,clone,head,right,left,book,pencil);
 }
 return {reset,pose};
}
