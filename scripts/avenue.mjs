import {chromium} from "playwright";
import {revealTools} from "./campus-tools.mjs";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";

const output=process.argv[2]||"test-results/avenue";
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[1280,800],[390,844],[844,390]]){
  const touch=width<1000;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.setDefaultTimeout(75000);
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.fulfill({contentType:"text/css",body:""}));
  const click=name=>page.getByRole("button",{name,exact:true}).click();
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  const stats=async()=>JSON.parse(await canvas.getAttribute("data-render-stats"));
  const snap=async label=>{
   await page.screenshot({path:output+"/"+width+"-"+label+".png",animations:"disabled",timeout:75000});
   const s=await stats();
   assert.ok(s.calls<900);
   console.log(width,label,s.calls,s.triangles,s.camera.zoom,s.avenue.van.x,s.avenue.pedestrian.z);
   assert.equal(await canvas.getAttribute("data-render-error"),null);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
  };
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.getByTestId("menu-new-game").click();
  await click("Inizia da L’officina");
  await canvas.waitFor({state:"visible"});
  await revealTools(page);
  await click("Panoramica terreni");
  await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}");return s.camera&&!s.camera.moving&&s.camera.zoom>100;});
  await snap("panorama");
  const {camera,campus}=await stats(),box=await canvas.boundingBox();
  // Project the middle of the pedestrian crossing, not a hidden testing target.
  const scale=box.height/camera.zoom;
  const z=campus.rows*1.2+4.2;
  const xTap=box.x+box.width/2-Math.sin(camera.angle)*z*scale;
  const yTap=box.y+box.height/2+Math.cos(camera.angle)*z*scale*32/Math.hypot(26,26,32);
  if(touch)await page.touchscreen.tap(xTap,yTap);else await page.mouse.click(xTap,yTap);
  await page.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats);return !s.camera.moving&&Math.abs(s.camera.x+1.85)<.01;});
  await snap("ingresso");
  const start=(await stats()).avenue;
  await click("Fai scorrere le settimane");
  await page.waitForFunction(()=>{
    const f=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).avenue;
    return f.van.brake&&f.van.x<4.81&&f.pedestrian.walking&&f.pedestrian.z<34;
  });
  await click("Metti in pausa");
  await snap("precedenza");
  const frozen=await stats();
  assert.ok(frozen.avenue.van.distance>start.van.distance);
  assert.ok(frozen.avenue.pedestrian.walking);
  await page.waitForTimeout(500);
  assert.deepEqual((await stats()).avenue,frozen.avenue);
  await page.emulateMedia({reducedMotion:"reduce"});
  await click("Fai scorrere le settimane");
  await page.waitForFunction(n=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).frames>n+3,frozen.frames);
  await click("Metti in pausa");
  assert.deepEqual((await stats()).avenue,frozen.avenue);
  await revealTools(page);await click("Ricentra vista 3D");
  await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera.z<0);
  await click("Contratti");
  await canvas.waitFor({state:"detached"});
  await click("Campus");
  await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}").avenue);
  assert.deepEqual((await stats()).avenue,frozen.avenue,"resuming the map retains all positions");
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close()}
