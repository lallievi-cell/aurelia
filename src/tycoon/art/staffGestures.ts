import * as T from "three";
import {bend,type SeatItems} from "./seatPerformance.ts";
import type {AmbientActivity} from "./staffIdleActivities.ts";
import type {StaffRig} from "./staffRig.ts";
import type {SocialGesture} from "./staffSocial.ts";

export type GestureName="point"|"nod"|"sleeves"|"jot"|"wrist"|"seek";
type Delivery={progress:number;lean:number;farewell:boolean};
type Cue={activity:GestureName|"wave";side:1|-1;phase:number;strength:number;flair:number;delivery?:Delivery};
type Arm={pivot:T.Object3D;joint:T.Object3D;end:T.Object3D;finger?:T.Bone};

export function gestureCue(task:AmbientActivity|null|undefined,style:number):Cue|null{
 if(!task||!(task.strength>0)||!Number.isFinite(task.phase))return null;
 const {activity,phase}=task;
 if(activity!=="point"&&activity!=="nod"&&activity!=="sleeves"&&activity!=="jot"&&activity!=="wrist"&&activity!=="seek")return null;
 return {activity,phase,side:task.side??1,strength:Math.min(1,task.strength),flair:style};
}

/** Add accents to a stationary conversation only. The social planner owns
 * the turn clock. Motion style already includes personality, mood and energy. */
export function socialActing(rig:StaffRig,gesture?:SocialGesture|null){
 const data=rig.root.userData;
 if(!gesture||data.socialGesture!==gesture.kind||!(gesture.strength>0))return;
 if((data.pose!=="idle"&&data.pose!=="waiting")||data.workContact||data.seatKind||data.counterKind)return;
 if(gesture.progress===undefined||!Number.isFinite(gesture.progress))return;
 const wave=gesture.kind==="greet"||gesture.kind==="farewell";
 const cue:Cue|null=data.gestureCue;
 if(wave?!!cue:cue?.activity!=="nod"&&cue?.activity!=="point")return;
 const progress=T.MathUtils.clamp(gesture.progress,0,1);
 const style=rig.motionStyle;
 const flair=T.MathUtils.clamp(.7*style.idle+.3*style.arm,.42,1.3);
 // Shift the peak a little without moving either end of the turn.
 const delay=(rig.seed-.5)*.11+(1-style.cadence)*.10;
 const delivery:Delivery={
  progress:progress-delay*4*progress*(1-progress),
  lean:rig.seed<.5?-1:1, farewell:gesture.kind==="farewell",
 };
 if(cue){
  cue.delivery=delivery;
  cue.flair=flair;
 }else{
  data.gestureCue={activity:"wave",strength:Math.min(1,gesture.strength),phase:gesture.phase,
   side:data.repairKit?1:-1,flair,delivery} satisfies Cue;
 }
}

const pulse=(t:number,start:number,peak:number,end:number)=>
 T.MathUtils.smoothstep(t,start,peak)*(1-T.MathUtils.smoothstep(t,peak,end));
const fan=(t:number)=>pulse(t,.08,.28,.49)-.77*pulse(t,.34,.53,.74)+.42*pulse(t,.57,.72,.92);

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

// Signed roll around a limb's own axis. Neither the wrist nor the fingers
// change their reach when the palm turns up or a cuff turns toward the face.
const normal=new T.Vector3(),wanted=new T.Vector3(),cross=new T.Vector3();
function roll(frame:T.Object3D,node:T.Object3D,along:T.Vector3,side:number,w:number,cuff=false){
 node.updateWorldMatrix(true,false);
 dir.copy(along).normalize();
 inv.copy(node.matrixWorld).invert();
 wanted.set(0,1,cuff?.25:.14).transformDirection(frame.matrixWorld).transformDirection(inv).projectOnPlane(dir).normalize();
 normal.set(cuff?.48*side:-side,0,cuff?1:0).projectOnPlane(dir).normalize();
 const angle=Math.atan2(cross.crossVectors(normal,wanted).dot(dir),normal.dot(wanted));
 node.rotateOnAxis(dir,w*angle);
}

export const checkCuff=(phase:number)=>T.MathUtils.smoothstep(-Math.cos(phase+.43),.01,.70);
export const glance=(phase:number)=>Math.tanh(1.55*Math.sin(phase));
export const callForHelp=(phase:number)=>T.MathUtils.smoothstep(-Math.cos(phase),.05,.78)*(.35+.65*Math.sin(phase*4)**2);

