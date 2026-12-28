import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const [out="test-results/study-journey",size="320",scenario="blocked"]=process.argv.slice(2);
const width=Number(size),height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
let {game:g}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
g.guideHidden=true;
g.lastEventWeek=g.week;
const offer=g.offers.find(o=>o.intro);
if(scenario!=="empty"){
 g=m.acceptOffer(g,offer.id);
 for(let i=0;i<8&&!g.stats.batches;i++)g=m.tick(g);
 g=m.buyTech(g,"scoperta");g=m.buyTech(g,"utilities");g=m.placeRoom(g,"discovery",0,5);
 const lab=g.rooms.find(r=>r.type==="discovery");
 g=m.installGear(g,lab.id,0,"banco");
 g=m.assign(g,g.staff.find(s=>s.role==="scientist").id,lab.id);
 g=m.startProgram(g,"Infezioni","chimica");
 assert.equal(typeof g,"object",String(g));
 g.science=60;
 g.pipeline[0].stage=scenario==="lead"?"lead":"preclinical";
 g.pipeline[0].waiting=scenario==="lead";
 if(scenario==="pair"){
   g.tech.push("piattaforma");
   g.pipeline.push({...g.pipeline[0],id:"second",code:"AUR-141",stage:"lead",waiting:true});
 }
}
g.guideHidden=true;g.lastEventWeek=g.week;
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
 const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-research-workbench,.aurelia-research-drawer,.study-need,.study-unlock,.aurelia-program,.aurelia-atlas-command,.aurelia-atlas-selection,.aurelia-atlas-inspector")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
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
 await tab("Ricerca");
 await id("research-map-scroll").waitFor();
 assert.ok((await id("research-map-scroll").boundingBox()).height>=44);
 assert.equal(await page.locator("[data-stage-node]").count(),11);
 assert.equal(await id("management-workspace").evaluate(el=>el.scrollHeight>el.clientHeight+2),false);
 await page.waitForFunction(()=>[...document.querySelectorAll(".aurelia-research-station")].some(el=>{
   const r=el.getBoundingClientRect();
   return r.right>0&&r.left<innerWidth&&el.querySelector('[data-art-state="ready"]');
 }));
 if(g.pipeline.length){
   const visible=await page.locator(".aurelia-research-station-tokens button").evaluateAll(nodes=>nodes.map(node=>{
     const clip=node.parentElement.getBoundingClientRect(),box=node.getBoundingClientRect();
     return Math.min(clip.bottom,box.bottom)-Math.max(clip.top,box.top);
   }));
   assert.ok(visible.every(h=>h>=44),JSON.stringify(visible));
 }
 await snap("map");
 if(scenario==="empty"){
   await press(page.locator(".study-start"));
   await button("Biologico");
   await button(m.INDICATIONS[1]);
   await snap("project");
   await tap("study-tech-scoperta");
   await id("study-return").waitFor();
   assert.equal(await id("tech-node-scoperta").getAttribute("aria-pressed"),"true");
   await tap("study-return");
   for(const name of ["Biologico",m.INDICATIONS[1]])
     assert.equal(await page.getByRole("button",{name,exact:true}).getAttribute("aria-pressed"),"true");
   await snap("resume");
 }else{
   const p=g.pipeline[0];
   if(scenario==="planning"){
     await press(page.getByRole("group",{name:"Vista ricerca"}).getByRole("button",{name:"Gestione"}));
     await button("Da verificare");
   }
   else await tap("study-focus-"+p.id);
   const dossier=id("research-program");
   const checkProgram=async()=>{
     assert.equal(await dossier.getAttribute("data-program-id"),p.id);
     assert.equal(await dossier.getAttribute("data-stage"),p.stage);
     assert.equal(await id("study-requirement").getAttribute("data-preparation"),String(p.waiting));
   };
   await checkProgram();
   if(scenario==="planning")await dossier.scrollIntoViewIfNeeded();
   await snap("dossier");
   await tap("study-tech-preclinica");
   await id("study-return").waitFor();
   assert.equal(await id("tech-node-preclinica").getAttribute("aria-pressed"),"true");
   await snap("atlas");
   if(scenario==="blocked"&&width===390){
     const target=id("tech-node-preclinica"),viewport=id("technology-map-scroll");
     const center=async()=>target.evaluate(el=>{
       const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
       return {x,y,hit:el.contains(document.elementFromPoint(x,y))};
     });
     for(const size of [{width:667,height:375},{width,height}]){
       await page.setViewportSize(size);
       await snap("turn-"+size.width);
       assert.ok((await center()).hit,"selected technology must remain reachable after rotation");
     }
     const {x,y}=await center(),left=await viewport.evaluate(e=>e.scrollLeft);
     console.log("drag from",x,y,left);
     const touch=await page.context().newCDPSession(page);
     try{
       await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y,id:1}]});
       for(let i=1;i<=6;i++)
         await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x-18*i,y,id:1}]});
       await page.waitForFunction(start=>document.querySelector('[data-testid="technology-map-scroll"]').scrollLeft>start+55,left,{timeout:4000});
     }finally{
       await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
       await touch.detach();
     }
     await page.waitForTimeout(500);
     console.log("drag to",await viewport.evaluate(e=>e.scrollLeft));
     assert.equal(await target.getAttribute("aria-pressed"),"true");
     assert.equal(await id("technology-atlas-inspector").count(),0);
   }

   await tap("study-return");
   await checkProgram();
   console.log(width,"returned");
   if(scenario==="planning")assert.equal(await page.getByRole("button",{name:"Da verificare",exact:true}).getAttribute("aria-pressed"),"true");
   assert.deepEqual((await read()).tech,g.tech);
   assert.equal((await read()).cash,g.cash);
   assert.equal(await id("research-console").getAttribute("data-view"),scenario==="planning"?"planning":"map");
   await tap("study-tech-preclinica");
   await tap("tech-map-open-detail");
   await snap("unlock");
   await press(id("tech-preclinica").getByRole("button",{name:/^Sblocca ·/}));
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).tech.includes("preclinica"));
   await tap("study-return");
   await checkProgram();
   console.log(width,"returned");
   assert.equal(await id("study-tech-preclinica").count(),0);
   assert.match(await id("study-requirement").innerText(),/Costruisci la stanza/);
   assert.equal((await read()).rooms.length,g.rooms.length);
   await snap("resume");
   if(scenario==="pair"){
     await button("Chiudi pannello ricerca");
     await tap("study-focus-second");
     assert.equal(await dossier.getAttribute("data-program-id"),"second");
     assert.equal(await id("study-requirement").getAttribute("data-preparation"),"true");
   }
 }
 assert.deepEqual(errors,[]);
 console.log(width,scenario,"ok");
}catch(err){
 console.log(errors,(await page.locator("body").innerText()).slice(-660));
 await page.screenshot({path:out+"/"+width+"-failure.png"});
 throw err;
}finally{await browser.close()}
