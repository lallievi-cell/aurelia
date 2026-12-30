import {chromium} from "playwright";
import {revealTools} from "./campus-tools.mjs";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";

const output=process.argv[2]||"test-results/lake";
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[1280,800],[390,844],[844,390]]){
  if(process.env.WIDTH&&width!==Number(process.env.WIDTH))continue;
  const phone=width<1000;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:phone,reducedMotion:"no-preference"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,600));});
  page.setDefaultTimeout(90000);
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.fulfill({contentType:"text/css",body:""}));
  const click=name=>{
   const button=page.getByRole("button",{name,exact:true});
   return phone?button.tap():button.click();
  };
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  const stats=async()=>JSON.parse(await canvas.getAttribute("data-render-stats"));
  const cameraButton=async name=>{
   await revealTools(page);
   const previous=(await stats()).camera;
   await click(name);
   await page.waitForFunction(prev=>{
    const f=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats);
    return !f.camera.moving&&Math.abs(f.camera.zoom-prev.zoom)>.1;
   },previous);
  };
  const snap=async label=>{
   await page.screenshot({path:output+"/"+width+"-"+label+".png",animations:"disabled",timeout:90000});
   const s=await stats();
   console.log(width,label,s.calls,s.triangles,s.tier,s.camera.zoom,s.camera.x,s.camera.z,s.lake);
   assert.ok(s.calls<900);
   assert.ok(s.world.includes("aurelia-lungolago")&&s.world.includes("aurelia-faro"));
   assert.equal(await canvas.getAttribute("data-render-error"),null);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
  };
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.getByTestId("menu-new-game").click();
  await click("Inizia da L’officina");
  await canvas.waitFor({state:"visible"});
  await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}").camera?.moving===false);
  await cameraButton("Panoramica terreni");
  await snap("panorama");
  const finger=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>finger.send("Input.dispatchTouchEvent",{type,touchPoints});
  // Project a point in the wide view. Drag it to the centre, rest another
  // finger before releasing to stop inertia, then use the game's zoom buttons.
  const approach=async(z,span)=>{
   const {camera,campus}=await stats(),box=await canvas.boundingBox();
   const x=-Math.max(45,campus.cols*1.2+12);
   const scale=box.height/camera.zoom;
   const dx=(Math.cos(camera.angle)*x-Math.sin(camera.angle)*z)*scale;
   const dy=(Math.sin(camera.angle)*x+Math.cos(camera.angle)*z)*scale*32/Math.hypot(26,26,32);
   const start={x:box.x+box.width/2+dx/2,y:box.y+box.height/2+dy/2,id:1};
   const end={x:start.x-dx,y:start.y-dy,id:1};
   await touch("touchStart",start);
   await touch("touchMove",end);
   await touch("touchStart",end,{x:end.x-45,y:end.y,id:2});
   await touch("touchEnd");
   await page.waitForFunction(({x,z})=>{
    const c=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera;
    return !c.moving&&Math.hypot(x-c.x,z-c.z)<.5;
   },{x,z});
   for(let zoom=camera.zoom;zoom>span*1.08;zoom*=.85)await cameraButton("Zoom avanti 3D");
   const c=(await stats()).camera;
   assert.ok(Math.hypot(x-c.x,z-c.z)<.5&&Math.abs(c.zoom-span)<.1*span);
  };
  if(!process.env.SHORTCUTS){
   await approach(width<height?13:-5,width<height?57:29);
   await snap("molo");
   if(!phone){
    await cameraButton("Panoramica terreni");
    await approach(45,28);
    await snap("faro");
   }
  }
  if((await stats()).lake){
   // Use actual projected positions, no invisible elements or debug camera.
   for(const name of ["pontile","isola"]){
    if((await stats()).camera.zoom<=70)await cameraButton("Panoramica terreni");
    const {camera,campus}=await stats(),box=await canvas.boundingBox();
    const pier=name==="pontile";
    const x=-campus.cols*1.2-(pier?29:25),z=pier?0:campus.rows*1.2+30;
    const scale=box.height/camera.zoom;
    const px=box.x+box.width/2+(Math.cos(camera.angle)*x-Math.sin(camera.angle)*z)*scale;
    const py=box.y+box.height/2+(Math.sin(camera.angle)*x+Math.cos(camera.angle)*z)*scale*32/Math.hypot(26,26,32);
    if(phone)await page.touchscreen.tap(px,py);
    else await page.mouse.click(px,py);
    await page.waitForFunction(({x,z})=>{
     const c=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera;
     return !c.moving&&Math.hypot(x-c.x,z-c.z)<.1&&c.zoom<=70;
    },{x:pier?x+2:x,z:pier?-(campus.rows*1.2-1.65)*.24:z});
    await snap(name);
    assert.ok((await stats()).lake.visible);
   }
  }
  const start=(await stats()).lake;
  if(start){
   assert.ok(Number.isFinite(start.time));
   await click("Fai scorrere le settimane");
   await page.waitForFunction(t=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).lake.time>t,start.time);
   await click("Metti in pausa");
   await snap("pausa");
   const frozen=await stats();
   await page.waitForTimeout(600);
   assert.equal((await stats()).lake.time,frozen.lake.time);
   await page.emulateMedia({reducedMotion:"reduce"});
   await click("Fai scorrere le settimane");
   await page.waitForFunction(n=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).frames>n+3,frozen.frames);
   await click("Metti in pausa");
   assert.equal((await stats()).lake.time,frozen.lake.time);
   assert.deepEqual(errors,[]);
  }
  await page.close();
 }
}finally{await browser.close()}
