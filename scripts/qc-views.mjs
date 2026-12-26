// Fixed probes in a disposable Chromium page. No test hooks in the game bundle.
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/qc";
await mkdir(out,{recursive:true});
const m=load("src/tycoon/model.ts");
const ok=result=>{if(typeof result==="string")throw Error(result);return result};
let g=ok(m.placeRoom(m.newGame("Nuova Pharma","sintesi",2),"qc",4,3,{w:4,h:3}));
const id=g.rooms.at(-1).id;
g.stats.batches=1;
g.tech.push("gmp","analitica");
g=ok(m.enableQcCapacity(g,id));
g=ok(m.installGear(g,id,0,"bilancia",undefined,{x:3,z:3.6,turn:0}));
g=ok(m.installGear(g,id,1,"hplc",undefined,{x:5.4,z:3.6,turn:0}));
const qa=g.candidates.find(s=>s.role==="qa");
g=ok(m.assign(ok(m.hire(g,qa.id)),qa.id,id));
g=m.tick(g);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
 await Promise.all([1280,390].map(async width=>{
  const mobile=width===390;
  const p=await b.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(75000);
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  await p.route("https://fonts.**/*",route=>route.abort());
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.parkCamera=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  for(const [index,game] of [g].entries()){
    await p.addInitScript(({game,index})=>{
      if(index!==Number(location.hash.slice(1)))return;
      localStorage.clear();
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },{game,index});
    await p.goto((process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/")+"?probe="+index+"#"+index,{waitUntil:"domcontentloaded"});
    const c=p.getByTestId("campus-scene").locator("canvas");
    await c.waitFor();
    await p.waitForFunction(()=>window.parkCamera?.renderedFrames>=3);
    const room=game.rooms.at(-1);
    const zoom=mobile?22:11;

    for(let i=0;i<(process.env.QUICK?1:4);i++){
      const target=await p.evaluate(({room,i,zoom})=>{
        const cam=window.parkCamera;
        cam.stopCameraMotion();
        cam.cameraAngle=Math.PI/4+i*Math.PI/2;
        const radius=Math.hypot(26,26);
        cam.camOffset.set(Math.sin(cam.cameraAngle)*radius,32,Math.cos(cam.cameraAngle)*radius);
        cam.camTarget.set((room.c+room.w/2-16)*2.4,.53,(room.r+room.h/2-12)*2.4);
        cam.setZoomSpan(zoom);
        cam.updateCameraPosition();
        return cam.renderedFrames;
      },{room,i,zoom});
      await p.waitForFunction(f=>window.parkCamera.renderedFrames>f,target);
      const stats=JSON.parse(await c.getAttribute("data-render-stats"));
      const shell=stats.roomEnvelopes.find(e=>e.roomId===id);
      assert.equal(shell.level,room.level);
      assert.equal(shell.cutaways.length,2);
      assert.ok(shell.door);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
      await p.screenshot({path:out+"/"+width+"-"+index+"-"+i+".png"});
      console.log(width,index,i,stats.tier,stats.triangles,stats.calls,shell.door);
      const operator=game.staff.find(s=>s.role==="qa").id;
      const point=await c.evaluate((el,id)=>JSON.parse(el.dataset.staffTargets).find(t=>t.id===id&&t.kind==="head"),operator);
      assert.ok(point,"QA projected on canvas");
      const position={x:point.x,y:point.y};
      if(mobile)await c.tap({position});else await c.click({position});
      const staff=p.getByTestId("staff-inspector");
      await staff.waitFor({state:"visible"});
      assert.equal(await staff.getAttribute("data-staff-id"),operator);
      await p.getByRole("button",{name:"Chiudi scheda",exact:true}).click();
      await staff.waitFor({state:"hidden"});
      console.log("picked",width,index,i);
    }
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }));
} finally {await b.close()}
