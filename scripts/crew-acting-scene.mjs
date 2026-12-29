import * as THREE from "three";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createCampusLighting} from "../src/tycoon/art/campusLighting.ts";
import {staffGlbProportions} from "../src/tycoon/art/staffGlbConfig.ts";

function actor(n,role,attire,seed,x,yaw){
 const id="cast"+n,name=n%2?"Giulia Costa":"Marco Riva";
 const root=new THREE.Group(),group=new THREE.Group();
 group.position.x=x;
 group.rotation.y=yaw;
 root.userData={attire,pose:"idle"};
 const stride=.48*staffGlbProportions(id,name).bodyScaleZ;
 return {id,name,role,rig:{root,seed},group,stride};
}

const greeters=[actor(13,"operator","campus",.17,-.278,.195),actor(4,"operator","campus",.45,.337,-.36)];
const portrait=actor(9,"operator","campus",.24,0,-.18);
const reader=actor(8,"qa","lab",.55,0,-.55);
const courier=actor(16,"commercial","campus",.21,0,-.91);
const smooth=THREE.MathUtils.smoothstep;
function cue(tick){
 if(tick<96){
  const [a,b]=greeters.map(p=>p.rig.root.userData);
  a.socialGesture=tick<5?null:tick<37?"greet":tick<60?"speak":"listen";
  b.socialGesture=tick<29?"listen":tick<61?"greet":tick<72?"listen":"speak";
  return greeters;
 }
 if(tick<192){
  const a=portrait.rig.root.userData;
  a.socialGesture=tick<125?"speak":tick<151?"listen":null;
  a.expression=tick>=151&&tick<170?"tired":null;
  a.reaction=tick>=170?"satisfaction":null;
  return [portrait];
 }
 if(tick<240){
  reader.rig.root.userData.pose="working";
  reader.rig.root.userData.workMotion="inspect";
  return [reader];
 }
 courier.rig.root.userData.pose="walking";
 const distance=courier.stride*(tick-240)/24;
 courier.group.position.set(Math.sin(courier.group.rotation.y)*distance,0,Math.cos(courier.group.rotation.y)*distance);
 return [courier];
}

// This is an inspection set. The actors use the live staff layer. Hide
// the floating markers and add one softbox against a pale backdrop.
function backdrop(){
 const pixels=new Uint8Array(4*256);
 for(let i=0;i<256;i++){
  const t=i/255;
  pixels.set([220-55*t,238-32*t,226-8*t,255],i*4);
 }
 const texture=new THREE.DataTexture(pixels,1,256);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.magFilter=THREE.LinearFilter;
 texture.needsUpdate=true;
 return texture;
}

async function setup(){
 const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.setSize(1080,900);
 document.body.append(renderer.domElement);
 const scene=new THREE.Scene(),batch=new THREE.Group();
 scene.background=backdrop();
 const light=createCampusLighting(scene);
 light.configure(renderer,"balanced");
 light.setRegion({minX:-2,maxX:2,minZ:-1,maxZ:1});
 const softbox=new THREE.DirectionalLight(0xfff3df,1.18);
 softbox.position.set(-2,3,5);
 scene.add(batch,softbox);
 const layer=new StaffGlbLayer(batch);
 if(!await layer.load())throw Error("Staff GLB did not load");
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
 function frame(pivot,height,span,angle,pitch){
  const center=pivot.clone();
  center.y=height;
  camera.position.copy(center).add(new THREE.Vector3(Math.sin(angle)*8,pitch*8,Math.cos(angle)*8));
  camera.lookAt(center);
  camera.top=span/2;
  camera.bottom=-camera.top;
  camera.right=span*.6;
  camera.left=-camera.right;
  camera.updateProjectionMatrix();
 }
 function compose(n){
  const origin=new THREE.Vector3();
  if(n<96)return frame(origin,.804,1.14,-.045+.15*smooth(n,0,96),.09);
  if(n<192)return frame(origin,.987,.657,-.44+.47*smooth(n,96,189),.04);
  if(n<240)return frame(origin,.858,.895,.08-.31*smooth(n,192,239),.16);
  frame(courier.group.position,.745,1.137,-.42+.4*smooth(n,240,287),.08);
 }
 // Measure the animated head, hair and working hand(s) in screen pixels.
 // Full bodies extend below the crop in the conversation and portrait shots.
 function bounds(n){
  const point=new THREE.Vector3();
  const records=[];
  for(const actor of batch.children){
   const body=actor.getObjectByProperty("isSkinnedMesh",true);
   const {position,skinIndex,skinWeight}=body.geometry.attributes;
   const mvp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(body.matrixWorld);
   const parts={head:new THREE.Box3()};
   if(n<96)parts.wave=new THREE.Box3();
   if(n>=192)parts.grip=new THREE.Box3();
   const names=body.skeleton.bones.map(b=>b.name);
   for(let i=0;i<position.count;i++){
    let j=0;
    for(let k=1;k<4;k++)if(skinWeight.getComponent(i,k)>skinWeight.getComponent(i,j))j=k;
    const name=names[skinIndex.getComponent(i,j)];
    const area=name==="Head"?parts.head:/^(Hand|Fingers|Thumb)R$/.test(name)?parts.wave:
     /^(Hand|Fingers|Thumb)L$/.test(name)?parts.grip:null;
    if(area)area.expandByPoint(body.getVertexPosition(i,point).applyMatrix4(mvp));
   }
   for(const [part,{min,max}] of Object.entries(parts)){
    records.push({id:body.userData.staffPickId,part,left:Math.floor(540*(1+min.x)),right:Math.ceil(540*(1+max.x)),
     top:Math.floor(450*(1-max.y)),bottom:Math.ceil(450*(1-min.y))});
   }
  }
  return records;
 }
 let last=-1;
 window.acting=tick=>{
  if(tick<=last||tick>=288)throw Error("Run the timeline once in chronological order");
  // Carry the entire history of blinks and pose transitions into stills.
  while(last<tick){
   last++;
   layer.update(cue(last),last?1/24:0,false,1);
  }
  for(const actor of batch.children)for(const child of actor.children)if(child.isMesh)child.visible=false;
  compose(tick);
  light.invalidate();
  light.beforeRender(renderer,performance.now(),true);
  renderer.render(scene,camera);
  const png=renderer.domElement.toDataURL("image/png").split(",")[1];
  return {stats:layer.stats(),bounds:bounds(tick),png};
 };
}
setup();
