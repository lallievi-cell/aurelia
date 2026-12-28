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
g=m.tick(g);
const dir="test-results/aurelia-classroom";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[390,844],[1366,768]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
  page.setDefaultTimeout(22000);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  const id=name=>page.getByTestId(name);
  const snap=name=>page.screenshot({path:dir+"/"+width+"-"+name+".png",animations:"disabled"});
  const tick=()=>page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
  const person=()=>page.evaluate(op=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.find(s=>s.id===op),op.id);
  const dossier=async()=>{
    await id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}).click();
    await id("personnel-token-"+op.id).click();
  };
  await page.addInitScript(game=>{
   if(!sessionStorage.started){
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.started="yes";
   }
  },g);
  try{
   await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/");
   await dossier();
   await id("staff-classroom-link").click();
   await id("campus-inspector").getByRole("button",{name:/^Stanza/}).click();
   const build=id("build-room-classroom");
   if(width===390){
     const images=new Set();
     for(const card of await id("room-catalog").locator(".atelier-build-card").all()){
       await card.scrollIntoViewIfNeeded();
       const thumb=card.locator(".atelier-room-thumbnail img");
       await thumb.waitFor({state:"attached"});
       const src=await thumb.getAttribute("src");
       assert.ok(src.startsWith("data:image/png;base64,")&&!images.has(src));images.add(src);
       await thumb.screenshot({path:dir+"/"+await card.getAttribute("data-testid")+".png"});
     }
     console.log("Distinct room previews",images.size);
     assert.equal(images.size,m.ROOMS.length-1);
   }
   await build.scrollIntoViewIfNeeded();
   await build.click();
   const toggle=id("toggle-room-example");
   const thumb=id("room-thumbnail-classroom").locator("img");
   const ghost=()=>id("campus-scene").locator("canvas").evaluate(el=>JSON.parse(el.dataset.buildPreview));
   await thumb.waitFor({state:"attached"});
   const furnished=await thumb.getAttribute("src");
   assert.match(await id("room-example-legend").innerText(),/dotazioni escluse/i);
   assert.equal((await ghost()).example,true);
   await toggle.scrollIntoViewIfNeeded();
   const stopped=()=>page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats??"{}").camera?.moving===false);
   await stopped();
   await snap("example");
   await toggle.click();
   await page.waitForFunction(src=>{const img=document.querySelector('[data-testid="room-thumbnail-classroom"] img');return img&&img.src!==src;},furnished);
   assert.equal((await ghost()).example,false);
   await toggle.click();
   await page.waitForFunction(src=>document.querySelector('[data-testid="room-thumbnail-classroom"] img')?.src===src,furnished);
   assert.equal((await ghost()).example,true);
   const before=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash);
   await id("confirm-room-build").click();
   const after=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
   assert.equal(before-after.cash,m.roomDef("classroom").shell);
   assert.ok(after.rooms.find(r=>r.type==="classroom").slots.every(slot=>!slot.item));
   const room=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).rooms.find(r=>r.type==="classroom").id);
   await dossier();
   await id("staff-classroom-link").click();
   for(const [index,key] of ["docente","lavagna-aula"].entries()){
     await id("gear-slot-"+index).click();
     await id("install-gear-"+key).click();
     await id("confirm-gear-install").click();
     await id("installed-gear-"+index).waitFor();
   }
   await dossier();
   await id("profile-career").click();
   const offer=id("personnel-dossier").getByTestId("course-offer");
   await offer.scrollIntoViewIfNeeded();
   assert.match(await offer.innerText(),/senza personale/);
   assert.ok(await offer.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await snap("offer");
   await offer.getByTestId("enrol-"+op.id).click();
   await id("personnel-dossier").getByRole("button",{name:"Inquadra nel campus",exact:true}).click();
   const journey=id("staff-journey"),route=id("show-staff-route");
   assert.match(await journey.innerText(),/turno scoperto/);
   await route.click();
   await page.waitForFunction(()=>!!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffRoute);
   const path=await id("campus-scene").locator("canvas").evaluate(el=>JSON.parse(el.dataset.staffRoute));
   const movement=await page.evaluate(key=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staffMotion[key],op.id);
   assert.deepEqual(path,["course",op.id,[movement.cell,...movement.remaining]]);
   await stopped();
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffStatusBadges??"[]").length===0);
   await snap("route");
   await route.click();
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffRoute);
   await id("staff-inspector-roster").click();
   await id("personnel-token-"+op.id).click();
   await id("staff-inspector-room").click();
   await id("room-management").waitFor();
   await tick();
   const progress=id("room-management").getByTestId("course-progress");
   await progress.getByText("1/2 moduli",{exact:true}).waitFor();
   await progress.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.starterAssets??"[]").some(x=>x.id==="docente"&&x.activity==="working"));
   await page.waitForFunction(()=>{const camera=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats??"{}").camera;return camera&&!camera.moving});
   assert.equal(await id("campus-scene").locator("canvas").evaluate(el=>JSON.parse(el.dataset.renderStats).camera.focusedRoomId),room);
   await snap("lesson");
   assert.equal((await person()).roomId,room);
   await page.reload();
   await dossier();
   await id("staff-inspector-room").click();
   await progress.getByText("1/2 moduli",{exact:true}).waitFor();
   await tick();
   await progress.getByText("2/2 moduli",{exact:true}).waitFor();
   assert.equal((await person()).skill,op.skill+1);
   await tick();
   await id("classroom").waitFor();
   assert.equal((await person()).roomId,op.roomId);
   assert.equal((await person()).course,undefined);
   await id("gear-slot-2").click();
   await id("install-gear-simulatore").click();
   await id("confirm-gear-install").click();
   await id("installed-gear-2").waitFor();
   const next=g.staff.find(s=>s.role==="scientist");
   await id("choose-student-"+next.id).click();
   await id("enrol-"+next.id).click();
   await tick();
   await progress.getByText("2/2 moduli",{exact:true}).waitFor();
   await progress.scrollIntoViewIfNeeded();
   await snap("simulator");
   assert.deepEqual(errors,[]);
   console.log(width,"course, handover, classroom, reload, return and simulator OK");
  }catch(e){await snap("failure");console.log(errors,(await page.locator("body").innerText()).slice(-800));throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();}
