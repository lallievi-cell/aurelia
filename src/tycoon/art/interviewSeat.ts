import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, MathUtils, Mesh,
  MeshStandardMaterial, Quaternion, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { poseSeatedStaff, type StaffRig } from "./staffRig.ts";
import { poseServiceGesture } from "./staffServiceGesture.ts";

// The skinned Sit pose rests .231 above the floor, feet grounded. The front
// edge ends just behind the knees. Both chair and guest face local +Z.
const cushionTop=.231;

/** One transient, vertex-coloured mesh owned by the interview room. */
export function createInterviewSeat(chair:Vector3,angle:number){
  const parts:BufferGeometry[]=[];
  const frame=0x203e57,wood=0x9a5333,brass=0xe6a24e,piping=0xa9eddf;
  const sea=0x188c96,shade=0x116872,boot=0x1c2a3e;
  function paint(source:BufferGeometry,colour:number){
    const g=source.index?source.toNonIndexed():source;
    if(g!==source)source.dispose();
    const rgb=new Color(colour),colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
    g.setAttribute("color",new BufferAttribute(colors,3));
    g.deleteAttribute("uv");
    parts.push(g);
  }
  function pad(w:number,h:number,d:number,r:number,col:number,y:number,z:number,tilt=0){
    paint(new RoundedBoxGeometry(w,h,d,1,r).rotateX(tilt).translate(0,y,z),col);
  }
  const up=new Vector3(0,1,0),axis=new Vector3(),rotation=new Quaternion();
  function rod(x:number,y:number,z:number,u:number,v:number,w:number,r:number,col:number,cap=false){
    axis.set(u-x,v-y,w-z);
    const g=new CylinderGeometry(r,r,axis.length(),8,1,!cap);
    g.applyQuaternion(rotation.setFromUnitVectors(up,axis.normalize()));
    paint(g.translate((x+u)/2,(y+v)/2,(z+w)/2),col);
  }

  // Crossed supports, two low spreaders, ferrules and brass hinge pins.
  for(const s of [-1,1]){
    const x=s*.185,out=s*.215;
    rod(x,.018,-.179,x,.184,.128,.014,frame);
    rod(out,.018,.175,out,.183,-.143,.014,frame);
    rod(out,.18,-.143,out,.497,-.178,.014,frame);
    rod(out,.282,-.154,out,.324,-.159,.016,brass);
    rod(x,0,-.179,x,.031,-.179,.022,boot,true);
    rod(out,0,.175,out,.031,.175,.022,boot,true);
    rod(x,.107,-.004,s*.236,.107,-.004,.022,wood,true);
    rod(s*.236,.107,-.004,s*.242,.107,-.004,.012,brass,true);
  }
  rod(-.215,.066,.083,.215,.066,.083,.012,frame);
  rod(-.185,.063,-.096,.185,.063,-.096,.012,frame);
  pad(.454,.032,.336,.014,wood,.166,-.003);
  pad(.438,.04,.326,.019,shade,.194,.001);
  pad(.444,.011,.327,.005,piping,.202,.001);
  pad(.438,.034,.323,.016,sea,cushionTop-.017,.001);
  // A tilted lumbar pad and bright welt stay readable at gameplay zoom.
  pad(.47,.185,.045,.02,wood,.452,-.179,-.113);
  pad(.438,.165,.025,.012,piping,.454,-.158,-.113);
  pad(.42,.149,.034,.016,sea,.455,-.15,-.113);
  // The HR heart on the rear is visible when a rotated room hides the front.
  const icon=new BufferGeometry();
  const outline=[[0,-.046],[.045,.002],[.045,.024],[.032,.037],[.012,.037],
    [0,.025],[-.012,.037],[-.032,.037],[-.045,.024],[-.045,.002]];
  const positions:number[]=[];
  for(let i=0;i<outline.length;i++){
    const a=outline[i]!,b=outline[(i+1)%outline.length]!;
    positions.push(0,0,0,b[0]!,b[1]!,0,a[0]!,a[1]!,0);
  }
  icon.setAttribute("position",new BufferAttribute(new Float32Array(positions),3));
  icon.computeVertexNormals();
  paint(icon.rotateX(-.113).translate(0,.448,-.203),0xffcf89);

  const combined=mergeGeometries(parts,false)!;
  const geometry=mergeVertices(combined);
  for(const part of parts)part.dispose();
  combined.dispose();
  const seat=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.65}));
  seat.name="aurelia-interview-seat";
  seat.position.copy(chair);
  seat.rotation.y=angle;
  seat.castShadow=seat.receiveShadow=true;
  return seat;
}

/** The visit owns the approach, turn and chair position. A call first draws
 * the eyes to the recruiter, then the chin rises and dips before standing. */
export function poseInterviewSeat(rig:StaffRig,blend:number,time:number,reduced:boolean,call=0,side=0){
  poseServiceGesture(rig,null);
  const weight=MathUtils.clamp(blend,0,1);
  poseSeatedStaff(rig,"poltrona",cushionTop,weight,time,reduced);
  if(!reduced&&weight>.25&&call>0&&call<1){
    poseServiceGesture(rig,{kind:"confirm",progress:call,side});
  }
}
