import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type StaffArtRole="operator"|"scientist"|"qa"|"clinical"|"regulatory"|"commercial";
export type StaffArtPose="walking"|"blocked"|"idle"|"waiting"|"ready"|"working"|"support";
const palettes={
 operator:{coat:"#E7EEEB",pants:"#D8E5E3",trim:"#448D99",cap:"#E9EFEB",marker:"#53AFC5"},
 scientist:{coat:"#F5F1E6",pants:"#556B72",trim:"#3D8D77",cap:"#44484C",marker:"#55B68B"},
 qa:{coat:"#F3ECDD",pants:"#54616A",trim:"#B78942",cap:"#55453C",marker:"#E3B566"},
 clinical:{coat:"#7299B0",pants:"#506D87",trim:"#D1E4E8",cap:"#505B6B",marker:"#79A7D1"},
 regulatory:{coat:"#46535D",pants:"#39454D",trim:"#A591B5",cap:"#493D35",marker:"#B8A0D1"},
 commercial:{coat:"#426D66",pants:"#3D5555",trim:"#D1B788",cap:"#755640",marker:"#7CC0AD"}
} as const;
const hash=(id:string)=>[...id].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
export type StaffCharacter={group:THREE.Group;body:THREE.Group;head:THREE.Group;leftArm:THREE.Group;rightArm:THREE.Group;leftElbow:THREE.Group;rightElbow:THREE.Group;leftLegGroup:THREE.Group;rightLegGroup:THREE.Group;leftKnee:THREE.Group;rightKnee:THREE.Group;roleGem:THREE.Mesh;role:StaffArtRole;seed:number};
export function createStaffCharacter(id:string,role:StaffArtRole):StaffCharacter{
 const p=palettes[role],seed=hash(id),group=new THREE.Group(),body=new THREE.Group();
 group.name="aurelia-staff-character";group.userData={staffId:id,role};group.add(body);
 const clinical=["operator","scientist","qa","clinical"].includes(role);
 const material=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:.72});
 const coat=material(p.coat),pants=material(p.pants),trim=material(p.trim),cap=material(p.cap),shoe=material("#37464B"),skin=material(["#E9B99C","#B98262","#8A5845","#D39D77"][seed%4]!);
 const boxCache=new Map<string,THREE.BufferGeometry>(),sphereCache=new Map<number,THREE.BufferGeometry>();
 function box(parent:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material){
  const key=[w,h,d].join(":");let geo=boxCache.get(key);
  if(!geo){geo=new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.22);boxCache.set(key,geo);}
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
 }
 function ball(parent:THREE.Group,r:number,x:number,y:number,z:number,mat:THREE.Material,sx=1,sy=1,sz=1){
  let geo=sphereCache.get(r);if(!geo){geo=new THREE.SphereGeometry(r,12,8);sphereCache.set(r,geo);}
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;
 }
 box(body,.26,.34,.19,0,.60,0,coat);box(body,.24,.14,.18,0,.405,0,pants);
 box(body,.035,.28,.016,0,.61,.104,trim);
 box(body,.078,.054,.018,-.073,.69,.106,trim);
 if(role==="scientist"||role==="qa"){
  box(body,.115,.20,.16,-.061,.40,.018,coat);
  box(body,.115,.20,.16,.061,.40,.018,coat);
 }
 const head=new THREE.Group();head.position.set(0,.92,0);body.add(head);
 ball(head,.135,0,0,0,role==="operator"?cap:skin,.93,1.08,.94);
 if(role==="operator"){
  box(head,.19,.075,.045,0,.025,.113,trim);
  box(head,.16,.066,.037,0,-.055,.111,coat);
  box(head,.034,.062,.032,0,-.006,.131,coat);
 }else{
  ball(head,.135,0,.063,-.018,cap,1,.62,1);
  if(clinical)box(head,.19,.052,.045,0,.024,.116,trim);
  else {box(head,.024,.026,.014,-.044,.015,.127,shoe);box(head,.024,.026,.014,.044,.015,.127,shoe);}
 }
 const arm=(side:number)=>{
  const shoulder=new THREE.Group();shoulder.position.set(side*.167,.735,0);body.add(shoulder);
  box(shoulder,.089,.169,.10,0,-.083,0,coat);
  const elbow=new THREE.Group();elbow.position.y=-.168;shoulder.add(elbow);
  box(elbow,.079,.139,.088,0,-.07,0,coat);
  ball(elbow,.052,0,-.156,.009,clinical?trim:skin,.85,1,.9);
  return {shoulder,elbow};
 };
 const left=arm(-1),right=arm(1);
 const leg=(side:number)=>{
  const hip=new THREE.Group();hip.position.set(side*.072,.37,0);body.add(hip);
  box(hip,.105,.174,.11,0,-.087,0,pants);
  const knee=new THREE.Group();knee.position.y=-.174;hip.add(knee);
  box(knee,.09,.13,.09,0,-.065,0,pants);
  box(knee,.106,.066,.164,0,-.163,.031,role==="operator"?coat:shoe);
  return {hip,knee};
 };
 const l=leg(-1),r=leg(1);
 if(role==="scientist"||role==="clinical"||role==="qa"||role==="regulatory"){
  // Tool is a child of the hand's articulated forearm, never floating separately.
  box(right.elbow,.115,.155,.026,0,-.157,.054,shoe);
  box(right.elbow,.085,.118,.008,0,-.157,.071,role==="qa"||role==="regulatory"?coat:trim);
 }else if(role==="commercial")box(right.elbow,.09,.16,.145,.009,-.14,.043,shoe);
 const roleGem=new THREE.Mesh(new THREE.OctahedronGeometry(.068,0),new THREE.MeshBasicMaterial({color:p.marker,toneMapped:false}));
 roleGem.position.y=1.22;group.add(roleGem);
 return {group,body,head,leftArm:left.shoulder,rightArm:right.shoulder,leftElbow:left.elbow,rightElbow:right.elbow,leftLegGroup:l.hip,rightLegGroup:r.hip,leftKnee:l.knee,rightKnee:r.knee,roleGem,role,seed:seed%1000/100};
}
/** Pose the rig without changing its authoritative world-space root. */
export function poseStaffCharacter(a:StaffCharacter,pose:StaffArtPose,time:number,cycle:number,moving:boolean){
 const wave=Math.sin(cycle),phase=time*2.7+a.seed;
 a.body.position.y=0;a.body.rotation.set(0,0,0);a.head.rotation.set(0,0,0);
 a.leftArm.rotation.set(0,0,-.035);a.rightArm.rotation.set(0,0,.035);
 a.leftElbow.rotation.set(0,0,0);a.rightElbow.rotation.set(0,0,0);
 a.leftLegGroup.rotation.x=0;a.rightLegGroup.rotation.x=0;a.leftKnee.rotation.x=0;a.rightKnee.rotation.x=0;
 if(moving){
  a.body.position.y=.018*Math.abs(wave);a.body.rotation.x=.055;
  a.leftLegGroup.rotation.x=wave*.46;a.rightLegGroup.rotation.x=-wave*.46;
  a.leftKnee.rotation.x=Math.max(0,-wave)*.36;a.rightKnee.rotation.x=Math.max(0,wave)*.36;
  a.leftArm.rotation.x=-wave*.33;a.rightArm.rotation.x=wave*.33;
  a.leftElbow.rotation.x=-.12;a.rightElbow.rotation.x=-.12;
 }else if(pose==="working"||pose==="support"){
  a.body.rotation.x=.035;a.head.rotation.x=.12;
  a.leftArm.rotation.x=-.23;a.rightArm.rotation.x=-.32+.09*Math.sin(phase);
  a.leftElbow.rotation.x=-.44;a.rightElbow.rotation.x=-.55+.10*Math.sin(phase+.7);
 }else if(pose==="ready"){
  a.leftElbow.rotation.x=-.14;a.rightElbow.rotation.x=-.20;
 }else{
  a.head.rotation.y=pose==="blocked"?.20:Math.sin(phase*.35)*.065;
  a.leftArm.rotation.x=.025*Math.sin(phase);a.rightArm.rotation.x=-.025*Math.sin(phase);
 }
 a.roleGem.position.y=1.22;a.roleGem.rotation.y=time*.8;
}
