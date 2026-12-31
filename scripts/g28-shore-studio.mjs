import {chromium} from "playwright";
import {build} from "vite";
import {writeFile,mkdir} from "node:fs/promises";
import {resolve} from "node:path";
const out=process.argv[2]||"test-results/g28/motion";
const src=resolve(".","src/tycoon");
const entry=resolve("scripts/g28-shore-entry.mjs");
const source=`
import * as T from "three";
import {createShoreLife} from "${src}/art/shoreLife.ts";
import {createLandscape,perimeterLayout} from "${src}/art/landscape.ts";
import {createAvenue} from "${src}/art/avenue.ts";
import {roadLayout} from "${src}/art/roadNetwork.ts";
import {createAvenueSession} from "${src}/art/avenueMotion.ts";
import {createRiviera} from "${src}/art/riviera.ts";
import {parkIsland,WATER} from "${src}/art/park.ts";
import {createLake} from "${src}/art/lakeWater.ts";
import {createCampusLighting} from "${src}/art/campusLighting.ts";
import {cameraOffset} from "${src}/art/cameraMath.ts";
import {grassTexture,asphaltTexture,withRepeat} from "${src}/textures3d.ts";
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
renderer.setSize(960,600);
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=.975;
let scene,lake,life,r,avenue;
window.init=(w,d)=>{
 scene?.traverse(m=>{
  if(!m.isMesh)return;
  m.geometry.dispose();
  m.material.map?.dispose();
  m.material.dispose();
 });
 scene=new T.Scene();
 scene.background=new T.Color(WATER);
 createCampusLighting(scene);
 r=createRiviera(w,d);
 // Match the straight decks in ThreeCampus so the roundabouts join the plaza.
 const net=roadLayout(w,d);
 const asphalt=withRepeat(asphaltTexture(),net.southDeck.length/4.5,5.4/4.5);
 const east=withRepeat(asphaltTexture(),5.4/4.5,net.eastDeck.length/4.5);
 const southRoad=new T.Mesh(new T.BoxGeometry(net.southDeck.length,.12,5.4),new T.MeshStandardMaterial({map:asphalt,roughness:.84}));
 const eastRoad=new T.Mesh(new T.BoxGeometry(5.4,.12,net.eastDeck.length),new T.MeshStandardMaterial({map:east,roughness:.84}));
 southRoad.position.set(net.southDeck.centerX,-.22,net.roadZ);
 eastRoad.position.set(net.roadX,-.222,net.eastDeck.centerZ);
 scene.add(southRoad,eastRoad);
 avenue=createAvenue(w,d,new T.Group(),createAvenueSession(),asphalt);
 scene.add(avenue.root);
 life=createShoreLife(w,d);
 scene.add(life.root,createLandscape(perimeterLayout(w,d),'park'));
 lake=createLake(w,d,r.root,r.ship,life.boats);
 scene.add(parkIsland(w,d,withRepeat(grassTexture(),1,1)),r.root,lake.root);
};
window.snap=([x,y,z,angle,h,delta])=>{
 const eye=cameraOffset(angle),camera=new T.OrthographicCamera(-h*.8,h*.8,h/2,-h/2,.1,500);
 camera.position.set(x+eye.x*3,y+eye.y*3,z+eye.z*3);
 camera.lookAt(x,y,z);camera.updateMatrixWorld(true);
 r.advance(delta,false);life.advance(delta,false);lake.advance(delta,false);
 avenue.advance(delta);
 r.cull(camera);life.prepare(camera);lake.prepare(camera,"balanced");
 renderer.render(scene,camera);
 return renderer.domElement.toDataURL("image/webp",.95);
};`;
const {output}=await build({configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"],alias:{"@":resolve(src,"..")}},plugins:[{name:"g28",resolveId(id){if(id===entry)return entry;},load:id=>id===entry?source:null}],build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage();
 page.on('pageerror',console.error);
 const errors=[];
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await mkdir(out,{recursive:true});
 await page.addScriptTag({content:output.find(c=>c.isEntry).code});
 const a=38.4,b=28.8;
 const frames=Number(process.env.FRAMES??56);
 if(!(frames>=1&&frames<=500))throw Error("Invalid frame count");
 const views={
  mill:[a+28,3.55,-b-25,.39,19.5,.74],
  light:[-a-25,2.6,b+31.65,.32,24.5,-.68],
  sail:[-a-35,-1.15,-3.3,-.74,15.2,.56],
  quay:[-a-22.1,.84,.3,-1.06,10.64,.4],
  village:[-.8,3.8,-b-15,.4,17.4,.7],
 };
 for(const [name,[x,y,z,angle,h,arc]] of Object.entries(views)){
   if(process.env.ONLY&&!process.env.ONLY.split(",").includes(name))continue;
   await page.evaluate(([w,d])=>window.init(w,d),[2*a,2*b]);
   for(let i=0;i<frames;i++){
     const phase=(frames===1?.5:i/(frames-1))-.5;
     const img=await page.evaluate(p=>window.snap(p),[x,y,z,angle+arc*phase,h*(1-.09*phase),i===0?0:1/20]);
     await writeFile(out+"/"+name+"-"+String(i).padStart(3,"0")+".webp",Buffer.from(img.split(",")[1],"base64"));
     if(errors.length)throw Error(errors[0]);
   }
   console.log(name,frames);
 }
}finally{await browser.close()}
