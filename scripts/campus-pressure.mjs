import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {scenario} from "./campus-pressure-fixture.mjs";
const m=load("src/tycoon/model.ts");
const mode=process.argv[4]||"course";
const g=scenario(mode);
const room=(type,state=g)=>state.rooms.find(r=>r.type===type);
const out=process.argv[2]||"test-results/pressure";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function check(width,height){
 const mobile=width<1100,errors=[];
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(75000);
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 const id=x=>page.getByTestId(x);
 const press=el=>mobile?el.tap():el.click();
 const tap=x=>press(id(x));
 const button=name=>press(page.getByRole("button",{name,exact:true}));
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));

 const snap=async(name,target)=>{
  if(target)await id(target).evaluate(el=>{
    const body=el.closest(".aurelia-sheet-body"),bar=body?.querySelector(".aurelia-room-shortcuts");
    if(!body)return;
    const top=bar&&getComputedStyle(bar).position==="sticky"?bar.offsetHeight+12:5;
    body.scrollTop+=el.getBoundingClientRect().top-body.getBoundingClientRect().top-top;
  });
  await page.waitForTimeout(320);
  const bad=await page.evaluate(()=>[...document.querySelectorAll("body,.network-dialog,.network-change,.network-delta,.campus-confirm,.supply-material,.lot-supply,.supply-leg,.door-impact,.line-routes,.aurelia-door-options button,.aurelia-door-editor,.atelier-map-tool-row,.ops-module,.campus-directory,.directory-list,.ops-values,.ops-rail,.aurelia-sheet-body,.stock-order,.ops-module button")].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName));
  await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
  console.log(width,name);
  assert.deepEqual(bad,[]);
  assert.deepEqual(errors,[]);
 };
 const directory=async()=>{
  if(await id("room-management").isVisible())await button("Chiudi scheda");
  if(await id("views-toggle").isVisible())await tap("views-toggle");
  await tap("tools-rooms");
  await id("campus-directory").waitFor();
 };
 const open=async roomId=>{
  if(!await id("campus-directory").isVisible())await directory();
  await tap("visit-"+roomId);
  await id("room-management").waitFor();
  await page.waitForFunction(key=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}").camera?.focusedRoomId===key,roomId);
 };
 await page.addInitScript(game=>{
   if(!sessionStorage.started){
     localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
     sessionStorage.setItem("pharma-campus-session-slot","slot-1");
     sessionStorage.started="yes";
   }
 },g);
 try{
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await id("campus-scene").locator("canvas").waitFor();
  const before=await read();
  if(mode==="course"||mode==="rest"){
    const worker=g.staff.find(s=>s.course||s.recovery);
    // The occupied service is on the starter plot at this fixed touch viewport.
    assert.equal(width,390);
    if(await id("views-toggle").getAttribute("aria-expanded")==="false")await tap("views-toggle");
    await button("Demolisci");
    await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera.moving===false);
    await snap("demolish-"+mode);
    await page.touchscreen.tap(137,535);
    await id("campus-confirm").waitFor({timeout:10000});
    assert.ok((await id("campus-confirm").innerText()).includes(worker.name));
    await snap("locked-"+mode);
    await button("Annulla");
    await page.touchscreen.tap(137,535);
    await tap("confirm-campus-action");
    await id(mode==="course"?"course-progress":"wellness-service").first().waitFor({timeout:15000});
    await snap("service-"+mode);
    assert.equal(await page.getByRole("button",{name:"Fine",exact:true}).count(),0);
    const saved=await read();
    assert.deepEqual(saved.rooms,before.rooms);
    assert.deepEqual(saved.staff,before.staff);
  }else if(mode==="cold"){
    await open(room("sterile").id);
    await tap("jump-room-info-section");
    await snap("vials","room-supply");
    await tap("supply-order-vials");
    await id("stock-return").waitFor();
    assert.equal(await id("campus-stock").locator("output").innerText(),"+3");
    await snap("order","campus-stock");
    await tap("stock-buy");await button("Annulla");
    assert.equal((await read()).cash,before.cash);
    await tap("stock-buy");await tap("confirm-campus-action");
    const saved=await read();
    assert.equal(saved.cash,before.cash-3*m.matPrice(before,"vials"));
    assert.equal(saved.vials,4);
    assert.equal(await id("stock-return").getAttribute("data-ready"),"true");
    assert.equal(await id("campus-stock").locator("output").innerText(),"+1");
    await snap("bought","campus-stock");
    await tap("stock-return");
    await tap("jump-room-info-section");
    await id("lot-supply").waitFor();
    assert.equal(await id("supply-order-vials").count(),0);
    assert.ok(!m.productionStatus(saved,saved.jobs[0]).blocked);
  }else if(mode==="door"){
    await open(room("plant").id);
    await tap("jump-room-layout-section");
    await tap("door-option-N-3");
    const swap=id("supplier-change-api");
    assert.match(await swap.innerText(),/Magazzino 1 → Magazzino 2/);
    assert.deepEqual(room("plant",await read()),room("plant",before));
    await snap("switch","door-impact");
    await tap("confirm-room-door");
    await tap("jump-room-info-section");
    const second=g.rooms.filter(r=>r.type==="warehouse")[1];
    await id("supply-link-"+second.id).waitFor();
    await snap("supplied","room-supply");
    assert.equal((await read()).api,before.api);
  }else if(mode==="grid"){
    const cold=room("cold").id;
    assert.match(await id("outage-alert").innerText(),/7\/12 kW/);
    await tap("outage-alert");
    await id("power-outage").locator("img").first().waitFor();
    assert.match(await id("power-split").innerText(),/Riserva 1 kW · Mancano 5 kW/);
    await snap("outages");
    await tap("outage-grid");
    await id("reserve-short").waitFor();
    await snap("partial","power-reserve-panel");
    await press(id("power-priorities").locator("summary"));
    await tap("protect-"+cold);
    assert.match(await id("power-delta").innerText(),/1 → 0 kW/);
    assert.deepEqual(m.powerReport(await read()),m.powerReport(before));
    await snap("priority","power-preview");
    await tap("priority-commit");
    assert.deepEqual(m.powerReport(await read()),m.powerReport(m.prioritizeRoom(before,cold)));
    await tap("priority-reset");
    const reset=await read();
    assert.equal(room("power",reset).priorities,undefined);
    assert.deepEqual(m.powerReport(reset),m.powerReport(m.prioritizeRoom(before,null)));
    assert.equal(room("power",reset).reserveCharge,1);
  }
  if(mode!=="cold")assert.equal((await read()).cash,before.cash);
  assert.equal((await read()).week,before.week);
  assert.deepEqual(errors,[]);
  console.log(mode,"ok");
 }catch(error){
  console.log(errors);await page.screenshot({path:out+"/"+width+"-failure.png"});throw error;
 }finally{await page.close()}
}
try{
 for(const [w,h] of (mode==="course"||mode==="rest"?[[390,844]]:[[390,844],[320,680],[667,375],[1366,768]])){
   if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
 }
}finally{await browser.close()}
