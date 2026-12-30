import {build} from "vite";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {resolve} from "node:path";

// Use the shipping game factories, bump maps, room previews, lighting and camera
// for repeatable comparisons. No test hooks in the production renderer.
// B6 uses the identical studio with a wider table and a second monitor family.
const breaks=process.argv.includes("--breaks");
const social=process.argv.includes("--social");
const offices=process.argv.includes("--offices");
const utilities=process.argv.includes("--utilities");
const wards=process.argv.includes("--clinical");
const out=process.argv[2]||"test-results/b5";
const entry=resolve("scripts/b5-virtual.mjs");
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
const clinical=${wards};
const utilities=${utilities};
const offices=${offices};
const social=${social};
const breaks=${breaks};
const ids=breaks?["espresso","banco-rapido","postazione-recupero","console-appuntamenti","tavolo-gioco","cabinato"]:social?["tavolo-mensa","bancone-mensa","caffe","poltrona","divano","angolo-lettura","docente","lavagna-aula","simulatore","banco-qualifiche","postazione-tutor","banco-coppie"]:offices?["dossier","brevetti-desk","colloqui","candidature","tavolo-negoziale","terminale-accordi"]:utilities?["generatore","trasformatore","quadro-consumi","accumulatore","pw","wfi","armadio-ricambi","banco-riparazioni","carrello-diagnostico"]:clinical?["letti","monitor-1","pharmacy","monitor-2","biostat","pv","unitdose","imp","tmf"]:["banco-prototipi","comparatore","banco-prove","simulatore-mercato","armadio-campioni","saggi","freezer-campioni","toss"];
const assets=ids.map((id,i)=>{
 const {asset}=batchEquipment(createProductionAsset(id));
 asset.root.position.x=(i-(ids.length-1)/2)*2.44;
 scene.add(asset.root);
 return asset;
});
const monitors=breaks||social?[]:offices?["dossier"]:utilities?["generatore","trasformatore"]:clinical?["monitor-1","monitor-2"]:["saggi"];
const upgrades=monitors.flatMap((id,i)=>[1,2,3].map(level=>{
 const {asset}=batchEquipment(createProductionAsset(id,level));
 asset.root.position.x=(level-2+3*i-1.5*(monitors.length-1))*2.4;
 scene.add(asset.root);
 return asset;
}));
const contact=new ContactShadows(scene,{opacity:.58,falloff:1.28,color:"#243148"});
const rooms=new Map();
window.studio=(view,t)=>{
 const room=["empty","furnished","back"].includes(view);
 const reverse=view==="reverse"||view==="back";
 const front=view==="front";
 const levels=view==="levels";
 const w=room?(clinical?2440:3000):levels?(clinical||utilities?2400:1200):400*ids.length,h=room?964:504;
 const span=room?(breaks||social||offices?9.35:utilities?8.7:clinical?11.2:10.18):levels?3.024:3.0744,angle=reverse?Math.PI+.69:.69;
 renderer.setSize(w,h);
 light.setRegion({minX:-17,maxX:17,minZ:-8,maxZ:8});
 Object.assign(camera,{left:-span*w/(2*h),right:span*w/(2*h),top:span/2,bottom:-span/2});
 if(room&&!rooms.has(view))rooms.set(view,(breaks?["cafe","wellness","arcade"]:social?["lounge","canteen","classroom"]:offices?["regulatory","hr","meeting"]:utilities?["power","water","workshop"]:clinical?["phase1","phase23"]:["proto","devstudio","preclinical"]).map((type,i)=>{
   const a=createRoomPreviewAsset({type,w:((offices||social||breaks)&&i===0)||(utilities&&i<2)?2:type==="phase23"?4:3,h:utilities||offices||social||breaks?2:i===2||type==="phase23"?3:2},view!=="empty");
   a.root.position.x=breaks||social||offices?[-9.8,-.52,9.25][i]:utilities?[-9.14,-.96,8.25][i]:clinical?(i===0?-7.16:5.86):(i-1)*10.33;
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
 camera.lookAt(0,room?.7:.89,0);
 camera.updateProjectionMatrix();
 light.invalidate();
 light.beforeRender(renderer,performance.now(),true);
 renderer.render(scene,camera);
 const {calls,triangles}=renderer.info.render;
 return {calls,triangles};
};
`;
const bundle=await build({configFile:false,publicDir:false,logLevel:"error",resolve:{alias:{"@":resolve("src")}},plugins:[{
 name:"b5-studio",resolveId(id){if(id===entry)return entry},load(id){if(id===entry)return source}
}],build:{write:false,lib:{entry,formats:["es"]},minify:false}});
const code=bundle[0].output.find(a=>a.isEntry).code;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:social?4800:wards||utilities?3600:3200,height:976}});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,320))});
 await page.route("http://studio.test/**",route=>new URL(route.request().url()).pathname==="/scene.js"
  ?route.fulfill({contentType:"text/javascript",body:code})
  :route.fulfill({contentType:"text/html",body:'<style>*{margin:0}canvas{display:block}</style><script type=module src="/scene.js"></script>'}));
 await page.goto("http://studio.test/");
 await page.waitForFunction(()=>window.studio!=null,undefined,{timeout:60000}).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
 for(const view of ["idle","working","offline","front","reverse","empty","furnished","back","levels"]){
   if((breaks||social)&&view==="levels")continue;
   const stats=await page.evaluate(([view,t])=>window.studio(view,t),[view,wards?.7:1.04]);
   assert.ok(stats.triangles>100);
   console.log(view,JSON.stringify(stats));
   await page.locator("canvas").screenshot({path:out+"/"+view+".png"});
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
