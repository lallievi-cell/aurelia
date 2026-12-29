import * as THREE from "three";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";

async function setup(){
 const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.setSize(1440,640);
 document.body.append(renderer.domElement);
 const scene=new THREE.Scene();
 const light=createCampusLighting(scene);
 light.configure(renderer,"balanced");
 light.setRegion({minX:-2,maxX:2,minZ:-1,maxZ:1});
 const camera=new THREE.OrthographicCamera(-1.85,1.85,.8222,-.8222,.1,80);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xbadad9}));
 floor.receiveShadow=true;
 scene.add(floor);
 scene.background=new THREE.Color(0xaccfcc);
 const batch=new THREE.Group();
 scene.add(batch);
 const layer=new StaffGlbLayer(batch);
 if(!await layer.load())throw Error("GLB did not load");
 const people=(window.wardrobeCheck?[
   [13,"operator","campus",-.05],
   [16,"commercial","campus",.46],
   [27,"scientist","campus",-.35],
   [5,"regulatory","campus",.16],
   [8,"qa","lab",-.42],
 ]:[
   [13,"operator","campus",-0.05],
   [16,"commercial","campus",.46],
   [19,"scientist","lab",-.35],
   [8,"qa","lab",.16],
   [4,"operator","gmp",-.42],
 ]).map(([n,role,attire,yaw],i)=>{
    const group=new THREE.Group(),root=new THREE.Group();
    root.userData={attire,pose:"idle"};
    group.position.x=(i-2)*.73; group.rotation.y=yaw;
    return {id:"cast"+n,name:n%2?"Giulia Costa":"Marco Riva",role,group,rig:{root,seed:.17+i*.139,motionStyle:{cadence:1}},gait:1,yaw};
 });
 const contact=new ContactShadows(scene,{opacity:.62,falloff:1.3,color:"#243148"});
 function step(dt){
  layer.update(people,dt,false,1);
 }
 step(0);
 // Hide only the floating game markers in the inspection studio.
 for(const actor of batch.children)for(const child of actor.children)if(child.isMesh)child.visible=false;
 window.studio=(view,tick)=>{
   const close=view==="faces", film=view==="film", dt=1/24;
   const t=tick*dt;
   const travel=film?THREE.MathUtils.clamp((t-4.25)*.68,0,1.7):0;
   const side=view==="walk"||(film&&t>=4.25&&t<6.75);
   const turn=film?THREE.MathUtils.smoothstep(t,3.8,4.25)*(1-THREE.MathUtils.smoothstep(t,6.75,7.23)):0;
   const positions=[];
   for(const [i,p] of people.entries()){
     const data=p.rig.root.userData;
     p.group.position.x=(i-2)*(close?.44:.73)+travel;
     p.group.rotation.y=film?THREE.MathUtils.lerp(p.yaw,Math.PI/2,turn):side?1.18:p.yaw;
     Object.assign(data,{pose:side?"walking":"idle",socialGesture:null,reaction:null,workMotion:null,ambientGesture:null});
     if(view==="action"||(film&&t<3.8))Object.assign(data,[
      {socialGesture:t<1.32?"greet":t<2.8?"listen":"speak"},
      {socialGesture:t<.78?"speak":t<1.32?"listen":t<2.8?"speak":"listen"},
      {pose:"working",workMotion:"console"},
      {pose:"working",workMotion:"analysis"},
      t<2.3?{ambientGesture:"stretch"}:{reaction:"satisfaction"}
     ][i]);
     positions.push({x:p.group.position.x,z:0,y:.003,width:.72,depth:.61});
   }
   contact.update(positions);
   camera.zoom=close?1.65:1;
   const y=close?.975:.615;
   camera.position.set(travel,y+(close?.72:1.75),8);
   camera.lookAt(travel,y,0);
   camera.updateProjectionMatrix();
   for(let k=0;k<(film?1:11);k++)step(dt);
   light.invalidate();
   light.beforeRender(renderer,performance.now(),true);
   renderer.render(scene,camera);
   const {calls,triangles}=renderer.info.render;
   return {...layer.stats(),calls,renderTriangles:triangles};
 };
 // Isolate swaps and GPU resource lifetime from the rest of the map.
 // Keep the entire crowd in frame and include every role marker.
 window.crowd=()=>{
   contact.update([]);
   camera.zoom=.32;
   camera.position.set(0,6,9);
   camera.lookAt(0,.6,0);
   camera.updateProjectionMatrix();
   const agents=Array.from({length:36},(_,i)=>{
     const group=new THREE.Group(),root=new THREE.Group();
     group.position.set((i%6-2.5)*.8,0,(Math.floor(i/6)-2.5)*.9);
     root.userData={attire:"campus",pose:i%2?"walking":"working"};
     const role=["operator","scientist","clinical","qa","commercial","regulatory"][i%6];
     return {id:"crew-"+i,role,group,rig:{root,seed:i/36}};
   });
   const capture=actors=>{
     layer.update(actors,1/24,false,1);
     light.invalidate();
     light.beforeRender(renderer,performance.now(),true);
     renderer.render(scene,camera);
     const {calls,triangles}=renderer.info.render;
     return {...layer.stats(),calls,renderTriangles:triangles,...renderer.info.memory};
   };
   const empty=capture([]),campus=capture(agents);
   for(const [i,p] of agents.entries())p.rig.root.userData.attire=i%3?"lab":"gmp";
   const shift=capture(agents),end=capture([]);
   return {empty,campus,shift,end};
 };

}
setup();
