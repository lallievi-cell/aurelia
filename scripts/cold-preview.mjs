import {build} from "vite";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {resolve} from "node:path";

// A single studio uses the game's own factories, light rig and orthographic view.
const out=process.argv[2]||"test-results/cold-preview";
await mkdir(out,{recursive:true});
const entry=resolve("scripts/cold-studio-virtual.mjs");
const source=`
import * as THREE from "three";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.setSize(2048,640);
document.body.append(renderer.domElement);
const scene=new THREE.Scene();
const light=createCampusLighting(scene);
light.configure(renderer,"balanced");
light.setRegion({minX:-5,maxX:5,minZ:-2,maxZ:2});
const camera=new THREE.OrthographicCamera(-4.8,4.8,1.5,-1.5,.1,80);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0xbadad9}));
floor.receiveShadow=true;
scene.add(floor);
const assets=[1,2,3,1].map((level,i)=>{
 const a=createProductionAsset(i===3?"allarme":"freezer",level);
 a.root.position.x=(i-1.5)*2.4;
 scene.add(a.root);
 return a;
});
const contact=new ContactShadows(scene,{opacity:.60,falloff:1.28,color:"#243148"});
contact.update(assets.map(a=>({x:a.root.position.x,z:0,y:.004,width:2.5,depth:2.1})));
window.studio=(view)=>{
 const reverse=view==="reverse",front=view==="front";
 const states=view==="mix"?["offline","idle","working","working"]:Array(4).fill(front||reverse?"idle":view);
 assets.forEach((a,i)=>{
   a.root.rotation.y=front?0:reverse?Math.PI-.54:-.49;
   a.pose(states[i],.35);
 });
 camera.position.set(0,front?2.45:4.8,9);
 camera.lookAt(0,.84,0);
 camera.updateProjectionMatrix();
 light.invalidate();
 light.beforeRender(renderer,performance.now(),true);
 renderer.render(scene,camera);
 const {calls,triangles}=renderer.info.render;
 return {calls,triangles,states};
};
`;
const bundle=await build({configFile:false,publicDir:false,logLevel:"error",plugins:[{
 name:"cold-studio",resolveId(id){if(id===entry)return entry},load(id){if(id===entry)return source}
}],build:{write:false,lib:{entry,formats:["es"]},minify:false}});
const code=bundle[0].output.find(a=>a.isEntry).code;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:2048,height:640}});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,320))});
 await page.route("http://studio.test/**",route=>new URL(route.request().url()).pathname==="/scene.js"
  ?route.fulfill({contentType:"text/javascript",body:code})
  :route.fulfill({contentType:"text/html",body:'<style>*{margin:0}canvas{display:block}</style><script type=module src="/scene.js"></script>'}));
 await page.goto("http://studio.test/");
 await page.waitForFunction(()=>window.studio!=null,undefined,{timeout:15000}).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
 for(const view of ["idle","working","offline","mix","front","reverse"]){
   const stats=await page.evaluate(view=>window.studio(view),view);
   assert.ok(stats.triangles>100);
   console.log(view,JSON.stringify(stats));
   await page.screenshot({path:out+"/"+view+".png"});
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
