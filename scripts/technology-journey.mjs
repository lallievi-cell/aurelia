import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const [out="test-results/technology-journey",size="320"]=process.argv.slice(2);
const width=Number(size),height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
let {game:g}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
g.guideHidden=true;
g.lastEventWeek=g.week;
g.science=80;
g.stats.batches=4;
assert.equal(m.techGate(g,"gmp"),null);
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
 const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-technology-workbench,.aurelia-tech-card,.aurelia-tech-map-node,.atlas-compass,.aurelia-tech-search,.atlas-samples,.aurelia-atlas-tools,.aurelia-atlas-command,.aurelia-atlas-selection,.aurelia-atlas-inspector")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
 await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
 console.log(width,name);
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
 await tab("Tecnologie");
 const map=id("technology-map-scroll"),node=t=>id("tech-node-"+t);
 const atlas=id("technology-console"),controls=atlas.getByRole("group",{name:"Navigazione albero"});
 const selected=async t=>{
   assert.equal(await node(t).getAttribute("aria-pressed"),"true");
   assert.ok(await node(t).evaluate(el=>{
     const r=el.getBoundingClientRect();
     return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   }),t+" not reachable");
 };
 const search=page.getByRole("searchbox",{name:"Cerca in tutti i rami"});
 const catalogue=()=>press(atlas.getByRole("group",{name:"Vista tecnologie"}).getByRole("button",{name:"Catalogo",exact:true}));
 const details=()=>tap("tech-map-open-detail");
 assert.equal(await map.locator("[data-portrait]").count(),m.TECH.length);
 assert.equal(await map.locator("path[data-edge]").count(),m.TECH.reduce((total,t)=>total+t.need.length,0));
 assert.ok((await map.boundingBox()).height>44);
 assert.ok(await id("technology-minimap").isVisible());
 await map.locator('[data-portrait-state="ready"]').first().waitFor();
 await snap("atlas");
 if(width===390){
   const session=await page.context().newCDPSession(page);
   const r=await map.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
   const fingers=d=>[{x:x-d,y,id:1},{x:x+d,y,id:2}];
   try{
     await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:fingers(42)});
     for(const d of [47,54,60,67])await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:fingers(d)});
   }finally{
     await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
     await session.detach();
   }
   assert.ok(parseInt(await controls.getByRole("button",{name:"Ripristina zoom"}).innerText())>125);
   assert.equal(await map.locator('[aria-pressed=true]').count(),0);
   await snap("pinch");
   await button("Ripristina zoom");
 }
 await button("Inquadra tutto");
 assert.ok(await map.evaluate(el=>el.scrollWidth<=el.clientWidth+2&&el.scrollHeight<=el.clientHeight+2));
 await button("Ripristina zoom");
 await button("Aumenta zoom");
 assert.equal(await controls.getByRole("button",{name:"Ripristina zoom"}).innerText(),"125%");
 await button("Ripristina zoom");
 await tap("atlas-ready");
 assert.equal(await map.locator('[data-state=ready][aria-pressed=true]').count(),1);
 await button("Deseleziona tecnologia");
 const branches=page.getByRole("group",{name:"Evidenzia ramo nell’albero"});
 for(const name of ["Ricerca e sviluppo","Commerciale","Tutti"]){
   await press(branches.getByRole("button",{name,exact:true}));
   assert.equal(await branches.getByRole("button",{name,exact:true}).getAttribute("aria-pressed"),"true");
 }
 await catalogue();
 await snap("catalogue");
 if(width===1366){
   await press(page.locator(".atlas-shortcuts button").first());
   assert.ok(await id("research-capacity").evaluate(el=>el.getBoundingClientRect().top<innerHeight));
   await press(page.locator(".atlas-shortcuts button").last());
   assert.equal(await id("mastery-overview").getAttribute("open"),"");
 }
 await search.fill("Jukebox");
 await id("tech-unlock-decor-jukebox-riviera").locator(".decor-portrait").waitFor();
 await search.fill("Reattore 200 L");
 const scale=id("tech-scaleup");
 await scale.waitFor();
 await snap("search");
 await press(scale.getByRole("button",{name:"Mostra nell’albero"}));
 await selected("scaleup");
 assert.equal(await map.locator(".atlas-order").count(),4);
 const total=await id("atlas-budget").innerText();
 await snap("path");
 await tap("atlas-first-step");
 await selected("gmp");
 await tap("atlas-goal");
 await selected("scaleup");
 await details();
 await scale.locator(".atlas-samples").scrollIntoViewIfNeeded();
 await scale.locator(".atlas-samples img").nth(1).waitFor();
 await snap("upgrade");
 const unlock=scale.getByTestId("tech-unlocks");
 await press(unlock.locator("summary"));
 const reactor=unlock.getByTestId("tech-unlock-upgrade-reattore-3");
 await reactor.scrollIntoViewIfNeeded();
 await reactor.locator("img").waitFor();
 await snap("reactor");
 await press(unlock.locator("summary"));
 await press(scale.getByTestId("tech-route").locator("summary"));
 await id("tech-route-step-scaleup").waitFor();
 await press(scale.getByTestId("tech-route").locator("summary"));
 await press(scale.getByRole("button",{name:/Analitica/}));
 await id("tech-analitica").waitFor();
 await button("Chiudi scheda tecnologia");
 await selected("analitica");
 await tap("atlas-goal");
 await selected("scaleup");
 assert.equal((await read()).cash,g.cash);
 assert.deepEqual((await read()).tech,g.tech);
 await tap("atlas-first-step");
 await details();
 await press(id("tech-gmp").getByRole("button",{name:/^Sblocca ·/}));
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).tech.includes("gmp"));
 if(await id("technology-celebration").isVisible())await button("Chiudi conferma tecnologia");
 await tap("atlas-goal");
 await selected("scaleup");
 assert.equal(await map.locator(".atlas-order").count(),3);
 assert.notEqual(await id("atlas-budget").innerText(),total);
 await snap("remaining");
 assert.equal((await read()).rooms.length,g.rooms.length);
 assert.deepEqual(errors,[]);
 console.log(width,"technology journey ok");
}catch(err){
 console.log(errors,(await page.locator("body").innerText()).slice(-660));
 await page.screenshot({path:out+"/"+width+"-failure.png"});
 throw err;
}finally{await browser.close()}
