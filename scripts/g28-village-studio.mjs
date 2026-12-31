import {chromium} from "playwright";
import {build} from "vite";
import {writeFile,mkdir} from "node:fs/promises";
import {resolve} from "node:path";
const out=process.argv[2]||"test-results/g28/village";
// Set ROOT to a prior checkout to produce matched views at the same camera pose.
const src=resolve(process.env.ROOT??".","src/tycoon");
const entry=resolve("scripts/g28-village-entry.mjs");
const source=`
import * as T from "three";
import {createAvenue} from "${src}/art/avenue.ts";
import {roadLayout} from "${src}/art/roadNetwork.ts";
import {createAvenueSession} from "${src}/art/avenueMotion.ts";
import {createRiviera} from "${src}/art/riviera.ts";
import {parkIsland} from "${src}/art/park.ts";
import {createLake} from "${src}/art/lakeWater.ts";
import {createCampusLighting} from "${src}/art/campusLighting.ts";
import {cameraOffset} from "${src}/art/cameraMath.ts";
import {grassTexture,asphaltTexture,withRepeat} from "${src}/textures3d.ts";
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
renderer.setSize(1440,900);
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=.975;
let scene,lake;
window.init=(w,d)=>{
 scene?.traverse(m=>{
  if(!m.isMesh)return;
  m.geometry.dispose();
  m.material.map?.dispose();
  m.material.dispose();
 });
 scene=new T.Scene();
 createCampusLighting(scene);
 const r=createRiviera(w,d);
 // Match the straight decks in ThreeCampus so the roundabouts join the plaza.
 const net=roadLayout(w,d);
 const asphalt=withRepeat(asphaltTexture(),net.southDeck.length/4.5,5.4/4.5);
 const east=withRepeat(asphaltTexture(),5.4/4.5,net.eastDeck.length/4.5);
 const southRoad=new T.Mesh(new T.BoxGeometry(net.southDeck.length,.12,5.4),new T.MeshStandardMaterial({map:asphalt,roughness:.84}));
 const eastRoad=new T.Mesh(new T.BoxGeometry(5.4,.12,net.eastDeck.length),new T.MeshStandardMaterial({map:east,roughness:.84}));
 southRoad.position.set(net.southDeck.centerX,-.22,net.roadZ);
 eastRoad.position.set(net.roadX,-.222,net.eastDeck.centerZ);
 scene.add(southRoad,eastRoad);
 const {root}=createAvenue(w,d,new T.Group(),createAvenueSession(),asphalt);
 scene.add(root);
 lake=createLake(w,d,r.root,r.ship);
 scene.add(parkIsland(w,d,withRepeat(grassTexture(),1,1)),r.root,lake.root);
};
window.snap=([x,y,z,angle,h])=>{
 const eye=cameraOffset(angle),camera=new T.OrthographicCamera(-h*.8,h*.8,h/2,-h/2,.1,500);
 camera.position.set(x+eye.x*3,y+eye.y*3,z+eye.z*3);
 camera.lookAt(x,y,z);camera.updateMatrixWorld(true);
 lake.prepare(camera,"balanced");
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
 for(const [w,d] of [[48,38.4],[76.8,57.6]]){
   await page.evaluate(([w,d])=>window.init(w,d),[w,d]);
   const shots={village:[0,2,-d/2-15,.4,w*.68],tower:[0,3.8,-d/2-15,.52,17.4],rear:[-5,3,-d/2-15,-2.62,18],quay:[-w/2-25,.5,1,-1.23,23],pier:[-w/2-28,.2,0,-.7,13],kiosk:[w/2+12.5,.7,d/2+12.5,-2.28,10.25],garden:[w/2+12.5,.9,d/2+12.5,.71,10.13]};
   for(const [id,p] of Object.entries(shots)){
     if(w>48&&!["village","quay"].includes(id))continue;
     if(process.env.ONLY&&!process.env.ONLY.split(",").includes(id))continue;
     const img=await page.evaluate(p=>window.snap(p),p);
     await writeFile(out+"/"+id+"-"+w+".webp",Buffer.from(img.split(",")[1],"base64"));
     console.log(id,w);
   }
 }
 if(errors.length)throw Error(errors[0]);
}finally{await browser.close()}
