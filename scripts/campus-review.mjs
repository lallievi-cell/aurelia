import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const [out="test-results/campus-review",size="320",scenario="expiry"]=process.argv.slice(2);
const width=Number(size),height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
const g=scenario==="rotation"?sim.setupPilot(m.newGame("Aurora","sintesi",2)).game:m.newGame("Aurora","sintesi",2);
g.guideHidden=scenario!=="build";
g.lastEventWeek=g.week;
const analyst=g.staff.find(s=>s.role==="qa");
if(scenario==="rotation")analyst.name="Alessandra De Santis Marinelli";
if(scenario==="expiry"){
 g.candidates[0].leave=g.week;
 g.candidates[1].leave=g.week+1;
}
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
page.setDefaultTimeout(55000);
const cdp=await page.context().newCDPSession(page);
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
 const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-personnel-drawer,.aurelia-personnel-gallery,.hr-links,.post-list,.post-list button,.pause-summary,.aurelia-personnel-token,.aurelia-recruit-compare-grid,.aurelia-recruit-compare-card,.campus-confirm,.campus-course")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
 await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
 console.log(width,name);
 assert.deepEqual(issues,[]);
 assert.deepEqual(errors,[]);
};
async function rotate(w,h,insets){
 await page.setViewportSize({width:w,height:h});
 await cdp.send("Emulation.setSafeAreaInsetsOverride",{insets});
 await page.waitForTimeout(500);
}
async function hit(el){
 const result=await el.evaluate(e=>{
   const r=e.getBoundingClientRect();
   const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return [e.contains(top),r.width,r.height,r.y];
 });
 console.log("hit",result);
 assert.ok(result[0]&&result[1]>=43.9&&result[2]>=43.9);
}
const portrait={left:0,right:0,top:25,bottom:16},side={left:32,right:16,top:0,bottom:12};
async function rotation(){
 const input=page.getByLabel("Cerca nella squadra");
 await press(input);
 await input.fill("Marinelli");
 for(const [w,h,safe,name] of [[width,447,portrait,"search"],[667,233,side,"typing"],[667,375,side,"wide"],[width,height,portrait,"back"]]){
   await rotate(w,h,safe);
   await snap(name);
   assert.equal(await input.inputValue(),"Marinelli");
   assert.ok(await input.evaluate(e=>document.activeElement===e));
   await hit(input);
   if(h<=520)await hit(page.getByRole("button",{name:"Termina ricerca"}));
   await hit(id("personnel-token-"+analyst.id));
 }
 await rotate(width,447,portrait);
 await button("Termina ricerca");
 assert.ok(!await input.evaluate(e=>document.activeElement===e));
 await rotate(width,height,portrait);
 await press(input);
 await page.keyboard.press("Enter");
 assert.ok(!await input.evaluate(e=>document.activeElement===e));
 await tap("personnel-token-"+analyst.id);
 await id("personnel-dossier").waitFor();
 await snap("person");
}
async function expiry(){
 const [first,second,third]=g.candidates;
 await tap("personnel-recruit");
 await page.getByLabel("Ordina candidati").selectOption("expiry");
 await tap("recruit-token-"+first.id);
 const add=page.getByLabel("Aggiungi candidato al confronto");
 await add.selectOption(second.id);
 await snap("pair");
 const remaining=id("recruit-profile-"+second.id);
 const before=await remaining.boundingBox();
 const hire=id("recruit-hire-"+second.id);
 const controls=await hire.boundingBox();
 await button("Avanza di una settimana");
 await snap("one");
 assert.equal(await id("recruit-hire-"+first.id).count(),0);
 await id("unavailable-"+first.id).waitFor();
 const after=await remaining.boundingBox();
 assert.ok(Math.abs(after.x-before.x)<1&&Math.abs(after.width-before.width)<1);
 const next=await hire.boundingBox();
 assert.ok(Math.abs(next.x-controls.x)<1&&Math.abs(next.y-controls.y)<1);
 assert.match(await remaining.innerText(),/Ultima settimana/i);
 await button("Avanza di una settimana");
 await snap("none");
 await id("unavailable-"+second.id).waitFor();
 assert.equal(await page.locator('[data-testid^="recruit-hire-"]').count(),0);
 await id("unavailable-"+first.id).locator("select").selectOption(third.id);
 await id("recruit-hire-"+third.id).waitFor();
 assert.equal(await id("unavailable-"+second.id).count(),1);
 await snap("replacement");
 await button("Chiudi confronto");
 assert.ok(await id("recruit-gallery").evaluate(e=>e===document.activeElement));
 assert.equal(await page.getByLabel("Ordina candidati").inputValue(),"expiry");
 await tap("recruit-token-"+third.id);
 await id("recruit-hire-"+third.id).waitFor();
 const expected=m.tick(m.tick(g)),actual=await read();
 assert.equal(actual.cash,expected.cash);
 assert.equal(actual.staff.length,expected.staff.length);
}
async function build(){
 await tap("campus-next-action");
 await id("room-build-detail").waitFor();
 await button("Modifica");
 const canvas=id("campus-scene").locator("canvas");
 await page.waitForFunction(()=>document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildHandles);
 const preview=()=>canvas.evaluate(e=>JSON.parse(e.dataset.buildPreview));
 const draft=await preview();
 for(const [w,h,safe,name] of [[width,height,portrait,"plan"],[667,375,side,"side"],[width,height,portrait,"return"]]){
   await rotate(w,h,safe);
   await snap(name);
   await hit(id("confirm-room-build"));
   await hit(page.getByRole("button",{name:"Ruota stanza"}));
   const inset=await id("aurelia-game").evaluate(el=>parseFloat(getComputedStyle(el).paddingLeft));
   assert.equal(inset,safe.left);
   assert.deepEqual(await preview(),draft);
   assert.equal((await read()).cash,g.cash);
 }
 await button("Ruota stanza");
 await snap("turn");
 assert.equal((await preview()).w,draft.h);
}
await page.addInitScript(game=>{
 if(!sessionStorage.started){
   localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
   sessionStorage.setItem("pharma-campus-session-slot","slot-1");
   sessionStorage.started="yes";
 }
},g);
try{
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 if(scenario==="build")await build();
 else{
   await press(id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}));
   await id("personnel-gallery").waitFor();
   if(scenario==="expiry")await expiry();
   else await rotation();
 }
 assert.deepEqual(errors,[]);
 console.log(width,scenario,"ok");
}catch(err){
 console.log(errors,(await page.locator("body").innerText()).slice(-660));
 await page.screenshot({path:out+"/"+width+"-failure.png"});
 throw err;
}finally{await browser.close()}
