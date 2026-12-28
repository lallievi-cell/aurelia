import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts"),guide=load("src/tycoon/engine/guidance.ts");
const [out="test-results/staff-returns",size="320",scenario="rooms"]=process.argv.slice(2);
const width=Number(size),height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
let {game:g}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
g.stats.batches=2;
g.tech.push("formazione","benessere","selezione");
g.guideHidden=true;
const update=result=>{assert.equal(typeof result,"object",String(result));g=result};
function add(type){
 const site=guide.loungeBuildCell(g,type);
 update(m.placeRoom(g,type,site.c,site.r));
 return g.rooms.at(-1).id;
}
const analyst=g.staff.find(s=>s.role==="qa");
analyst.name="Alessandra De Santis Marinelli";
let second;
if(scenario==="hr"){
 const office=add("hr");
 update(m.installGear(g,office,0,"colloqui"));
 update(m.installGear(g,office,1,"candidature"));
 const recruiter=g.candidates.find(c=>c.role==="commercial").id;
 update(m.hire(g,recruiter));
 update(m.assign(g,recruiter,office));
 update(m.tick(g));
 update(m.requestCandidates(g,office,"scientist"));
 update(m.tick(g));
 const interviews=g.candidates.filter(c=>c.shortlist);
 assert.equal(interviews.length,2);
 interviews[0].name=analyst.name;
}else{
 second=add("qc");
 update(m.installGear(g,second,0,"bilancia"));
 const lounge=add("lounge");
 update(m.installGear(g,lounge,0,"poltrona"));
 update(m.tick(g));
 if(scenario==="missing"){
   g.productionReport.week=g.week-1;
   g.productionReport.loungeMisses={[lounge]:5};
   g.staff.find(s=>s.id===analyst.id).energy=26;
 }else if(scenario==="zero"){
   g.productionReport.staffLoungeVisits={};
   g.productionReport.loungeMisses={};
 }
}
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
page.setDefaultTimeout(65000);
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
async function interview(){
 const list=g.candidates.filter(c=>c.shortlist),target=list[0];
 const role=page.getByLabel("Ruolo candidato"),sort=page.getByLabel("Ordina candidati");
 await tap("personnel-recruit");
 await role.selectOption("scientist");
 await sort.selectOption("salary");
 await tap("recruit-office");
 await id("hr-compare").waitFor();
 await id("hr-service").locator("img").first().waitFor();
 await snap("interviews");
 await tap("hr-compare");
 for(const c of list)await id("recruit-profile-"+c.id).locator("img").waitFor();
 await snap("compare");
 await button("Chiudi confronto");
 assert.equal(await role.inputValue(),"scientist");
 assert.equal(await sort.inputValue(),"salary");
 await tap("recruit-office");
 const before=await read();
 await tap("interview-"+target.id);
 await button("Annulla");
 assert.equal((await read()).cash,before.cash);
 assert.equal((await read()).staff.length,before.staff.length);
 await tap("interview-"+target.id);
 await tap("confirm-campus-action");
 await tap("hr-candidates");
 assert.equal(await role.inputValue(),"scientist");
 assert.equal(await sort.inputValue(),"salary");
 await id("recruit-token-"+list[1].id).waitFor();
 assert.equal(await id("recruit-token-"+target.id).count(),0);
 await snap("remaining");
 if(width===667){
   await tap("recruit-office");
   await tap("hr-compare");
   await id("recruit-profile-"+list[1].id).waitFor();
   assert.equal(await id("recruit-profile-"+target.id).count(),0);
   await button("Chiudi confronto");
   await tap("recruit-office");
   await id("hr-service").waitFor();
   await press(id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}));
   await id("recruit-gallery").waitFor();
   assert.equal(await sort.inputValue(),"salary");
 }
 const after=await read();
 assert.equal(after.staff.length,before.staff.length+1);
 assert.equal(after.cash,before.cash-m.hireCost(target.skill));
 assert.equal(after.staff.find(s=>s.id===target.id).roomId,null);
}
async function rooms(){
 const member="personnel-token-"+analyst.id,search=page.getByLabel("Cerca nella squadra");
 await search.focus();
 if(width===390){
   // Approximate reduced vertical space. This cannot validate an Android IME.
   await page.setViewportSize({width,height:495});
   await search.fill("Marinelli");
   const rect=await search.boundingBox();
   assert.ok(rect.y>=0&&rect.y+rect.height<=495);
   await snap("short");
   await page.setViewportSize({width,height});
 }
 await search.fill("QC 1");
 await search.press("Enter");
 assert.ok(!await search.evaluate(e=>document.activeElement===e));
 await id(member).locator("img").waitFor();
 await snap("search");
 await tap(member);
 const post=id("staff-post-"+second);
 await post.scrollIntoViewIfNeeded();
 assert.match(await post.innerText(),/QC 2/);
 assert.ok((await post.boundingBox()).height>=44);
 await snap("posts");
 await press(post);
 await page.waitForFunction(roomId=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.some(s=>s.roomId===roomId),second);
 assert.ok(await post.isDisabled());
 assert.match(await id("staff-assigned-room").innerText(),/QC 2/);
 await button("Chiudi profilo");
 assert.equal(await id(member).count(),0);
 await search.fill("QC 2");
 await search.press("Enter");
 await tap(member);
 await tap("staff-inspector-room");
 await page.getByText("Laboratorio QC 2",{exact:true}).first().waitFor();
 await snap("destination");
 await page.reload();
 await id("campus-command-dock").waitFor();
 const after=await read();
 assert.equal(after.staff.find(s=>s.id===analyst.id).roomId,second);
 assert.equal(after.cash,g.cash);
}
async function diary(){
 await tap("personnel-welfare");
 await tap("staff-rest-log");
 const summary=id("pause-summary");
 await summary.waitFor();
 assert.equal(await summary.getAttribute("data-state"),scenario==="missing"?"pending":"empty");
 assert.equal(await id("welfare-deck-detail").locator('[data-testid^="missed-"]').count(),0);
 await snap(scenario);
 await tap("pause-energy");
 await page.getByText(analyst.name,{exact:true}).first().waitFor();
 await snap(scenario+"-energy");
 await page.keyboard.press("Escape");
 await id("welfare-deck-detail").waitFor({state:"detached"});
 assert.ok(await id("staff-rest-log").evaluate(e=>e===document.activeElement));
 assert.equal((await read()).cash,g.cash);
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
 if(scenario==="hr")await interview();
 else if(scenario==="rooms")await rooms();
 else await diary();
 assert.deepEqual(errors,[]);
 console.log(width,scenario,"ok");
}catch(err){
 console.log(errors,(await page.locator("body").innerText()).slice(-660));
 await page.screenshot({path:out+"/"+width+"-failure.png"});
 throw err;
}finally{await browser.close()}
