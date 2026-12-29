import * as THREE from "three";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import * as identities from "../src/tycoon/art/staffIdentity.ts";
import {staffGlbPalette,staffGlbProportions,staffGlbVisibility} from "../src/tycoon/art/staffGlbConfig.ts";
import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";
import {cameraOffset} from "../src/tycoon/art/cameraMath.ts";

const fps=24, cycle=22, stop=5*cycle;
const dt=1/fps;
const actors=[16,3,29].map(n=>{
 const id="cast"+n,name=n%2?"Giulia Costa":"Marco Riva";
 const {body}=identities.staffIdentity(id,name);
 const {bodyScaleZ}=staffGlbProportions(id,name);
 const shirt=staffGlbVisibility("operator",id,"campus",name).Outfit_Polo;
 const colors=staffGlbPalette("operator",id,"campus",name);
 // B1-P provides the comparison baseline and predates walk styles.
 const style=Reflect.get(identities,"staffWalkStyle")?.(id)??null;
 return {id,name,body,style,shirt,uniform:colors.slice(3,9),stride:.48*bodyScaleZ};
});

function agent(id,role,name,seed){
 const root=new THREE.Group(),group=new THREE.Group();
 root.userData={attire:"campus",pose:"walking"};
 return {id,role,name,group,rig:{root,seed,motionStyle:{cadence:1}},gait:1};
}

// Follow a curved path, rather than rotating a moving rig in place. Every
// operator takes an entire cycle in 22 frames, each at their own stride.
const smooth=THREE.MathUtils.smoothstep;
const heading=t=>-Math.PI/4*(smooth(t,13,28)+smooth(t,38,57)-2*smooth(t,81,109));
const path=[new THREE.Vector3()];
for(let t=1;t<=stop;t++){
 const yaw=heading(t-.5);
 path.push(path.at(-1).clone().add(new THREE.Vector3(Math.sin(yaw)/cycle,0,Math.cos(yaw)/cycle)));
}

async function setup(){
 const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.setSize(1080,900);
 document.body.append(renderer.domElement);
 const scene=new THREE.Scene(),batch=new THREE.Group();
 const light=createCampusLighting(scene);
 light.configure(renderer,"balanced");
 light.setRegion({minX:-3,maxX:3,minZ:-1,maxZ:3});
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xbadad9}));
 floor.receiveShadow=true;
 scene.add(floor,batch);
 scene.background=new THREE.Color(0xaccfcc);
 const layer=new StaffGlbLayer(batch);
 if(!await layer.load())throw Error("Staff GLB did not load");
 const people=actors.map(({id,name})=>agent(id,"operator",name,.015));
 const contact=new ContactShadows(scene,{opacity:.62,falloff:1.3,color:"#243148"});
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
 function frame(center,offset,span){
  camera.position.copy(center).add(offset);
  camera.lookAt(center);
  camera.top=span/2;
  camera.bottom=-camera.top;
  camera.right=span*.6;
  camera.left=-camera.right;
  camera.updateProjectionMatrix();
 }
 function draw(){
  light.invalidate();
  light.beforeRender(renderer,performance.now(),true);
  renderer.render(scene,camera);
  const {calls,triangles}=renderer.info.render;
  return {...layer.stats(),calls,renderTriangles:triangles,...renderer.info.memory};
 }
 const png=()=>renderer.domElement.toDataURL("image/png").split(",")[1];
 // Check actual skinned vertices, not a bind-pose box or a marker.
 function bounds(){
  const p=new THREE.Vector3();
  return batch.children.map(actor=>{
   const body=actor.getObjectByProperty("isSkinnedMesh",true);
   const mvp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(body.matrixWorld);
   const box=new THREE.Box3();
   for(let i=0;i<body.geometry.attributes.position.count;i++)box.expandByPoint(body.getVertexPosition(i,p).applyMatrix4(mvp));
   const {min,max}=box;
   return {id:body.userData.staffPickId,left:Math.floor(540*(1+min.x)),right:Math.ceil(540*(1+max.x)),
    top:Math.floor(450*(1-max.y)),bottom:Math.ceil(450*(1-min.y))};
  });
 }

 let last=-1;
 const mean=actors.reduce((a,b)=>a+b.stride,0)/actors.length;
 window.personality=(tick,measure)=>{
  if(tick<=last||tick>=180)throw Error("Render this timeline once, in chronological order");
  // A still and the same frame of a movie must include the same blend history.
  while(last<tick){
   last++;
   for(const [i,p] of people.entries()){
    const {stride}=actors[i];
    p.group.position.copy(path[Math.min(last,stop)]).multiplyScalar(stride);
    p.group.position.x+=(i-1)*.70-(stride-mean)*path.at(-1).x/2;
    p.group.rotation.y=heading(last);
    Object.assign(p.rig.root.userData,{pose:last<stop?"walking":"idle",
     socialGesture:last<123?null:last<148?"listen":"greet"});
   }
   layer.update(people,last?dt:0,false,1);
  }
  // Suppress only the floating role badges in the close inspection.
  for(const actor of batch.children)for(const child of actor.children)if(child.isMesh)child.visible=false;
  contact.update(people.map(({group:{position:{x,z}}})=>({x,z,y:.003,width:.72,depth:.61})));
  const target=path[Math.min(tick,stop)].clone().multiplyScalar(mean);
  target.y=.62;
  target.x-=.05;
  frame(target,new THREE.Vector3(0,1.35,8),1.94);
  const stats=draw();
  const result={stats,bounds:measure?bounds():null,png:png()};
  if(measure&&tick===32){
   for(const actor of batch.children)for(const child of actor.children)if(child.isMesh)child.visible=true;
   const offset=cameraOffset(Math.PI/4);
   frame(target,new THREE.Vector3(offset.x,offset.y,offset.z),13);
   result.map={stats:draw(),bounds:bounds(),png:png()};
  }
  return result;
 };

 // Keep all 120 bodies, markers and shadows in view. Measure stable GPU
 // resource counts across outfit swaps, then release the entire population.
 window.stress=()=>{
  contact.dispose();
  light.setRegion({minX:-7,maxX:7,minZ:-4,maxZ:4});
  frame(new THREE.Vector3(0,.6,0),new THREE.Vector3(0,6,9),11.8);
  const roles=["operator","scientist","clinical","qa","commercial","regulatory"];
  const agents=Array.from({length:120},(_,i)=>{
   const p=agent("crew-"+i,roles[i%6],undefined,i/120);
   p.group.position.set((i%15-7)*.8,0,(Math.floor(i/15)-3.5)*.9);
   p.group.rotation.y=(i%5)*.4-.8;
   return p;
  });
  const capture=group=>{
   layer.update(group,dt,false,1);
   return draw();
  };
  const empty=capture([]),swaps=[];
  for(let turn=0;turn<12;turn++){
   for(const [i,p] of agents.entries()){
    p.rig.root.userData.attire=turn%2?(i%3?"lab":"gmp"):"campus";
    p.rig.root.userData.pose=(turn+i)%2?"walking":"working";
    p.group.position.x+=.025;
   }
   swaps.push(capture(agents));
  }
  const image=png(),end=capture([]);
  layer.dispose();
  light.dispose();
  floor.geometry.dispose();
  floor.material.dispose();
  renderer.dispose();
  return {empty,swaps,end,png:image};
 };
 window.cast=actors;
}
setup();
