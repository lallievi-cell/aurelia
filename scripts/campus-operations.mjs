import {peakCampus} from "./aurelia-rack-fixture.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {accessCampus} from "./aurelia-access-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts"),guide=load("src/tycoon/engine/guidance.ts");
let {game:g}=sim.setupPilot(m.newGame("Portico","sintesi",2));
g.guideHidden=true;
g.stats.batches=12;
g.cash=3_000_000;
g.tech.push("scoperta","acquisti","ricevimento","movimentazione","utilities","monitoraggio","manutenzione","riserva");
g.owned.push("produzione","scienza"); for(let r=6;r<=14;r++)if(!g.tiles[r][3].corridor)g=m.placeCorridor(g,3,r);
for(const [type,gear] of [["power",["quadro-consumi","accumulatore"]],["discovery",["banco"]],["workshop",["banco-riparazioni"]]]){
 const site=guide.loungeBuildCell(g,type);
 assert.ok(site,type);
 g=m.placeRoom(g,type,site.c,site.r);
 if(typeof g==="string")throw Error(g);
 const room=g.rooms.at(-1);
 for(const [idx,key] of gear.entries()){
   g=m.installGear(g,room.id,idx,key);
   if(typeof g==="string")throw Error(g);
 }
}
g=m.assign(g,g.staff.find(s=>s.role==="scientist").id,g.rooms.find(r=>r.type==="discovery").id);
g.rooms.find(r=>r.type==="pilot").fault=3;
g.rooms.find(r=>r.type==="pilot").wear=m.SERVICE.limit;
g.api=2;
if(process.argv[4]==="access"){
 g=accessCampus().g;
 g.guideHidden=true;
}
if(process.argv[4]==="qc"){
 const {g:seed,lab}=peakCampus();
 seed.tech.push("campioni");
 g=m.resizeRoom(seed,lab,{c:4,r:4,w:2,h:6});
 g=m.installGear(g,lab,1,"smistatore");
}
const out=process.argv[2]||"test-results/operations";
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
 const room=(type,state=g)=>state.rooms.find(r=>r.type===type);
 const snap=async(name,target)=>{
  if(target)await id(target).evaluate(el=>{
    const body=el.closest(".aurelia-sheet-body"),bar=body?.querySelector(".aurelia-room-shortcuts");
    if(!body)return;
    const top=bar&&getComputedStyle(bar).position==="sticky"?bar.offsetHeight+12:5;
    body.scrollTop+=el.getBoundingClientRect().top-body.getBoundingClientRect().top-top;
  });
  await page.waitForTimeout(320);
  const bad=await page.evaluate(()=>[...document.querySelectorAll("body,.atelier-map-tool-row,.ops-module,.campus-directory,.directory-list,.ops-values,.ops-rail,.aurelia-sheet-body,.stock-order,.ops-module button")].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName));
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
  if(process.argv[4]==="directory"){
    await directory();
    await id("campus-directory").locator(".directory-list img").first().waitFor();
    await snap("rooms");
    await tap("directory-alerts");
    await snap("alerts");
    await tap("directory-all");
    await open("discovery");
    await snap("science","lab-operations");
    await button("Apri Ricerca");
    await id("room-management").waitFor({state:"detached"});
    assert.deepEqual(errors,[]);
    console.log("directory ok");return;
  }
  if(process.argv[4]==="qc"){
    await open("qc");
    const start=await read();
    await snap("capacity","qc-capacity-dossier");
    await tap("enable-qc-capacity");
    assert.equal(room("qc",await read()).slots.length,4);
    assert.equal((await read()).cash,start.cash);
    await tap("qc-open-queue");
    await tap("qc-first-o21");
    assert.equal(room("qc",await read()).slots[1].item.priority.jobId,"o21");
    await snap("sorter","qc-sorter");
    await tap("qc-reset-order");
    assert.ok(!room("qc",await read()).slots[1].item.priority);
    await snap("extended","qc-service");
    console.log("qc ok");return;
  }
  if(process.argv[4]==="access"){
    await open("plant");
    const panel=id("room-access");
    await press(panel.locator("summary"));
    await tap("toggle-access");
    assert.equal(room("plant",await read()).controlledAccess,true);
    await button("Avanza di una settimana");
    await panel.locator("summary").filter({hasText:"In coda 1"}).waitFor();
    await snap("access","room-access");
    await tap("visit-gown");
    await press(panel.locator("summary").filter({hasText:"Ingressi ai reparti"}));
    await snap("gown","room-access");
    await tap("access-line-"+room("plant").id);
    await press(panel.locator("summary").filter({hasText:"Accesso controllato"}));
    await tap("toggle-access");
    assert.ok(!room("plant",await read()).controlledAccess);
    console.log("access ok");return;
  }
  if(await id("views-toggle").isVisible())await tap("views-toggle");
  await snap("tools");
  await tap("tools-rooms");
  await id("campus-directory").locator(".directory-list img").first().waitFor();
  await snap("rooms");
  assert.ok(await id("campus-directory").evaluate(el=>[...el.querySelectorAll(".directory-list button")].every(b=>b.scrollHeight<=b.clientHeight+1)));
  await tap("directory-alerts");
  await id("visit-"+room("pilot").id).waitFor();
  await snap("alerts");
  await page.keyboard.press("Escape");
  await id("campus-directory").waitFor({state:"detached"});
  await open("hq");
  await snap("office","office-operations");
  await tap("office-grow");
  await id("room-development-section").waitFor();
  await open("warehouse");
  const before=await read();
  await tap("stock-auto");
  assert.equal((await read()).autoBuy,!before.autoBuy);
  await button("Aumenta ordine immediato");
  await snap("stock","campus-stock");
  await tap("stock-buy");
  await snap("order");
  await button("Annulla");
  assert.equal((await read()).cash,before.cash);
  await tap("stock-buy");
  await tap("confirm-campus-action");
  const bought=await read();
  assert.equal(bought.cash,before.cash-2*m.matPrice(before,"api"));
  assert.equal(bought.api,before.api+2);
  await open("power");
  await press(id("power-priorities").locator("summary"));
  const target=room("discovery").id;
  await tap("protect-"+target);
  await snap("grid","power-priorities");
  assert.ok(!room("power",await read()).priorities);
  await tap("priority-commit");
  assert.equal(room("power",await read()).priorities[0],target);
  await tap("priority-reset");
  await tap("reserve-target-"+target);
  await snap("battery","power-reserve-panel");
  assert.equal(room("power",await read()).reserveTarget,target);
  await open("discovery");
  await tap("lab-mode-knowledge");
  assert.equal((await read()).researchPriority,"knowledge");
  await snap("science","lab-operations");
  await tap("lab-mode-projects");
  await open("workshop");
  await tap("service-priority");
  assert.equal(room("workshop",await read()).preventiveFirst,true);
  await snap("workshop","workshop-plan");
  await open("pilot");
  await snap("fault","line-service");
  await tap("external-repair");
  await snap("repair");
  await tap("confirm-campus-action");
  assert.equal((await read()).cash,bought.cash-m.SERVICE.external);
  assert.ok(!room("pilot",await read()).fault);
  await page.reload();
  await id("campus-scene").locator("canvas").waitFor();
  const saved=await read();
  assert.equal(saved.autoBuy,bought.autoBuy);
  assert.equal(saved.api,bought.api);
  assert.equal(room("power",saved).reserveTarget,target);
  assert.ok(!room("pilot",saved).fault);
  assert.deepEqual(errors,[]);
  console.log(width,"ok");
 }catch(error){
  console.log(errors);await page.screenshot({path:out+"/"+width+"-failure.png"});throw error;
 }finally{await page.close()}
}
try{
 for(const [w,h] of [[390,844],[320,680],[667,375],[1366,768]]){
   if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
 }
}finally{await browser.close()}
