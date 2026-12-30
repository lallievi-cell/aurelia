import {build} from "vite";
import {chromium} from "playwright";
import {mkdir, writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {load} from "./aurelia-test-loader.mjs";

const {ROOMS}=load("src/tycoon/model.ts");
const subjects={
 hq:["scrivania","sala"],pilot:["reattore","cappa"],qc:["bilancia","hplc"],
 plant:["reattore-gmp","riempimento"],discovery:["banco","sintetizzatore"],warehouse:["scaffale","accettazione"],
};
const shots=Object.entries(subjects).map(([type,items])=>{
  const {w,h}=ROOMS.find(r=>r.type===type);
  return {type,w,h,items};
});
const out=process.argv[2]||"test-results/b12-studio";
const frames=Number(process.env.FRAMES??0);
const entry=resolve("scripts/b12-studio-virtual.mjs");
const source=`
import * as T from "three";
import {createStarterAsset,hasStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createRoomPreviewAsset} from "../src/tycoon/art/roomPreviewAsset.ts";
import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(${frames?864:1080},${frames?650:812});
renderer.toneMapping=T.ACESFilmicToneMapping;
document.body.append(renderer.domElement);
const scene=new T.Scene(),light=createCampusLighting(scene);
light.configure(renderer,"balanced");
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
const ground=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xc2dcdf}));
ground.receiveShadow=true;scene.add(ground);
const shadows=new ContactShadows(scene,{opacity:.43,falloff:1.28,color:"#243148"});
const shots=${JSON.stringify(shots)};
let models=[];
window.shot=(index,view)=>{
  for(const a of models){a.root.removeFromParent();a.dispose()}
  const {type,w,h,items}=shots[index];
  const pair=view==="pair";
  models=pair?items.map((id,j)=>{
    const a=batchEquipment(hasStarterAsset(id)?createStarterAsset(id):createProductionAsset(id)).asset;
    a.root.position.set(j?1.02:-1.02,0,j?-.22:.22);
    return a;
  }):[createRoomPreviewAsset({type,w,h},view==="room")];
  for(const a of models)scene.add(a.root);
  const reach=pair?3:Math.hypot(w,h)*1.24;
  light.setRegion({minX:-reach,maxX:reach,minZ:-reach,maxZ:reach});
  shadows.update(pair?models.map(a=>({x:a.root.position.x,z:a.root.position.z,y:.012,width:2.28,depth:1.86})):[]);
  const wide=pair?3.77:w===2?6.68:w===3?8.23:11.09;
  const eye=pair?5.4:9.85,look=pair?.77:.71;
  window.draw=(t)=>{
    const u=t*t*(3-2*t);
    const angle=pair?.49-.6*u:.87-.31*u;
    const span=wide*(1-u*.045);
    Object.assign(camera,{left:-span*540/812,right:span*540/812,top:span/2,bottom:-span/2});
    camera.position.set(10*Math.sin(angle),look+eye,10*Math.cos(angle));camera.lookAt(0,look,0);
    camera.updateProjectionMatrix();
    for(const a of models)a.pose(pair?"working":"idle",t*2.35);
    light.invalidate();light.beforeRender(renderer,performance.now(),true);
    renderer.render(scene,camera);
    if(renderer.getContext().isContextLost())throw Error("Lost WebGL context");
    return renderer.domElement.toDataURL("image/png").split(",")[1];
  };
};
`;
await mkdir(out,{recursive:true});
const {output}=await build({configFile:false,publicDir:false,logLevel:"error",resolve:{alias:{"@":resolve("src")}},
  plugins:[{name:"b12-studio",resolveId(id){if(id===entry)return entry},load(id){if(id===entry)return source}}],
  build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:output.find(a=>a.isEntry).code});
  for(const [i,s] of shots.entries()){
    if(process.env.ROOM&&process.env.ROOM!==s.type)continue;
    for(const view of ["empty","room","pair"]){
      await page.evaluate(([i,v])=>window.shot(i,v),[i,view]);
      const n=view==="empty"?1:frames||1;
      for(let f=0;f<n;f++){
        const prefix=n>1?String((i*2+(view==="pair"?1:0))*n+f).padStart(4,"0"):s.type+"-"+view;
        const png=await page.evaluate(t=>window.draw(t),n===1?.59:f/(n-1));
        await writeFile(out+"/"+prefix+".png",Buffer.from(png,"base64"));
      }
      console.log(s.type,view,n);
    }
  }
}finally{await browser.close()}
