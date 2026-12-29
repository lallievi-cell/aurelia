import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {revealTools} from "./campus-tools.mjs";

const model=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const {game,errors:setupErrors}=sim.setupPilot(model.newGame("Riviera","sintesi",2));
assert.deepEqual(setupErrors,[]);
game.guideHidden=true;
for(const r of game.rooms)r.level=r.type==="hq"?3:r.type==="qc"?2:1;
const worker=game.staff.find(s=>s.role==="operator"),id=worker.id;
const out=process.argv[2]||"test-results/crew";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[1280,800],[390,844],[844,390]]){
  if(process.env.WIDTH&&width!==Number(process.env.WIDTH))continue;
  const touch=width<1000;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:"no-preference"});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,500));});
  page.setDefaultTimeout(90000);
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.fulfill({contentType:"text/css",body:""}));
  await page.addInitScript(g=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(g));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  const inspector=page.getByTestId("staff-inspector");
  const attr=async key=>JSON.parse(await canvas.getAttribute("data-"+key));
  const stats=()=>attr("render-stats");
  const person=async()=>(await attr("staff-agents")).find(a=>a.id===id);
  const press=async name=>{
   const button=page.getByRole("button",{name,exact:true});
   if(touch)await button.tap();else await button.click();
  };
  const ready=async()=>{
   await canvas.waitFor({state:"visible"});
   await page.waitForFunction(count=>{
    const f=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");
    return f.camera?.moving===false&&f.staffGlb?.loaded&&f.staffGlb.instances===count;
   },game.staff.length);
  };
  const snap=async label=>{
   await page.screenshot({path:out+"/"+width+"-"+label+".png",animations:"disabled",timeout:90000});
   const s=await stats(),a=await person(),frame=await attr("staff-framing");
   console.log(width,label,JSON.stringify({calls:s.calls,triangles:s.triangles,tier:s.tier,staff:s.staffGlb,zoom:s.camera.zoom,angle:s.camera.angle,pose:a.rigPose,attire:a.attire,headToGroundPx:frame?.headToGroundPx}));
   assert.ok(s.staffGlb.loaded&&s.staffGlb.instances===game.staff.length&&s.staffGlb.triangles>0);
   assert.equal(s.staffGlb.activeMeshes,game.staff.length,"one visible body per person");
   assert.ok(s.calls<900);
   assert.equal(await canvas.getAttribute("data-render-error"),null);
   assert.deepEqual(errors,[]);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  try{
   await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
   await ready();
   await snap("campus");
   // A paused one-week step always puts the worker at the same station for a like-for-like comparison.
   await press("Avanza di una settimana");
   await page.waitForFunction(({id,room})=>{
    const a=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.staffAgents).find(a=>a.id===id);
    return a?.settled&&a.physicalRoomId===room;
   },{id,room:worker.roomId});
   await snap("arrivo");
   const head=(await attr("staff-targets")).find(p=>p.id===id&&p.kind==="head");
   const position={x:head.x,y:head.y};
   if(touch)await canvas.tap({position});else await canvas.click({position});
   await inspector.waitFor();
   assert.equal(await inspector.getAttribute("data-staff-id"),id);
   await revealTools(page);
   await press("Inquadra dipendente 3D");
   await page.waitForFunction(id=>{
    const c=document.querySelector('[data-testid="campus-scene"] canvas');
    const f=JSON.parse(c.dataset.renderStats);
    return f.camera.focusedStaffId===id&&!f.camera.moving&&JSON.parse(c.dataset.staffFraming||"{}").headToGroundPx>0;
   },id);
   await inspector.getByTestId("personnel-portrait-"+id).locator("img").waitFor();
   const framing=await attr("staff-framing");
   assert.ok(await canvas.evaluate((el,p)=>{
     const rect=el.getBoundingClientRect();
     return document.elementFromPoint(rect.x+p.x,rect.y+p.y)===el;
   },framing.head),"selected head should be visible");
   await snap("operatore");
   await press("Chiudi scheda");
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas').dataset.selectedStaff);
   await snap("dettaglio");

   // Replay the same save in real time. Assert motion in world coordinates before pausing.
   await page.reload({waitUntil:"domcontentloaded"});
   await ready();
   const first=await person();
   assert.equal(first.pose,"walking");
   await press("Fai scorrere le settimane");
   await page.waitForFunction(({id,x,z})=>{
    const a=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.staffAgents).find(a=>a.id===id);
    return a&&Math.hypot(a.position.x-x,a.position.z-z)>.15;
   },{id,...first.position});
   await press("Metti in pausa");
   await snap("pausa");
   const frozen=await person();
   await page.waitForTimeout(600);
   assert.deepEqual((await person()).position,frozen.position);
   console.log(width,"pause",JSON.stringify({from:first.position,to:frozen.position}));
   assert.deepEqual(errors,[]);
  }catch(error){
   console.log(width,"failure",errors,await person(),(await stats()).camera,await attr("staff-targets"));
   await page.screenshot({path:out+"/"+width+"-failure.png"});
   throw error;
  }finally{await page.close();}
 }
}finally{await browser.close();}
