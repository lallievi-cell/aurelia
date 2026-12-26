// Fixed probes in a disposable Chromium page. No test hooks in the game bundle.
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/hq";
await mkdir(out,{recursive:true});
const m=load("src/tycoon/model.ts");
const game=m.newGame("Nuova Pharma","sintesi",2);
const id=game.rooms[0].id;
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
  await p.addInitScript(game=>{
    localStorage.clear();
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  await p.goto((process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/"),{waitUntil:"domcontentloaded"});
  const c=p.getByTestId("campus-scene").locator("canvas");
  await c.waitFor();
  await p.waitForFunction(()=>window.parkCamera?.renderedFrames>=3);
  const room=game.rooms[0];
  await p.screenshot({path:out+'/'+width+'-start.png'});
  const zoom=mobile?15:8;

  for(let i=0;i<4;i++){
    const target=await p.evaluate(({i,zoom})=>{
      const cam=window.parkCamera;
      cam.stopCameraMotion();
      cam.cameraAngle=Math.PI/4+i*Math.PI/2;
      const radius=Math.hypot(26,26);
      cam.camOffset.set(Math.sin(cam.cameraAngle)*radius,32,Math.cos(cam.cameraAngle)*radius);
      cam.camTarget.set(-33,.25,-22.9);
      cam.setZoomSpan(zoom);
      cam.updateCameraPosition();
      return cam.renderedFrames;
    },{i,zoom});
    await p.waitForFunction(f=>window.parkCamera.renderedFrames>f,target);
    const stats=JSON.parse(await c.getAttribute("data-render-stats"));
    const shell=stats.roomEnvelopes.find(e=>e.roomId===id);
    assert.equal(shell.level,room.level);
    assert.equal(shell.cutaways.length,2);
    assert.ok(shell.door);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await p.screenshot({path:out+"/"+width+"-0-"+i+".png"});
    console.log(width,i,stats.tier,stats.triangles,stats.calls,shell.door);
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
    console.log("picked",width,i);
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }));
} finally {await b.close()}
