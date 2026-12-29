import {build} from "vite";
import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {resolve} from "node:path";

// Render the live GLB layer with a fixed orthographic camera for repeatable
// comparisons. Same identities, lighting, camera and timeline for each revision.
const out=process.argv[2]||"test-results/crew-studio";
await mkdir(out,{recursive:true});
const model=await readFile(process.argv[3]||"public/models/staff_character.glb");
const bundle=await build({configFile:false,publicDir:false,logLevel:"error",build:{
 write:false,lib:{entry:resolve("scripts/crew-scene.mjs"),formats:["es"]},minify:false,
}});
const code=bundle[0].output.find(a=>a.isEntry).code;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:1440,height:640}});
 if(process.env.WARDROBE==="1")await page.addInitScript(()=>{window.wardrobeCheck=true});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,320))});
 await page.route("http://studio.test/**",route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/scene.js")return route.fulfill({contentType:"text/javascript",body:code});
  if(path.endsWith(".glb"))return route.fulfill({contentType:"model/gltf-binary",body:model});
  return route.fulfill({contentType:"text/html",body:'<style>*{margin:0}canvas{display:block}</style><script type=module src="/scene.js"></script>'});
 });
 await page.goto("http://studio.test/");
 await page.waitForFunction(()=>window.studio!=null,undefined,{timeout:30000}).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
 for(const view of ["cast","faces","action","walk"]){
  const stats=await page.evaluate(view=>window.studio(view,0),view);
  assert.ok(stats.loaded&&stats.instances===5);
  console.log(view,JSON.stringify(stats));
  await page.screenshot({path:out+"/"+view+".png"});
 }
 if(process.env.FRAMES){
  await page.evaluate(()=>window.studio("cast",0));
  for(let i=0;i<Number(process.env.FRAMES);i++){
   const data=await page.evaluate(i=>{window.studio("film",i);return document.querySelector("canvas").toDataURL("image/png").split(",")[1]},i);
   await writeFile(out+"/"+String(i).padStart(4,"0")+".png",Buffer.from(data,"base64"));
  }
 }
 const crowd=await page.evaluate(()=>window.crowd());
 console.log("crowd",JSON.stringify(crowd));
 for(const sample of [crowd.campus,crowd.shift]){
  assert.equal(sample.instances,36);
  assert.equal(sample.activeMeshes,36,"one active skin per actor");
  assert.ok(sample.calls<=crowd.empty.calls+3*36,"at most body, shadow and marker per actor");
 }
 assert.equal(crowd.shift.textures,crowd.campus.textures,"outfit swap reclaims old textures");
 // Regressions include per-skeleton bone textures left behind on wardrobe change.
 assert.ok(crowd.end.textures<=crowd.empty.textures,"release idle textures");
 assert.ok(crowd.end.geometries<=crowd.empty.geometries+1,"only the shared marker may remain");
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
