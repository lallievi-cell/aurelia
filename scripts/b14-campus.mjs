import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright";
import {campus} from "./b13-free-fixture.mjs";

const out=process.argv[2]||"test-results/b14-campus";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
  const errors=[],results=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  const game=campus();
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  console.log("loaded",await page.evaluate(()=>{
    const c=window.probe;
    c.stopCameraMotion();
    c.setPlayback(true,1);
    for(let i=0;i<60;i++)c.updateAnimations(.1,c.workTime+.1);
    c.setPlayback(false,1);
    return c.staffAgents.map(a=>[a.id,a.group.position.toArray().map(n=>n.toFixed(2))]);
  }));
  async function shot(name,x,z,span,yaw=45,y=.62){
    // Let the camera and drawing buffer both observe the new aspect first.
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const frame=await page.evaluate(([x,z,span,yaw,y])=>{
      const c=window.probe;
      c.stopCameraMotion();
      c.camTarget.set(x,y,z);
      c.cameraAngle=yaw*Math.PI/180;
      const r=Math.hypot(c.camOffset.x,c.camOffset.z);
      c.camOffset.x=Math.sin(c.cameraAngle)*r;
      c.camOffset.z=Math.cos(c.cameraAngle)*r;
      c.setZoomSpan(span);
      c.updateCameraPosition();
      return c.renderedFrames;
    },[x,z,span,yaw,y]);
    await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
    const data=await page.evaluate(()=>{
      const c=window.probe,renderer=c.renderer,{memory,render}=renderer.info;
      const health=!renderer.getContext().isContextLost()&&!renderer.domElement.dataset.renderError&&
        document.documentElement.scrollWidth<=innerWidth+1&&
        !document.querySelector('[role="dialog"][aria-modal="true"]');
      const heads=c.staffAgents.map(a=>{
        const head=a.group.position.clone();
        head.y+=1.02;head.project(c.camera);
        return Math.abs(head.x)<1&&Math.abs(head.y)<1;
      });
      return {health,view:[innerWidth,innerHeight],canvas:[renderer.domElement.width,renderer.domElement.height],
        span:c.currentZoom,heads:heads.filter(Boolean).length,instances:c.staffGlb.stats().instances,
        ...c.staffGlb.frameStats?.(),calls:render.calls,triangles:render.triangles,...memory,tier:c.renderBudget.tier,
        cut:c.roomEnvelopes.map(e=>e.root.userData.cutaways.join(""))};
    });
    console.log(name,JSON.stringify(data));
    assert.ok(data.health);
    assert.equal(data.instances,game.staff.length);
    if(data.posed!==undefined)assert.ok(data.posed>=data.heads);
    results.push({name,...data});
    await page.screenshot({path:out+"/"+name+".png",animations:"disabled",timeout:60000});
  }
  async function sampleTiming(){
    // Optional real game frame times. Do not mix screenshot latency into the
    // sample and never use this software rasterizer as a phone FPS estimate.
    const timings=[];
    for(const [width,height,span] of [[1280,800,15],[390,844,13],[844,390,10]]){
      await page.setViewportSize({width,height});
      const result=await page.evaluate(async span=>{
        const c=window.probe;
        const frame=()=>new Promise(done=>requestAnimationFrame(done));
        await frame();await frame();
        c.stopCameraMotion();
        c.camTarget.set(-30,.62,-20);c.setZoomSpan(span);c.updateCameraPosition();
        c.setPlayback(true,1);
        for(let i=0;i<5;i++)await frame();
        const intervals=[];
        let last=performance.now(),rendered=c.renderedFrames;
        for(let i=0;i<24;i++){
          await frame();
          const now=performance.now();
          if(c.renderedFrames===rendered)throw Error("No 3D frame");
          intervals.push(now-last);last=now;rendered=c.renderedFrames;
        }
        c.setPlayback(false,1);
        const sorted=[...intervals].sort((a,b)=>a-b);
        const gl=c.renderer.getContext(),debug=gl.getExtension("WEBGL_debug_renderer_info");
        const heap=performance.memory?.usedJSHeapSize;
        return {size:[innerWidth,innerHeight],span,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):"unknown",
          medianMs:Math.round((sorted[11]+sorted[12])/2),p95Ms:Math.round(sorted[22]),
          heapMiB:heap?Math.round(heap/1048576):null,...c.renderer.info.memory,
          intervalsMs:intervals.map(n=>Math.round(n))};
      },span);
      timings.push(result);
      console.log("timing",JSON.stringify(result));
    }
    assert.deepEqual(errors,[]);
    await writeFile(out+"/timings.json",JSON.stringify(timings,null,2));
  }
  async function checkCampus(){
    await shot("close",-26.4,-14.4,6.5);
    await shot("play",-30,-20,15);
    await shot("reverse",-30,-20,15,225);
    await shot("overview",0,0,85);
    await shot("shore",-42,7,30);
    await shot("cross",-31,-19,10,135);
    await shot("west",-31,-19,10,315);
    await page.setViewportSize({width:390,height:844});
    await shot("portrait",-26.4,-14.4,13);
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.setViewportSize({width:844,height:390});
    await shot("landscape",-30,-20,10);
    await page.setViewportSize({width:390,height:844});
    await shot("return",-26.4,-14.4,13);
    assert.deepEqual(results.at(-1).canvas,results.at(-3).canvas);
    if(!process.argv.includes("--baseline")){
      const counts=await page.evaluate(async()=>{
        const c=window.probe;
        const frame=()=>new Promise(done=>requestAnimationFrame(()=>done()));
        const samples=[];
        c.setPlayback(true,1);
        const start=c.workTime;
        for(const [x,z,span] of [[-26,-15,6.5],[1,1,16],[0,0,85],[-26,-15,6.5]]){
          c.camTarget.set(x,.5,z);
          c.setZoomSpan(span);
          c.updateCameraPosition();
          await frame();
          samples.push(c.staffGlb.frameStats().posed);
        }
        c.setPlayback(false,1);
        return {samples,advanced:c.workTime>start};
      });
      console.log("zoom",counts);
      assert.ok(counts.advanced);
      assert.equal(counts.samples[1],0);
      assert.equal(counts.samples[2],game.staff.length);
      assert.ok(counts.samples[0]>0&&counts.samples[0]<game.staff.length);
      assert.ok(counts.samples[3]>0);
      const cell=await page.evaluate(()=>{
        const c=window.probe;
        const options=c.terrainPickables.filter(b=>b.cells).flatMap(b=>b.cells)
          .filter(({c:col,r})=>{
            const tile=c.currentGame.tiles[r][col];
            return !tile.roomId&&!tile.corridor&&tile.ground!=="garden";
          });
        const tile=options.at(-1);
        c.camTarget.copy(c.staffWorld(tile));c.camTarget.y=0;
        c.setZoomSpan(8);c.updateCameraPosition();
        window.hits=[];
        // Record the UI commands without spending cash or changing the save.
        c.setOptions({onSelectTile:p=>window.hits.push(["select",p]),
          onMoveRoom:(_,p)=>window.hits.push(["move",p]),onDemolishTile:p=>window.hits.push(["remove",p])});
        return tile;
      });
      await page.waitForFunction(()=>!window.probe.frameDirty);
      const canvas=page.getByTestId("campus-scene").locator("canvas");
      for(const mode of ["select","move","remove"]){
        await page.evaluate(mode=>{
          const c=window.probe;
          c.setMovingRoom(mode==="move"?c.currentGame.rooms[1].id:null);
          c.setBulldozerMode(mode==="remove");
        },mode);
        const box=await canvas.boundingBox();
        await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
        const hits=await page.evaluate(()=>window.hits);
        assert.deepEqual(hits.at(-1),[mode,cell]);
      }
      console.log("touch",await page.evaluate(()=>window.hits));
      assert.equal(await page.evaluate(()=>window.hits.length),3);
    }
    assert.deepEqual(errors,[]);
    await writeFile(out+"/metrics.json",JSON.stringify(results,null,2));
  }
  if(process.argv.includes("--timings"))await sampleTiming();
  else await checkCampus();
}finally{await browser.close();}
