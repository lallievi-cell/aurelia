import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
function seed(scenario){
 let {game:g}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
 g=m.tick(m.tick(g));g.stats.batches=1;g.guideHidden=true;
 g.goals.push("tech");g.tech.push("formazione","benessere");
 g=m.placeRoom(g,"lounge",6,2);
 g=m.placeCorridor(g,5,2);
 const lounge=g.rooms.find(r=>r.type==="lounge");
 g=m.installGear(g,lounge.id,0,"poltrona");
 assert.equal(typeof g,"object",String(g));
 for(const s of g.staff)s.energy=20;
 g=m.tick(g);
 const full=scenario==="full",poor=scenario==="poor";
 const hq=g.rooms.find(r=>r.type==="hq");
 if(!full)hq.level=3;
 const worker=g.staff.find(s=>s.role==="operator");
 if(scenario==="xp"){worker.skill=4;worker.xp=775;}
 const names=["Leo Conti","Lisa Piazza","Claudio Maggi","Anita Bellini","Diego Ferro","Bice Neri","Bruno Fontana","Alice Acquaviva","Alessandra De Santis Marinelli"];
 for(let i=0;g.staff.length<m.headroom(g)-(full?0:1);i++){
   g.staff.push({...worker,roomId:null,name:names[i],id:"senior"+i,skill:4,xp:716,energy:64,resting:false});
 }
 g.candidates=[{...worker,name:"Emma Valli",id:"amber",skill:3,salary:8200,roomId:null,leave:g.week+1},{...worker,name:"Lorenzo Bellini",id:"azure",skill:5,salary:13700,roomId:null,leave:g.week+2}];
 g.cash=poor?1200:500000;
 return g;
}
const out=process.argv[2]||"test-results/staff-decisions",width=Number(process.argv[3]||390),scenario=process.argv[4]||"career";
const height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
const g=seed(scenario),member=g.staff.at(-1),lounge=g.rooms.find(r=>r.type==="lounge");
assert.equal(g.productionReport.loungeMisses[lounge.id],1);
assert.equal(Object.keys(g.productionReport.staffLoungeVisits).length,1);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
page.setDefaultTimeout(45000);
const errors=[];
page.on("pageerror",err=>errors.push(err.message));
await page.route("https://fonts.**/*",route=>route.abort());
const id=x=>page.getByTestId(x);
const press=el=>mobile?el.tap():el.click();
const tap=x=>press(id(x));
const button=name=>press(page.getByRole("button",{name,exact:true}));
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
const savedMember=state=>state.staff.find(s=>s.id===member.id);
const snap=async name=>{
 await page.waitForTimeout(300);
 const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-personnel-drawer,.aurelia-personnel-gallery,.staff-pages,.aurelia-career-panel,.aurelia-recruit-compare-grid,.aurelia-recruit-compare-card,.aurelia-welfare-track,.aurelia-welfare-station,.campus-confirm,.training-price")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
 await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
 console.log(width,name);
 assert.deepEqual(issues,[]);
 assert.deepEqual(errors,[]);
};
async function career(){
 const gallery=id("personnel-gallery");
 const pos=()=>gallery.evaluate(e=>e.scrollTop);
 await gallery.evaluate(e=>e.scrollTop=e.scrollHeight);
 const before=await pos();
 assert.ok(before>0||width>1100);
 await tap("personnel-token-"+member.id);
 await tap("profile-career");
 await id("career-rank").locator("img").first().waitFor();
 await snap("career");
 const train="train-"+member.id;
 if(scenario==="poor"){
   assert.ok(await id(train).isDisabled());
   assert.match(await id("staff-career-"+member.id).innerText(),/Mancano/);
 }else{
   await tap(train);
   await snap("cost");
   await button("Annulla");
   assert.equal((await read()).cash,g.cash);
   assert.equal(savedMember(await read()).skill,4);
   await tap(train);
   await tap("confirm-campus-action");
   await id("personnel-promotion").waitFor();
   assert.equal(await id("career-rank").getAttribute("data-skill"),"5");
   const next=await read();
   assert.equal(savedMember(next).salary,Math.round(member.salary*1.08));
   assert.equal(next.cash,g.cash-m.trainCost(g,4));
   assert.ok(!savedMember(next).veteran);
   await snap("promotion");
 }
 await button("Chiudi profilo");
 assert.ok(Math.abs((await pos())-before)<3,"gallery scroll restored");
}
async function experience(){
 const worker=g.staff.find(s=>s.role==="operator"&&s.roomId);
 await tap("personnel-token-"+worker.id);
 await tap("profile-career");
 assert.equal(await id("personnel-promotion").count(),0);
 await button("Avanza di una settimana");
 await id("personnel-promotion").waitFor();
 const after=(await read()).staff.find(s=>s.id===worker.id);
 assert.equal(after.skill,5);
 assert.ok(after.veteran);
 assert.match(await id("staff-perk").innerText(),new RegExp(after.veteran.name));
 await snap("veteran");
 await button("Chiudi profilo");
 await tap("personnel-management");
 const card=id("staff-roster").locator('[data-staff-id="'+worker.id+'"]');
 assert.equal(await card.getByTestId("personnel-portrait-"+worker.id).count(),1);
 await button("Assunzioni");
 const before=await read();
 await press(id("hire-operator").first());
 await tap("confirm-campus-action");
 assert.equal((await read()).staff.length,before.staff.length+1);
 assert.equal((await read()).cash,before.cash-m.hireCost(3));
}
async function welfare(){
 await tap("personnel-welfare");
 await id("welfare-art-lounge").locator("img").waitFor();
 await snap("lounge");
 await tap("staff-rest-log");
 await id("welfare-visit").locator("img").waitFor();
 await snap("log");
 assert.match(await id("welfare-visit").innerText(),/40%/);
 await page.keyboard.press("Escape");
 await id("welfare-deck-detail").waitFor({state:"detached"});
 await tap("welfare-visits");
 await tap("missed-"+lounge.id);
 await id("welfare-service").waitFor();
}
async function hiring(){
 await tap("personnel-recruit");
 await tap("recruit-token-amber");
 await page.getByLabel("Aggiungi candidato al confronto").selectOption("azure");
 await id("recruit-profile-azure").locator("img").waitFor();
 await snap("compare");
 if(scenario==="full"){
   assert.ok(await id("recruit-hire-amber").isDisabled());
   await tap("staff-open-office");
   await id("office-grow").waitFor();
   await snap("office");
   await tap("office-grow");
   await id("room-development-section").waitFor();
 }else if(scenario==="poor"){
   assert.ok(await id("recruit-hire-amber").isDisabled());
   assert.match(await id("recruit-profile-amber").innerText(),/Mancano/);
   assert.equal((await read()).cash,g.cash);
 }else{
   const before=await read();
   await tap("recruit-hire-amber");
   await snap("hire");
   await page.keyboard.press("Escape");
   await id("campus-confirm").waitFor({state:"detached"});
   assert.equal((await read()).cash,before.cash);
   assert.equal((await read()).staff.length,12);
   await tap("recruit-hire-amber");
   await tap("confirm-campus-action");
   await id("staff-open-office").waitFor();
   assert.equal((await read()).cash,before.cash-m.hireCost(3));
   assert.ok(await id("recruit-hire-azure").isDisabled());
   assert.equal((await read()).staff.length,13);
   await snap("limit");
   await button("Chiudi confronto");
   await button("Squadra");
 }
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
 await press(id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}));
 await id("personnel-gallery").waitFor();
 if(scenario==="career"||scenario==="poor")await career();
 if(scenario==="xp")await experience();
 else if(scenario!=="rest")await hiring();
 if(scenario==="career"||scenario==="rest")await welfare();
 assert.deepEqual(errors,[]);
 console.log(width,scenario,"ok");
}catch(err){
 console.log(errors);
 await page.screenshot({path:out+"/"+width+"-failure.png"});
 throw err;
}finally{await browser.close()}
