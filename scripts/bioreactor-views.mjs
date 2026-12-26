// Disposable visual fixture. Three copies in one room are only for visual comparison.
// No game rules, save or public bundle are changed by this test.
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/bioreactor";
await mkdir(out,{recursive:true});
const model=load("src/tycoon/model.ts");
const game=model.placeRoom(model.newGame("Nuova Pharma","sintesi",2),"qc",4,3,{w:4,h:3});
const room=game.rooms.at(-1);
room.type="sterile";
game.tech.push("gmp","asettico");
room.slots=Array.from({length:6},(_,i)=>({item:i<3?{
  defId:"bioreattore",level:i+1,floorPose:{x:3.3+1.5*i,z:5.1-1.5*i,turn:0}
}:null}));
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const width of [1280,390]){
  const mobile=width===390;
  const p=await b.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  await p.route("https://fonts.**/*",route=>route.abort());
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await p.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  await p.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/",{waitUntil:"domcontentloaded"});
  const canvas=p.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor();
  await p.waitForFunction(()=>window.probe?.renderedFrames>=3);
  const levels=await p.evaluate(()=>window.probe.starterArt.filter(a=>a.id==="bioreattore").map(a=>a.level));
  assert.deepEqual(levels,[1,2,3]);
  for(const state of ["idle","working","offline","reverse"]){
    const frame=await p.evaluate(({state,mobile})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      const items=cam.starterArt.filter(a=>a.id==="bioreattore");
      const pos=items[1].asset.root.getWorldPosition(cam.camTarget.clone());
      const angle=Math.PI/4+(state==="reverse"?Math.PI:0);
      cam.cameraAngle=angle;
      const r=Math.hypot(26,26);
      cam.camOffset.set(Math.sin(angle)*r,32,Math.cos(angle)*r);
      cam.camTarget.set(pos.x,.83,pos.z);
      cam.setZoomSpan(mobile?14.7:4);
      cam.updateCameraPosition();
      for(const row of items)row.asset.pose(state==="reverse"?"working":state,1.18);
      cam.frameDirty=true;
      return cam.renderedFrames;
    },{state,mobile});
    await p.waitForFunction(f=>window.probe.renderedFrames>f,frame);
    const stats=JSON.parse(await canvas.getAttribute("data-render-stats"));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await p.screenshot({path:out+"/"+width+"-"+state+".png"});
    console.log(width,state,stats.tier,stats.triangles,stats.calls);
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}
