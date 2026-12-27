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
g.tech.push("tutoraggio","didattica","modulare","turni","specializzazione");
const qa=g.staff.find(s=>s.role==="qa");
qa.skill=5;
g=m.placeRoom(g,"classroom",0,5);
const room=g.rooms.at(-1).id;
for(const [i,key] of ["docente","lavagna-aula"].entries())g=m.installGear(g,room,i,key);
g=m.tick(g);
const pilot=op.roomId;
g=m.installGear(g,room,2,"banco-qualifiche");
g=m.installGear(g,pilot,1,"tabellone-turni");
g=m.buyRoomDecor(g,room,"albo-competenze");
g=m.buyRoomDecor(g,pilot,"orologio-reparto");
assert.equal(typeof g,"object",String(g));
const dir="test-results/aurelia-shifts";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[390,844],[1366,768]]){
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
  },g);
  try{
   await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/");
   await id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}).click();
   await id("personnel-token-"+op.id).click();
   await id("staff-classroom-link").click();
   await id("choose-student-"+op.id).click();
   await id("qualification-offer").scrollIntoViewIfNeeded();
   await snap("specialty");
   await id("qualify-pilot").click();
   await tick();
   await id("course-progress").last().scrollIntoViewIfNeeded();
   await snap("lesson");
   await page.reload();
   await tick();
   await tick();
   const after=(await read()).staff.find(s=>s.id===op.id);
   assert.equal(after.qualification,"pilot");
   assert.equal(after.roomId,pilot);
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffAgents??"[]").some(s=>s.qualification==="pilot"));
   await id("campus-command-dock").getByRole("button",{name:"Contratti",exact:true}).click();
   await id("board-lines").click();
   await page.locator('[data-testid="dispatch-line"][data-room-id="'+pilot+'"]').getByRole("button",{name:"Vai alla stanza"}).click();
   await id("shift-board").locator("summary").click();
   await id("book-shift-"+op.id).click();
   assert.equal((await read()).staff.find(s=>s.id===op.id).booking,pilot);
   await id("shift-board").scrollIntoViewIfNeeded();
   assert.ok(await id("shift-board").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await snap("board");
   await tick();
   assert.equal((await read()).staff.find(s=>s.id===op.id).shift.room,pilot);
   assert.deepEqual(errors,[]);
   console.log(width,"qualification, badge, reload, roster and shift OK");
  }catch(e){await snap("failure");console.log(errors,(await page.locator("body").innerText()).slice(-680));throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();}
