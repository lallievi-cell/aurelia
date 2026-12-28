import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
let {game:g}=sim.setupPilot(m.newGame("Portico","sintesi",2));
g.guideHidden=true;g.stats.batches=12;g.cash=3_000_000;
g.tech.push("scoperta","acquisti","ricevimento","utilities","monitoraggio","freddo");
g=m.buyParcel(g,"logistica");
g.tech.push("analitica","reattore50");
function update(next){if(typeof next==="string")throw new Error(next);g=next}
const room=(type,state=g)=>state.rooms.find(r=>r.type===type);
for(let c=4;c<=13;c++)update(m.placeCorridor(g,c,5));
update(m.placeRoom(g,"power",8,3));
update(m.placeRoom(g,"cold",12,3));
const pilot=room("pilot").id,depot=room("warehouse").id,cold=room("cold").id;
for(const [type,idx,gear] of [["warehouse",1,"accettazione"],["warehouse",2,"pianificatore"],["power",0,"quadro-consumi"],["cold",0,"freezer"],["cold",1,"allarme"],["pilot",1,"filtro-pilota"]])update(m.installGear(g,room(type).id,idx,gear));
update(m.orderMat(g,"vials",5));
update(m.upgradeGear(g,pilot,0));
update(m.prioritizeRoom(g,pilot));
update(m.acceptOffer(g,g.offers[0].id));
update(m.tick(g));
g.autoBuy=false;
g.api=m.capOf(g,"api")-5;
update(m.bookReceipt(g,depot,"api",4,1));
const out=process.argv[2]||"test-results/grid";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function check(width,height){
 const mobile=width<1100,errors=[];
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(45000);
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
  const bad=await page.evaluate(()=>[...document.querySelectorAll("body,.network-dialog,.network-body,.network-alert,.stock-reservations,.network-change,.removal-block,.atelier-map-tool-row,.ops-module,.campus-directory,.directory-list,.ops-values,.ops-rail,.aurelia-sheet-body,.stock-order,.ops-module button")].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName));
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
 const open=async type=>{
  if(!await id("campus-directory").isVisible())await directory();
  await tap("visit-"+room(type).id);
  await id("room-management").waitFor();
  await page.waitForFunction(key=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}").camera?.focusedRoomId===key,room(type).id);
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
  const mode=process.argv[4]||"all";
  const before=await read();
  const off=state=>m.powerReport(state).off.map(h=>h.roomId);
  assert.deepEqual(off(before),[cold,cold]);
  if(mode==="power"||mode==="all"){
   await tap("outage-alert");
   const modal=id("power-outage");
   assert.ok(await modal.evaluate(d=>d.matches(":modal")&&d.contains(document.activeElement)));
   await modal.locator("img").first().waitFor();
   await snap("outage");
   await tap("outage-"+cold);
   await id("cold-state").waitFor();
   assert.equal(await id("cold-state").locator("[data-on=false]").count(),2);
   assert.equal(await id("stock-buy").count(),0);
   await snap("cold","campus-stock");
   await button("Apri la centralina");
   await press(id("power-priorities").locator("summary"));
   await tap("protect-"+cold);
   const preview=id("power-preview");
   assert.match(await preview.locator("[data-change=on]").innerText(),/Freezer/);
   assert.match(await preview.locator("[data-change=off]").innerText(),/Reattore/);
   assert.deepEqual(off(await read()),[cold,cold]);
   assert.ok((await preview.innerText()).includes(before.jobs[0].client));
   await snap("preview","power-preview");
   await tap("priority-commit");
   const switched=await read();
   assert.deepEqual(off(switched),[pilot]);
   assert.equal(m.capOf(switched,"vials"),18);
   assert.equal(switched.vials,5);
   await tap("outage-alert");
   await modal.locator("img").first().waitFor();
   await snap("line");
   await tap("outage-grid");
   if(!await id("priority-reset").isVisible())await press(id("power-priorities").locator("summary"));
   await tap("priority-reset");
   assert.deepEqual(off(await read()),off(m.prioritizeRoom(switched,null)));
   assert.equal((await read()).cash,before.cash);
  }
  if(mode==="line"||mode==="safe"||mode==="all"){
   await open("pilot");
   await tap("jump-room-layout-section");
   assert.ok(await id("remove-room").isDisabled());
   assert.match(await id("removal-block").innerText(),/lotto in corso/);
   await snap("blocked","removal-block");
   assert.ok(room("pilot",await read()));
  }
  if(mode==="stock"||mode==="safe"||mode==="all"){
   await open("warehouse");
   await button("Aumenta ordine immediato");
   assert.equal(await id("stock-reservations").getAttribute("data-risk"),"true");
   await snap("stock","stock-reservations");
   await tap("stock-buy");
   assert.match(await id("campus-confirm").innerText(),/scarico salta/);
   await snap("confirm");
   await button("Annulla");
   assert.equal((await read()).cash,before.cash);
   if(mode!=="stock")await tap("stock-safe");
   await tap("stock-buy");
   await tap("confirm-campus-action");
   const bought=await read();
   const units=mode==="stock"?2:1;
   assert.equal(bought.api,before.api+units);
   assert.equal(bought.cash,before.cash-units*m.matPrice(before,"api"));
   await button("Avanza di una settimana");
   const settled=await read(),receipt=room("warehouse",settled).receipt;
   const posted=settled.lastWeekSummary.transactions.filter(t=>t.kind==="materials"&&t.week===receipt.due);
   assert.deepEqual(posted.map(t=>t.amount),mode==="stock"?[]:[-room("warehouse",before).inbound.cost]);
   assert.equal(settled.api,bought.api+(mode==="stock"?0:4));
   if(mode==="stock")assert.match(receipt.issue,/Spazio/);
   else assert.equal(receipt.issue,null);
   await snap("receipt","arrival-planner");
  }
  console.log(mode,"ok");
 }catch(error){
  console.log(errors);await page.screenshot({path:out+"/"+width+"-failure.png"});throw error;
 }finally{await page.close()}
}
try{
 for(const [w,h] of [[390,844],[320,680],[667,375],[1366,768]]){
   if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
 }
}finally{await browser.close()}
