// Serve a local Pages build, then run with Node 22+ and Playwright Chromium.
// No test flags, profilers or fixtures shipped to players.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { references } from "./g20-fixture.mjs";
import { cameraOffset } from "../src/tycoon/art/cameraMath.ts";

const output=process.argv[2]||"test-results/g212/run";
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/";
const fixture=references().find(s=>s.id==="busy");
const frames=Number(process.env.G212_FRAMES||40);
const cycles=Number(process.env.G212_CYCLES||12);
assert.ok(Number.isInteger(frames)&&frames>=20&&Number.isInteger(cycles)&&cycles>=4);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const summary=values=>{
  const sorted=[...values].sort((a,b)=>a-b);
  const mid=Math.floor(values.length/2);
  return {n:values.length,median:(sorted[mid]+sorted[Math.floor((values.length-1)/2)])/2,p95:sorted[Math.ceil(.95*values.length)-1]};
};
async function run(format,width,height,base=url,bootOnly=false){
  const mobile=format==="phone",errors=[];
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  const cdp=await page.context().newCDPSession(page);
  async function memory(){
    await cdp.send("HeapProfiler.collectGarbage");
    const {usedSize,backingStorageSize}=await cdp.send("Runtime.getHeapUsage");
    return {usedSize,backingStorageSize,...await page.evaluate(()=>{
      const c=window.probe;
      return {...c.renderer.info.memory,programs:c.renderer.info.programs.length,staff:c.staffAgents.length,
        builds:c.sceneBuilds,terrain:c.terrainBuilds,frames:c.renderedFrames};
    })};
  }
  page.setDefaultTimeout(150000);
  page.on("pageerror",err=>errors.push(String(err)));
  page.on("console",msg=>{if(msg.type()==="error"&&/WebGL|shader|THREE/i.test(msg.text()))errors.push(msg.text())});
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch(),src=await response.text();
    const key="this.camera.lookAt(this.camTarget)";
    assert.ok(src.includes(key),"camera hook");
    await route.fulfill({response,body:src.replace(key,"window.probe=this,"+key)});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    window.boot=performance.now();
  },fixture.game);
  console.log("load",format);
  await page.goto(base,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.isReady()
    &&window.probe.staffGlb.stats().instances>=window.probe.staffAgents.length);
  if(bootOnly){
    const ms=await page.evaluate(()=>performance.now()-window.boot);
    assert.deepEqual(errors,[]);
    await page.close();
    return ms;
  }
  const boot=await page.evaluate(({center,offset})=>{
    const c=window.probe,readyMs=performance.now()-window.boot;
    cancelAnimationFrame(c.animFrameId);c.stopCameraMotion();
    c.camTarget.copy(c.staffWorld(center));c.camTarget.y=.8;
    c.cameraAngle=Math.PI/4;c.camOffset.set(offset.x,offset.y,offset.z);
    c.setZoomSpan(26);c.updateCameraPosition();
    const gl=c.renderer.getContext(),ext=gl.getExtension("WEBGL_debug_renderer_info");
    window.frame=()=>{
      const count=c.renderedFrames;
      cancelAnimationFrame(c.animFrameId);c.renderLoop();cancelAnimationFrame(c.animFrameId);
      if(c.renderedFrames!==count+1||c.renderer.domElement.dataset.renderError||gl.isContextLost())
        throw Error(c.renderer.domElement.dataset.renderError||"Lost campus render");
    };
    c.setPlayback(false,1);c.frameDirty=true;window.frame();
    return {readyMs,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):"unavailable",
      tier:c.renderBudget.tier,dpr:c.renderer.getPixelRatio(),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
      week:c.currentGame.week,rooms:c.currentGame.rooms.length};
  },{center:fixture.focus,offset:cameraOffset(Math.PI/4)});
  const start=await memory();
  const idle=await page.evaluate(async()=>{
    const c=window.probe;
    // Inspect the natural scheduler for 12 display callbacks with no input.
    cancelAnimationFrame(c.animFrameId);c.renderLoop();
    const before=c.renderedFrames;
    const queued=[];
    for(let i=0;i<12;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      queued.push(c.animFrameId!==null);
    }
    cancelAnimationFrame(c.animFrameId);
    return {draws:c.renderedFrames-before,pending:queued.filter(Boolean).length};
  });
  assert.equal(idle.draws,0);
  assert.equal(boot.rooms,fixture.game.rooms.length);assert.equal(start.staff,fixture.game.staff.length);
  console.log("ready",format,boot.readyMs,start.geometries);
  // Wall intervals between consecutive callbacks. No screenshots, forced
  // readbacks, artificial clock, GC or inspector round trips in this window.
  const samples=await page.evaluate(async count=>{
    const c=window.probe,rows=[];
    c.setPlayback(true,1);cancelAnimationFrame(c.animFrameId);
    let last;
    for(let i=0;i<count+5;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      const now=performance.now();
      window.frame();
      const elapsed=performance.now()-now;
      const {calls,triangles}=c.renderer.info.render;
      if(i>=5)rows.push({interval:now-last,submit:elapsed,calls,triangles,tier:c.renderBudget.tier});
      last=now;
    }
    c.setPlayback(false,1);window.frame();
    return rows;
  },frames);
  const metrics=Object.fromEntries(["interval","submit","calls","triangles"].map(k=>[k,summary(samples.map(row=>row[k]))]));
  console.log(format,"active",JSON.stringify(metrics));
  const settled=await memory(),checkpoints=[],rebuild=[];
  for(let i=1;i<=cycles;i++){
    const ms=await page.evaluate(i=>{
      const c=window.probe;
      c.setVisible(false);
      if(c.animFrameId!==null)throw Error("Hidden animation loop");
      c.setVisible(true);cancelAnimationFrame(c.animFrameId);
      const scene=c.sceneBuilds;
      // The game does not advance. An equivalent immutable snapshot exercises
      // the normal redraw path, including resource teardown on a full rebuild.
      if(i%3===0)c.update({...c.currentGame},null,null);
      window.frame();
      const count=c.renderedFrames;
      c.renderLoop();cancelAnimationFrame(c.animFrameId);
      if(c.renderedFrames!==count)throw Error("Idle frame did not sleep");
      return c.sceneBuilds===scene?null:c.lastRebuildMs;
    },i);
    if(ms!==null)rebuild.push(ms);
    if(i===cycles||i%Math.max(1,Math.floor(cycles/3))===0)checkpoints.push({cycle:i,...await memory()});
  }
  for(const sample of checkpoints){
    assert.equal(sample.staff,start.staff);assert.equal(sample.terrain,start.terrain);
  }
  const end=await page.evaluate(()=>({week:window.probe.currentGame.week,rooms:window.probe.currentGame.rooms.length,
    error:window.probe.renderer.domElement.dataset.renderError}));
  assert.equal(end.week,boot.week);assert.equal(end.rooms,boot.rooms);assert.ok(!end.error);
  assert.deepEqual(errors,[]);
  await writeFile(output+"/"+format+".json",JSON.stringify({format,width,height,boot,start,idle,metrics,samples,
    settled,checkpoints,rebuild,errors},null,2)+"\n");
  console.log("cycles",format,cycles,JSON.stringify(checkpoints.at(-1)));
  await page.close();
}
try{
  for(const args of [["phone",390,844],["wide",1280,800]]){
    if(process.env.G212_FORMAT&&args[0]!==process.env.G212_FORMAT)continue;
    if(!process.argv.includes("--startup")){await run(...args);continue;}
    const baseline=process.env.G212_BASELINE_URL;
    assert.ok(baseline,"Serve G2.11 on G212_BASELINE_URL for paired startup runs");
    // Interleave both builds. A new browser context per game clears page caches,
    // but does not flush the operating system or the browser process.
    const timings={before:[],after:[]};
    for(const version of ["before","after","after","before","before","after","after","before"]){
      const ms=await run(...args,version==="before"?baseline:url,true);
      timings[version].push(ms);
      console.log(args[0],version,ms);
    }
    const before=summary(timings.before),after=summary(timings.after);
    console.log("startup ms",args[0],before,after);
    await writeFile(output+"/startup-"+args[0]+".json",JSON.stringify({timings,before,after},null,2)+"\n");
  }
}finally{await browser.close()}
