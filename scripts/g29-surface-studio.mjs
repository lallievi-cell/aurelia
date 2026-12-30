// Same lens, pose, view size and renderer as the actual equipment. Set ART_ROOT
// to a checkout path to record a comparison against an earlier revision.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

const out=process.argv[2]??"test-results/g29/surface";
const entry=resolve("scripts/g29-surface-entry.mjs");
const art=resolve(process.env.ART_ROOT??".","src/tycoon/art");
const source=`
import * as T from "three";
import {createCampusLighting, ContactShadows} from "${art}/campusLighting.ts";
import {createStarterAsset,hasStarterAsset,STARTER_ASSETS} from "${art}/starterAssets.ts";
import {createProductionAsset,PRODUCTION_ASSETS} from "${art}/productionAssets.ts";
import {batchEquipment} from "${art}/equipmentBatch.ts";
const create=(id,level)=>batchEquipment((hasStarterAsset(id)?createStarterAsset:createProductionAsset)(id,level));
window.setup=()=>(${studio.toString()})(T,create,
  {...STARTER_ASSETS,...PRODUCTION_ASSETS},createCampusLighting,ContactShadows);
`;
function studio(T, create, catalog, lighting, Shadows) {
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.setSize(960,600,false);
  const scene=new T.Scene(), sky=lighting(scene);
  scene.background=new T.Color("#cee7e9");
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  const contact=new Shadows(scene,{base:true,color:"#28445a",opacity:.54});
  const board=new T.Mesh(new T.PlaneGeometry(45,45),new T.MeshStandardMaterial({color:"#cde4e4",roughness:.7}));
  board.rotation.x=-Math.PI*.5;
  board.position.y=-.01;
  board.receiveShadow=true;
  scene.add(board);
  let objects=[];
  window.arrange=(ids,quality,working)=>{
    objects.forEach(a=>a.dispose());
    objects=ids.map((id,i)=>{
      const {asset}=create(id,catalog[id].maxLevel);
      asset.root.position.x=(i-(ids.length-1)/2)*2.1;
      asset.pose("idle",.4);
      scene.add(asset.root);
      return asset;
    });
    const bounds=new T.Box3();
    const feet=objects.map(({root})=>{
      const size=new T.Box3().setFromObject(root,true).getSize(new T.Vector3());
      bounds.expandByObject(root,true);
      return {x:root.position.x,z:0,y:-.002,width:1.75*size.x,depth:1.75*size.z};
    });
    contact.update(feet);
    const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
    // Reserve room on all sides for the rotating silhouette.
    const half=.57*Math.max(size.y+.42*size.z,(size.x+.4*size.z)/1.6);
    Object.assign(camera,{top:half,bottom:-half,left:-half*1.6,right:half*1.6});
    camera.updateProjectionMatrix();
    sky.configure(renderer,quality);
    sky.setRegion({minX:-3,maxX:3,minZ:-1,maxZ:1});
    sky.setEquipment(objects.map(o=>o.root));
    window.capture=(yaw,time,warming=false)=>{
      camera.position.set(12*Math.sin(yaw),6,12*Math.cos(yaw)).add(center);
      camera.lookAt(center);
      objects.forEach(a=>a.pose(working?"working":"idle",time));
      sky.invalidate();
      sky.beforeRender(renderer,1000*time,true);
      renderer.render(scene,camera);
      if(warming)return;
      const {calls,triangles}=renderer.info.render;
      return {calls,triangles,programs:renderer.info.programs.length,
        reflection:objects.some(({root})=>{
          let mapped=false;root.traverse(o=>{if(o.material?.envMap)mapped=true});return mapped;
        }),
        frame:renderer.domElement.toDataURL("image/webp",.96).split(",")[1]};
    };
  };
}

const {output:chunks}=await build({
  configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"]},
  plugins:[{name:"g29-surface",enforce:"pre",resolveId(id,importer){
    if(id===entry)return entry;
    if(id.startsWith("@/"))return this.resolve(resolve(art,"../..",id.slice(2)),importer);
  },load:id=>id===entry?source:null}],
  build:{write:false,minify:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  await mkdir(out,{recursive:true});
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await page.addScriptTag({content:chunks.find(c=>c.isEntry).code});
  await page.evaluate(()=>window.setup());
  const frames=Number(process.env.FRAMES??1);
  assert.ok(Number.isInteger(frames)&&frames>=1&&frames<=180);
  const cases={pilot:["reattore","cappa"],qc:["bilancia","hplc"],plant:["reattore-gmp","bioreattore"]};
  const all=[];
  for(const [name,ids] of Object.entries(cases)){
    if(process.env.ONLY&&!process.env.ONLY.split(",").includes(name))continue;
    for(const tier of (process.env.TIERS??"low,balanced").split(",")){
      assert.ok(["low","balanced","high"].includes(tier));
      await page.evaluate(args=>window.arrange(...args),[ids,tier,process.argv.includes("--working")]);
      // Pre-filtering the panorama may reset Three's frame counters.
      await page.evaluate(()=>window.capture(.44,0,true));
      let reference;
      for(let i=0;i<frames;i++){
        const yaw=frames===1?.44:.68-1.10*i/(frames-1);
        const {frame,...cost}=await page.evaluate(([a,t])=>window.capture(a,t),[yaw,i/20]);
        assert.deepEqual(errors,[]);
        assert.ok(cost.calls>3&&cost.triangles>500);
        if(tier==="low")assert.equal(cost.reflection,false);
        if(i)assert.deepEqual(cost,reference);
        reference=cost;
        await writeFile(out+"/"+name+"-"+tier+"-"+String(i).padStart(3,"0")+".webp",Buffer.from(frame,"base64"));
      }
      console.log(name,tier,JSON.stringify(reference));
      all.push({name,tier,...reference});
    }
  }
  await writeFile(out+"/metrics.json",JSON.stringify(all,null,2));
}finally{await browser.close()}
