import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {revealTools} from "./campus-tools.mjs";

const model=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const {game}=sim.setupPilot(model.newGame("Riviera","sintesi",2));
game.guideHidden=true;
for(const r of game.rooms)r.level=r.type==="hq"?3:r.type==="qc"?2:1;
const out=process.argv[2]||"test-results/facades";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[1280,800],[390,844],[844,390]]){
  if(process.env.WIDTH&&width!==Number(process.env.WIDTH))continue;
  const touch=width<1000;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.setDefaultTimeout(90000);
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.fulfill({contentType:"text/css",body:""}));
  await page.addInitScript(g=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(g));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  const stats=async()=>JSON.parse(await canvas.getAttribute("data-render-stats"));
  const button=async name=>{
   await revealTools(page);
   const item=page.getByRole("button",{name,exact:true});
   const frames=(await stats()).frames;
   if(touch)await item.tap();else await item.click();
   await page.waitForFunction(n=>{
    const f=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");
    return f.frames>n&&!f.camera?.moving;
   },frames);
  };
  const snap=async label=>{
   await page.screenshot({path:out+"/"+width+"-"+label+".png",animations:"disabled",timeout:90000});
   const s=await stats();
   assert.ok(s.calls<900);
   if(label==="lotto"&&width===1280){
    const qc=game.rooms.find(r=>r.type==="qc");
    assert.ok(s.roomLabels.visible.includes(qc.id),"keep the analyst status in the main view");
   }
   assert.equal(await canvas.getAttribute("data-render-error"),null);
   assert.deepEqual(errors,[]);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   console.log(width,label,s.calls,s.triangles,s.camera.zoom,s.camera.angle,s.camera.x,s.camera.z);
  };
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await canvas.waitFor({state:"visible"});
  await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}").camera?.moving===false);
  await snap("lotto");
  const rotate="Ruota 3D a destra";
  if(!touch){
   await button("Zoom avanti 3D");await button("Zoom avanti 3D");
   await snap("reparti");
  }
  const original=(await stats()).camera.angle;
  for(let i=1;i<=(touch?1:4);i++){
   await button(rotate);
   assert.ok(Math.cos((await stats()).camera.angle-original+i*Math.PI/2)>.999);
   if(i<4)await snap("giro"+i);
  }
  if(!touch){
   for(let i=0;i<4;i++)await button("Zoom avanti 3D");
   await snap("dettaglio");
  }
  await page.close();
 }
}finally{await browser.close()}
