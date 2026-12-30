// Compare every level at an identical angle, scale and work phase.
import assert from "node:assert/strict";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

const output = process.argv[2] ?? "test-results/g27/gear";
const entry = resolve("scripts/g27-gear-studio-virtual.mjs");
const source = `
import * as T from "three";
import {createCampusLighting, ContactShadows} from "../src/tycoon/art/campusLighting.ts";
import {createStarterAsset,hasStarterAsset,STARTER_ASSETS} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset,PRODUCTION_ASSETS} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
const create=(id,level)=>batchEquipment((hasStarterAsset(id)?createStarterAsset:createProductionAsset)(id,level));
window.setup=()=>(${studio.toString()})(T,create,
  {...STARTER_ASSETS,...PRODUCTION_ASSETS},createCampusLighting,ContactShadows);
`;

async function studio(T, create, catalog, lighting, Shadows) {
  document.fonts.add(await new FontFace("Nunito","url(/font.woff2)",{weight:"200 1000"}).load());
  const width = 720;
  const board = document.createElement("canvas");
  board.width = width;
  board.height = 1280;
  const ctx = board.getContext("2d");
  const renderer = new T.WebGLRenderer({antialias:true, alpha:true});

  renderer.toneMapping = T.ACESFilmicToneMapping;
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,100);
  const scene = new T.Scene();
  const light = lighting(scene);
  light.configure(renderer,"low");
  const contact = new Shadows(scene,{base:true,color:"#28445a",opacity:.54});
  const navy = "#10354d";
  function label(text,x,y,size,color,align="left",max=width) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = "900 " + size + "px Nunito";
    ctx.fillText(text,x,y,max);
  }
  const ids=Object.keys(catalog).filter(id=>catalog[id].maxLevel>1);
  let pair = [];
  window.shot = id => {
    for (const {asset} of pair) asset.dispose();
    const levels=catalog[id].maxLevel;
    pair=Array.from({length:levels},(_,i)=>create(id,i+1));
    const height=1164/levels-6;
    renderer.setSize(width,height,false);
    ctx.fillStyle = navy;
    ctx.fillRect(0,0,width,board.height);
    label("AURELIA   /   STRUMENTI",27,39,22,"#77ded1");
    label("G2.7",692,39,24,"#ffdc80","right");
    label(catalog[id].name,25,95,46,"white","left",668);

    // Share a single scale across levels and through the entire motion.
    const yaw = .48, pitch = id === "bilancia" ? .54 : .45;
    camera.position.set(10*Math.sin(yaw),10*Math.tan(pitch),10*Math.cos(yaw));
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    const bounds = new T.Box3();
    const footprints = pair.map(({asset}) => {
      const root = asset.root;
      asset.pose("working",1);
      const size = new T.Box3().setFromObject(root,true).getSize(new T.Vector3());
      // Measure the on-screen profile instead of including the empty corners of a box.
      const pivot = new T.Group();
      pivot.quaternion.copy(camera.quaternion).invert();
      pivot.add(root);
      bounds.expandByObject(pivot,true);
      pivot.remove(root);
      return {x:0,z:0,y:-.002,width:1.8*size.x,depth:1.88*size.z};
    });
    const center = bounds.getCenter(new T.Vector3()).applyQuaternion(camera.quaternion);
    const size = bounds.getSize(new T.Vector3());
    const half = .575*Math.max(size.y,size.x*height/width);
    camera.position.add(center);
    Object.assign(camera,{top:half,bottom:-half,left:-half*width/height,right:half*width/height});
    camera.updateProjectionMatrix();

    function render(index,seconds) {
      const {asset,stats} = pair[index];
      contact.update([footprints[index]]);
      if (typeof seconds==="number") asset.pose("working",seconds);
      else asset.pose(...seconds);
      scene.add(asset.root);
      renderer.render(scene,camera);
      asset.root.removeFromParent();
      if (renderer.getContext().isContextLost()) throw Error("Lost WebGL context");
      const {calls,triangles} = renderer.info.render;
      if (calls < 2 || triangles < 100) throw Error("Missing geometry " + id);

      const y = 122 + (height+6)*index;
      const bg = ctx.createLinearGradient(0,y,0,y+height);
      bg.addColorStop(0,"#ecf8fa");
      bg.addColorStop(1,"#b5d3d9");
      ctx.fillStyle = bg;
      ctx.fillRect(0,y,width,height);
      ctx.drawImage(renderer.domElement,0,y);
      ctx.fillStyle = [navy,"#00776e","#935020"][index];
      ctx.beginPath();
      ctx.roundRect(16,y+16,110,47,24);
      ctx.fill();
      label("Liv. "+(index+1),71,y+49,28,"white","center");
      // Exclude the contact decal (one quad) from model costs.
      return {...stats,calls:calls-1,triangles:triangles-2};
    }
    window.frame=(f,count)=>{
      const arc=count>1?.66*(f/(count-1)-.5):0;
      camera.position.set(10*Math.sin(yaw+arc),10*Math.tan(pitch),10*Math.cos(yaw+arc)).add(center);
      camera.lookAt(center);
      camera.updateMatrixWorld();
      const metrics=pair.map((_,i)=>render(i,.55+f/20));
      return {metrics,data:board.toDataURL("image/webp",.96).split(",")[1]};
    };
  };
  return ids;
}

const {output:chunks} = await build({
  configFile:false, publicDir:false, logLevel:"error", resolve:{dedupe:["three"]},
  plugins:[{
    name:"g27-gear-studio", enforce:"pre",
    resolveId(id,importer) {
      if (id === entry) return entry;
      if (id.startsWith("@/")) return this.resolve(resolve(".", "src", id.slice(2)), importer);
    },
    load:id => id === entry ? source : null,
  }],
  build:{write:false,minify:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try {
  await mkdir(output,{recursive:true});
  const page = await browser.newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const files = {
    "/":["text/html",'<meta charset="utf-8"><script defer src="/scene.js"></script>'],
    "/scene.js":["text/javascript", chunks.find(c=>c.isEntry).code],
    "/favicon.ico":["image/x-icon",Buffer.alloc(0)],
    "/font.woff2":["font/woff2", await readFile("src/components/atelier/nunito-latin-wght-normal.woff2")],
  };
  await page.route("**/*",route => {
    const file = files[new URL(route.request().url()).pathname];
    return file ? route.fulfill({contentType:file[0],body:file[1]}) : route.abort();
  });
  await page.goto("http://studio.test/");
  const ids = await page.evaluate(() => window.setup());
  const selected=process.env.MODEL?.split(",")??ids;
  const count=process.argv.includes("--sequence")?48:1;
  for(const id of selected){
    assert.ok(ids.includes(id),id);
    await page.evaluate(id=>window.shot(id),id);
    for(let f=0;f<count;f++){
      const {metrics,data}=await page.evaluate(([i,n])=>window.frame(i,n),[f,count]);
      const suffix=count>1?"-"+String(f).padStart(3,"0"):"";
      await writeFile(resolve(output,id+suffix+".webp"),Buffer.from(data,"base64"));
      if(f===0)console.log(id,metrics.map(m=>[m.triangles,m.calls]));
    }
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
