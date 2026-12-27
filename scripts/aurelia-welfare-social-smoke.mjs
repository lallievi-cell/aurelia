import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts"),guide=load("src/tycoon/engine/guidance.ts");
let {game:g}=sim.setupPilot(m.newGame("Alba","sintesi",2));
g.stats.batches=2;
g.science=80;
g.cash=3_000_000;
g.tech.push("formazione","benessere","selezione","tutoraggio","recupero","socialita");
g.guideHidden=true;

const place=(type,gearIds)=>{
  const site=guide.loungeBuildCell(g,type);
  assert.ok(site,"site for "+type);
  const next=m.placeRoom(g,type,site.c,site.r);
  assert.equal(typeof next,"object",String(next));
  g=next;
  const room=g.rooms.at(-1);
  for(const [i,id] of gearIds.entries()){
    const res=m.installGear(g,room.id,i,id);
    assert.equal(typeof res,"object",String(res));
    g=res;
  }
  return room.id;
};

const wellnessId=place("wellness",["postazione-recupero","console-appuntamenti"]);
const arcadeId=place("arcade",["tavolo-gioco","cabinato"]);
g=m.buyRoomDecor(g,wellnessId,"paravento-acustico");
assert.equal(typeof g,"object",String(g));
g=m.buyRoomDecor(g,arcadeId,"segnapunti");
assert.equal(typeof g,"object",String(g));
g.staff.push({id:"op-backup",name:"Elena Riva",role:"operator",roomId:g.rooms.find(r=>r.type==="pilot").id,skill:3,salary:3000,trait:"calmo",leave:0,energy:95,morale:80});
g=m.tick(g);

// Tire out both operator and QA so they coincide on a break for the arcade,
// then prepare one for booking in wellness as well.
const op=g.staff.find(s=>s.role==="operator"&&s.id!=="op-backup");
const qa=g.staff.find(s=>s.role==="qa");
op.energy=25;op.morale=55;
qa.energy=25;qa.morale=55;

const dir="test-results/aurelia-welfare-social";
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
    const staff=()=>id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}).click();
    await page.addInitScript(game=>{
      if(!sessionStorage.started){
        localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
        sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    sessionStorage.started="yes";
      }
    },g);
    try{
      await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/");
      // First tick triggers the paired S8 arcade match between operator and QA.
      await tick();
      let saved=await read();
      assert.ok((saved.socialMatches??0)>=1,"expected at least one S8 social match");
      assert.ok((saved.rooms.find(r=>r.id===arcadeId)?.gameLog?.length??0)>=1,"expected segnapunti gameLog entry");

      // Open Arcade via WelfareDeck and check scoreboard + no horizontal overflow.
      await staff();
      await id("personnel-welfare").click();
      await id("welfare-deck-room-"+arcadeId).click();
      await id("arcade-service").scrollIntoViewIfNeeded();
      assert.ok(await id("arcade-scoreboard").isVisible());
      assert.ok(await id("arcade-service").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await snap("arcade");

      // Open Wellness via WelfareDeck, select 1 week, book QA (if energy < 85 / morale < 80).
      await staff();
      await id("personnel-welfare").click();
      await id("welfare-deck-room-"+wellnessId).click();
      await id("wellness-service").scrollIntoViewIfNeeded();
      assert.ok(await id("wellness-screen-note").isVisible());
      await id("recovery-duration-1").click();
      const target=saved.staff.find(s=>s.role==="qa");
      await id("book-recovery-"+target.id).click();
      await id("cancel-recovery").click();
      assert.match(await id("campus-confirm").innerText(),/Nessun rimborso/);
      await page.keyboard.press("Escape");
      await id("campus-confirm").waitFor({state:"detached"});
      await page.reload();
      saved=await read();
      assert.ok(saved.staff.find(s=>s.id===target.id)?.recovery,"recovery booking persisted after reload");

      // Advance ticks so guest travels/completes/returns.
      await tick();
      await tick();
      await tick();
      saved=await read();
      assert.ok((saved.recoverySessions??0)>=1,"expected completed S6 recovery session");
      assert.ok((saved.rooms.find(r=>r.id===wellnessId)?.recoveryLog?.length??0)>=1,"expected recoveryLog entry");

      await staff();
      await id("personnel-welfare").click();
      await id("welfare-deck-room-"+wellnessId).click();
      await id("wellness-service").scrollIntoViewIfNeeded();
      assert.ok(await id("wellness-service").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await snap("wellness");
      assert.deepEqual(errors,[]);
      console.log(width,"S6 recovery booking/reload/return and S8 paired match/scoreboard OK");
    }catch(e){
      await snap("failure");
      console.log(errors,(await page.locator("body").innerText()).slice(-680));
      throw e;
    }finally{
      await page.close();
    }
  }
}finally{
  await browser.close();
}
