import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const [out="test-results/contract-journey",size="320",scenario="happy"]=process.argv.slice(2);
const width=Number(size),height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
let {game:g}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
g.guideHidden=true;
g.lastEventWeek=g.week;
const offer=g.offers.find(o=>o.intro);
if(scenario==="qc"){
 g=m.tick(m.tick(m.acceptOffer(g,offer.id)));
 g=m.assign(g,g.staff.find(s=>s.role==="qa").id,null);
 assert.equal(m.productionStatus(g,g.jobs[0]).issue,"qc");
}
if(scenario==="cash")g.cash=-11000;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
page.setDefaultTimeout(55000);

await page.emulateMedia({reducedMotion:"reduce"});
const errors=[];
page.on("pageerror",err=>errors.push(err.message));
await page.route("https://fonts.**/*",route=>route.abort());
const id=x=>page.getByTestId(x);
const press=el=>mobile?el.tap():el.click();
const tap=x=>press(id(x));
const button=name=>press(page.getByRole("button",{name,exact:true}));
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
const snap=async name=>{
 await page.waitForTimeout(300);
 const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-contract-drawer,.aurelia-contract-station,.aurelia-contract-token,.aurelia-contract-nav,.aurelia-offer,.aurelia-contract-board,.aurelia-contract-tools,.aurelia-finance-console,.aurelia-job-active,.aurelia-dispatch,.cash-desk,.cash-receipt,.journey-action")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
 await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
 console.log(width,name);
 if(issues.length)console.log(await page.evaluate(()=>[...document.querySelectorAll(".aurelia-finance-console *")].filter(e=>e.getBoundingClientRect().right>document.querySelector(".aurelia-finance-console").getBoundingClientRect().right+1).slice(0,8).map(e=>[e.className,e.clientWidth,e.scrollWidth])));
 assert.deepEqual(issues,[]);
 assert.deepEqual(errors,[]);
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
 const tab=name=>press(id("campus-command-dock").getByRole("button",{name,exact:true}));
 const step=()=>button("Avanza di una settimana");
 const close=()=>button("Chiudi scheda commessa");
 if(scenario==="cash"){
   await tab("Bilancio");
   await snap("negative");
   assert.equal(m.creditOffer(g).maxLoan,0);
   await tap("cash-warning");
   await id("contracts-console").waitFor();
   await tab("Bilancio");
   await button("Prestiti");
   await id("finance-credit").waitFor();
   await snap("bank");
   assert.ok(await id("finance-credit").getByRole("button").first().isDisabled());
   assert.equal((await read()).cash,g.cash);
 }else{
   await tab("Contratti");
   await id("contracts-console").waitFor();
   if(scenario==="qc"){
     await snap("stop");
     await tap("priority-order");
     assert.equal(await id("active-job").getAttribute("data-blocked"),"true");
     await snap("problem");
     await tap("resolve-order");
     await id("return-order").waitFor();
     await snap("lab");
     await press(id("campus-inspector").getByTestId("assign-qa").first());
     const current=await read();
     assert.equal(current.staff.find(s=>s.role==="qa").roomId,g.rooms.find(r=>r.type==="qc").id);
     await tap("return-order");
     await id("active-job").waitFor();
     assert.equal(await id("active-job").getAttribute("data-job-id"),offer.id);
     assert.equal(await id("active-job").getAttribute("data-blocked"),"false");
     await snap("returned");
     for(let i=0;i<5&&(await read()).jobs.length;i++)await step();
   }else{
     await id("board-offer").first().waitFor();
     await snap("offers");
     const track=id("contract-board-track");
     const selected=async()=>page.locator("[data-station-tab][aria-pressed=true]").getAttribute("data-station-tab");
     await track.focus();
     await page.keyboard.press("End");
     assert.ok(await track.evaluate(el=>Math.abs(el.scrollLeft+el.clientWidth-el.scrollWidth)<2));
     await page.keyboard.press("Home");
     assert.ok(await track.evaluate(el=>el.scrollLeft<2));
     if(width<500){
       const cdp=await page.context().newCDPSession(page);
       const rect=await track.boundingBox();
       for(let i=0;i<=10;i++){
         await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:rect.x+rect.width*(.85-i*.07),y:rect.y+rect.height*.5,id:1}]});
         await page.waitForTimeout(22);
       }
       await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
       await page.waitForTimeout(650);
       assert.notEqual(await selected(),"offers");
       await press(page.locator('[data-station-tab="offers"]'));
       await page.waitForTimeout(200);
       assert.equal(await selected(),"offers");
     }

     await press(id("board-offer").first());
     assert.match(await page.locator(".offer-forecast").innerText(),/Margine stimato/);
     await snap("letter");
     await tap("sign-offer");
     await id("contract-arrival").waitFor();
     assert.equal((await read()).jobs[0].id,offer.id);
     await snap("queue");
     assert.equal(await selected(),"queue");
     await tap("board-lines");
     await snap("lines");
     await close();
     await tap("board-materials");
     await snap("stock");
     await close();
     await step();
     await press(id("board-job").first());
     await snap("active");
     await step();
     await snap("quality");
     await step();
   }
   await id("delivery-cash").waitFor();
   const after=await read();
   assert.equal(after.jobs.length,0);
   assert.equal(after.productionReport.deliveries[0].jobId,offer.id);
   assert.equal(Number(await id("delivery-cash").getAttribute("data-amount")),offer.pay);
   assert.equal(after.cash,after.lastWeekSummary.cashEnd);
   await snap("delivered");
   await tap("delivery-finance");
   await id("finance-receipt").waitFor();
   assert.equal(Number(await id("finance-receipt").getAttribute("data-amount")),offer.pay);
   await snap("cash");
   await tap("finance-receipt");
   await id("delivery-ticket").first().waitFor();
   await snap("report");
   await close();
   await snap("board");
   await step();
   assert.equal(await id("board-delivery").count(),0);
   await tab("Bilancio");
   assert.equal(await id("finance-receipt").count(),0);
   assert.equal((await read()).stats.batches,1);
 }
 assert.deepEqual(errors,[]);
 console.log(width,scenario,"ok");
}catch(err){
 console.log(errors,(await page.locator("body").innerText()).slice(-660));
 await page.screenshot({path:out+"/"+width+"-failure.png"});
 throw err;
}finally{await browser.close()}
