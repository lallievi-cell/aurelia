import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts");
const sim=load("src/tycoon/engine/simulator.ts");
const terms=load("src/tycoon/engine/workingCapital.ts");
const out=process.argv[2]||"test-results/news",width=Number(process.argv[3]||320);
const mode=process.argv[4]||"staff",mobile=width<1100;
const height=({320:680,390:844,667:375,1120:700,1366:768})[width];
const {game,errors}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
assert.deepEqual(errors,[]);
// Week 10 is also the first radio broadcast. Run the actual final week via HUD.
game.week=7;
let seed=m.acceptOffer(game,game.offers[0].id);
if(mode==="terms")seed.jobs[0].payment=terms.openContract(seed,15000,3);
if(mode==="quiet")seed.guideHidden=true;
while(seed.week<9)seed=m.tick(seed);
assert.equal(seed.stats.batches,0);
assert.ok(m.tick(seed).campusTicker);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(25000);
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 const id=x=>page.getByTestId(x);
 const press=el=>mobile?el.tap():el.click();
 const tap=x=>press(id(x));
 const button=name=>press(page.getByRole("button",{name,exact:true}));
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 const snap=async name=>{
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   console.log(width,name);
   const issues=await page.evaluate(()=>[...document.querySelectorAll("dialog[open],.news-scroll,.news-award,.news-invest,.news-invest button,.campus-news article,.atelier-deck-resources,.atelier-deck,.news-open")]
    .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
   assert.deepEqual(issues,[]);
 };
 await page.addInitScript(game=>{
   if(!sessionStorage.started){
     localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
     sessionStorage.setItem("pharma-campus-session-slot","slot-1");
     sessionStorage.started="yes";
   }
 },seed);
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 await id("atelier-command-deck").waitFor();
 if(mode==="staff"){
   await button("Staff");
   await tap("personnel-management");
   await tap("inspect-staff-"+seed.staff.find(s=>s.role==="qa").id);
   await id("staff-inspector").waitFor();
 }
 await button("Avanza di una settimana");
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).stats.batches>0);
 const state=await read(),delivery=state.productionReport.deliveries[0];
 assert.equal(delivery.paidNow,mode!=="terms");
 const award=id("campus-award");
 if(mode!=="quiet"){
   await award.waitFor();
   assert.ok(await award.evaluate(d=>d.matches(":modal")&&d.contains(document.activeElement)));
   assert.ok((await id("first-delivery-client").innerText()).includes(delivery.client));
   const attr=delivery.paidNow?"data-paid":"data-due";
   const expected=delivery.amount-(mode==="terms"?15000:0);
   assert.equal(Number(await award.locator("["+attr+"]").getAttribute(attr)),expected);
   if(mode==="terms"){
     assert.equal(delivery.amountDue,expected);
     assert.equal(Number(await award.locator("[data-advance]").getAttribute("data-advance")),15000);
   }
   if(mode==="terms")assert.equal(await award.locator("[data-paid]").count(),0);
   else assert.ok((await award.locator(".aurelia-feedback-detail").innerText()).includes("Incassati +"));
   await snap(mode==="terms"?"terms":"award");
   if(mode==="orders"){
     assert.ok(state.offers.length);
     await tap("first-delivery-orders");
     await award.waitFor({state:"detached"});
     await id("board-offer").first().waitFor();
     assert.equal(await page.locator('[data-station-tab="offers"]').getAttribute("aria-pressed"),"true");
     assert.equal(await id("contract-board-drawer").count(),0);
     assert.equal(await id("campus-guide").count(),0);
     assert.equal(await id("atelier-command-deck").getAttribute("data-running"),"false");
     assert.deepEqual(await read(),state,"opening offers should not sign an order or spend cash");
     await snap("offers");
     await press(id("campus-command-dock").getByRole("button",{name:"Campus",exact:true}));
   }else if(mode==="staff"){
     await page.setViewportSize({width:667,height:375});
     await snap("rotated");
     await page.setViewportSize({width,height});
     await page.keyboard.press("Escape");
     await award.waitFor({state:"detached"});
     assert.ok(await id("staff-inspector").isVisible());
   }else{
     await tap("first-delivery-growth");
     await id("first-improvements").waitFor();
     await snap("growth");
     await button("Chiudi guida");
   }
 }else{
   await id("campus-feedback").waitFor();
   assert.equal(await award.count(),0);
   assert.equal(await id("campus-feedback").getAttribute("data-kind"),"delivery");
 }
 if(mobile)await tap("deck-resource-toggle");
 await snap("resources");
 await tap("deck-news");
 const news=id("campus-news");
 await news.waitFor();
 assert.equal(await news.locator("article").count(),2);
 assert.ok((await news.innerText()).includes(state.campusTicker.text));
 assert.ok((await news.innerText()).includes("Lotto consegnato"));
 await snap("news");
 await press(news.locator(".news-switch button").last());
 assert.equal(await news.locator("article").count(),state.log.length);
 await snap("journal");
 if(mode==="staff"){
   await press(news.locator(".news-switch button").first());
   await press(news.locator(".news-growth"));
   await id("first-improvements").waitFor();
   await snap("growth");
   await button("Chiudi guida");
 }else await button("Chiudi notizie");
 assert.equal((await read()).week,state.week);
 assert.equal((await read()).cash,state.cash);
 await page.reload({waitUntil:"domcontentloaded"});
 await id("atelier-command-deck").waitFor();
 await button("Guida e risorse");
 await tap("guide-news");
 await news.waitFor();
 assert.equal(await news.locator("article").count(),state.log.length);
 assert.equal(await award.count(),0);
 await page.keyboard.press("Escape");
 assert.ok(await id("campus-guide").isVisible());
 assert.equal(await id("guide-recap").getAttribute("aria-expanded"),"false");
 assert.ok(await id("guide-journey").isHidden());
 assert.ok(await id("guide-resources").isVisible());
 if(mode==="quiet")assert.equal(await id("guide-action").count(),0);
 await tap("guide-recap");
 assert.equal(await id("guide-journey").getByRole("button").count(),8);
 await tap("guide-recap");
 assert.ok(await id("guide-journey").isHidden());
 assert.equal(!!(await read()).guideHidden,mode==="quiet");
 assert.deepEqual(errors,[]);
 console.log(width,mode,"ok");
}finally{await browser.close();}