const pen=new T.Vector3(),grip=new T.Vector3(),slope=new T.Euler(-.48,0,.61);
function perform(c:Cue,frame:T.Object3D,head:T.Object3D,right:Arm,left:Arm,book?:T.Object3D,pencil?:T.Object3D){
 const {activity,phase:p,side:s,flair,delivery}=c;
 const w=T.MathUtils.smoothstep(c.strength,0,.96);
 const emph=.6+.4*flair;
 if(activity==="nod"){
  if(delivery){
   // The Listen clip already shifts weight and nods. Catch the phrase,
   // hold for a beat, then let the chin rebound as the speaker finishes.
   const {progress:t,lean}=delivery;
   const dip=pulse(t,.24,.49,.79),lift=pulse(t,.03,.20,.40)+.63*pulse(t,.64,.8,.99);
   head.rotateX((.136*dip-.066*lift)*flair*w);
   head.rotateY(-.057*lean*pulse(t,.07,.35,.89)*w);
   head.rotateZ(.086*lean*pulse(t,0,.54,1)*emph*w);
   return;
  }
  // A short dip, slower recovery and a smaller follow-through.
  const beat=Math.sin(p*1.17);
  head.rotateX((.245*Math.max(0,beat)**2+.066*Math.min(0,beat))*emph*w);
  head.rotateZ(.056*s*w);
  return;
 }
 const main=s===1?left:right,other=s===1?right:left;
 if(activity==="wave"){
  if(!delivery)return;
  // Follow the authored Blender wave. Lag the free wrist behind the
  // elbow, keep the carrying arm untouched and shorten the goodbye.
  const {progress:t,farewell}=delivery;
  const swing=flair*w*(farewell?.61:1);
  main.joint.rotateZ(s*.108*fan(t)*swing);
  main.end.rotateX(.148*fan(t-.048)*swing);
  head.rotateZ(-s*.089*pulse(t,.07,.38,.91)*swing);
  head.rotateX((farewell?.121:-.042)*pulse(t,.17,.56,.94)*flair*w);
  return;
 }
 frame.updateWorldMatrix(true,true);
 if(activity==="wrist"){
  // Lift the cuff into view, tap twice, glance back up for the missing item.
  // The watch, when present, belongs to the uniform. No props are added.
  const read=checkCuff(p);
  const tap=read*Math.max(0,Math.cos(5*(p-2)))**2;
  const height=.683+.036*read;
  head.rotateX((.07+.34*read+.026*tap)*w);
  head.rotateY(s*(.29-.22*read)*w);
  head.rotateZ(s*.077*read*w);
  reach(frame,main,s,w,.041*s,height,.213,-1*s,.08,.23);
  roll(frame,main.joint,main.end.position,s,w,true);
  reach(frame,other,-s,w*read,-.02*s,height+.14-.046*tap,.199,.8*s,-.79,.19);
  if(other.finger)other.finger.rotation.z*=1-w*read;
 }else if(activity==="seek"){
  // Lead the search with the eyes, then spread both palms. A small delay
  // on the trailing arm keeps the two sides from mirroring mechanically.
  const scan=glance(p)*s;
  const open=.5-.5*Math.cos(p);
  head.rotateY(.54*scan*emph*w);
  head.rotateX((.036-.101*open)*w);
  head.rotateZ((.09*scan-.068*s*open)*w);
  for(let i=0;i<2;i++){
   const arm=i?other:main,sign=i?-s:s;
   const lift=.5-.5*Math.cos(p+(i?-.34:.12));
   const height=.581+.121*lift+.059*sign*scan+(i?-.025:.014)*open;
   reach(frame,arm,sign,w,sign*(.242+.074*open),height,.164,.46*sign,.14+.41*lift,1);
   if(arm.finger){
    roll(frame,arm.end,arm.finger.position,sign,w);
    arm.finger.rotation.z*=1-.88*w;
   }
  }
 }else if(activity==="point"){
  if(delivery){
   // Look towards the subject before the elbow opens. The index hand
   // then settles lower, with a second smaller accent on the last word.
   const t=delivery.progress;
   const accent=pulse(t,.12,.43,.70)+.52*pulse(t,.58,.73,.96);
   const follow=pulse(t,.19,.49,.78)+.47*pulse(t,.64,.79,1);
   head.rotateY(s*(.055+.196*pulse(t,0,.30,.80))*emph*w);
   head.rotateX((.042-.112*accent)*w);
   reach(frame,main,s,w,s*(.184+.076*accent*flair),.668+.125*accent*flair,.174+.088*accent,
    s*(.25+.19*follow),-.045+.29*follow,1);
   if(main.finger)main.finger.rotation.z+=(-s*(.12+.19*follow)-main.finger.rotation.z)*w;
   return;
  }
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
 if(c.activity!=="nod"&&c.activity!=="wave"&&(c.activity!=="point"||c.side===(loaded?1:-1)))for(const child of rig.arms[loaded].end.children){
  if(child.name.startsWith("staff-hand-"))continue;
  child.userData.restoreAfterContact=child.scale.clone();
  child.scale.setScalar(0);
 }
 const cue=c.activity==="wrist"&&rig.root.userData.wardrobeDetails?.accessory==="watch"?{...c,side:-1 as const}:c;
 perform(cue,rig.body,rig.head,rig.arms[0],rig.arms[1],rig.notes?.book,rig.notes?.pencil);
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
  if(c.activity==="seek")chest.rotateY(c.side*.125*glance(c.phase-.22)*w);
  if(c.activity==="wrist")chest.rotateX(.046*w);
  if(c.delivery){
   const {progress:t,lean}=c.delivery;
   if(c.activity==="nod"){
    chest.rotateX(.062*pulse(t,.06,.37,.93)*c.flair*w);
    chest.rotateZ(-lean*.034*pulse(t,.11,.44,.98)*w);
   }
   if(c.activity==="wave")chest.rotateZ(c.side*.056*pulse(t,.08,.32,.82)*c.flair*w);
   if(c.activity==="point")chest.rotateY(-c.side*.121*pulse(t,.02,.34,.91)*c.flair*w);
  }else if(c.activity==="point")chest.rotateY(-c.side*.095*w);
  if(c.activity==="jot"||c.activity==="sleeves")chest.rotateX(.062*w);
  perform(c,clone,head,right,left,book,pencil);
 }
 return {reset,pose};
}
