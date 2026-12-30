import {chromium} from "playwright";
import {revealTools} from "./campus-tools.mjs";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/riviera";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
for(const [width,height] of [[1280,800],[390,844],[844,390]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<1000,isMobile:width<1000});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.on("console",m=>{if(m.type()==="error")errors.push(m.location().url+" "+m.text().slice(0,350))});
 page.setDefaultTimeout(45000);
 await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>route.fulfill({contentType:"text/css",body:""}));
 const button=name=>page.getByRole("button",{name,exact:true}).click();
 const canvas=page.getByTestId("campus-scene").locator("canvas");
 const snap=async label=>{
  await page.waitForTimeout(500);
  await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}").camera?.moving===false);
  const stats=JSON.parse(await canvas.getAttribute("data-render-stats"));
  console.log(width,label,JSON.stringify({calls:stats.calls,triangles:stats.triangles,tier:stats.tier,camera:stats.camera,world:stats.world}));
  assert.ok(stats.calls<900);
  if(label==="overview")assert.ok(stats.camera.zoom>100);
  if(label.startsWith("angle")){
    const expected=Math.PI/4-Number(label.slice(-1))*Math.PI/2;
    assert.ok(Math.cos(expected-stats.camera.angle)>.999);
  }
  for(const name of ["borgo","lungolago","belvedere","faro","battello"])assert.ok(stats.world.includes("aurelia-"+name));
  assert.equal(await canvas.getAttribute("data-render-error"),null);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.screenshot({path:out+"/"+width+"-"+label+".png",animations:"disabled",timeout:60000});
 };
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 await page.getByTestId("menu-new-game").click();
 await button("Inizia da L’officina");
 await canvas.waitFor({state:"visible"});
 await snap("start");
 await revealTools(page);
 await button("Panoramica terreni");
 await snap("overview");
 if(width===1280){
  for(let i=1;i<=3;i++){
   await revealTools(page);
   await button("Ruota 3D a destra");
   await snap("angle"+i);
  }
 }
 await page.close();
}
}finally{await browser.close()}
