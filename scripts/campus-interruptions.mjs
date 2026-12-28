import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts");
const sim=load("src/tycoon/engine/simulator.ts");
const {DECISION_EVENTS}=load("src/tycoon/events.ts");
const out=process.argv[2]||"test-results/interruptions",width=Number(process.argv[3]||320);
const mode=process.argv[4]||"collision",mobile=width<1100;
const height=({320:680,390:844,667:375,1120:700,1366:768})[width];
const {game,errors}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
assert.deepEqual(errors,[]);
let seed=game;
if(mode==="collision"){
 game.week=9;game.science=12;game.lastEventWeek=5;
 seed=m.acceptOffer(game,game.offers[0].id);
 seed=m.tick(m.tick(seed));
 const step=m.tick(seed);
 assert.equal(step.pendingDecision?.id,"eu_innovation_grant");
 assert.equal(step.productionReport.deliveries.length,1);
}else if(mode==="risk"||mode==="safe"){
 const event=DECISION_EVENTS.find(e=>e.id==="tax_rd_credit");
 const {id,title,category,description,choices}=event;
 seed.pendingDecision={id,title,category,description,choices:choices.map(({id,cost,label,blurb})=>({id,cost,label,blurb}))};
 seed.week=38;seed.guideHidden=true;seed.cash=25000;seed.rngState=mode==="risk"?1:7;
}else{
 assert.equal(mode,"speed");
 seed.guideHidden=true;seed.lastEventWeek=seed.week;
}
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(75000);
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
   const issues=await page.evaluate(()=>[...document.querySelectorAll("dialog[open],.alert-actions,.alert-risk,.event-option,.aurelia-feedback,.news-scroll,.news-award,.news-invest,.news-invest button,.campus-news article,.atelier-deck-resources,.atelier-deck,.news-open")]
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
 const news=id("campus-news"),award=id("campus-award"),event=id("campus-event");
 const modal=async el=>{
   await el.waitFor();
   assert.equal(await page.locator("dialog:modal").count(),1);
   assert.ok(await el.evaluate(d=>d.matches(":modal")&&d.contains(document.activeElement)));
 };
 const radio=async()=>{
   if(mobile)await tap("deck-resource-toggle");
   await tap("deck-news");
   await modal(news);
 };
 if(mode==="speed"){
   await tap("simulation-speed");await tap("simulation-speed");
   await button("Fai scorrere le settimane");
   await radio();
   assert.match(await news.innerText(),/riprendi a 4×/);
   const week=(await read()).week;
   await snap("speed");
   await page.waitForTimeout(3000);
   assert.equal((await read()).week,week);
   await page.keyboard.press("Escape");
   await page.waitForFunction(w=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week>w,week);
   await button("Metti in pausa");
   assert.match(await id("simulation-speed").innerText(),/4×/);
 }else{
   const collision=mode==="collision";
   if(collision){
     await button("Staff");
     await tap("personnel-management");
     await tap("inspect-staff-"+seed.staff.find(s=>s.role==="qa").id);
     await id("staff-inspector").waitFor();
     await button("Avanza di una settimana");
     await event.getByText(/Prima consegna/).waitFor();
   }
   await modal(event);
   // Tap through the backdrop at the position of a real control on the time bar.
   const speedButton=id("simulation-speed");
   const speedBox=await speedButton.boundingBox();
   const oldSpeed=await speedButton.innerText();
   const x=speedBox.x+speedBox.width/2,y=speedBox.y+speedBox.height/2;
   if(mobile)await page.touchscreen.tap(x,y);
   else await page.mouse.click(x,y);
   assert.equal(await speedButton.innerText(),oldSpeed);
   await modal(event);
   assert.equal(await award.count(),0);
   const before=await read(),choice=collision?"write_grant":"self_certification";
   assert.equal(before.cash,collision?m.tick(seed).cash:25000);
   const expected=m.resolveDecision(before,choice);
   const option=page.locator('[data-choice-id="'+choice+'"]');
   await snap(mode);
   await press(option);
   if(collision){
     assert.ok((await event.locator(".alert-total").innerText()).includes(expected.cash.toLocaleString("it-IT")));
   }else{
     assert.match(await id("decision-risk").innerText(),/60%/);
     assert.match(await id("decision-risk").innerText(),/-15.000 €/);
   }
   await snap(mode+"-confirm");
   await page.keyboard.press("Escape");
   await option.waitFor();
   assert.ok(await option.evaluate(el=>document.activeElement===el));
   assert.equal((await read()).rngState,before.rngState);
   assert.equal((await read()).cash,before.cash);
   await press(option);
   await tap("confirm-event");
   await event.waitFor({state:"detached"});
   if(collision){
     await modal(award);
     assert.equal(Number(await award.locator("[data-paid]").getAttribute("data-paid")),before.productionReport.deliveries[0].amount);
     await snap("award");
     await button("Torna alla partita");
     assert.ok(await id("staff-inspector").isVisible());
   }
   const result=page.locator('[data-testid=campus-feedback][data-kind=decision]');
   await result.waitFor();
   assert.ok((await result.textContent()).includes(expected.log[0].text));
   await snap(mode+"-result");
   const after=await read();
   assert.equal(after.cash,expected.cash);
   assert.equal(after.rngState,expected.rngState);
   assert.equal(after.pendingDecision,null);
   await radio();
   const receipt=news.locator("article[data-kind=decision]");
   assert.equal(await receipt.count(),1);
   assert.match(await receipt.innerText(),collision?/\+350.000 €/:mode==="risk"?/-40.000 €/:/Cassa invariata/);
   if(collision)assert.equal(await news.locator("article[data-kind=delivery]").count(),1);
   await snap(mode+"-news");
   if(mobile){
     const cdp=await page.context().newCDPSession(page);
     const area=news.locator(".news-scroll");
     const swipe=async dir=>{
       const b=await area.boundingBox();
       const point=x=>[{x:b.x+b.width*x,y:b.y+25}];
       for(let i=0;i<=6;i++)await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:point(.5+dir*(i-3)*.1)});
       await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
     };
     await swipe(-1);
     await news.locator("article[data-kind=general]").first().waitFor();
     const top=await area.evaluate(el=>el.scrollTop= Math.min(95,el.scrollHeight-el.clientHeight));
     await swipe(1);
     await receipt.waitFor();
     await swipe(-1);
     await news.locator("article[data-kind=general]").first().waitFor();
     assert.equal(await area.evaluate(el=>el.scrollTop),top);
   }
   await button("Chiudi notizie");
   await page.reload({waitUntil:"domcontentloaded"});
   await id("atelier-command-deck").waitFor();
   assert.equal((await read()).cash,expected.cash);
   assert.equal(await event.count()+await award.count(),0);
 }
 assert.deepEqual(errors,[]);
 console.log(width,mode,"ok");
}finally{await browser.close();}
