// From the repo root, set ANIM3_ROOT to a checkout of #351 to repeat the same
// trajectory with the previous mixer and clips. --preview captures key poses.
import {build} from "vite";
import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve,relative,sep} from "node:path";

import assert from "node:assert/strict";
const corridor=process.argv.includes("--corridor");
const out=resolve(process.argv.slice(2).find(arg=>!arg.startsWith("--"))||"test-results/g22-turn");
const base=process.env.ANIM3_ROOT,root=resolve("src/tycoon");
const entry=resolve("scripts/g22-turn-virtual.mjs");
const glb=await readFile(resolve(base||".","public/models/staff_character.glb"));
const bend=base?"const walkBend=()=>undefined;":'import {walkBend} from "../src/tycoon/art/staffBalance.ts";';
const source=`
${bend}
import {planTraffic,sampleTraffic} from "../src/tycoon/art/staffTraffic.ts";
const corridor=${corridor};
import * as T from "three";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig,poseStaffRig,applyStaffExpression} from "../src/tycoon/art/staffRig.ts";
import {sampleRoutine} from "../src/tycoon/art/staffRoutine.ts";
import {idleRouteLength} from "../src/tycoon/art/staffIdleRoutes.ts";
import {staffExpression,staffPersonality} from "../src/tycoon/art/staffPersonality.ts";
import {turnStaff,gaitEnvelope,staffMotionStyle,staffWalkPhase} from "../src/tycoon/art/staffLocomotion.ts";
import {ContactShadows} from "../src/tycoon/art/campusLighting.ts";
window.prepare=async ({id,role,attire,trait,angle,width,alt})=>{
 const scene=new T.Scene(),render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 render.setSize(width,Math.round(width*.8),false);
 render.toneMapping=T.ACESFilmicToneMapping;
 render.toneMappingExposure=.98;
 render.shadowMap.enabled=true;
 render.shadowMap.type=T.PCFShadowMap;
 const key=new T.DirectionalLight(0xffedd6,2.38);
 key.position.set(1.40,5.84,5);
 key.castShadow=true;
 key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-1.6,right:1.75,top:1.65,bottom:-1.65,near:1,far:16});
 key.shadow.normalBias=.002;key.shadow.radius=2;key.shadow.intensity=.72;
 const fill=new T.DirectionalLight(0xccedff,1.04);fill.position.set(7,3,-2);
 const rim=new T.DirectionalLight(0xfaf8eb,1.82);rim.position.set(-5,3,-4);
 scene.add(key.target,key,fill,rim,new T.HemisphereLight(0xe4f0ff,0xffe6d1,1.25));
 const ctx=document.createElement('canvas').getContext('2d');ctx.canvas.width=ctx.canvas.height=2048;
 ctx.fillStyle="#86a4a9";ctx.fillRect(0,0,2048,2048);
 ctx.translate(1024,1024);if(corridor)ctx.scale(.45,.45);
 for(let i=-13;i<13;i++)for(let j=-13;j<13;j++){
   const x=i*192+64,y=j*192+91;
   ctx.fillStyle="#eaf9fa";ctx.fillRect(x+1,y+1,190,190);
   ctx.fillStyle=(i+j)%2?"#cad8d6":"#d4dfd9";ctx.fillRect(x+1,y+2,189,189);
   ctx.fillStyle="#64888c";ctx.beginPath();ctx.arc(x,y,3.8,0,Math.PI*2);ctx.fill();
 }
 const line=(d,width,color)=>{ctx.beginPath();if(corridor)d+=144;ctx.moveTo(-d,-2300);ctx.arcTo(-d,d,2300,d,125);ctx.lineTo(2300,d);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
 line(235,68,"#43787b");line(235,62,"#14767b");line(235,33,"#20868b");line(194,5,"#d39033");line(275,5,"#fef4d4");
 const floorTex=new T.CanvasTexture(ctx.canvas);floorTex.colorSpace=T.SRGBColorSpace;floorTex.anisotropy=4;
 const ground=new T.Mesh(new T.PlaneGeometry(...(corridor?[5.12/.45,5.12/.45]:[5.12,5.12])).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:floorTex,roughness:.82}));
 ground.receiveShadow=true;scene.add(ground);
 const cuboid=(x,y,z,w,h,d,c)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
   m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;
 };
 if(corridor){
   cuboid(-1.41,2.3,0,.1,4.6,11.3,0x42777c);
   cuboid(-1.35,.052,0,.08,.105,11.3,0x2d5157);
   cuboid(-1.35,1.02,0,.08,.11,11.3,0x2d5157);
   cuboid(-1.30,1.02,0,.042,.030,11.3,0xf5b247);
   cuboid(-1.35,2.5,0,.08,2.75,11.3,0x8db6bc);
   for(let j=-8;j<=8;j++)cuboid(-1.33,.54,j*.67,.03,.87,.657,0x497e83);
 }else{
 cuboid(-1.41,1.34,0,.1,2.68,5.3,0xacc9c7);
 cuboid(.5,1.34,-2.16,4.6,2.68,.1,0x6f9fa1);
 for(let i=-6;i<5;i++){
   const z=i*.52+.06;
   cuboid(-1.35,.505,z,.024,.92,.513,0x497e83);
   cuboid(-1.35,1.84,z,.024,1.75,.516,0xd4e4db);
   cuboid(-1.348,1.93,z,.03,1.49,.44,0xdce9e5);
   cuboid(-1.33,.275,z,.024,.017,.504,0x538889);
 }
 cuboid(-1.35,.051,0,.092,.102,5.28,0x2d5157);
 cuboid(-1.35,.97,0,.078,.099,5.28,0x2d5961);
 cuboid(-1.30,.98,0,.042,.030,5.28,0xf5b247);
 cuboid(0,.97,-2.09,4.8,.099,.085,0x2d5961);
 cuboid(0,.98,-2.036,4.8,.03,.044,0xf5b247);
 }
 const contacts=new ContactShadows(scene,{opacity:.52,falloff:1.65,color:"#273e47",shoes:true});
 const layer=new StaffGlbLayer(scene);
 if(!await layer.load())throw Error("Staff GLB missing");
 const camera=new T.OrthographicCamera(-1.095,1.095,.876,-.876,.05,30);
 const rig=createStaffRig(role,id,attire),group=new T.Group();
 group.add(rig.root);
 const cast=[{id,role,group,rig,gait:0}];
 rig.motionStyle=staffMotionStyle(trait,86,79);
 const profile=staffPersonality(trait);
 const route=[{x:0,z:-.808},{x:0,z:0},{x:.808,z:0}];
 const visit={key:"patrol",kind:"patrol",route,look:{x:1.5,z:0},activity:"inspect",contact:false,length:idleRouteLength(route)};
 const visits=[visit],dt=1/60,start=1.35+rig.seed*1.95;
 group.position.set(route[0].x,0,route[0].z);
 let clock=0,walkCycle=0,sim=-8,previous=new T.Vector3(),focus=new T.Vector3(0,.66,-.808);
 const project=()=>{camera.position.set(focus.x+Math.sin(angle)*9,focus.y+alt*9,focus.z+Math.cos(angle)*9);camera.lookAt(focus);camera.updateMatrixWorld(true)};
 const path=[{x:0,z:-4.8},{x:0,z:-2.4},{x:0,z:0},{x:2.4,z:0,room:"inside"}];
 const plan=planTraffic([{id,start:path[0],path,end:path.at(-1)}]).get(id);
 const flow=(n)=>{
    const t=.8+n*.04;
    const here=sampleTraffic(plan,t),prev=sampleTraffic(plan,t-.04);
    const heading=Math.atan2(here.x-prev.x,here.z-prev.z);
    const moving=t<=plan.arrival;
    return {stop:{point:here,angle:heading},direction:moving?1:0,bend:moving?walkBend(plan,t,heading):undefined};
 };
 if(corridor)group.position.set(flow(sim-1).stop.point.x,0,flow(sim-1).stop.point.z);
 const tick=()=>{
   clock=start+sim*dt;
   const beat=corridor?flow(sim):sampleRoutine(visits,clock,rig.seed,profile.tempo,86);
   const p=beat.stop.point,a=cast[0];
   previous.copy(group.position);group.position.set(p.x,0,p.z);
   const distance=group.position.distanceTo(previous);
   rig.walkFocus=beat.bend?.look;
   if(beat.direction){
     group.rotation.y=turnStaff(group.rotation.y,beat.bend?.hips??beat.stop.angle,dt,false);
     a.gait=gaitEnvelope(a.gait,distance,dt,false);
     walkCycle+=staffWalkPhase(distance,rig.motionStyle,a.gait);
     poseStaffRig(rig,"walking",clock,walkCycle,{gesture:"walk",strength:0,gait:a.gait});
     rig.root.userData.ambientGesture="walk";
   }else{
     a.gait=gaitEnvelope(a.gait,0,dt,false);
     poseStaffRig(rig,"idle",clock,walkCycle,{gesture:"rest",strength:0});
   }
   applyStaffExpression(rig,staffExpression(beat.direction?"walking":"idle",86,79),clock,profile,false);
   focus.x=T.MathUtils.damp(focus.x,p.x*.8+.07,9,dt);
   focus.z=T.MathUtils.damp(focus.z,p.z*.8-.07,9,dt);
   if(corridor){
    focus.x=p.x;focus.z=p.z;
    key.target.position.set(p.x,0,p.z);key.position.set(p.x+1.4,5.84,p.z+5);
   }
   project();
   layer.update(cast,dt,false,1,camera);
   scene.updateMatrixWorld(true);sim++;
 };
 window.frame=(frame,show)=>{
   while(sim<=frame*(corridor?1:2))tick();
   const inst=layer.instances.get(id);inst.marker.visible=false;
   const {x,z}=group.position,soles=layer.soleContact(id,0);
   contacts.update([{x,z,y:.004,width:.43,depth:.43,soles}]);
   const meta={frame,clip:inst.currentClip,x,z,yaw:group.rotation.y,phase:inst.walkPhase,soles:soles.map(v=>v.toArray())};
   if(show){
    render.render(scene,camera);
    if(render.getContext().isContextLost())throw Error("WebGL context lost");
    return [meta,render.domElement.toDataURL("image/jpeg",.98).split(",")[1]];
   }
   return [meta];
 };
 return {seed:rig.seed,profile,duration:corridor?.9166666666666666:visit.length/(profile.tempo*.83),fps:corridor?60:30};
};
`;
const {output}=await build({
 configFile:false,publicDir:false,logLevel:"error",resolve:{alias:{"@":resolve("src")}},
 plugins:[{
   name:"turn-preview",
   resolveId(id){if(id===entry)return entry;},
   load(id){
     if(id===entry)return source;
     if(base&&id.startsWith(root+sep)&&id.endsWith(".ts")){
       return readFile(resolve(base,"src/tycoon",relative(root,id)),"utf8");
     }
   },
 }],
 build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}}
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage(),errors=[];
 await mkdir(out,{recursive:true});
 page.on("pageerror",err=>{errors.push(err.message);console.error(err.message)});
 await page.route("**/*",route=>{
   const p=new URL(route.request().url()).pathname;
   if(p==="/models/staff_character.glb")return route.fulfill({contentType:"model/gltf-binary",body:glb});
   if(p==="/stage.js")return route.fulfill({contentType:"text/javascript",body:output.find(c=>c.isEntry).code});
   if(p==="/")return route.fulfill({contentType:"text/html",body:'<script defer src="/stage.js"></script>'});
   return route.abort();
 });
 await page.goto("http://stage.test/");
 const cfg={id:process.env.PERSON??(corridor?"g20-2":"g20-16"),role:process.env.ROLE??(corridor?"commercial":"qa"),attire:process.env.ATTIRE??"campus",trait:process.env.TRAIT??"chiaro",angle:Number(process.env.ANGLE??1.07),width:Number(process.env.WIDTH??800),alt:Number(process.env.ALT??.36)};
 const details=await page.evaluate(cfg=>window.prepare(cfg),cfg);
 const steps=corridor?76:Math.ceil(30*details.duration)+14;
 console.log(cfg,details,steps);
 const picks=new Set([0,8,15,26,29,30,31,32,34,36,39,45,54,57,60,65,steps-1]);
 const meta=[];
 for(let i=0;i<steps;i++){
   const [state,data]=await page.evaluate(([i,show])=>window.frame(i,show),[i,!process.argv.includes("--preview")||picks.has(i)]);
   if(data)await writeFile(out+"/frame"+String(i).padStart(3,"0")+".jpg",Buffer.from(data,"base64"));
   meta.push(state);
 }
 assert.equal(meta.at(-1).clip,"Idle");
 assert.ok(meta.some(m=>m.clip==="Walk"));
 assert.ok(Math.abs(meta.at(-1).yaw-Math.PI/2)<(corridor?.27:.00001));
 assert.deepEqual(errors,[]);
 await writeFile(out+"/frames.json",JSON.stringify({cfg,details,meta},null,1));
 console.log("OK",out);
}finally{await browser.close()}
