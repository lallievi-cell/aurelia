import * as THREE from "three";
import { gestureCue,poseGesture,callForHelp } from "./staffGestures.ts";
import type { IdleGesture } from "./staffIdle";
import type { AmbientActivity } from "./staffIdleActivities";
import type { SocialGesture } from "./staffSocial";
import { sampleWorkMotion,type WorkMotion } from "./staffWorkMotion.ts";
import { defaultStaffAttire,type StaffAttire } from "./staffAttire.ts";
import { seatedLegs,seatedActivity,type SeatKind } from "./staffSeat.ts";
import { expressionSample,type Expression,type Personality,type StaffReaction } from "./staffPersonality.ts";
import { blendAngle,poseBlendWeight,DEFAULT_MOTION_STYLE,staffHalfStride,staffLegSample,type StaffMotionStyle } from "./staffLocomotion.ts";
import { travelDuty,travelLeg } from "./staffTravel.ts";
import type { Role } from "../model";
import { staffIdentity } from "./staffIdentity.ts";
import { staffTailoredGeometry } from "./staffShape.ts";
import { staffHairShell } from "./staffHair.ts";
import { staffOutfit,staffWardrobeDetails,staffGarmentProfile } from "./staffWardrobe.ts";
import {staffSilhouette} from "./staffSilhouette.ts";
import {staffHeadGeometry} from "./staffHead.ts";

