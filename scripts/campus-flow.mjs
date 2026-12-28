import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {accessCampus} from "./aurelia-access-fixture.mjs";
const m=load("src/tycoon/model.ts");
const {lineRoutes}=load("src/tycoon/engine/lineRoutes.ts");

let {g,plant,first}=accessCampus();
const room=(id,state=g)=>state.rooms.find(r=>r.id===id);
const update=next=>{if(typeof next==="string")throw new Error(next);g=next};
g.guideHidden=true;g.stats.batches=12;
g.tech.push("acquisti","utilities");
update(m.placeRoom(g,"warehouse",0,3));
const depot=g.rooms.at(-1).id;
update(m.installGear(g,depot,0,"scaffale","api"));
update(m.installGear(g,depot,1,"scaffale","solvent"));
update(m.placeRoom(g,"pilot",4,0));
const pilot=g.rooms.at(-1).id;
update(m.installGear(g,pilot,0,"reattore"));
update(m.assign(g,first,pilot));
update(m.placeRoom(g,"power",1,8));
update(m.installGear(g,g.rooms.at(-1).id,0,"trasformatore"));
for(const r of [9,13])for(let c=4;c<=7;c++)update(m.placeCorridor(g,c,r));
const offer=g.offers.find(o=>!o.intro);
Object.assign(offer,{tier:"standard",api:2,solvent:4,eccipient:0,vials:0,batches:2});
update(m.acceptOffer(g,offer.id));
g.autoBuy=false;g.solvent=1;
for(let i=0;i<3;i++)update(m.tick(g));
assert.equal(m.productionStatus(g,g.jobs[0]).issue,"manual");
const out=process.argv[2]||"test-results/flow";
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
  const bad=await page.evaluate(()=>[...document.querySelectorAll("body,.supply-material,.lot-supply,.supply-leg,.door-impact,.line-routes,.aurelia-door-options button,.aurelia-door-editor,.atelier-map-tool-row,.ops-module,.campus-directory,.directory-list,.ops-values,.ops-rail,.aurelia-sheet-body,.stock-order,.ops-module button")].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName));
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
 const open=async roomId=>{
  if(!await id("campus-directory").isVisible())await directory();
  await tap("visit-"+roomId);
  await id("room-management").waitFor();
  await page.waitForFunction(key=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"{}").camera?.focusedRoomId===key,roomId);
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
  await open(plant);
  if(mode==="lines"||mode==="all"){
   await tap("jump-room-info-section");
   await snap("needs","room-supply");
   assert.match(await id("lot-supply").innerText(),/Mancano 3/);
   await tap("supply-order-solvent");
   await id("stock-solvent").waitFor();
   assert.equal(await id("stock-solvent").getAttribute("aria-pressed"),"true");
   assert.equal(await id("campus-stock").locator("output").innerText(),"+3");
   await snap("buy","campus-stock");
   await tap("stock-buy");
   await button("Annulla");
   assert.equal((await read()).cash,before.cash);
   await tap("jump-room-info-section");
   await snap("depot","room-supply");
   assert.equal(await id("room-supply").locator(".supply-leg").count(),2);
   assert.match(await id("supply-gap-"+plant).innerText(),/Solvente −3/);
   await tap("supply-link-"+plant);
   await tap("jump-room-info-section");
   await press(id("room-issue-material-manual").getByRole("button"));
   assert.equal(await id("stock-solvent").getAttribute("aria-pressed"),"true");
   await tap("stock-buy");await tap("confirm-campus-action");
   const bought=await read();
   assert.equal(bought.cash,before.cash-3*m.matPrice(before,"solvent"));
   assert.equal(bought.solvent,4);
   assert.equal(bought.week,before.week);
   assert.ok(!m.productionStatus(bought,bought.jobs[0]).blocked);
   await open(plant);
   await tap("jump-room-info-section");
   await snap("ready","room-supply");
   assert.equal(await id("supply-order-solvent").count(),0);
   assert.equal(await id("room-issue-material-manual").count(),0);
  }
  if(mode==="door"||mode==="all"){
   const current=await read();
   const route=(game,kind)=>lineRoutes(game,room(plant,game)).routes.find(r=>r.kind===kind);
   await tap("jump-room-layout-section");
   const options=id("room-door-editor").locator("[data-testid^=door-option-]");
   assert.equal(await options.count(),11);
   await snap("doors","room-door-editor");
   await tap("door-option-W-0");
   const next=m.setRoomDoor(current,plant,{side:"W",offset:0});
   for(const kind of ["supply","qc"]){
    const from=route(current,kind),to=route(next,kind);
    assert.ok(to.cells.length<from.cells.length);
    assert.ok((await id("door-impact-"+to.otherId).innerText()).includes((from.cells.length-1)+" → "+(to.cells.length-1)));
   }
   await snap("preview","door-impact");
   assert.deepEqual(room(plant,await read()),room(plant,current));
   await tap("confirm-room-door");
   assert.deepEqual(room(plant,await read()).doorPreference,{side:"W",offset:0});
   await tap("jump-room-info-section");
   await tap("info-routes");
   const card=id("line-routes");
   const checkRoute=async kind=>{
     const target=route(next,kind);
     await page.waitForFunction(({kind,id,steps})=>{
       const [k,room,cells]=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.lineRoute||"[]");
       return k===kind&&id===room&&cells.length-1===steps;
     },{kind,id:target.otherId,steps:target.cells.length-1});
     assert.equal(await card.getAttribute("data-kind"),kind);
     await snap(kind);
   };
   await checkRoute("qc");
   if(mobile){
    const box=await id("line-route-visit").boundingBox();
    const cdp=await page.context().newCDPSession(page);
    for(let i=0;i<=6;i++)await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:box.x+box.width*.75-16*i,y:box.y+box.height/2}]});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   }else await button("Percorso successivo");
   await checkRoute("supply");
   await button("Percorso precedente");
   await button("Torna alla linea");
   await id("room-supply").waitFor();
   const saved=await read();
   assert.equal(saved.cash,current.cash);
   assert.equal(saved.week,current.week);
   assert.deepEqual(saved.jobs,current.jobs);
   await page.reload({waitUntil:"domcontentloaded"});
   await id("campus-scene").locator("canvas").waitFor();
   assert.deepEqual(room(plant,await read()).doorPreference,{side:"W",offset:0});
  }
  assert.deepEqual(errors,[]);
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
