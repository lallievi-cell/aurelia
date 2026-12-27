import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
let {game:g}=sim.setupPilot(m.newGame("Accademia","sintesi",2));
g.tech.push("formazione");
g.stats.batches=2;
g.guideHidden=true;
const op=g.staff.find(s=>s.role==="operator");
g.tech.push("tutoraggio","didattica");
const qa=g.staff.find(s=>s.role==="qa");
qa.skill=5;
g=m.placeRoom(g,"classroom",0,5);
const room=g.rooms.at(-1).id;
for(const [i,key] of ["docente","lavagna-aula"].entries())g=m.installGear(g,room,i,key);
g=m.tick(g);
const dir="test-results/aurelia-joint";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height,mode] of [[390,844,"pair"],[1366,768,"tutor"]]){
  const game=m.installGear(g,room,2,m.lessonDesk(mode));
  const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
  page.setDefaultTimeout(18000);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  const id=name=>page.getByTestId(name);
  const snap=name=>page.screenshot({path:dir+"/"+width+"-"+name+".png",animations:"disabled"});
  const tick=()=>page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  await page.addInitScript(game=>{
   if(!sessionStorage.started){
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    sessionStorage.started="yes";
   }
  },game);
  try{
   await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/");
   await id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}).click();
   const search=page.getByLabel("Cerca nella squadra");
   await search.fill(op.name);
   await id("personnel-token-"+op.id).click();
   await id("staff-classroom-link").click();
   await id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}).click();
   assert.equal(await search.inputValue(),op.name);
   await id("personnel-token-"+op.id).click();
   await id("staff-classroom-link").click();
   await id("choose-student-"+op.id).click();
   const panel=id("room-management");
   await panel.getByTestId("partner-"+qa.id).click();
   const offer=panel.getByTestId("joint-offer");
   await offer.scrollIntoViewIfNeeded();
   assert.ok(await offer.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   assert.match(await offer.innerText(),/reparto scoperto/);
   await snap("offer");
   await panel.getByTestId("enrol-joint").click();
   await id("withdraw-"+op.id).click();
   const dialog=id("campus-confirm");
   assert.ok((await dialog.innerText()).includes(qa.name));
   await dialog.getByRole("button",{name:"Annulla"}).click();
   assert.equal((await read()).staff.filter(s=>s.course).length,2);
   await tick();
   await panel.getByTestId("course-progress").last().scrollIntoViewIfNeeded();
   assert.equal(await panel.getByTestId("course-progress").count(),2);
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffAgents??"[]").filter(s=>s.seatedActivity==="study").length===2);
   await snap("lesson");
   await page.reload();
   await id("campus-command-dock").waitFor();
   if(mode==="pair")await tick();
   await tick();
   const after=await read();
   for(const member of [op,qa]){
     const person=after.staff.find(s=>s.id===member.id);
     assert.equal(person.roomId,member.roomId);
     assert.equal(person.skill,member.skill+(mode==="tutor"&&member===qa?0:1));
   }
   assert.deepEqual(errors,[]);
   console.log(width,mode,"joint offer, seats, reload, return OK");
  }catch(e){await snap("failure");console.log(errors,(await page.locator("body").innerText()).slice(-680));throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();}