export type StaffRigPose="walking"|"blocked"|"idle"|"waiting"|"ready"|"working"|"support"|"resting";
type Limb={pivot:THREE.Group;joint:THREE.Group;end:THREE.Group};
type Notes={book:THREE.Group;pencil:THREE.Group};
type Face={eyes:THREE.Mesh[];brows:THREE.Mesh[];mouth:THREE.Mesh[]};
type Travel={phase:number;gait:number;reach:number;duty:number};
export type StaffRig={notes?:Notes;root:THREE.Group;body:THREE.Group;head:THREE.Group;arms:[Limb,Limb];legs:[Limb,Limb];marker:THREE.Mesh;role:Role;seed:number;face:Face;motionStyle:StaffMotionStyle;travel?:Travel;walkFocus?:number};
const palette:Record<Role,{coat:string;trousers:string;gloves:string;cover:string;accent:string}>={
 operator:{coat:"#CBE0E6",trousers:"#88AAB8",gloves:"#246B96",cover:"#ECEFED",accent:"#2892BD"},
 scientist:{coat:"#F5F2E8",trousers:"#3E5B66",gloves:"#3CA388",cover:"#3A2D29",accent:"#32A88A"},
 qa:{coat:"#F2EFE6",trousers:"#475E66",gloves:"#5E9489",cover:"#514338",accent:"#DEA33E"},
 clinical:{coat:"#689EC0",trousers:"#4D7694",gloves:"#D4E4E0",cover:"#35566D",accent:"#5AA8D6"},
 regulatory:{coat:"#435969",trousers:"#344A54",gloves:"#D5AE88",cover:"#463B34",accent:"#A482C4"},
 commercial:{coat:"#2E7E78",trousers:"#324D4F",gloves:"#D5AE88",cover:"#694D36",accent:"#60C2AA"},
};
export function staffSeed(id:string){let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);return (h>>>0)/4294967296;}
export const STAFF_RIG_VERSION=13;
export function createStaffRig(role:Role,id:string,attire:StaffAttire=defaultStaffAttire(role),name="",repairKit=false,badge="",carry=true):StaffRig{
 const seed=staffSeed(id),base=palette[role],root=new THREE.Group(),body=new THREE.Group();
 const gmp=attire==="gmp",office=attire==="campus";
 const identity=staffIdentity(id,name),hair=identity.hairColor,shape=staffSilhouette(identity,attire);
 const officeColors=["#2F7D9C","#449474","#C4783A","#865CA6"];
 const outfit=staffOutfit(role,attire,identity.wardrobe),details=staffWardrobeDetails(attire,identity.wardrobe),cut=staffGarmentProfile(outfit);
 const p=gmp?{...palette.operator,accent:base.accent}:office?{...base,coat:role==="operator"?"#3E808C":role==="scientist"?"#568E7A":role==="qa"?"#9A8350":base.coat,trousers:["#35434D","#3F514B","#42445C","#57483F"][identity.wardrobe]!,cover:hair}:role==="operator"?{...base,coat:"#DDEBE7",trousers:"#4D838C",cover:hair}:base;
 root.name="aurelia-staff-rig";root.userData={role,staffId:id,rigVersion:STAFF_RIG_VERSION,attire};root.add(body);
 const mat=(color:string,roughness=.72)=>new THREE.MeshStandardMaterial({color,roughness});
 const coat=mat(office?officeColors[identity.wardrobe]!:outfit==="lab-coat"?"#DFDACB":p.coat),trousers=mat(p.trousers),gloves=mat(p.gloves),cover=mat(gmp?p.cover:hair),accent=mat(p.accent),boot=mat(office?["#55483E","#33474B","#6D5343","#293A42"][identity.wardrobe]!:"#34454C"),skin=mat(identity.skin),dark=mat("#344B4E"),paper=mat("#E8DEC4");
 const ball=new THREE.SphereGeometry(1,16,10),box=new THREE.BoxGeometry(1,1,1),tailored=staffTailoredGeometry();
 function mesh(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;parent.add(o);return o;
 }
 const sphere=(g:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(g,ball,m,x,y,z,w,h,d);
 const cube=(g:THREE.Group,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(g,box,m,x,y,z,w,h,d);
 const tube=(g:THREE.Group,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(g,tailored,m,x,y,z,w,h,d);
 const medical=attire==="lab"&&(role==="operator"||role==="clinical"||role==="scientist");
 const faceSeed=staffSeed(id+":face");
 const width=identity.body==="slim"?.90:identity.body==="broad"?1.13:1;
 const headWidth=identity.face==="round"?.141:identity.face==="oval"?.121:identity.face==="square"?.139:.128;
 const headHeight=identity.face==="oval"?.161:identity.face==="round"?.143:.151;
 root.userData.identity=identity;root.userData.silhouette="isometric-r11";root.userData.silhouetteProfile=shape;root.userData.faceFinish="sculpted-r12a";root.userData.hairFinish="sculpted-r12d";root.userData.limbFinish="continuous-r12b";root.userData.outfit=outfit;root.userData.garmentFinish="tailored-r12c";root.userData.garmentProfile=cut;root.userData.wardrobeDetails=details;root.userData.materialFinish="r11-contrast";
 sphere(body,trousers,0,.47,0,.137*width,.088,.10);
 // The silhouette, neckline and closure are independent garment choices.
 const garmentDepth=identity.body==="broad"?1.10:identity.body==="slim"?.94:1;
 const garment=tube(body,coat,0,.856-cut.height/2,0,.185*width*shape.torso*cut.width,cut.height,.125*garmentDepth*cut.depth);garment.name="staff-garment-"+outfit;
 sphere(body,coat,0,.775,0,.161*width*shape.torso*cut.shoulder,.068,.109*cut.depth).name="staff-garment-shoulders";
 sphere(body,office?skin:coat,0,.849,0,.073,.047,.067);
 // Front details follow the garment depth rather than sinking into wider cuts.
 const frontStart=body.children.length;
 if(outfit==="shirt"||outfit==="polo"||outfit==="jacket"||outfit==="lab-coat"){
  const trim=outfit==="jacket"||outfit==="shirt"?paper:coat;
  const left=cube(body,trim,-.048,.805,.110,.052*cut.collar,.076*cut.collar,.024);left.rotation.z=-.38;left.name="staff-collar";
  const right=cube(body,trim,.048,.805,.110,.052*cut.collar,.076*cut.collar,.024);right.rotation.z=.38;
 }else if(outfit==="knit"){
  tube(body,accent,0,.815,0,.083,.045,.080).name="staff-knit-neckline";
  tube(body,accent,0,.470,0,.159*width,.043,.118).name="staff-knit-hem";
 }else if(outfit==="scrubs"){
  const l=cube(body,paper,-.025,.811,.108,.024,.062,.015);l.rotation.z=-.45;l.name="staff-scrub-neck";
  const r=cube(body,paper,.025,.811,.108,.024,.062,.015);r.rotation.z=.45;
 }else{
  cube(body,dark,0,.684,.119*garmentDepth,.012,.175,.012).name="staff-gmp-closure";
  cube(body,paper,0,.756,.132*garmentDepth,.022,.035,.012).name="staff-gmp-zip-pull";
 }
 if(outfit==="shirt"){
  cube(body,paper,0,.699,.125,.015,.145,.013).name="staff-shirt-placket";
  for(const y of [.65,.70,.75])cube(body,dark,0,y,.134,.010,.010,.006);
 }else if(outfit==="polo"){
  cube(body,paper,0,.762,.127,.025,.062,.014).name="staff-polo-placket";
 }else if(outfit==="jacket"){
  cube(body,paper,0,.712,.127,.094,.184,.015).name="staff-jacket-inset";
  cube(body,accent,0,.744,.140,.026,.100,.012);
 }else if(outfit==="lab-coat"){
  // Long rounded split coat hems, tapered above the knee; not extra leg geometry.
  for(const x of [-.077,.077]){const panel=tube(body,coat,x*width,.457,.012,.088*width,.172,.112);panel.rotation.z=x<0?-.065:.065;panel.name="staff-lab-coat-hem";}
  cube(body,dark,.094,.60,.111,.066,.015,.013).name="staff-lab-pocket";
  cube(body,coat,-.093,.57,.113,.067,.058,.018);
 }
 cube(body,accent,.092*width,.744,.128*garmentDepth,.064,.073,.018).name="staff-role-badge";
 cube(body,paper,.092*width,.751,.140*garmentDepth,.040,.026,.008);
 for(const part of body.children.slice(frontStart))if(part.position.z>.085)part.position.z*=cut.depth;
 const head=new THREE.Group();head.position.y=.99;head.scale.set(shape.headX,1,shape.headZ);body.add(head);
 const face:Face={eyes:[],brows:[],mouth:[]};
 if(gmp){
  // Full hood with a visible curved visor and respirator panel.
  const hood=sphere(head,cover,0,.015,-.014,.148,.160,.139);hood.name="staff-gmp-hood";
  sphere(head,coat,0,-.112,-.007,.115,.057,.105);
  sphere(head,gloves,0,-.055,.111,.100,.046,.039);
  sphere(head,dark,0,.019,.113,.112,.043,.034);
  for(const x of [-.052,.052])sphere(head,accent,x,.023,.139,.047,.026,.013);
  cube(head,paper,-.045,.036,.152,.025,.009,.005);
 }else{
  const faceBase=mesh(head,staffHeadGeometry(),skin,0,0,0,headWidth,headHeight,.122);faceBase.name="staff-exposed-face";
  // A genuinely shaved scalp has no colored cap. The sculpted upper head is unchanged.
  if(identity.hair!=="shaved"){const hairShell=mesh(head,staffHairShell("close",identity.hair),cover,0,0,0,headWidth*1.075,headHeight*1.075,.122*1.075);hairShell.name="staff-hair-shell";}
  for(const x of [-headWidth,headWidth])sphere(head,skin,x,-.018,.006,.020,.034,.025);
  // Tied styles retain one shaped attachment, not a row of separate curls.
  if(identity.hair==="bun"){const knot=sphere(head,cover,0,.082,-.124,.061,.059,.058);knot.name="staff-hair-knot";}
  if(identity.hair==="ponytail"){const tail=sphere(head,cover,0,-.015,-.143,.047,.124,.057);tail.rotation.x=-.19;tail.name="staff-hair-tail";}
  const eyeSpacing=.045+faceSeed*.010,withGlasses=!medical&&identity.glasses;
  for(const x of [-eyeSpacing,eyeSpacing]){
   // Eyes are layered in the same animated local transform, including the blink.
   const eye=sphere(head,paper,x,.020,withGlasses?.139:.128,.022,.016,.012);eye.name="staff-eye-white";
   const pupil=sphere(eye,dark,x<0?.09:-.09,0,.76,.53,.78,.62);pupil.name="staff-eye-pupil";
   face.eyes.push(eye);
   const brow=sphere(head,cover,x,.052,.122,.024,.0065,.009);brow.rotation.z=x<0?.12:-.12;face.brows.push(brow);
  }
  const nose=sphere(head,skin,0,-.010,.129,.019+faceSeed*.009,.024+(1-faceSeed)*.008,.020);nose.name="staff-nose";
  if(medical){
   sphere(head,gloves,0,-.054,.116,.096,.043,.032);
   cube(head,paper,0,-.045,.145,.105,.010,.006);
  }else for(const side of [-1,1])face.mouth.push(sphere(head,dark,side*.010,-.062,.128,.015,.0045,.007));
  if(!medical&&identity.beard){const beard=sphere(head,cover,0,-.087,.077,.081,.033,.049);beard.name="staff-beard";}
  if(withGlasses){
   for(const x of [-eyeSpacing,eyeSpacing]){const frame=sphere(head,dark,x,.020,.132,.029,.023,.009);frame.name="staff-glasses-frame";}
   cube(head,dark,0,.024,.139,.026,.007,.008);
  }
 }
 const arms=[] as Limb[],legs=[] as Limb[];
 for(const side of [-1,1]){
  const pivot=new THREE.Group();pivot.position.set(side*.176*width,.778,0);body.add(pivot);
  // Extend the tapered sleeve through its hinge, then use a smaller rounded
  // bridge at the joint. The grip and accessories stay local to the wrist.
  sphere(pivot,coat,0,-.033,0,.061*shape.shoulder*cut.shoulder,.067,.066*shape.shoulder*cut.depth).name="staff-shoulder-volume";
  tube(pivot,coat,0,-.071,0,.060*shape.sleeve,.210,.064*shape.sleeve).name="staff-upper-sleeve";
  const joint=new THREE.Group();joint.position.y=-.158;pivot.add(joint);
  const bareForearm=outfit==="polo",forearmMaterial=bareForearm?skin:coat;
  sphere(joint,forearmMaterial,0,0,0,(bareForearm?.046:.051)*shape.sleeve,.052,.052*shape.sleeve).name="staff-elbow-volume";
  tube(joint,forearmMaterial,0,-.063,0,(bareForearm?.046:.053)*shape.sleeve,.197,.055*shape.sleeve).name="staff-forearm-volume";
  tube(joint,outfit==="polo"?skin:office?accent:gmp?trousers:coat,0,-.124,0,.049,.032,.051).name="staff-sleeve-cuff";
  if(side===-1&&details.accessory==="watch"){
   tube(joint,dark,0,-.111,0,.054,.023,.055).name="staff-watch-band";
   cube(joint,paper,0,-.111,.058,.032,.029,.010).name="staff-watch-face";
  }
  const end=new THREE.Group();end.position.y=-.144;joint.add(end);
  // Stylized mitten hand with a separate opposing thumb; preserve grip anchor.
  const palm=sphere(end,office?skin:gloves,0,-.021,.003,.038,.053,.031);palm.name="staff-hand-palm";palm.rotation.z=side*.09;
  const thumb=sphere(end,office?skin:gloves,-side*.029,-.006,.020,.018,.032,.021);thumb.name="staff-hand-thumb";thumb.rotation.z=-side*.43;
  arms.push({pivot,joint,end});
  const hip=new THREE.Group();hip.position.set(side*.078,.46,0);body.add(hip);
  tube(hip,trousers,0,-.086,0,.067*shape.sleeve,.250,.071*shape.sleeve).name="staff-thigh-volume";
  const knee=new THREE.Group();knee.position.y=-.19;hip.add(knee);
  sphere(knee,trousers,0,0,0,.056*shape.sleeve,.057,.058*shape.sleeve).name="staff-knee-volume";
  tube(knee,trousers,0,-.085,0,.054*shape.sleeve,.250,.057*shape.sleeve).name="staff-shin-volume";
  const ankle=new THREE.Group();ankle.position.y=-.20;knee.add(ankle);
  const shoe=sphere(ankle,boot,0,-.029,.038,.062,.039,.094);shoe.name="staff-shoe-"+details.shoe;
  if(details.shoe==="trainer")cube(ankle,paper,0,-.006,.061,.064,.009,.038).name="staff-trainer-laces";
  else if(details.shoe==="loafer")cube(ankle,dark,0,-.008,.052,.082,.011,.029).name="staff-loafer-strap";
  else if(details.shoe==="formal")sphere(ankle,boot,0,-.017,.087,.045,.024,.044).name="staff-formal-toecap";
  cube(ankle,office?paper:trousers,0,-.062,.035,.13,.016,.194).name="staff-shoe-sole";
  legs.push({pivot:hip,joint:knee,end:ankle});
 }
 // Accessories are attached to the palm, not the scene or torso.
 root.userData.qualification=badge;
 if(badge){
   const enamel=mat(badge==="qc"?"#4ba7e1":badge==="discovery"?"#9664c4":badge==="plant"?"#de753b":badge==="sterile"?"#49b89a":"#f3bf3e");
   cube(body,dark,-.075,.744,.125,.095,.095,.019).rotation.z=Math.PI/4;
   cube(body,enamel,-.075,.744,.139,.074,.074,.014).rotation.z=Math.PI/4;
   cube(body,paper,-.075,.744,.148,.029,.029,.009).name="qualification-badge";
 }
 const hand=arms[1]!.end;
 root.userData.handProp=repairKit&&role==="operator"?"kit":carry&&!gmp&&role!=="operator"?(role==="commercial"?"case":"board"):null;
 root.userData.repairKit=repairKit;
 if(repairKit&&role==="operator"){
   const kit=new THREE.Group();kit.name="maintenance-kit";arms[0]!.end.add(kit);
   const amber=mat("#EA9B32");
   cube(kit,dark,.034,-.09,.015,.106,.112,.202);
   cube(kit,amber,.034,-.056,.015,.112,.058,.21);
   cube(kit,paper,.094,-.075,.015,.012,.03,.058);
   for(const z of [-.034,.064])cube(kit,dark,.034,-.015,z,.018,.038,.015);
   cube(kit,dark,.034,.002,.015,.018,.016,.112);
 }
 if(carry&&!gmp&&(role==="scientist"||role==="clinical"||role==="qa"||role==="regulatory")){
  const prop=new THREE.Group();prop.position.set(0,-.045,.045);prop.rotation.x=-.24;hand.add(prop);
  cube(prop,role==="qa"||role==="regulatory"?paper:dark,0,0,0,.14,.18,.024);
  cube(prop,role==="qa"||role==="regulatory"?dark:accent,0,.046,.016,.11,.054,.009);
 }else if(carry&&!gmp&&role==="commercial"){
  cube(hand,dark,.016,-.105,.015,.095,.15,.17);
  cube(hand,accent,.016,-.032,.015,.052,.045,.055);
 }
 // Batch geometry is fixed at spawn. Keep the two writing props in the
 // same box batch as the uniform details and collapse them off duty.
 let notes:Notes|undefined;
 if(!gmp&&role!=="operator"){
  const book=new THREE.Group(),pencil=new THREE.Group();
  cube(book,accent,0,-.008,0,.32,.027,.207);
  cube(book,paper,0,.009,0,.308,.027,.196);
  cube(pencil,accent,0,.114,0,.022,.218,.022);
  cube(pencil,dark,0,.007,0,.014,.025,.014);
  book.scale.setScalar(0);pencil.scale.setScalar(0);body.add(book,pencil);
  notes={book,pencil};
 }
 const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.065,0),new THREE.MeshBasicMaterial({color:p.accent,toneMapped:false}));
 marker.position.y=1.28;marker.scale.setScalar(.78);root.add(marker);
 const rig={notes,root,body,head,arms:arms as [Limb,Limb],legs:legs as [Limb,Limb],marker,role,seed,face,motionStyle:DEFAULT_MOTION_STYLE};
 poseStaffRig(rig,"idle",0,0);
 return rig;
}
export function poseStaffRig(rig:StaffRig,pose:StaffRigPose,time:number,phase:number,ambient?:{gesture:IdleGesture;strength:number;task?:AmbientActivity|null;social?:SocialGesture|null;work?:WorkMotion|null;gait?:number}){
 const data=rig.root.userData;
 if(data.workContact||data.gestureCue){
  for(const arm of rig.arms){
   arm.joint.rotation.set(0,0,0);arm.end.rotation.set(0,0,0);
   for(const child of arm.end.children)if(child.userData.restoreAfterContact){child.scale.copy(child.userData.restoreAfterContact);delete child.userData.restoreAfterContact;}
  }
  if(rig.notes){rig.notes.book.scale.setScalar(0);rig.notes.pencil.scale.setScalar(0);}
  rig.body.position.z=0;
 }
 data.workContact=undefined;
 data.chairGrip=undefined;
 const resting=pose==="resting";
 const walking=pose==="walking",working=pose==="working"||pose==="support",ready=pose==="ready";
 const gait=walking?Math.max(0,Math.min(1,ambient?.gait??1)):0;
 const style=rig.motionStyle;
 const cue=walking||resting?null:gestureCue(ambient?.task,style.idle);
 // Prefer the unoccupied arm unless the caller chose the target side.
 if(cue?.activity==="point"&&ambient?.task?.side===undefined&&rig.role!=="operator")cue.side=-1;
 data.gestureCue=cue;
 const s=Math.cos(phase)*gait,t=time*3+rig.seed*6.28;
 let lowest=Infinity;
 for(let i=0;i<2;i++){
  const sign=i===0?1:-1,leg=rig.legs[i]!,arm=rig.arms[i]!;
  const step=walking?staffLegSample(phase,i,style,gait):null;
  const hip=step?.hip??0,knee=step?.knee??0;
  leg.pivot.rotation.set(hip,0,0);leg.joint.rotation.x=knee;leg.end.rotation.x=-hip-knee;
  lowest=Math.min(lowest,.46-.19*Math.cos(hip)-.20*Math.cos(hip+knee)-.07);
  const handheld=rig.role!=="operator"&&rig.role!=="commercial"&&i===1;
  arm.pivot.position.z=0;
  arm.pivot.rotation.set(walking?(handheld?-.32:-sign*s*.33*style.arm):working?(i===0?-.44:-.57)+Math.sin(t+i)*.075:ready?-.17:0,0,(i===0?1:-1)*.075);
  arm.joint.rotation.x=walking?(handheld?-.52:-.12):working?-.64+(i===1?Math.sin(t*1.6)*.12:0):ready?-.3:0;
 }
 rig.body.position.y=-lowest;rig.body.rotation.x=0;
 rig.head.rotation.set(working?.14+Math.sin(t)*.025:0,walking?Math.sin(phase*.5)*style.head*gait:Math.sin(t*.35)*.035*style.idle,0);
 const idle=pose==="idle"||pose==="waiting"||pose==="blocked"||resting;
 if(idle&&ambient){
  const k=ambient.strength,breathe=Math.sin(time*1.9+rig.seed*6.28);
  rig.body.rotation.z=.035*breathe;
  rig.head.rotation.y+=ambient.gesture==="look"?.58*k:0;
  rig.head.rotation.x+=!cue&&ambient.gesture==="check"?.28*k:0;
  if(ambient.social&&!resting){
   const {kind,strength:k,phase}=ambient.social;
   const strength=Math.min(1,k*style.idle),hand=rig.arms[0]!;
   if(kind==="greet"||kind==="farewell"){
    hand.pivot.rotation.set(-.86*strength,0,.35*strength);
    hand.joint.rotation.x=(-1.12+.19*Math.sin(phase))*strength;
    rig.head.rotation.x=.10*Math.sin(phase*.55)*strength;
   }else if(kind==="speak"){
    hand.pivot.rotation.set((-.52+.17*Math.sin(phase))*strength,0,.24*strength);
    hand.joint.rotation.x=(-.8+.16*Math.sin(phase*1.3))*strength;
    rig.head.rotation.x=.07*Math.sin(phase*.7)*strength;
   }else{
    rig.head.rotation.x=.18*Math.max(0,Math.sin(phase*1.25))*strength;
    rig.arms[1]!.joint.rotation.x=-.17*strength;
   }
  }else if(ambient.task&&!resting){
   const {activity,strength:k,phase}=ambient.task;
   const pulse=Math.sin(phase),fine=Math.sin(phase*1.7);
   const left=rig.arms[0]!,right=rig.arms[1]!;
   switch(activity){
    case "gloves":
     left.pivot.rotation.set(-.65*k,0,.24*k);right.pivot.rotation.set(-.62*k,0,-.24*k);
     left.joint.rotation.x=(-.95+.13*pulse)*k;right.joint.rotation.x=(-.85-.12*pulse)*k;rig.head.rotation.x=.22*k;break;
    case "inspect":
     left.pivot.rotation.x=-.8*k;left.joint.rotation.x=(-.35+.1*pulse)*k;
     right.pivot.rotation.x=-.25*k;right.joint.rotation.x=-.35*k;rig.head.rotation.x=.13*k;rig.head.rotation.y=.22*pulse*k;break;
    case "organize":
     left.pivot.rotation.x=(-.42+.18*pulse)*k;right.pivot.rotation.x=(-.42-.18*pulse)*k;
     left.joint.rotation.x=-.48*k;right.joint.rotation.x=-.48*k;rig.head.rotation.x=.22*k;break;
    case "phone":
     right.pivot.rotation.x=-.38*k;right.joint.rotation.x=-2.1*k;rig.head.rotation.z=.14*k;
     left.pivot.rotation.x=(-.2+.08*pulse)*k;left.joint.rotation.x=-.35*k;break;
    case "record":case "notes":
     right.pivot.rotation.x=-.64*k;right.joint.rotation.x=-1.05*k;
     left.pivot.rotation.set(-.7*k,0,.24*k);left.joint.rotation.x=(-.85+.11*fine)*k;rig.head.rotation.x=.30*k;break;
    case "review":case "read":
     right.pivot.rotation.x=-.68*k;right.joint.rotation.x=-1.15*k;
     left.pivot.rotation.x=(activity==="review"?-.42:-.18)*k;left.joint.rotation.x=(activity==="review"?-.72:-.2)*k;
     rig.head.rotation.x=.33*k;rig.head.rotation.y=.1*pulse*k;break;
   }
  }else if(ambient.gesture==="check"){
   const hand=rig.role==="operator"?0:1;
   rig.arms[hand]!.pivot.rotation.x=-.58*k;rig.arms[hand]!.joint.rotation.x=-1.05*k;
   rig.arms[1-hand]!.pivot.rotation.x=-.18*k;
  }else if(ambient.gesture==="stretch"){
   for(const arm of rig.arms){arm.pivot.rotation.x=.22*k;arm.joint.rotation.x=-.27*k;}
  }else{
   rig.arms[0].pivot.rotation.x=.045*breathe*style.idle;rig.arms[1].pivot.rotation.x=-.045*breathe*style.idle;
  }
 }else rig.body.rotation.z=0;
 const motion=working?ambient?.work??null:null;
 data.workSample=undefined;
 if(motion){
  const m=sampleWorkMotion(motion,time,rig.seed);
  if(!cue)data.workSample=m;
  for(let i=0;i<2;i++){
   const arm=rig.arms[i]!;
   arm.pivot.rotation.set(m.shoulder[i]!,0,m.spread[i]!);
   arm.joint.rotation.x=m.elbow[i]!;
   // Keep the handle upright while the free hand works. The writing
   // board has a higher reading position and remains attached to L.
   if(!cue){
    if((i===0&&data.handProp==="kit")||(i===1&&data.handProp==="case")){
     arm.pivot.rotation.set(-.05,0,i===0?-.12:.12);
     arm.joint.rotation.x=-.06;
    }else if(i===1&&data.handProp==="board"){
     arm.pivot.rotation.set(-.5+.055*m.gaze,0,-.08);
     arm.joint.rotation.x=-1.05-.08*m.gaze;
    }
   }
   // Procedural fallback only. Roll the shoulder forward by the depth lost
   // along each shortened segment, keeping the wrist on the old control plane.
   const s=arm.pivot.rotation.x,e=arm.joint.rotation.x,d=arm.pivot.rotation.z;
   const upper=.19+arm.joint.position.y,lower=.172+arm.end.position.y;
   arm.pivot.position.z=-Math.sin(s)*Math.cos(d)*(upper+lower*Math.cos(e))-Math.cos(s)*lower*Math.sin(e);
  }
  rig.head.rotation.x=m.headPitch;rig.head.rotation.y=m.headYaw;
  // Lean at the neck instead of rotating the grounded leg hierarchy.
  rig.head.rotation.x+=m.lean;
 }
 if(cue)poseGesture(rig,cue);
 rig.root.userData.workMotion=motion;
 if(resting){rig.head.rotation.x=.06+Math.sin(time*1.7+rig.seed)*.035;for(const arm of rig.arms){arm.pivot.rotation.x=-.12;arm.joint.rotation.x=-.24;}}
 rig.marker.position.y=1.28;
 rig.root.userData.seatedActivity=null;rig.root.userData.seatBlend=0;rig.root.userData.seatKind=null;
 rig.root.userData.counterKind=null;rig.root.userData.counterBlend=0;
 rig.root.userData.pose=pose;
 rig.root.userData.ambientGesture=idle?ambient?.gesture??"rest":null;
 rig.root.userData.ambientActivity=cue?.activity??(idle&&!resting?ambient?.task?.activity??null:null);
 const interacting=(idle&&!resting)||!!cue;
 rig.root.userData.socialGesture=interacting?ambient?.social?.kind??null:null;
 rig.root.userData.socialPartner=interacting?ambient?.social?.partnerId??null:null;
 if(cue?.activity==="seek")data.socialSpeech=callForHelp(cue.phase)*cue.strength;
 else if(interacting&&ambient?.social?.kind==="speak"){
  const {strength,phase}=ambient.social;
  data.socialSpeech=Math.min(1,strength*(.35+.65*Math.abs(Math.sin(phase*1.7))));
 }else data.socialSpeech=0;
 rig.root.userData.reaction=null;
}

/** Contact pose layered on the ordinary rest rig, without changing simulation. */
export function poseSeatedStaff(rig:StaffRig,kind:SeatKind,height:number,blend:number,time:number,reduced=false,progress?:number,drink=false,player=0){
 poseStaffRig(rig,"resting",reduced?0:time,0);
 const b=Math.max(0,Math.min(1,blend)),legs=seatedLegs(height,b);
 rig.body.position.y=legs.bodyY;
 for(const leg of rig.legs){leg.pivot.rotation.x=legs.hip;leg.joint.rotation.x=legs.knee;leg.end.rotation.x=legs.ankle;}
 const a=seatedActivity(kind,reduced?0:time,rig.seed,progress,drink),eat=reduced?0:a.eat*b,sip=reduced?0:a.sip*b;
 const settle=reduced?0:a.settle*b,look=reduced?0:a.look*b;
 rig.arms[0].pivot.rotation.x=-.30*b-.36*eat;
 rig.arms[0].joint.rotation.x=-.48*b-1.10*eat;
 rig.arms[1].pivot.rotation.x=-.28*b-.33*sip;
 rig.arms[1].joint.rotation.x=-.45*b-1.28*sip;
 // Couch gestures do not move the hip, feet or furniture anchors.
 rig.arms[0].pivot.rotation.x-=.16*settle;rig.arms[1].joint.rotation.x-=.18*settle;
 rig.head.rotation.x=.07*b+.12*eat-.09*sip-.08*settle;
 rig.head.rotation.y=(rig.seed<.5?-1:1)*.34*look;
 rig.marker.position.y=1.28+legs.bodyY;
 if(kind==="lesson"||kind==="tavolo-gioco"){
   rig.root.userData.pose="working";
   rig.head.rotation.x=.18;
   for(const arm of rig.arms){arm.pivot.rotation.x=-.93;arm.joint.rotation.x=-.65;}
 }
 const data=rig.root.userData;
 data.seatKind=kind;
 data.seatBlend=b;
 data.seatTime=reduced?0:time;
 data.player=player;
 data.seatLift=sip+eat;
 data.seatedActivity=b>.95?(kind==="tavolo-gioco"?"play":kind==="recovery"?"recover":kind==="lesson"?"study":kind==="angolo-lettura"?"read":kind==="tavolo-mensa"&&progress!==undefined?drink?"drink":"eat":reduced?"relax":a.gesture):null;
}

export type CounterKind="espresso"|"banco-rapido"|"cabinato";

/** Stay on both feet while taking a short break, serving or using a stick. */
export function poseCounterStaff(rig:StaffRig,kind:CounterKind,blend:number,time:number,reduced=false,progress=.5,player=0){
 const cup=kind==="banco-rapido",t=reduced?0:time;
 poseStaffRig(rig,cup?"resting":"working",t,0);
 const data=rig.root.userData;
 data.counterKind=kind;
 data.counterBlend=Math.min(1,Math.max(0,blend));
 data.seatTime=t;
 data.player=player;
 data.seatLift=cup&&!reduced?seatedActivity("tavolo-mensa",t,rig.seed,progress,true).sip:0;
 if(cup){
   rig.arms[1].joint.rotation.x-=data.counterBlend*(.8+data.seatLift*.5);
   rig.arms[1].pivot.rotation.x-=data.counterBlend*.4;
 }
}

/** Small one-handed expressive beat; does not displace the body or a held prop. */
export function applyStaffReaction(rig:StaffRig,reaction:{kind:StaffReaction;strength:number}|null){
 rig.root.userData.reaction=null;
 if(!reaction||!["idle","waiting","blocked"].includes(rig.root.userData.pose)||rig.root.userData.socialGesture||rig.root.userData.ambientActivity||(rig.root.userData.seatBlend??0)>0)return;
 const k=Math.min(1,reaction.strength*rig.motionStyle.idle),hand=rig.arms[0]!;
 if(reaction.kind==="concern"){hand.pivot.rotation.x=-.42*k;hand.joint.rotation.x=-.65*k;rig.head.rotation.z=.10*k;}
 else if(reaction.kind==="fatigue"){rig.head.rotation.x+=.18*k;hand.pivot.rotation.x=-.12*k;}
 else{hand.pivot.rotation.x=-.53*k;hand.joint.rotation.x=-.95*k;rig.head.rotation.x-=.08*k;}
 rig.root.userData.reaction=reaction.kind;
}

/** Face joints only: never replace task, seated or gait choreography. Hidden PPE
 * faces have no eyes/mouth to animate, so use the existing head joint instead. */
export function applyStaffExpression(rig:StaffRig,expression:Expression,time:number,profile:Personality,reduced=false){
 const sample=expressionSample(expression,time,rig.seed,profile,reduced);
 for(const eye of rig.face.eyes)eye.scale.y=.016*sample.eye;
 for(let i=0;i<rig.face.brows.length;i++){
  const sign=i===0?-1:1,brow=rig.face.brows[i]!;
  const cue=rig.root.userData.gestureCue;
  const reading=rig.root.userData.workSample;
  const browTilt=cue?.activity==="seek"?-.21*cue.strength:cue?.activity==="wrist"?.115*cue.strength:
    reading ? reading.press*.045+sign*reading.gaze*.055 : 0;
  brow.rotation.z=-sign*(.12+sample.brow+(reduced?0:browTilt));
 }
 for(let i=0;i<rig.face.mouth.length;i++){
  const sign=i===0?-1:1,mouth=rig.face.mouth[i]!;
  const speech=reduced?0:Number(rig.root.userData.socialSpeech??0);
  mouth.rotation.z=sign*sample.mouth;mouth.position.y=-.062+Math.abs(sample.mouth)*.006;mouth.scale.y=.0045*(1+1.5*speech);
 }
 if(!reduced&&["idle","waiting","blocked"].includes(rig.root.userData.pose))rig.head.rotation.x+=sample.tilt;
 rig.root.userData.expression=expression;
}

export type StaffPoseSnapshot={rig:StaffRig;head:[number,number,number];arms:number[][];legs:number[][];seated:boolean;walking:boolean;x?:number;z?:number;height:number};
function explicitPose(rig:StaffRig){
 const data=rig.root.userData;
 return (data.seatBlend??0)>0||!!data.workContact||!!data.gestureCue;
}
export function captureStaffPose(rig:StaffRig):StaffPoseSnapshot{
 const origin=rig.root.parent?.position;
 return {rig,x:origin?.x,z:origin?.z,height:rig.body.position.y,
  head:[rig.head.rotation.x,rig.head.rotation.y,rig.head.rotation.z],
  arms:rig.arms.map(a=>[a.pivot.rotation.x,a.pivot.rotation.z,a.joint.rotation.x,a.pivot.position.z]),
  legs:rig.legs.map(l=>[l.pivot.rotation.x,l.joint.rotation.x,l.end.rotation.x]),
  seated:explicitPose(rig),walking:rig.root.userData.pose==="walking"};
}

// Only attached campus rigs have a world-space displacement and a frame clock.
// The batch shares the skin's contact curve while solving its own leg lengths.
function poseTravel(rig:StaffRig,from:StaffPoseSnapshot,dt:number,reduced:boolean){
 const group=rig.root.parent;
 if(!group||!rig.root.visible||from.x===undefined||from.z===undefined||(!dt&&!reduced))return;
 const dx=group.position.x-from.x,dz=group.position.z-from.z;
 const speed=dt>0&&!reduced?Math.hypot(dx,dz)/dt:0;
 const style=rig.motionStyle;
 // Match the skin's 2× cadence ceiling even at 4×. The batch sees physical
 // displacement, not the playback multiplier (one corridor at 1× is 5.76/s).
 const target=Math.min(1,speed/.9),rate=THREE.MathUtils.clamp(speed/5.76,1,2);
 const frequency=Math.min(speed/(4*staffHalfStride(style,target)),2.15*style.cadence*rate,.23/Math.max(.001,dt));
 const length=frequency>0?Math.min(.17,speed/(4*frequency)):.04;
 const state=rig.travel??={phase:0,gait:0,reach:0,duty:.5};
 if(!from.walking||reduced){
  state.phase=reduced?0:rig.seed<.5?.25:.75;
  state.gait=0;state.reach=.04;state.duty=.5;
 }
 const phase=state.phase=(state.phase+frequency*dt)%1;
 const gait=state.gait=THREE.MathUtils.damp(state.gait,target,24,dt);
 const reach=state.reach=THREE.MathUtils.damp(state.reach,length,24,dt);
 const duty=state.duty=THREE.MathUtils.damp(state.duty,travelDuty(speed,frequency,length),24,dt);
 const start=(.5-duty)/2;
 const support=(phase+1-start)%.5;
 const flight=duty<.49?Math.max(0,(support-duty)/(.5-duty)):0;
 const turn=(rig.walkFocus??Math.atan2(dx,dz))-group.rotation.y;
 const lead=THREE.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.42,.42)*gait;
 const swing=Math.cos(phase*2*Math.PI)*gait;
 rig.head.rotation.set(.04*gait,lead+swing*style.head,-.12*lead);
 rig.body.position.y=-.01-.035*gait+.04*gait*Math.sin(Math.PI*flight)**2;
 for(let i=0;i<2;i++){
  const leg=rig.legs[i]!,arm=rig.arms[i]!;
  const step=travelLeg((phase+1+i*.5-start)%1,duty,reach);
  const down=.39+rig.body.position.y-step.lift*gait*style.knee;
  const knee=Math.acos(THREE.MathUtils.clamp((step.z**2+down**2-.19**2-.20**2)/(2*.19*.20),-1,1));
  const hip=Math.atan2(-step.z,down)-Math.atan2(.20*Math.sin(knee),.19+.20*Math.cos(knee));
  leg.pivot.rotation.x=hip;leg.joint.rotation.x=knee;leg.end.rotation.x=step.pitch*gait-hip-knee;
  // Counter-swing only a free arm. Keep a toolbox, briefcase or tablet steady.
  const loaded=i===0?rig.root.userData.repairKit:rig.role!=="operator"&&rig.root.userData.attire!=="gmp";
  if(loaded&&i===1&&rig.role!=="commercial")continue;
  const stride=i===0?swing:-swing;
  arm.pivot.rotation.x=loaded?-.05:stride*.45*style.arm;
  arm.joint.rotation.x=loaded?-.10:-.17-.15*gait+.1*stride;
 }
}
/** Blend actual joint angles, not positions, with grounded soles.
 * Seating, gestures and equipment grips already blend at their own targets. */
