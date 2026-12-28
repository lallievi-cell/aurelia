import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts"),guide=load("src/tycoon/engine/guidance.ts");
let {game:g}=sim.setupPilot(m.newGame("Aurora","sintesi",2));
g.stats.batches=2;
g.tech.push("formazione","benessere","selezione","pause");
g.guideHidden=true;

for(const type of ["cafe","hr"]){
const site=guide.loungeBuildCell(g,type);

g=m.placeRoom(g,type,site.c,site.r);
const room=g.rooms.at(-1);
for(const [i,id] of (type==="hr"?["colloqui","candidature"]:["espresso","banco-rapido"]).entries())g=m.installGear(g,room.id,i,id);
let who=g.candidates.find(s=>s.role===m.roomDef(type).role);
g=m.hire(g,who.id);assert.equal(typeof g,"object",String(g));
g=m.assign(g,who.id,room.id);
}

const cafe=g.rooms.at(-2).id,office=g.rooms.at(-1).id;
g=m.buyRoomDecor(g,office,"bacheca-posizioni");
g=m.buyRoomDecor(g,cafe,"mensola-tazze");
g=m.tick(g);
g.staff.find(s=>s.role==="qa").energy=23;
const dir="test-results/aurelia-services";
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

   const openOffice=async()=>{
     await id("personnel-recruit").click();
     await id("recruit-office").click();
     await id("hr-service").scrollIntoViewIfNeeded();
   };
   await openOffice();
   await id("hr-role-scientist").click();
   assert.equal(await id("hr-role-scientist").getAttribute("aria-pressed"),"true");
   await id("hr-search").click();
   await page.reload();
   await tick();
   const saved=await read(),list=saved.candidates.filter(c=>c.shortlist);
   assert.equal(list.length,2);
   assert.equal(list[0].role,"scientist");
   assert.ok(Object.values(saved.productionReport.staffLoungeVisits).some(v=>v.quick));
   const staff=()=>id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}).click();
   await staff();
   await openOffice();
   assert.ok(await id("hr-service").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await snap("interviews");
   await id("interview-"+list[0].id).click();
   await page.getByTestId("confirm-campus-action").click();
   assert.ok((await read()).staff.some(s=>s.id===list[0].id));
   await page.reload();
   await staff();
   await id("personnel-welfare").click();
   await id("welfare-deck-room-"+cafe).click();
   await id("espresso-service").scrollIntoViewIfNeeded();
   await snap("espresso");
   assert.deepEqual(errors,[]);
   console.log(width,"search, save, comparison, hire, quick break OK");
  }catch(e){await snap("failure");console.log(errors,(await page.locator("body").innerText()).slice(-680));throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();}
