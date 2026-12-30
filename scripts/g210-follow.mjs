// Run the actual WebGL scene at fixed presentation steps, leaving the save and simulation alone.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { shift } from "./b13-shift.mjs";

const out=process.argv[2]??"test-results/g210-follow";
const baseline=process.argv.includes("--before");
const errors=[], report=[];
const film=process.argv.includes("--film");
const game=shift().idle;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:1152,height:720},deviceScaleFactor:1});
  page.setDefaultTimeout(180000);
  page.on("pageerror",err=>{errors.push(err.message);console.error(err.message);});
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    assert.match(body,/window\.probe=this/,"Missing camera probe");
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  const map=page.getByTestId("campus-scene").locator("canvas");
  async function ready(){
    await map.waitFor({state:"visible"});
    await page.waitForFunction(()=>window.probe?.renderer.domElement.isConnected&&window.probe.renderedFrames>0&&
      window.probe.staffAgents.length>=3&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  }
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await ready();
  const chosen=process.env.AURELIA_ACTOR||"p4";
  const output=await page.evaluate(id=>{
    const c=window.probe;
    cancelAnimationFrame(c.animFrameId);
    c.stopCameraMotion();
    c.setSelectedStaff(id);c.focusSelectedStaff();
    c.advanceCameraMotion(performance.now()+500);
    c.setPlayback(true,1);
    const actor=c.staffAgents.find(a=>a.id===id);
    const offset=c.camTarget.clone().sub(actor.group.position);
    window.measure=()=>{
      const point=actor.group.position;
      const err=c.camTarget.clone().sub(point).sub(offset);
      const screen=point.clone().project(c.camera);
      return {pose:actor.rig.root.userData.pose,id:actor.id,x:point.x,z:point.z,screenX:(1+screen.x)/2,screenY:(1-screen.y)/2,
        lag:Math.hypot(err.x,err.z)/c.currentZoom,span:c.currentZoom};
    };
    return window.measure();
  },chosen);
  console.log("selected",chosen,output);
  const frames=240;
  for(let index=0;index<frames;){
    const capture=film&&index>=100;
    const batch=capture?1:Math.min(10,frames-index);
    const result=await page.evaluate(({capture,batch})=>{
      const c=window.probe;
      const rows=[];
      let image;
      for(let j=0;j<batch;j++){
        if(capture){
          const now=performance.now;
          const clock=c.startTime+(c.workTime+.05)*1000;
          c.lastTime=clock-50;
          c.wasContinuous=false;
          performance.now=()=>clock;
          try{c.renderLoop();}finally{performance.now=now;}
          cancelAnimationFrame(c.animFrameId);
          image=c.renderer.domElement.toDataURL("image/webp",.96);
        }else c.updateAnimations(.05,c.workTime+.05);
        rows.push(window.measure());
      }
      return {rows,image};
    },{capture,batch});
    if(result.image)await writeFile(out+"/walk-"+String(index).padStart(3,"0")+".webp",Buffer.from(result.image.split(",")[1],"base64"));
    report.push(...result.rows);
    index+=batch;
    if(index%40===0)console.log("step",index,"lag",result.rows.at(-1).lag);
  }

  if(film&&!baseline){
    // Sample the renderer's 320 ms quarter-turn in 10 ms increments for slow motion.
    for(let i=0;i<=32;i++){
      const data=await page.evaluate(i=>{
        const c=window.probe;
        if(!i){c.setPlayback(false,1);c.rotateView(1);}
        const now=performance.now,clock=c.cameraMotion.start+i*10;
        c.lastTime=clock-10;c.wasContinuous=false;
        performance.now=()=>clock;
        try{c.renderLoop();}finally{performance.now=now;}
        cancelAnimationFrame(c.animFrameId);
        return c.renderer.domElement.toDataURL("image/webp",.96);
      },i);
      await writeFile(out+"/turn-"+String(i).padStart(3,"0")+".webp",Buffer.from(data.split(",")[1],"base64"));
    }
  }

  const check=await page.evaluate(id=>{
    const c=window.probe;
    const rect=c.focusRect;
    c.setPlayback(false,1);c.focusSelectedStaff();c.advanceCameraMotion(performance.now()+500);
    c.rotateView(1);
    const distances=[];
    for(let i=0;i<=24;i++){
      c.advanceCameraMotion(c.cameraMotion.start+320*i/24);
      const {screenX}=window.measure();
      distances.push(Math.abs(screenX-(rect.left+rect.right)/2));
    }
    const cells=[{c:2,r:3},{c:3,r:3},{c:4,r:3}];
    c.setMapRoute({id,kind:"trip",cells});
    c.advanceCameraMotion(performance.now()+500);
    const target=c.camTarget.clone();
    c.setPlayback(true,1);
    for(let i=0;i<40;i++)c.updateAnimations(.05,c.workTime+.05);
    const routeDrift=c.camTarget.distanceTo(target);
    c.setZoom(.9);
    const manual=c.camTarget.clone();
    c.setMapRoute({id,kind:"trip",cells:cells.slice(1)});
    const restarted=!!c.cameraMotion;
    c.advanceCameraMotion(performance.now()+500);
    c.setMapRoute(null);
    c.advanceCameraMotion(performance.now()+500);
    for(let i=0;i<30;i++)c.updateAnimations(.05,c.workTime+.05);
    return {rotationX:Math.max(...distances),routeDrift,restarted,manualDrift:c.camTarget.distanceTo(manual),
      selected:c.selectedStaffId,focused:c.focusedStaffId};
  },chosen);
  const maxLag=Math.max(...report.map(r=>r.lag));
  const travel=Math.max(...report.map(r=>Math.hypot(r.x-output.x,r.z-output.z)));
  console.log({maxLag,travel,check,errors});
  await writeFile(out+"/follow.json",JSON.stringify({maxLag,travel,check,report},null,2));
  assert.deepEqual(errors,[]);
  assert.equal(check.selected,chosen);
  assert.ok(travel>.25,"fixture must include a real walking interval");
  if(!baseline){
    assert.ok(maxLag<=.04501);
    assert.ok(check.rotationX<.001);
    assert.ok(check.routeDrift<1e-5);
    assert.equal(check.restarted,false);
    assert.equal(check.focused,null);
    assert.ok(check.manualDrift<1e-5);
  }
}finally{await browser.close();}
