// Sample one real coordinated intervention at 1× in the local Pages bundle.
// Camera crop for the film only. No replacement actors, poses or routes.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { references } from "./g20-fixture.mjs";

const {before,game}=references().find(x=>x.id==="mid");
const worker=game.rooms.find(r=>r.type==="workshop").serviceLog.worker;
const out=process.argv[2]??"test-results/g20-journey";
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/";
const frames=[];
const errors=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try{
  const page=await browser.newPage({viewport:{width:800,height:800},deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
  page.on("pageerror",err=>errors.push(String(err)));
  await page.route("https://fonts.**/*",route=>route.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.g20=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },before);
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.g20?.renderedFrames>1 && window.g20.staffGlb.isReady()
    && window.g20.staffGlb.stats().instances>=window.g20.staffAgents.length);
  await page.evaluate(({before,game,worker})=>{
    const c=window.g20;
    cancelAnimationFrame(c.animFrameId);
    c.stopCameraMotion();
    c.setPlayback(false,1);
    c.update(before,null,null);
    c.setPlayback(true,1);
    c.update(game,null,null);
    c.renderer.setPixelRatio(1);
    c.renderer.setSize(800,800,false);
    c.camTarget.copy(c.staffWorld({c:3.1,r:5.35}));
    c.camTarget.y=.8;
    c.setZoomSpan(13.5);
    c.camera.left=-6.75;
    c.camera.right=6.75;
    c.camera.updateProjectionMatrix();
    c.updateCameraPosition();
    const staff=c.staffAgents.find(a=>a.id===worker);
    if(!staff?.routePlayback?.pending.length)throw Error("Missing commute");
    let virtual=performance.now();
    window.take=()=>{
      const real=performance.now;
      virtual+=50;
      try{
        performance.now=()=>virtual;
        c.lastTime=virtual-50;
        c.wasContinuous=false;
        c.frameDirty=true;
        const frame=c.renderedFrames;
        c.renderLoop();
        cancelAnimationFrame(c.animFrameId);
        const canvas=c.renderer.domElement;
        if(canvas.dataset.renderError||frame===c.renderedFrames)throw Error("Frame missing");
        const actor=c.staffGlb.instances.get(worker);
        const bone=name=>actor.skeleton.getBoneByName(name).getWorldPosition(c.camTarget.clone()).toArray();
        const pos=staff.group.position.clone();
        const screen=pos.clone().project(c.camera);
        return {position:pos.toArray(),face:bone("Eyes"),foot:bone("FootL"),heading:staff.group.rotation.y,
          clip:actor.currentClip,pending:staff.routePlayback.pending.length,
          x:Math.round((1+screen.x)*400),y:Math.round((1-screen.y)*400),
          data:canvas.toDataURL("image/jpeg",.965).split(",")[1]};
      }finally{performance.now=real;}
    };
  },{before,game,worker});
  for(let i=1;i<=200;i++){
    const {data,...row}=await page.evaluate(()=>window.take());
    await writeFile(out+"/"+String(i).padStart(3,"0")+".jpg",Buffer.from(data,"base64"));
    frames.push({frame:i,...row});
    if(i===1||i%10===0)console.log(i,row.clip,row.pending,row.x,row.y);
  }
  await writeFile(out+"/journey.json",JSON.stringify({worker,hz:20,frames},null,2));
  assert.ok(frames.some(f=>f.clip==="Walk"));
  assert.equal(frames.at(-1).pending,0);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
