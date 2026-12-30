// Test the real Pages bundle. Only expose the scene to record matching camera cuts.
// Purchase confirmation goes through the normal controls and a real canvas tap.
import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {revealTools} from "./campus-tools.mjs";
const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/g28-campus";
const before=process.argv.includes("--before"), phone=process.argv.includes("--phone");
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/";
const [width,height]=phone?[390,844]:[1280,800];
const errors=[],shots=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const layout of [1,2]){
  if(process.env.LAYOUT&&layout!==Number(process.env.LAYOUT))continue;
  const game=model.newGame("Riviera","sintesi",layout);
  game.stats.batches=1;
  game.guideHidden=true;
  const quote=model.parcelPurchaseQuote(game,"logistica");
  assert.ok(quote&&!quote.block);
  const payment=model.previewParcel(game,"logistica");
  assert.equal(payment.balance,game.cash-quote.cost+payment.reward);
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:phone,deviceScaleFactor:1,reducedMotion:"reduce"});
  page.setDefaultTimeout(150000);
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("console",m=>{if(m.type()==="error"&&/WebGL|ThreeCampus|shader error/i.test(m.text()))errors.push(m.text().slice(0,200));});
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
   const r=await route.fetch();
   const body=(await r.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
   assert.match(body,/window\.probe=this/);
   await route.fulfill({response:r,body});
  });
  await page.addInitScript(game=>{
   if(!sessionStorage.started){
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    sessionStorage.started="yes";
   }
  },game);
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  const ready=async()=>page.waitForFunction(()=>window.probe?.renderedFrames>0&&window.probe.staffGlb.isReady()&&!window.probe.cameraMotion);
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const shot=async label=>{
   await ready();
   const s=JSON.parse(await canvas.getAttribute("data-render-stats"));
   const name=layout+"-"+label;
   assert.ok(s.calls<900&&s.triangles>1000);
   assert.equal(s.campus.cols,layout===1?20:32);
   assert.equal(await canvas.getAttribute("data-render-error"),null);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.deepEqual(errors,[]);
   const measure=await page.evaluate(()=>{
    const c=window.probe;
    return {signs:c.groundGroup.getObjectsByProperty("name","aurelia-land-plaque").length,
      parcels:c.interactiveMeshes.filter(m=>m.userData.type==="parcel").length,
      visibleLandmarks:c.riviera.root.children.filter(o=>o.visible).map(o=>o.name)};
   });
   shots.push({name,calls:s.calls,triangles:s.triangles,camera:s.camera,tier:s.tier,...measure});
   await page.screenshot({path:out+"/"+name+".png",animations:"disabled",timeout:120000});
   console.log(name,s.calls,s.triangles,s.camera.zoom.toFixed(1),measure.signs);
   return measure;
  };
  const button=async name=>{
   await revealTools(page);console.log("control",name);
   const button=page.getByRole("button",{name,exact:true});
   const n=await page.evaluate(()=>window.probe.renderedFrames);
   if(before&&layout===1&&name==="Panoramica terreni"){
    // The old classic UI did not expose overview. Exercise its previous camera limit.
    await page.evaluate(()=>window.probe.overviewLand());
   }else if(phone)await button.tap();else await button.click();
   await page.waitForFunction(({n,name})=>{
    const c=window.probe;
    return c.renderedFrames>n&&!c.cameraMotion&&!c.frameDirty&&
     (name!=="Panoramica terreni"||(c.currentZoom>65&&c.camTarget.length()<.1));
   },{n,name});
  };
  async function frame(label,x,y,z,span){
   const last=await page.evaluate(([x,y,z,span])=>{
    const c=window.probe;
    c.stopCameraMotion();c.camTarget.set(x,y,z);c.setZoomSpan(span);c.updateCameraPosition();
    return c.renderedFrames;
   },[x,y,z,span]);
   await page.waitForFunction(n=>window.probe.renderedFrames>n,last);
   return shot(label);
  }
  await page.goto(url+(layout===1?"?campus=legacy":""),{waitUntil:"domcontentloaded"});
  await canvas.waitFor();
  await ready();
  console.log("ready",layout);
  const [a,b]=layout===1?[24,19.2]:[38.4,28.8];
  await button("Panoramica terreni");
  const overview=await shot("overview");
  if(!before){
   assert.equal(overview.signs,model.campusParcels(game).length-1);
   for(const id of ["borgo","lungolago","belvedere","faro"])assert.ok(overview.visibleLandmarks.includes("aurelia-"+id));
  }
  if(!before){
   // A real tap on the mill hub from overview, independent of pixel density.
   const point=await page.evaluate(([a,b])=>{
    const c=window.probe,p=c.camTarget.clone().set(a+28,6.45,-b-22.8).project(c.camera);
    return {x:(1+p.x)*c.container.clientWidth/2,y:(1-p.y)*c.container.clientHeight/2};
   },[a,b]);
   await canvas.tap({position:point});
   await page.waitForFunction(([a,b])=>{
    const c=window.probe;
    return !c.frameDirty&&!c.cameraMotion&&Math.hypot(c.camTarget.x-a-28,c.camTarget.z+b+25)<.2;
   },[a,b],{timeout:30000});
   await shot("tap-mill");
   await button("Panoramica terreni");
  }
  if(!phone){
   for(let i=1;i<=4;i++){
    await button("Ruota 3D a destra");
    if(i<4)await shot("angle-"+i);
   }
   if(layout===2){
    await frame("pier",-a-26,-.5,0,23);
    await frame("light",-a-25,2,b+30,22);
    await frame("village",0,1.4,-b-14,22);
    await frame("road",-1,1,b+6,21);
    await frame("eastern",a+22,0,-b-20,31);
    await frame("mill",a+28,4,-b-25,20);
    await frame("sails",-a-35,-.3,-4,15);
    await frame("walk",-a-21.1,.72,-.3,9);
    await frame("park",-a-12,1,7,17);
   }
   await frame("plot",((quote.parcel.c0+quote.parcel.c1)/2)*2.4-a,.65,((quote.parcel.r0+quote.parcel.r1)/2)*2.4-b,25);
   await button("Panoramica terreni");
  }
  if(!before){
   const point=await canvas.evaluate(el=>JSON.parse(el.dataset.parcelTargets).find(p=>p.id==="logistica"));
   assert.ok(point&&point.x>0&&point.y>0);
   await page.evaluate(()=>{
    window.parcelClick=[];
    window.addEventListener("click",event=>{
     if(event.target.closest('[data-testid="parcel-dossier"]'))window.parcelClick.push(event.target.tagName);
    },true);
   });
   await canvas.tap({position:{x:point.x,y:point.y}});
   const land=page.getByTestId("parcel-dossier");
   await land.waitFor();
   assert.equal(await land.getAttribute("data-parcel"),"logistica");
   assert.deepEqual(await page.evaluate(()=>window.parcelClick),[],"map tap must not click through onto the sheet");
   const buy=land.getByTestId("buy-parcel");
   assert.ok(await buy.isEnabled());
   await shot("dossier");
   // Confirm deliberate follow-up taps on the sheet still work.
   await land.getByTestId("parcel-select-produzione").tap();
   await page.locator('[data-parcel="produzione"]').waitFor();
   await land.getByTestId("parcel-select-logistica").tap();
   await page.locator('[data-parcel="logistica"]').waitFor();
   await buy.tap();
   await page.getByTestId("campus-confirm").waitFor();
   assert.equal((await read()).cash,game.cash);
   await page.getByTestId("confirm-campus-action").tap();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).owned.includes("logistica"));
   assert.equal((await read()).cash,payment.balance);
   await page.reload({waitUntil:"domcontentloaded"});
   await ready();
   await button("Panoramica terreni");
   const bought=await shot("bought");
   assert.equal(bought.signs,overview.signs-1);
   assert.ok((await read()).owned.includes("logistica"));
   assert.equal((await read()).cash,payment.balance);
   assert.ok(!(await canvas.evaluate(el=>JSON.parse(el.dataset.parcelTargets))).some(p=>p.id==="logistica"));
  }
  await page.close();
  await writeFile(out+"/report.json",JSON.stringify(shots,null,2));
 }
}finally{await browser.close()}
