import {build} from "vite";
import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {resolve} from "node:path";

// CHROMIUM_PATH=/path/to/chromium FRAMES=288 node scripts/crew-acting.mjs out [staff.glb]
// No FRAMES renders just the inspection views. The same bounds checks run for every rendered movie frame.
const out=process.argv[2]||"test-results/crew-acting";
const frames=Number(process.env.FRAMES??0);
assert.ok(Number.isInteger(frames)&&frames>=0&&frames<=288,"up to 288 frames at 24 fps");
const views=new Map([[11,"lift"],[19,"wave"],[43,"answer"],[84,"talk"],[103,"speak"],[137,"listen"],
 [164,"tired"],[182,"happy"],[204,"read"],[231,"check"],[245,"case"],[267,"step"],[287,"end"]]);
await mkdir(out,{recursive:true});
const save=(name,data)=>writeFile(out+"/"+name+".png",Buffer.from(data,"base64"));
const model=await readFile(process.argv[3]||"public/models/staff_character.glb");
const bundle=await build({configFile:false,publicDir:false,logLevel:"error",build:{
 write:false,lib:{entry:resolve("scripts/crew-acting-scene.mjs"),formats:["es"]},minify:false,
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
 await page.waitForFunction(()=>window.acting!=null).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
 const report={fps:24,frames,views:{}};
 for(let tick=0;tick<288;tick++){
  const view=views.get(tick);
  if(!view&&tick>=frames)continue;
  const {stats,bounds,png}=await page.evaluate(n=>window.acting(n),tick);
  if(tick<frames)await save(String(tick).padStart(4,"0"),png);
  if(view){
   await save(view,png);
   report.views[view]={tick,stats,bounds};
   console.log(view,tick,bounds.map(b=>[b.part,b.left,b.right,b.top,b.bottom].join(" ")).join(", "));
  }
  assert.equal(stats.instances,tick<96?2:1);
  assert.equal(stats.activeMeshes,stats.instances);
  assert.equal(bounds.filter(b=>b.part==="head").length,stats.instances);
  for(const b of bounds){
   const visible=b.left>0&&b.right<1080&&b.top>0&&b.bottom<900;
   assert.ok(visible,"cropped at "+tick+" "+JSON.stringify(b));
   const minSize=b.part==="head"?(tick>=96&&tick<192?460:252):55;
   assert.ok(b.bottom-b.top>=minSize,"missing detail at "+tick+" "+JSON.stringify(b));
  }
 }
 // Compare the screen positions of real animated vertices, not pose tags.
 const part=(shot,id,key)=>report.views[shot].bounds.find(b=>b.id===id&&b.part===key);
 for(const [shot,id] of [["wave","cast13"],["answer","cast4"]]){
  const raised=part(shot,id,"wave"),head=part(shot,id,"head");
  assert.ok(raised.top<head.bottom&&raised.top+100<part("talk",id,"wave").top,shot+" should lift a hand towards the face");
 }
 for(const shot of ["read","check","case","step","end"]){
  const grip=report.views[shot].bounds.find(b=>b.part==="grip");
  assert.ok(grip.right-grip.left>84,"prop in frame for "+shot);
 }
 assert.deepEqual(errors,[]);
 await writeFile(out+"/report.json",JSON.stringify(report,null,2)+"\n");
}finally{await browser.close()}
