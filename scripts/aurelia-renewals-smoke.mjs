import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const model=load("src/tycoon/model.ts"),simulator=load("src/tycoon/engine/simulator.ts");
function renewalCampus(){
  let {game:g}=simulator.setupPilot(model.newGame("Aurora","sintesi",2));
  g.stats.batches=1;
  g.guideHidden=true;
  g.science=60;
  const seller=g.candidates.find(c=>c.role==="commercial").id;
  g=model.assign(model.hire(g,seller),seller,"hq");
  g=model.buyTech(model.buyTech(model.buyTech(g,"gmp"),"commerciale"),"rinnovi");
  g=model.installGear(g,"hq",1,"sala");
  g=model.installGear(g,"hq",2,"agenda");
  g=model.buyRoomDecor(g,"hq","calendario-clienti");
  assert.equal(typeof g,"object",String(g));
  g=model.tick(model.acceptOffer(g,g.offers.find(o=>o.intro).id));
  const source=g.jobs[0].id,line=g.jobs[0].roomId;
  const spot=g.offers[0].id;
  g=model.pinJob(model.acceptOffer(g,spot),spot,line);
  return {g,seller,source,spot,line};
}
const {g,source,line}=renewalCampus();
const dir="test-results/aurelia-renewals";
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
   const job=id=>page.locator('[data-testid="board-job"][data-job-id="'+id+'"]');
   await board();
   await job(source).click();
   await id("renewal-quote").scrollIntoViewIfNeeded();
   assert.ok(await id("renewal-quote").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await snap("quote");
   await id("sign-renewal").click();
   const next=await read(),renewal=next.jobs.find(j=>j.renewalOf===source);
   assert.equal(renewal.prefer,line);
   await page.reload();
   await board();
   await id("board-lines").click();
   const row=page.locator('[data-testid="dispatch-line"][data-room-id="'+line+'"]');
   assert.match(await row.innerText(),/2 in coda/i);
   assert.ok((await row.innerText()).includes(renewal.client+" (rinnovo)"));
   assert.equal(await id("dispatch-job-select").locator("option").count(),1);
   await page.reload();
   await board();
   await job(renewal.id).click();
   await id("reserved-line").scrollIntoViewIfNeeded();
   await snap("reserved");
   assert.deepEqual(errors,[]);
   console.log(width,"quote, signature, reload and reservation OK");
  }catch(e){await snap("failure");console.log(errors,(await page.locator("body").innerText()).slice(-680));throw e;}
  finally{await page.close();}
 }
}finally{await browser.close();}
