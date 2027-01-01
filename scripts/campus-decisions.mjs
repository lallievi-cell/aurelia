import {supplyEvidence} from "./ux88-fixture.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const model=load("src/tycoon/model.ts");
const sim=load("src/tycoon/engine/simulator.ts");
const {DECISION_EVENTS}=load("src/tycoon/events.ts");
const out=process.argv[2]||"test-results/decisions",width=Number(process.argv[3]||390);
const height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
const {game,errors}=sim.setupPilot(model.newGame("Aurora","sintesi",2));
assert.deepEqual(errors,[]);
const {id,title,category,description,choices}=DECISION_EVENTS.find(e=>e.id==="cleanroom_contamination");
Object.assign(game,{week:23,science:12,quality:98,eventHistory:[id],
 pendingDecision:{id,title,category,description,choices:choices.map(({id,cost,label,blurb})=>({id,cost,label,blurb}))}});
supplyEvidence(game,id);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(45000);
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 const item=name=>page.getByTestId(name);
 const press=el=>mobile?el.tap():el.click();
 const tap=name=>press(item(name));
 const button=name=>press(page.getByRole("button",{name,exact:true}));
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 const event=item("campus-event");
 const snap=async name=>{
   const issues=await page.evaluate(()=>[...document.querySelectorAll("dialog[open],.alert-content,.decision-effects,.alert-actions,.decision-turn,.event-option,.news-scroll,article[data-kind=decision]")]
    .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   assert.deepEqual(issues,[]);
   console.log(width,name);
 };
 await page.addInitScript(seed=>{
   if(sessionStorage.seeded)return;
   localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(seed));
   sessionStorage.setItem("pharma-campus-session-slot","slot-1");
   sessionStorage.seeded="yes";
 },game);
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 await event.waitFor();
 const before=await read();
 const first=item("event-choice").first();
 assert.match(await first.innerText(),/Qualità\s*\+2/);
 await snap("confronto");
 await press(first);
 if(mobile){
   const cdp=await page.context().newCDPSession(page);
   const area=await event.locator(".alert-recap").boundingBox();
   for(let i=0;i<=6;i++)await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",
     touchPoints:[{x:area.x+area.width*(.8-i*.1),y:area.y+16}]});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 }else await page.keyboard.press("ArrowRight");
 await item("decision-risk").waitFor();
 assert.match(await item("decision-risk").innerText(),/50%/);
 await snap("rischio");
 await button("Opzione precedente");
 await event.getByText(choices[0].label,{exact:true}).waitFor();
 assert.equal(await item("confirm-event").innerText(),choices[0].label);
 assert.deepEqual(await read(),before);
 await tap("confirm-event");
 await event.waitFor({state:"detached"});
 const committed=await read();
 assert.equal(committed.quality,100);
 assert.equal(committed.cash,before.cash-50000);
 assert.equal(committed.rngState,before.rngState);
 assert.match(committed.log[0].decision.detail,/Qualità \+2/);
 await button("Staff");
 await tap("personnel-management");
 await tap("inspect-staff-"+game.staff.find(s=>s.role==="qa").id);
 await item("staff-inspector").waitFor();
 for(let i=0;i<15&&!(await read()).pendingDecision;i++)await button("Avanza di una settimana");
 await event.waitFor();
 const next=await read();
 assert.notEqual(next.pendingDecision.id,id);
 await snap("seconda");
 await press(item("event-choice").first());
 await tap("confirm-event");
 await event.waitFor({state:"detached"});
 assert.ok(await item("staff-inspector").isVisible());
 const settled=await read();
 const entries=settled.log.filter(row=>row.decision);
 assert.equal(entries.length,2);
 await page.reload({waitUntil:"domcontentloaded"});
 await item("atelier-command-deck").waitFor();
 assert.equal(await event.count(),0);
 if(mobile)await tap("deck-resource-toggle");
 await tap("deck-news");
 await tap("journal-decisions");
 const receipts=item("campus-news").locator("article");
 assert.equal(await receipts.count(),2);
 for(const [i,row] of entries.entries()){
   const text=await receipts.nth(i).innerText();
   for(const expected of Object.values(row.decision))assert.ok(text.includes(expected),expected);
 }
 await snap("diario");
 await tap("journal-decisions");
 assert.equal(await receipts.count(),settled.log.length);
 await button("Chiudi notizie");
 const saved=await read();
 assert.equal(saved.cash,settled.cash);
 assert.equal(saved.week,settled.week);
 assert.deepEqual(errors,[]);
 console.log(width,"ok");
}finally{await browser.close();}
