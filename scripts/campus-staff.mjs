import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/campus-staff";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});

// Build the same save as the opening scenario, with a second analyst to
// exercise comparison, long names and affordability at every aspect ratio.
function fixture(two){
 let g=model.newGame("Nuova Pharma","sintesi",2);
 for(const [type,r,gear] of [["pilot",0,"reattore"],["qc",3,"bilancia"]]){
   g=model.placeRoom(g,type,4,r);
   const id=g.rooms.find(s=>s.type===type).id;
   g=model.installGear(g,id,0,gear);
   if(type==="pilot")g=model.assign(g,g.staff.find(s=>s.role==="operator").id,id);
 }
 const analyst=g.candidates.find(s=>s.role==="qa");
 if(two)g.candidates.push({...analyst,name:"Alessandra De Santis Marinelli",id:"qa-compare",salary:11200,skill:5,trait:"preciso"});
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
 const seed=fixture(width!==390);
 const qa=seed.candidates.find(c=>c.role==="qa"),qc=seed.rooms.find(r=>r.type==="qc");
 const person=game=>game.staff.find(m=>m.id===qa.id);
 const canvas=id("campus-scene").locator("canvas");
 const snap=async name=>{
   await page.waitForTimeout(500);
   const bad=await page.evaluate(()=>{
     const selectors=["body","[data-testid=management-workspace]",".staff-bio",".aurelia-personnel-gallery",".aurelia-sheet-body",".aurelia-personnel-drawer"];
     return [...document.querySelectorAll(selectors.join(","))].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName);
   });
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   console.log(width,name);
   assert.deepEqual(bad,[]);
 };
 async function checkAction(el){
   await el.waitFor();
   const rect=await el.evaluate(e=>{
     const r=e.getBoundingClientRect();
     return [r.height,e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
   });
   assert.ok(rect[0]>=44&&rect[1],"exposed action "+rect);
 }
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
   await tap("campus-next-action");
   await id("staff-call-list").waitFor();
   assert.equal(await id("staff-console").getAttribute("data-room"),qc.id);
   assert.equal(await id("staff-call-list").locator("article").count(),seed.candidates.filter(m=>m.role==="qa").length);
   await id("personnel-portrait-"+qa.id).locator("img").waitFor();
   await snap("call");
   for(const action of await id("staff-call-list").locator("footer button").all())await checkAction(action);
   if(width===390){
     await button("Torna al campus");
     await id("room-management").waitFor();
     assert.equal((await read()).cash,seed.cash);
     await tap("room-primary-action");
     assert.equal(await id("staff-console").getAttribute("data-room"),qc.id);
   }
   await tap("staff-hire-"+qa.id);
   await page.getByTestId("confirm-campus-action").click();
   const hired=await read();
   assert.equal(person(hired).roomId,null);
   assert.equal(hired.cash,seed.cash-model.hireCost(qa.skill));
   await snap("ready");
   await checkAction(id("staff-place-"+qa.id));
   await tap("staff-place-"+qa.id);
   await id("staff-inspector").waitFor();
   const placed=await read();
   assert.equal(person(placed).roomId,qc.id);
   assert.equal(placed.pendingCash.slice(seed.pendingCash.length).filter(t=>t.kind==="staff").length,1);
   assert.equal(await id("staff-inspector").getAttribute("data-staff-id"),qa.id);
   assert.equal(await id("staff-assigned-room").getAttribute("data-room-id"),qc.id);
   await snap("map");
   await tap("show-staff-route");
   await page.waitForFunction(()=>!!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffRoute);
   const m=placed.staffMotion[qa.id];
   assert.deepEqual(JSON.parse(await canvas.getAttribute("data-staff-route")),["trip",qa.id,[m.cell,...m.remaining]]);
   await snap("route");
   await tap("show-staff-route");
   await button("Avanza di una settimana");
   await page.waitForFunction(key=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staffMotion[key].state==="arrived",qa.id);
   assert.equal(await id("staff-physical-room").getAttribute("data-room-id"),qc.id);
   await id("personnel-portrait-"+qa.id).locator("img").waitFor();
   await page.waitForFunction(({id,room})=>{
     const c=document.querySelector('[data-testid="campus-scene"] canvas');
     const actor=JSON.parse(c.dataset.staffAgents||"[]").find(a=>a.id===id);
     const camera=JSON.parse(c.dataset.renderStats||"{}").camera;
     return actor?.settled&&actor.physicalRoomId===room&&camera?.focusedStaffId===id&&!camera.moving;
   },{id:qa.id,room:qc.id});
   const framing=JSON.parse(await canvas.getAttribute("data-staff-framing"));
   assert.equal(framing.id,qa.id);
   assert.ok(await canvas.evaluate((el,{x,y})=>{
     const b=el.getBoundingClientRect();
     return document.elementFromPoint(b.left+x,b.top+y)===el;
   },framing.head),"head must remain visible after arrival");
   await snap("arrival");
   if(width===390){
     await button("Chiudi scheda");
     await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas').dataset.selectedStaff);
     const targets=JSON.parse(await canvas.getAttribute("data-staff-targets"));
     const head=targets.find(t=>t.id===qa.id&&t.kind==="head");
     await canvas.tap({position:{x:head.x,y:head.y}});
     await id("staff-inspector").waitFor();
     assert.equal(await id("staff-inspector").getAttribute("data-staff-id"),qa.id);
     console.log(width,"campus pick ok");
   }
   await press(id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}));
   await id("personnel-gallery").locator("img").first().waitFor();
   await snap("squad");
   assert.ok(await id("personnel-gallery").evaluate(el=>[...el.querySelectorAll("button")].every(btn=>btn.scrollHeight<=btn.clientHeight+1)),"staff card clipped");
   await tap("personnel-token-"+qa.id);
   await snap("dossier");
   await button("Chiudi profilo");
   await tap("personnel-recruit");
   await id("recruit-gallery").locator("img").first().waitFor();
   await snap("recruit");
   await press(id("recruit-gallery").locator("button").first());
   await snap("compare");
   await page.reload({waitUntil:"domcontentloaded"});
   await canvas.waitFor();
   assert.equal(person(await read()).roomId,qc.id);
   assert.deepEqual(errors,[]);
   console.log(width,"ok");
 }catch(error){
   await page.screenshot({path:out+"/"+width+"-failure.png"});
   throw error;
 }finally{await page.close()}
}
try{
 for(const [w,h] of [[390,844],[667,375],[320,640],[844,390],[1366,768]]){
   if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
 }
}finally{await browser.close()}
