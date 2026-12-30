import {build} from "vite";
import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {resolve} from "node:path";

// Use the live staff and equipment renderers. FRAMES=1 writes two four-second
// sequences at 24 fps. FALLBACK=1 runs the same choreography on procedural rigs.
const out=process.argv[2]||"test-results/b13-wait";
await mkdir(out,{recursive:true});
const model=await readFile("public/models/staff_character.glb");
const entry=resolve("scripts/b13-wait-virtual.mjs");
const source=`
import {createStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createStaffRig,poseStaffRig} from "../src/tycoon/art/staffRig.ts";
import * as THREE from "three";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";
async function setup(){
 const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.setSize(864,650);
 document.body.append(renderer.domElement);
 const scene=new THREE.Scene();
 const light=createCampusLighting(scene);
 light.configure(renderer,"balanced");
 light.setRegion({minX:-2,maxX:2,minZ:-1,maxZ:1});
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,80);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xc2dcdf}));
 floor.receiveShadow=true;
 scene.add(floor);
 const batch=new THREE.Group();
 scene.add(batch);
 const fallback=${process.env.FALLBACK==="1"};
 const layer=new StaffGlbLayer(batch);
 if(!fallback&&!await layer.load())throw Error("GLB did not load");
 const people=[
   [16,"operator","campus",-.41,.405],
   [8,"qa","lab",.29,-.48],
   [4,"operator","gmp",-.36,.48],
 ].map(([n,role,attire,yaw,x])=>{
    const id="cast"+n,name="Marco Riva",group=new THREE.Group(),rig=createStaffRig(role,id,attire,name);
    group.add(rig.root);
    if(fallback)scene.add(group);
    group.position.x=x;
    group.rotation.y=yaw;
    return {id,name,role,group,rig};
 });
 const props=[createProductionAsset("pianificatore"),createStarterAsset("portacampioni")].map((o,i)=>{
   const a=batchEquipment(o).asset;
   scene.add(a.root);
   a.root.position.set(i?0:-.35,0,i?-.55:-.18);
   a.root.rotation.y=i?-.22:.49;
   a.root.scale.setScalar(i?.47:.58);
   return a;
 });
 const contact=new ContactShadows(scene,{opacity:.43,falloff:1.28,color:"#243148"});
 const smooth=THREE.MathUtils.smoothstep;
 window.studio=(tick,draw)=>{
   const lab=tick>=96,t=tick%96/24;
   const actors=lab?people.slice(1):people.slice(0,1);
   const spots=[],ease=smooth(t,0,4);
   for(const p of people)p.group.visible=actors.includes(p);
   for(const [i,p] of actors.entries()){
     const u=Math.min(1,Math.max(0,(t-i*.65)/(i?3.29:lab?3.35:3.96)));
     const task={activity:lab?"seek":"wrist",side:i?-1:1,phase:2*Math.PI*u,strength:smooth(u,0,.2)*(1-smooth(u,.81,1))};
     poseStaffRig(p.rig,"waiting",t,0,{gesture:"rest",strength:0,task});
     p.rig.marker.visible=false;
     spots.push({x:p.group.position.x,z:0,y:.009,width:.61,depth:.46});
   }
   for(const [i,p] of props.entries())p.root.visible=Number(lab)===i;
   const prop=props[Number(lab)];
   prop.pose("idle",t);
   spots.push({x:prop.root.position.x,z:prop.root.position.z,y:.009,width:lab?.82:1,depth:lab?.44:.57});
   contact.update(spots);
   const arc=lab?.13-.26*ease:-.25+.51*ease;
   const span=lab?1.64-.09*ease:1.63-.1*Math.sin(Math.PI*ease);
   const y=lab?.65:.67;
   Object.assign(camera,{left:-span*432/650,right:span*432/650,top:span/2,bottom:-span/2});
   camera.position.set(8*Math.sin(arc),y+(lab?1.6:2.5),8*Math.cos(arc));
   camera.lookAt(0,y,-.04);camera.updateProjectionMatrix();
   if(!fallback)layer.update(actors,1/24,false,1);
   for(const actor of batch.children)for(const child of actor.children)if(child.isMesh)child.visible=false;
   if(!draw)return;
   light.invalidate();
   light.beforeRender(renderer,performance.now(),true);
   renderer.render(scene,camera);
   return renderer.domElement.toDataURL("image/png").split(",")[1];
 };
}
setup();
`;
const bundle=await build({configFile:false,publicDir:false,logLevel:"error",resolve:{alias:{"@":resolve("src")}},
 plugins:[{name:"b13-wait",resolveId(id){if(id===entry)return entry},load(id){if(id===entry)return source}}],
 build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}}});
const code=bundle.output.find(a=>a.isEntry).code;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:864,height:650}});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("http://studio.test/**",route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/scene.js")return route.fulfill({contentType:"text/javascript",body:code});
  if(path.endsWith(".glb"))return route.fulfill({contentType:"model/gltf-binary",body:model});
  return route.fulfill({contentType:"text/html",body:'<style>*{margin:0}canvas{display:block}</style><script defer src="/scene.js"></script>'});
 });
 await page.goto("http://studio.test/");
 await page.waitForFunction(()=>window.studio!=null,undefined,{timeout:30000}).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
 for(let i=0;i<192;i++){
  const draw=process.env.FRAMES==="1"||[7,19,30,40,49,66,79,112,130,143,161,179].includes(i);
  const bytes=await page.evaluate(([i,draw])=>window.studio(i,draw),[i,draw]);
  if(draw)await writeFile(out+"/"+String(i).padStart(4,"0")+".png",Buffer.from(bytes,"base64"));
  if(i%24===23)console.log(i+1);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
