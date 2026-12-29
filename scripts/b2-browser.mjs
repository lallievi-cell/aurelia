import {logisticsCampus} from "./b2-campus.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const g=logisticsCampus();
const out=process.argv[2]||"test-results/b2-campus";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const width of [1280,390]){
  const mobile=width===390;
  const p=await browser.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(75000);
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  await p.route("https://fonts.**/*",route=>route.abort());
  // Expose the camera in this local Playwright page only. No test hooks in the game.
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await p.addInitScript(game=>{
   localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
   sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },g);
  await p.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>window.probe?.renderedFrames>=2);

  const ids=["gabbia","registro","baia","gdp"];
  for(const name of ["warehouse","quarantine","shipping"]){
   const frame=await p.evaluate(({mobile,name,ids})=>{
    const cam=window.probe;
    cam.stopCameraMotion();
    const units=ids.map(id=>cam.starterArt.find(a=>a.id===id));
    const matches=name==="warehouse"?["scaffale","transpallet"]:name==="shipping"?ids.slice(2):ids.slice(0,2);
    const points=matches.map(id=>cam.starterArt.find(a=>a.id===id).asset.root.getWorldPosition(cam.camTarget.clone()));
    cam.camTarget.copy(points[0]).lerp(points[1],.5);
    cam.camTarget.y=.8;
    cam.camTarget.z+=1;
    cam.setZoomSpan(mobile?15.7:7.8);
    cam.updateCameraPosition();
    cam.frameDirty=true;
    return {frame:cam.renderedFrames,equipment:units.map(a=>[a.id,a.activity,a.level])};
   },{mobile,name,ids});
   await p.waitForFunction(f=>window.probe.renderedFrames>f,frame.frame);
   if(!process.env.B2_BASELINE)assert.deepEqual(frame.equipment,ids.map(id=>[id,"idle",1]));
   if(name!=="warehouse"||!mobile)await p.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled"});
  }
  for(let turn=1;turn<=4;turn++){
   const before=await p.evaluate(()=>{
    const cam=window.probe;
    cam.rotateView(1);
    return cam.renderedFrames;
   });
   await p.waitForFunction(f=>!window.probe.cameraMotion && window.probe.renderedFrames>f,before);
   if(turn===2)await p.screenshot({path:out+"/"+width+"-rear.png",animations:"disabled"});
  }
  const pos=await p.evaluate(()=>{
   const cam=window.probe;
   const obj=cam.starterArt.find(a=>a.id==="baia").asset.root;
   const point=obj.getWorldPosition(cam.camTarget.clone());
   point.y+=.87;
   point.project(cam.camera);
   const r=cam.renderer.domElement.getBoundingClientRect();
   return [r.left+(1+point.x)*.5*r.width,r.top+(1-point.y)*.5*r.height];
  });
  if(mobile)await p.touchscreen.tap(...pos);
  else await p.mouse.click(...pos);
  await p.waitForFunction(id=>window.probe.selectedRoomId===id,g.rooms.find(r=>r.type==="shipping").id,{timeout:15000});
  await p.screenshot({path:out+"/"+width+"-selected.png",animations:"disabled"});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log(width,"bay selected after 4 rotations",errors);
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await browser.close()}
