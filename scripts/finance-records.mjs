import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const [out="test-results/finance-records",size="320",scenario="terms"]=process.argv.slice(2);
const width=Number(size),height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
let {game:g}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
g.guideHidden=true;
g.lastEventWeek=g.week;
const offer=g.offers.find(o=>o.intro);
const wc=load("src/tycoon/engine/workingCapital.ts");
if(scenario!=="empty"){
 g=m.acceptOffer(g,offer.id);
 g.jobs[0].payment=wc.openContract(g,15000,3);
 while(g.week<4){g.lastEventWeek=g.week;g=m.tick(g)}
 assert.equal(g.receivables[0].amount,offer.pay-15000);
 g.lastEventWeek=g.week;
}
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
 const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-finance-console,.book-panel,.book-plot,.book-pages,.book-nav,.book-extra,.book-choices,.book-round,.book-week,.book-contracts,.cash-receipt,.aurelia-finance-tabs,.cash-desk")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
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
 await tab("Bilancio");
 const books=id("finance-console");
 await books.waitFor();
 const nav=name=>press(books.getByRole("navigation",{name:"Vai alla sezione finanziaria"}).getByRole("button",{name,exact:true}));
 const report=id("finance-period-context"),history=id("finance-history");
 const detail=id("finance-chart-detail"),slider=history.getByRole("slider");
 const value=async(loc,key)=>Number((await loc.getByTestId(key).innerText()).replace(/[^0-9]/g,""));
 assert.equal(await books.getByTestId("finance-week-summary").locator("> div").count(),3);
 await snap("start");
 if(scenario==="empty"){
   await id("finance-history-empty").waitFor();
   await step();
   await slider.waitFor();
   assert.equal(await slider.getAttribute("aria-valuemax"),"1");
   assert.equal(await detail.getByRole("button").first().isDisabled(),true);
   await nav("Storico");
   await snap("first");
 }else{
   assert.equal(await value(report,"week-billed"),offer.pay);
   assert.equal(await value(report,"week-received"),0);
   assert.match(await id("finance-bills").innerText(),/Quill · S7/);
   await nav("Ultima settimana");
   await snap("open");
   await tap("finance-receipt");
   await id("delivery-finance").waitFor();
   await tap("delivery-finance");
   for(let i=0;i<3;i++)await step();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week===7);
   assert.equal(await value(report,"week-billed"),0);
   assert.equal(await value(report,"week-received"),offer.pay-15000);
   assert.equal((await read()).receivables.length,0);
   await nav("Ultima settimana");
   await snap("collected");
   await nav("Storico");
   await press(history.getByRole("button",{name:"Ricavi e costi"}));
   await snap("plot");
   await slider.scrollIntoViewIfNeeded();
   const rect=await slider.boundingBox();
   const y=rect.y+rect.height*.5;
   if(mobile){
     const cdp=await page.context().newCDPSession(page);
     for(let i=0;i<=10;i++){
       await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:rect.x+rect.width*(.98-.058*i),y,id:1}]});
       await page.waitForTimeout(24);
     }
     await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   }else await page.mouse.click(rect.x+rect.width*.4,y);
   await page.waitForFunction(()=>document.querySelector('[data-testid="finance-history"] [role=slider]')?.getAttribute("aria-valuetext")==="Settimana 4",null,{timeout:3500});
   assert.equal(await value(history,"week-billed"),offer.pay);
   assert.equal(await value(history,"week-received"),0);
   await snap("selected");
   await slider.press("End");
   assert.equal(await value(history,"week-received"),offer.pay-15000);
   await button("Settimana precedente");
   assert.match(await detail.innerText(),/Settimana 6/);
   await button("Flussi di cassa");
   await press(history.getByRole("button",{name:"4 sett.",exact:true}));
   await snap("flows");
   await nav("Redditività");
   await press(id("finance-profitability").getByRole("button",{name:"12 sett."}));
   await snap("margin");
   const forecast=id("finance-offer").first();
   await forecast.scrollIntoViewIfNeeded();
   const offerId=await forecast.getAttribute("data-id");
   await snap("estimate");
   await press(forecast);
   const detailOffer=id("contract-board-drawer").locator("[data-offer-id]");
   assert.equal(await detailOffer.getAttribute("data-offer-id"),offerId);
   await page.keyboard.press("Escape");
   await tab("Bilancio");
   await nav("Situazione operativa");
   await snap("reserve");
 }
 await button("Gestisci debito e credito");
 await id("finance-credit").waitFor();
 await button("Mostra finanza avanzata");
 await button("Investitori");
 await id("finance-equity").scrollIntoViewIfNeeded();
 await snap("advanced");
 await button("Mercato");
 await snap("market");
 await button("Traguardi");
 await press(page.getByRole("group",{name:"Categorie traguardi"}).getByRole("button",{name:"Finanza"}));
 await snap("trophies");
 await button("Registro");
 await snap("log");
 await button("Investitori");
 await button("Nascondi finanza avanzata");
 await history.waitFor();
 assert.deepEqual(errors,[]);
 console.log(width,scenario,"ok");
}catch(err){
 console.log(errors,(await page.locator("body").innerText()).slice(-660));
 await page.screenshot({path:out+"/"+width+"-failure.png"});
 throw err;
}finally{await browser.close()}
