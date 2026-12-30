import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import type {SeatKind} from "./staffSeat.ts";

type Item="cup"|"snack"|"book"|"pencil";
type State={seatKind?:SeatKind;seatBlend?:number;seatLift?:number;seatTime?:number;seatedActivity?:string};
const V=T.Vector3,Q=T.Quaternion;
export const seatedWithFreeHands=(s:State)=>!!s.seatKind&&s.seatKind!=="tavolo-gioco"&&(s.seatBlend??0)>.25;

// A single vertex-coloured draw per visible prop. The layer owns the geometry,
// so changing seats or leaving the campus does not strand any GPU resources.
function buildItem(type:Item){
 const parts:T.BufferGeometry[]=[];
 function part(geometry:T.BufferGeometry,hex:number,x:number,y:number,z:number,rx=0,ry=0,rz=0){
  const g=geometry.index?geometry.toNonIndexed():geometry;
  const rgb=new T.Color(hex),colors=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
  g.setAttribute("color",new T.BufferAttribute(colors,3));
  g.deleteAttribute("uv");
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  parts.push(g);
 }
 function block(w:number,h:number,d:number,r:number,c:number,x:number,y:number,z:number,rz=0){
  part(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,0,0,rz);
 }
 const ivory=0xffefc6,red=0xe04a30,teal=0x11818a,ink=0x193454;
 if(type==="cup"){
  part(new T.CylinderGeometry(.053,.042,.101,18),teal,0,0,0);
  part(new T.CylinderGeometry(.054,.054,.011,18),ivory,0,.048,0);
  part(new T.CylinderGeometry(.046,.046,.006,18),0x6a371f,0,.052,0);
  part(new T.TorusGeometry(.031,.01,6,14),ivory,.055,.003,0);
  block(.026,.028,.009,.003,0xffbb39,0,.003,.047,.785);
 }else if(type==="snack"){
  // A small focaccia cut in half with visible layers.
  for(const [w,h,y,color] of [[.147,.038,.034,0xe68c2b],[.148,.013,.012,0xf7cd65],[.154,.013,0,0xb83424],[.16,.016,-.012,0x65b23e],[.146,.028,-.031,0xd58432]]){
   block(w,h,.084,.013,color,0,y,0);
  }
  for(const x of [-.04,.02,.048])block(.02,.004,.008,.001,ivory,x,.054,.011);
 }else if(type==="book"){
  for(const s of [-1,1]){
   const x=.077*s;
   block(.164,.019,.184,.006,red,x,0,0,.19*s);
   block(.15,.024,.17,.004,ivory,x,.017,0,.19*s);
   for(let i=0;i<5;i++)block(i===4?.069:.11,.002,.006,0,i===0?teal:ink,x,.03,.056-i*.023,.19*s);
  }
  block(.02,.015,.187,.005,0xa62421,0,-.013,0);
  block(.013,.005,.203,0,teal,0,.017,-.01);
 }else{
  part(new T.CylinderGeometry(.011,.011,.197,8),0xfcb522,0,.124,0);
  part(new T.CylinderGeometry(.011,.001,.027,8),0x49332c,0,.0135,0);
  part(new T.CylinderGeometry(.012,.012,.02,8),0xa2c3c4,0,.215,0);
  part(new T.CylinderGeometry(.011,.011,.018,8),red,0,.233,0);
 }
 const result=mergeGeometries(parts,false)!;
 for(const p of parts)p.dispose();
 return result;
}
export class SeatItems{
 readonly shapes=new Map<Item,T.BufferGeometry>();
 private readonly material=new T.MeshStandardMaterial({vertexColors:true,roughness:.65});
 get(type:Item){
  let geometry=this.shapes.get(type);
  if(!geometry){geometry=buildItem(type);this.shapes.set(type,geometry)}
  const m=new T.Mesh(geometry,this.material);
  m.name="seat-"+type;
  m.castShadow=true;
  return m;
 }
 dispose(){
  for(const g of this.shapes.values())g.dispose();
  this.shapes.clear();
  this.material.dispose();
 }
}

// Solve in the parent of the upper arm or thigh so nonuniform jacket and
// body scales are removed before using segment lengths. Bend toward the pole.
const base=new V(),offset=new V(),axis=new V(),side=new V(),joint=new V(),tmp=new V();
const delta=new Q(),counter=new Q(),rotation=new Q(),inverse=new T.Matrix4();
function bend(a:T.Bone,b:T.Bone,c:T.Bone,goal:T.Vector3,pole:T.Vector3,weight:number){
 const l=b.position.length(),m=c.position.length();
 inverse.copy(a.parent!.matrixWorld).invert();
 base.copy(a.position);
 axis.copy(goal).applyMatrix4(inverse).sub(base);
 side.copy(pole).transformDirection(inverse);
 const span=T.MathUtils.clamp(axis.length(),Math.abs(l-m)+.0001,l+m-.0001);
 axis.normalize();
 side.addScaledVector(axis,-side.dot(axis)).normalize();
 const along=(l*l+span*span-m*m)/(2*span);
 joint.copy(axis).multiplyScalar(along).addScaledVector(side,Math.sqrt(Math.max(0,l*l-along*along)));
 // Preserve axial twist, then cancel both parent corrections at the wrist.
 rotation.copy(a.quaternion).multiply(b.quaternion).multiply(c.quaternion);
 tmp.copy(b.position).applyQuaternion(a.quaternion).normalize();
 delta.setFromUnitVectors(tmp,offset.copy(joint).normalize());
 counter.identity().slerp(delta,weight);
 a.quaternion.premultiply(counter);
 tmp.copy(c.position).applyQuaternion(b.quaternion).normalize();
 offset.copy(axis).multiplyScalar(span).sub(joint).normalize().applyQuaternion(delta.copy(a.quaternion).invert());
 delta.setFromUnitVectors(tmp,offset);
 b.quaternion.premultiply(counter.identity().slerp(delta,weight));
 c.quaternion.copy(a.quaternion).multiply(b.quaternion).invert().multiply(rotation);
 a.updateMatrixWorld(true);
}

