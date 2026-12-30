// One row per revision. Columns are disconnected, ready, operating, blocked.
// Optionally point G28_ROOT to a clean G2.8 checkout for a matched pair.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

const dir=process.argv[2]??"test-results/g29/signals";
const entry=resolve("scripts/g29-signals-scene.mjs");
const baseline=process.env.G28_ROOT&&resolve(process.env.G28_ROOT);
const roots=baseline?[baseline,resolve(".")]:[resolve(".")];
const ids=process.env.MODEL?.split(",")??["reattore","hplc","autoverifica","console-rete","isolatore","gdp"];
const imports=roots.map((root,i)=>{
  const path=file=>JSON.stringify(root+"/src/tycoon/art/"+file+".ts");
  return `
    import * as starter${i} from ${path("starterAssets")};
    import * as production${i} from ${path("productionAssets")};
    import {batchEquipment as batch${i}} from ${path("equipmentBatch")};
    factories.push(id=>batch${i}(starter${i}.hasStarterAsset(id)?
      starter${i}.createStarterAsset(id):production${i}.createProductionAsset(id)).asset);
  `;
});
const source=`
  import * as THREE from "three";
  import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";
  const factories=[];
  ${imports.join("\n")}
  window.shot=(${studio.toString()})(THREE,createCampusLighting,ContactShadows,factories);
`;
function studio(T,createLighting,Shadows,factories){
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
  scene.background=new T.Color("#d8e9eb");
  const lights=createLighting(scene);
  lights.configure(renderer,"low");
  const shadow=new Shadows(scene,{base:true,color:"#274258",opacity:.54});
  const steps=[["offline",0,"unpowered"],["idle",0],["working",.75],["offline",0,"blocked"]];
  const panel=document.createElement("canvas"),ctx=panel.getContext("2d");
  return ({id,size})=>{
    renderer.setSize(size,size,false);
    panel.width=size*steps.length;
    panel.height=size*factories.length;
    const pair=factories.map(f=>f(id));
    const box=new T.Box3();
    for(const asset of pair)box.expandByObject(asset.root,true);
    const center=box.getCenter(new T.Vector3()),ext=box.getSize(new T.Vector3());
    camera.position.set(3.2,5.8,10).add(center);
    camera.lookAt(center);
    const half=.56*Math.max(ext.x+.30*ext.z,ext.y+.50*ext.z);
    Object.assign(camera,{top:half,bottom:-half,left:-half,right:half});
    camera.updateProjectionMatrix();
    shadow.update([{x:center.x,z:center.z,y:-.002,width:ext.x*1.86,depth:ext.z*1.9}]);
    const metrics=[];
    for(const [row,asset] of pair.entries()){
      scene.add(asset.root);
      const stats=[];
      for(const [col,step] of steps.entries()){
        asset.pose(...step);
        renderer.render(scene,camera);
        if(renderer.getContext().isContextLost())throw Error("Lost WebGL context");
        const {triangles,calls}=renderer.info.render;
        stats.push({state:asset.root.userData.equipmentState,triangles:triangles-2,calls:calls-1});
        ctx.drawImage(renderer.domElement,col*size,row*size);
      }
      metrics.push(stats);
      asset.dispose();
    }
    return {image:panel.toDataURL("image/webp",.96).split(",")[1],metrics};
  };
}

const result=await build({
  configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"]},
  plugins:[{name:"g29-signals",enforce:"pre",
    resolveId(id,importer){
      if(id===entry)return entry;
      if(id.startsWith("@/"))return this.resolve(resolve(baseline&&importer.startsWith(baseline+"/")?baseline:".","src",id.slice(2)),importer);
    },
    load:id=>id===entry?source:null}],
  build:{write:false,minify:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  await mkdir(dir,{recursive:true});
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await page.addScriptTag({content:result.output.find(c=>c.isEntry).code});
  const report=[];
  for(const size of [448,96])for(const id of ids){
    const {image,metrics}=await page.evaluate(opts=>window.shot(opts),{size,id});
    assert.deepEqual(errors,[]);
    const stats=metrics.at(-1);
    assert.deepEqual(stats.map(o=>o.state),["unpowered","ready","working","blocked"]);
    assert.ok(stats.every(o=>o.calls>1&&o.triangles>100));
    if(baseline)assert.deepEqual(metrics[0],stats,id+" signal geometry budget");
    await writeFile(dir+"/"+id+"-"+size+".webp",Buffer.from(image,"base64"));
    report.push({id,size,stats});
    console.log(id,size,stats[2].calls,stats[2].triangles);
  }
  await writeFile(dir+"/report.json",JSON.stringify(report,null,2));
}finally{await browser.close()}
