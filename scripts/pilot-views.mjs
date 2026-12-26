// Fixed probes in a disposable Chromium page. No test hooks in the game bundle.
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/pilot";
await mkdir(out,{recursive:true});
const m=load("src/tycoon/model.ts");
const ok=result=>{if(typeof result==="string")throw Error(result);return result};
let g=ok(m.placeRoom(m.newGame("Nuova Pharma","sintesi",2),"pilot",4,3));
const id=g.rooms.at(-1).id;
g=ok(m.installGear(g,id,0,"reattore"));
g.tech.push("gmp"); // Unlock solely for the furnished visual fixture.
g=ok(m.installGear(g,id,1,"cappa"));
g=ok(m.assign(g,g.staff.find(s=>s.role==="operator").id,id));
g=m.tick(g);
const start=g;
g=ok(m.resizeRoom(g,id,{c:4,r:3,w:4,h:3}));
g=ok(m.upgradeRoom(ok(m.upgradeRoom(g,id)),id));
console.log("Ready",g.rooms.at(-1).level);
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
  for(const [index,game] of [start,g].entries()){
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
    const zoom=mobile?(index?22:16):(index?11:8);

    for(let i=0;i<4;i++){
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
      const operator=game.staff.find(s=>s.role==="operator").id;
      const point=await c.evaluate((el,id)=>JSON.parse(el.dataset.staffTargets).find(t=>t.id===id&&t.kind==="head"),operator);
      assert.ok(point,"operator projected on canvas");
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