export function seatPerformance(clone:T.Group,skeleton:T.Skeleton,pool:SeatItems){
 const bone=(id:string)=>skeleton.getBoneByName(id)!;
 const hips=bone("Hips"),mouth=bone("Mouth"),spine=bone("Spine"),head=bone("Head");
 const limbs=["L","R"].map(s=>({
  sole:new V(),thigh:bone("Thigh"+s),shin:bone("Shin"+s),foot:bone("Foot"+s),
  arm:bone("UpperArm"+s),elbow:bone("Forearm"+s),hand:bone("Hand"+s),finger:bone("Fingers"+s)
 }));
 const saved=[hips,spine,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow,l.hand])].map(b=>({b,q:new Q()}));
 const home=new V(),lip=new V(),grip=new V(),aim=new V(),pole=new V(),tip=new V();
 let prop:T.Mesh|undefined,posed=false;
 // A paused AnimationMixer need not rewrite unchanged keys. Always undo the
 // previous overlay before sampling it again, including during crossfades.
 function reset(){
  if(!posed)return;
  for(const {b,q} of saved)b.quaternion.copy(q);
  hips.position.copy(home);
  posed=false;
 }
 function pose(data:State,weight:number,reduced:boolean){
  const meal=data.seatKind==="tavolo-mensa",study=data.seatKind==="lesson",read=data.seatKind==="angolo-lettura";
  const kind=study?"pencil":read?"book":meal?(data.seatedActivity==="drink"?"cup":"snack"):null;
  if(prop&&(!data.seatedActivity||!kind||prop.name!=="seat-"+kind)){
   prop.removeFromParent();prop=undefined;
  }
  if(!seatedWithFreeHands(data)||!weight)return;
  if(kind&&data.seatedActivity&&!prop){prop=pool.get(kind);clone.add(prop)}
  for(const {b,q} of saved)q.copy(b.quaternion);
  home.copy(hips.position);posed=true;
  const t=reduced?0:data.seatTime??0,lift=reduced?0:data.seatLift??0;
  const reach=meal||study;
  const w=T.MathUtils.smoothstep(weight,.25,1);
  clone.updateWorldMatrix(true,true);
  const local=inverse.copy(clone.matrixWorld).invert();
  // Bring each shoe past the rounded lip of its chair, preserving height,
  // stance width, the stagger of the ankles and the original foot rotation.
  for(const j of limbs){
   j.sole.setFromMatrixPosition(j.foot.matrixWorld).applyMatrix4(local);
   j.sole.z+=(reach?.084:.139)*w;
   j.sole.applyMatrix4(clone.matrixWorld);
  }
  hips.position.y+=.062*w;
  hips.position.z+=(reach?.073:.109)*w;
  spine.rotateX((read?-.100:study?.057:meal?-.008-.086*lift:-.196)*w);
  if(read)head.rotateX(.218*w);
  else if(!reach)head.rotateX(.12*w);
  if(meal)head.rotateX((.036-.103*lift)*w);
  clone.updateMatrixWorld(true);
  lip.setFromMatrixPosition(mouth.matrixWorld).applyMatrix4(local);
  pole.set(0,0,1).transformDirection(clone.matrixWorld);
  for(const j of limbs)bend(j.thigh,j.shin,j.foot,j.sole,pole,w);
  if(!prop)return;
  prop.scale.setScalar(T.MathUtils.smoothstep(weight,.68,.99));
  prop.rotation.set(0,0,0);
  const wave=Math.sin(t*5.2);
  if(study){
   prop.position.set(-.059+.037*wave,.573,.327+.011*Math.sin(t*13));
   prop.rotation.set(-.45,0,.62+.072*wave);
  }else if(read){
   prop.position.set(0,.564+.008*wave,.306);
   prop.rotation.x=-.83+.024*wave;
  }else{
   const cup=kind==="cup";
   prop.position.set(cup?.11:-.104,cup?.638:.641,.274);
   prop.position.lerp(tip.set(lip.x+(cup?.012:-.014),lip.y-(cup?.049:.006),lip.z+(cup?.069:.054)),lift);
   prop.rotation.x=lift*(cup?-.68:.18);
  }
  for(const [i,j] of limbs.entries()){
   const sign=i===0?1:-1;
   if(study&&i===1)grip.set(-.04,.061,-.032).add(prop.position);
   else if(study)grip.set(.142,.609,.305);
   else if(read)grip.set(.146*sign,-.015,-.041).add(prop.position);
   else if((kind==="cup")===(i===0))grip.set(.075*sign,0,-.015).add(prop.position);
   else grip.set(.153*sign,.621,.27);
   // Aim the palm into the handle or the outside edge of the book.
   const dir=tip.set(-sign*(read?.25:.46),study?.22:.07,1).normalize();
   aim.copy(grip).addScaledVector(dir,-.053).applyMatrix4(clone.matrixWorld);
   pole.set(sign*.59,-1,-.28).transformDirection(clone.matrixWorld);
   bend(j.arm,j.elbow,j.hand,aim,pole,w);
   inverse.copy(j.hand.parent!.matrixWorld).invert();
   dir.transformDirection(clone.matrixWorld).transformDirection(inverse);
   tmp.copy(j.finger.position).normalize().applyQuaternion(j.hand.quaternion);
   delta.setFromUnitVectors(tmp,dir);
   j.hand.quaternion.premultiply(counter.identity().slerp(delta,w));
  }
 }
 return {pose,reset};
}
