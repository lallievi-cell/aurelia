import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const model=load("src/tycoon/model.ts"),simulator=load("src/tycoon/engine/simulator.ts");
function arrivalCampus(){
  let {game:g}=simulator.setupPilot(model.newGame("Portico","sintesi",2));
  g.guideHidden=true;
  g.stats.batches=2;
  g.science=60;
  const room=g.rooms.find(r=>r.type==="warehouse").id;
  for(const key of ["acquisti","movimentazione","ricevimento"]){
    assert.equal(model.techGate(g,key),null);
    g=model.buyTech(g,key);
  }
  g=model.installGear(g,room,1,"accettazione");
  g=model.installGear(g,room,2,"pianificatore");
  g=model.buyRoomDecor(g,room,"tabella-finestre");
  assert.equal(typeof g,"object",String(g));
  return {g,room};
}
const {g,room}=arrivalCampus();
const dir="test-results/aurelia-arrivals";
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

   const board=()=>id("campus-command-dock").getByRole("button",{name:"Contratti",exact:true}).click();

   const open=async()=>{
     await board();
     await id("board-materials").click();
     await id("material-room-"+room).click();
     await id("arrival-planner").scrollIntoViewIfNeeded();
   };
   await open();
   await id("arrival-key-solvent").click();
   assert.equal(await id("arrival-key-solvent").getAttribute("aria-pressed"),"true");
   await id("arrival-key-api").click();
   await id("arrival-minus").click();
   assert.ok(await id("arrival-minus").isDisabled());
   for(let i=0;i<3;i++)await id("arrival-plus").click();
   assert.match(await id("arrival-units").innerText(),/4 unità/);
   await id("arrival-planner").scrollIntoViewIfNeeded();
   assert.ok(await id("arrival-planner").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await snap("windows");
   await id("arrival-week-1").click();
   await id("pending-receipt").waitFor();
   await page.reload();
   await board();
   await id("board-materials").click();
   await id("material-inbound-"+room).click();
   await id("pending-receipt").waitFor();
   await page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
   assert.equal((await read()).api,g.api+4);
   await id("last-receipt").scrollIntoViewIfNeeded();
   await snap("receipt");
   assert.deepEqual(errors,[]);
   console.log(width,"booking, reload, delivery OK");
  }catch(e){await snap("failure");console.log(errors,(await page.locator("body").innerText()).slice(-680));throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();}
