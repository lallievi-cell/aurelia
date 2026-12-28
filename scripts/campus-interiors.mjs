import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/campus-interiors";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});

// A staffed QC lab with the first delivery unlocked.
function fixture(){
 let g=model.newGame("Nuova Pharma","sintesi",2);
 for(const [type,r,gear] of [["pilot",0,"reattore"],["qc",3,"bilancia"]]){
   g=model.placeRoom(g,type,4,r);
   const id=g.rooms.find(s=>s.type===type).id;
   g=model.installGear(g,id,0,gear);
   if(type==="pilot")g=model.assign(g,g.staff.find(s=>s.role==="operator").id,id);
 }
 return g;
}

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
 let seed=fixture();
 const qa=seed.candidates.find(c=>c.role==="qa"),qc=seed.rooms.find(r=>r.type==="qc");
 const eventFlow=process.argv[4]==="event";
 if(eventFlow){
   const {DECISION_EVENTS}=load("src/tycoon/events.ts");
   const e=DECISION_EVENTS.find(e=>e.id==="aifa_audit");
   seed.pendingDecision={id:e.id,title:e.title,category:e.category,description:e.description,
     choices:e.choices.map(({id,label,cost,blurb})=>({id,label,cost,blurb}))};
 }else{
   seed=model.assign(model.hire(seed,qa.id),qa.id,qc.id);
   seed.stats.batches=1;
 }
 const person=game=>game.staff.find(m=>m.id===qa.id);
 const canvas=id("campus-scene").locator("canvas");
 const snap=async name=>{
   await page.waitForTimeout(500);
   const bad=await page.evaluate(()=>{
     const selectors=["body","[data-testid=management-workspace]",".aurelia-placement-hud",".aurelia-placement-hud-body",".crew-tools",".aurelia-staff-console",".aurelia-guide",".aurelia-welfare-track",".aurelia-gear-slot",".lab-gauge",".aurelia-codex-shell",".aurelia-personnel-deck",".aurelia-personnel-gallery",".aurelia-sheet-body",".aurelia-personnel-drawer"];
     return [...document.querySelectorAll(selectors.join(","))].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName);
   });
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   console.log(width,name);
   assert.deepEqual(bad,[]);
 };
 await page.addInitScript(game=>{
   if(!sessionStorage.started){
     localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
     sessionStorage.setItem("pharma-campus-session-slot","slot-1");
     sessionStorage.started="yes";
   }
 },seed);
 try{
   await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
   await canvas.waitFor();

   if(eventFlow){
     await id("campus-event").waitFor();
     await snap("event");
     await page.keyboard.press("Escape");
     assert.equal(await id("campus-event").evaluate(el=>el.open&&el.contains(document.activeElement)),true);
     await press(id("event-choice").last());
     assert.ok((await read()).pendingDecision);
     await press(id("confirm-event"));
     assert.equal((await read()).pendingDecision,null);
     await tap("campus-next-action");
     await tap("personnel-management");
     assert.match(await id("crew-filter").locator("summary").innerText(),/Qualità/);
     await snap("hiring");
     await press(id("hire-qa").first());
     await page.getByTestId("confirm-campus-action").click();
     assert.ok(person(await read()));
     await tap("campus-next-action");
     await press(id("assign-qa").first());
     await tap("jump-room-decor-toggle");
     const available=page.locator('[data-testid^="buy-decor-"]:enabled').first();
     await press(available);
     await tap("sell-decor-0");
     await snap("decor-sale");
     await tap("confirm-campus-action");
     await id("sell-decor-0").waitFor({state:"detached"});
     assert.deepEqual(errors,[]);
     console.log(width,"ok");
     return;
   }
   await button("Guida e risorse");
   await snap("guide");
   await tap("open-campus-glossary");
   await snap("glossary");
   await button("Chiudi glossario");
   if(await id("campus-guide").isVisible())await button("Chiudi guida");
   const staff=async()=>press(id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}));
   await staff();
   await tap("personnel-welfare");
   await id("welfare-art-lounge").locator("img").waitFor();
   await snap("welfare");
   for(const kind of ["lounge","canteen"]){
     const action=id("welfare-deck-build-"+kind);
     const visible=await action.evaluate(el=>{
       const b=el.getBoundingClientRect();
       return b.height>=44&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
     });
     assert.ok(visible,"unreachable "+kind+" action");
   }
   await tap("welfare-people");
   await snap("people");
   await page.keyboard.press("Escape");
   await button("Squadra");
   await tap("personnel-management");
   await snap("management");
   await press(id("crew-filter").locator("summary"));
   await press(id("crew-filter").getByRole("button",{name:"Qualità",exact:true}));
   assert.equal(await id("staff-roster").locator("[data-staff-id]").count(),1);
   await press(id("crew-filter").getByRole("button",{name:"Tutti",exact:true}));
   await press(id("crew-filter").locator("summary"));
   await button("Assunzioni");
   await snap("recruit");
   await button("Dipendenti");
   const qaCard=id("staff-qa").first();
   await press(qaCard.locator(".crew-career>summary"));
   await snap("career");
   await press(qaCard.locator(".crew-dismiss-start"));
   await snap("dismiss");
   assert.equal(await id("campus-confirm").evaluate(el=>el.contains(document.activeElement)),true);
   await button("Annulla");
   assert.ok(person(await read()));
   await tap("inspect-staff-"+qa.id);
   await id("staff-inspector").waitFor();
   await button("Avanza di una settimana");
   await page.waitForFunction(key=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staffMotion[key].state==="arrived",qa.id);
   const center=el=>el.evaluate(n=>n.scrollIntoView({block:"center"}));
   if(width<760&&height>520)await tap("sheet-resize-handle");
   await center(id("staff-context-location"));
   await snap("post");
   await tap("staff-inspector-room");
   const panel=id("room-management");
   await panel.waitFor();
   if(width<760&&height>520&&await id("sheet-resize-handle").getAttribute("aria-expanded")==="false")await tap("sheet-resize-handle");
   await center(id("qc-capacity-dossier"));
   await snap("capacity");
   await tap("gear-slot-0");
   const gear=id("installed-gear-0");
   await center(gear);
   await snap("balance");
   await tap("start-equipment-move");
   await id("equipment-layout-editor").waitFor();
   await snap("move");
   for(const action of ["toggle-placement-plan","rotate-equipment","confirm-equipment-move"]){
     const visible=await id(action).evaluate(el=>{
       const b=el.getBoundingClientRect(),dock=el.closest(".aurelia-placement-hud").getBoundingClientRect();
       return b.left>=dock.left&&b.right<=dock.right+1&&b.height>=44;
     });
     assert.ok(visible,"unreachable "+action);
   }
   await press(id("equipment-layout-editor").getByRole("button",{name:"Annulla",exact:true}));
   await id("room-management").waitFor();
   if(await gear.getByTestId("gear-slot-0").getAttribute("aria-pressed")!=="true")await tap("gear-slot-0");
   assert.equal(await gear.getByRole("button",{name:/^Sposta/}).count(),1);
   const cash=(await read()).cash;
   await press(gear.getByRole("button",{name:"Vendi",exact:true}));
   await snap("sell");
   await page.keyboard.press("Escape");
   await id("campus-confirm").waitFor({state:"detached"});
   assert.equal((await read()).cash,cash);
   assert.ok((await read()).rooms.find(r=>r.id===qc.id).slots[0].item);
   for(const name of ["Decoro","Sviluppo","Struttura","Info"]){
     await press(panel.getByRole("tab",{name,exact:true}));
     assert.equal(await panel.getByTestId("room-status-summary").count(),0);
     await snap(name);
   }
   await press(panel.getByRole("tab",{name:"Operativa",exact:true}));
   await press(gear.getByRole("button",{name:"Vendi",exact:true}));
   await tap("confirm-campus-action");
   const after=await read();
   assert.equal(after.rooms.find(r=>r.id===qc.id).slots[0].item,null);
   assert.equal(after.cash,cash+Math.round(model.gearDef("bilancia").cost*.4));
   assert.deepEqual(errors,[]);
   console.log(width,"ok");
 }catch(error){
   await page.screenshot({path:out+"/"+width+"-failure.png"});
   throw error;
 }finally{await page.close()}
}
try{
 for(const [w,h] of [[390,735],[667,375],[320,640],[844,390],[1366,768]]){
   if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
 }
}finally{await browser.close()}
