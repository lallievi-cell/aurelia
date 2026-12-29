import {build} from "vite";
import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {resolve} from "node:path";

// CHROMIUM_PATH=/path/to/chromium FRAMES=180 node scripts/crew-personality.mjs out [staff.glb]
// No FRAMES renders just the inspection views. Set CROWD=0 for quick visual iterations.
const out=process.argv[2]||"test-results/crew-personality";
const frames=Number(process.env.FRAMES??0);
assert.ok(Number.isInteger(frames)&&frames>=0&&frames<=180,"up to 180 frames at 24 fps");
const views=new Map([[10,"front"],[32,"three-quarter"],[76,"profile"],[119,"idle"],[136,"listen"],[163,"wave"]]);
await mkdir(out,{recursive:true});
const save=(name,data)=>writeFile(out+"/"+name+".png",Buffer.from(data,"base64"));
const model=await readFile(process.argv[3]||"public/models/staff_character.glb");
const bundle=await build({configFile:false,publicDir:false,logLevel:"error",build:{
 write:false,lib:{entry:resolve("scripts/crew-personality-scene.mjs"),formats:["es"]},minify:false,
}});
const code=bundle[0].output.find(a=>a.isEntry).code;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:1080,height:900}});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,320))});
 await page.route("http://studio.test/**",route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/scene.js")return route.fulfill({contentType:"text/javascript",body:code});
  if(path.endsWith(".glb"))return route.fulfill({contentType:"model/gltf-binary",body:model});
  return route.fulfill({contentType:"text/html",body:'<script type=module src="/scene.js"></script>'});
 });
 await page.goto("http://studio.test/");
 await page.waitForFunction(()=>window.cast!=null).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
 const cast=await page.evaluate(()=>window.cast);
 assert.deepEqual(cast.map(p=>p.body),["broad","slim","average"]);
 if(cast.some(p=>p.style))assert.deepEqual(cast.map(p=>p.style),["brisk","steady","easy"]);
 for(const actor of cast){
  assert.ok(actor.shirt,"operator in campus polo");
  assert.deepEqual(actor.uniform,cast[0].uniform,"same outfit and colors");
 }
 const report={fps:24,frames,cast,views:{}};
 async function checkpoint(view,tick,{stats,bounds,png}){
  await save(view,png);
  assert.equal(stats.instances,3);
  assert.equal(stats.activeMeshes,3);
  assert.deepEqual(bounds.map(b=>b.id),cast.map(p=>p.id));
  for(const b of bounds){
   assert.ok(b.left>0&&b.right<1080&&b.top>0&&b.bottom<900,view+" cropped "+JSON.stringify(b));
   assert.ok(b.bottom-b.top>(view==="map"?48:510),view+" missing full body "+b.id);
  }
  report.views[view]={tick,stats,bounds};
  console.log(view,tick,bounds.map(b=>b.id+" "+(b.right-b.left)+"×"+(b.bottom-b.top)).join(", "));
 }
 for(let tick=0;tick<180;tick++){
  const view=views.get(tick);
  if(!view&&tick>=frames)continue;
  const sample=await page.evaluate(([n,measure])=>window.personality(n,measure),[tick,!!view]);
  if(tick<frames)await save(String(tick).padStart(4,"0"),sample.png);
  if(view)await checkpoint(view,tick,sample);
  if(sample.map)await checkpoint("map",tick,sample.map);
 }
 if(process.env.CROWD!=="0"){
  const {empty,swaps,end,png}=await page.evaluate(()=>window.stress());
  await save("crowd",png);
  for(const [i,row] of swaps.entries()){
   assert.equal(row.instances,120);
   assert.equal(row.activeMeshes,120);
   assert.equal(row.calls,empty.calls+120*3,"one skin, shadow and marker per actor");
   assert.deepEqual(row,swaps[i%2],"stable wardrobe resources on swap "+i);
  }
  assert.equal(swaps[1].textures,swaps[0].textures);
  assert.equal(end.instances,0);
  assert.equal(end.textures,empty.textures);
  assert.ok(end.geometries<=empty.geometries+1,"only the shared marker may remain");
  report.crowd={empty,swaps,end};
  console.log("crowd",JSON.stringify({empty,campus:swaps[0],shift:swaps[1],repetitions:swaps.length-2,end}));
 }
 assert.deepEqual(errors,[]);
 await writeFile(out+"/report.json",JSON.stringify(report,null,2)+"\n");
}finally{await browser.close()}
