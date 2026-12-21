import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
let {game:g}=sim.setupPilot(m.newGame("Sosta","sintesi",2));
g=m.tick(m.tick(g));g.stats.batches=1;g.guideHidden=true;
g=m.placeRoom(g,"lounge",6,2);
g=m.placeCorridor(g,5,2);
const lounge=g.rooms.find(r=>r.type==="lounge");
g.goals.push("tech");g.tech.push("formazione","benessere");g=m.buyRoomDecor(g,lounge.id,"leggio-riviste");
for(const s of g.staff)s.energy=48;
const dir="test-results/aurelia-reading";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const [width,height] of [[390,844],[1366,768]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
  page.setDefaultTimeout(28000);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  const id=name=>page.getByTestId(name);
  const snap=name=>page.screenshot({path:dir+"/"+width+"-"+name+".png",animations:"disabled"});
  const tick=()=>page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const open=async()=>{
    await id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}).click();
    if(await id("staff-console").getAttribute("data-view")==="deck")await id("personnel-welfare").click();
    await id("welfare-deck-room-"+lounge.id).click();
    await id("welfare-service").waitFor();
  };
  await page.addInitScript(game=>{
   if(!sessionStorage.started){
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.started="yes";
   }
  },g);
  try{
   await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/");
   await open();
   await id("gear-slot-0").click();
   await id("install-gear-angolo-lettura").click();
   await id("gear-preview-angolo-lettura").scrollIntoViewIfNeeded();
   await id("gear-preview-angolo-lettura").locator("img").waitFor();
   assert.match(await id("gear-install-detail").innerText(),/80%/);
   await snap("offer");
   const before=await read();
   await id("confirm-gear-install").click();
   await id("installed-gear-0").waitFor();
   assert.equal(before.cash-(await read()).cash,12000);
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.starterAssets??"[]").some(x=>x.id==="angolo-lettura"));
   await id("cycle-magazine").click();
   await tick();
   await id("welfare-capacity-tip").waitFor();
   assert.match(await id("reading-report").innerText(),/Giardini segreti/);
   await id("welfare-service").scrollIntoViewIfNeeded();
   assert.equal(await id("welfare-misses").innerText(),"1");
   assert.ok(await id("welfare-service").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await snap("capacity");
   await page.getByRole("button",{name:"Fai scorrere le settimane",exact:true}).click();
   await page.waitForFunction(roomId=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.staffAgents??"[]")
     .some(a=>a.restVisit?.roomId===roomId&&a.restVisit.seat===0&&a.seatBlend>.95&&a.seatedActivity),lounge.id);
   await page.getByRole("button",{name:"Metti in pausa",exact:true}).click();
   await snap("seated");
   await page.reload();
   await open();
   assert.equal(await id("welfare-misses").innerText(),"1");
   await id("gear-slot-1").click();
   assert.ok(await id("install-gear-angolo-lettura").isDisabled());
   await id("install-gear-divano").click();
   await id("confirm-gear-install").click();
   await id("installed-gear-1").waitFor();
   await id("cycle-magazine").click();
   await tick();
   await id("welfare-service").scrollIntoViewIfNeeded();
   assert.equal(await id("welfare-misses").innerText(),"0");
   assert.equal(m.loungeSeats(await read()).length,3);
   await snap("mixed");
   assert.deepEqual(errors,[]);
   console.log(width,"reading, capacity, reload, second seat type OK");
  }catch(e){await snap("failure");console.log(errors,(await page.locator("body").innerText()).slice(-800));throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();}