export function blendStaffPose(rig:StaffRig,from:StaffPoseSnapshot,dt:number,reduced=false){
 if(from.rig!==rig||explicitPose(rig))return;
 const walking=rig.root.userData.pose==="walking";
 if(walking)poseTravel(rig,from,dt,reduced);
 if(from.seated||reduced)return;
 const w=poseBlendWeight(dt);
 rig.head.rotation.set(blendAngle(from.head[0],rig.head.rotation.x,w),blendAngle(from.head[1],rig.head.rotation.y,w),blendAngle(from.head[2],rig.head.rotation.z,w));
 let lowest=Infinity;
 for(let i=0;i<2;i++){
  const arm=rig.arms[i]!,a=from.arms[i]!,leg=rig.legs[i]!,l=from.legs[i]!;
  arm.pivot.position.z+=(a[3]!-arm.pivot.position.z)*(1-w);
  arm.pivot.rotation.x=blendAngle(a[0]!,arm.pivot.rotation.x,w);
  arm.pivot.rotation.z=blendAngle(a[1]!,arm.pivot.rotation.z,w);
  arm.joint.rotation.x=blendAngle(a[2]!,arm.joint.rotation.x,w);
  // Avoid phase lag on the planted leg during sustained walking. Blend only transitions.
  const legWeight=from.walking&&walking&&dt>0?1:w;
  const hip=blendAngle(l[0]!,leg.pivot.rotation.x,legWeight),knee=blendAngle(l[1]!,leg.joint.rotation.x,legWeight);
  const ankle=THREE.MathUtils.lerp(l[2]!,leg.end.rotation.x,legWeight),pitch=hip+knee+ankle;
  leg.pivot.rotation.x=hip;leg.joint.rotation.x=knee;leg.end.rotation.x=ankle;
  // Lowest corner of the .194-deep shoe sole, centered .035 ahead of the ankle.
  const drop=Math.abs(pitch)<1e-6?.07:.07*Math.cos(pitch)+(pitch>0?.132:-.062)*Math.sin(pitch);
  lowest=Math.min(lowest,.46-.19*Math.cos(hip)-.20*Math.cos(hip+knee)-drop);
 }
 // Idle is a small roll around the body origin. Allow for the outside edge
 // of the shoe (.078 from the centre plus half the sole width).
 const floor=-lowest+.143*Math.abs(rig.body.rotation.z);
 if(!walking&&!from.walking)rig.body.position.y=floor;
 else rig.body.position.y=Math.max(floor,from.walking&&walking&&dt>0?rig.body.position.y:THREE.MathUtils.lerp(from.height,rig.body.position.y,w));
}
