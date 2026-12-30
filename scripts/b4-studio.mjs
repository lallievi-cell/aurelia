import {build} from "vite";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {resolve} from "node:path";

// Use the shipping game factories, bump maps, room previews, lighting and camera
// for repeatable comparisons. No test hooks in the production renderer.
const out=process.argv[2]||"test-results/b4";
const entry=resolve("scripts/b4-virtual.mjs");
const source=`
import * as THREE from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createRoomPreviewAsset} from "../src/tycoon/art/roomPreviewAsset.ts";
import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=THREE.ACESFilmicToneMapping;
document.body.append(renderer.domElement);
const scene=new THREE.Scene();
const light=createCampusLighting(scene);
light.configure(renderer,"balanced");
const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,80);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xbadad9}));
floor.receiveShadow=true;
scene.add(floor);
const assets=["blister","astuccio","serial","climatica","archivio-stab"].map((id,i)=>{
 const {asset}=batchEquipment(createProductionAsset(id));
 asset.root.position.x=(i-2)*2.32;
 scene.add(asset.root);
 return asset;
});
const upgrades=[1,2,3].map(level=>{
 const {asset}=batchEquipment(createProductionAsset("blister",level));
 asset.root.position.x=(level-2)*2.4;
 scene.add(asset.root);
 return asset;
});
const contact=new ContactShadows(scene,{opacity:.58,falloff:1.28,color:"#243148"});
const rooms=new Map();
window.studio=(view,t)=>{
 const room=["empty","furnished","back"].includes(view);
 const reverse=view==="reverse"||view==="back";
 const front=view==="front";
 const levels=view==="levels";
 const w=room?2020:levels?1200:2000,h=room?944:504;
 const span=room?9.14:levels?3.024:3.0,angle=reverse?Math.PI+.69:.69;
 renderer.setSize(w,h);
 light.setRegion({minX:-12,maxX:12,minZ:-8,maxZ:8});
 Object.assign(camera,{left:-span*w/(2*h),right:span*w/(2*h),top:span/2,bottom:-span/2});
 if(room&&!rooms.has(view))rooms.set(view,["pack","stability"].map((type,i)=>{
   const a=createRoomPreviewAsset({type,w:i?2:3,h:2},view!=="empty");
   a.root.position.x=i?5.56:-3.79;
   a.root.rotation.y=-angle;
   const shell=a.root.getObjectByName("aurelia-room-envelope");
   if(reverse)for(const wall of shell.children)wall.getObjectByName("upper").visible=!wall.getObjectByName("upper").visible;
   scene.add(a.root);
   return a;
 }));
 rooms.forEach((list,key)=>list.forEach(a=>a.root.visible=key===view));
 const props=levels?upgrades:assets;
 for(const a of levels?assets:upgrades)a.root.visible=false;
 props.forEach(a=>{
   a.root.visible=!room;
   a.root.rotation.y=front?0:reverse?Math.PI-.54:-.49;
   a.pose(front||reverse||room||levels?"idle":view,t);
 });
 contact.update(room?[]:props.map(a=>({x:a.root.position.x,z:0,y:.004,width:2.4,depth:2.1})));
 camera.position.set(0,room?8.7:front?2.45:5.7,9);
 camera.lookAt(0,room?.7:.78,0);
 camera.updateProjectionMatrix();
 light.invalidate();
 light.beforeRender(renderer,performance.now(),true);
 renderer.render(scene,camera);
 const {calls,triangles}=renderer.info.render;
 return {calls,triangles};
};
`;
const bundle=await build({configFile:false,publicDir:false,logLevel:"error",resolve:{alias:{"@":resolve("src")}},plugins:[{
 name:"b4-studio",resolveId(id){if(id===entry)return entry},load(id){if(id===entry)return source}
}],build:{write:false,lib:{entry,formats:["es"]},minify:false}});
const code=bundle[0].output.find(a=>a.isEntry).code;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:2400,height:976}});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,320))});
 await page.route("http://studio.test/**",route=>new URL(route.request().url()).pathname==="/scene.js"
  ?route.fulfill({contentType:"text/javascript",body:code})
  :route.fulfill({contentType:"text/html",body:'<style>*{margin:0}canvas{display:block}</style><script type=module src="/scene.js"></script>'}));
 await page.goto("http://studio.test/");
 await page.waitForFunction(()=>window.studio!=null,undefined,{timeout:60000}).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
 for(const view of ["idle","working","offline","front","reverse","empty","furnished","back","levels"]){
   const stats=await page.evaluate(view=>window.studio(view,1.04),view);
   assert.ok(stats.triangles>100);
   console.log(view,JSON.stringify(stats));
   await page.locator("canvas").screenshot({path:out+"/"+view+".png"});
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
