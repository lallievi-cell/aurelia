import {supplyEvidence} from "./ux88-fixture.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts");
const {DECISION_EVENTS}=load("src/tycoon/events.ts");
const seed=m.newGame("Aurora","sintesi",2);
seed.week=38;seed.guideHidden=true;seed.stats.batches=9;
const lab=DECISION_EVENTS.find(e=>e.id==="cleanroom_contamination");
const pendingDecision={id:lab.id,title:lab.title,description:lab.description,category:lab.category,
 choices:lab.choices.map(({id,cost,label,blurb})=>({id,cost,label,blurb}))};
supplyEvidence(seed,lab.id);
const out=process.argv[2]||"test-results/alerts",width=Number(process.argv[3]||320);
const scenarios=process.argv[4]?.split(",")??["legacy","paid","rescue","closure"];
const height=({320:680,390:844,667:375,1366:768})[width],mobile=width<1100;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function check(mode){
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(45000);
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 const id=x=>page.getByTestId(x);
 const press=el=>mobile?el.tap():el.click();
 const tap=x=>press(id(x));
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 const funds=mode==="legacy"?12900:mode==="paid"?50000:-45200;
 const closed=mode==="closure"||mode==="replace";
 const sandbox=mode==="sandbox";
 const g={...seed,difficulty:sandbox?"sandbox":"standard",refinanced:sandbox,cash:funds,finance:{...seed.finance,equityOwned:80,loan:20000},
  distress:{bankrupt:closed,negativeWeeks:closed?6:funds<0?5:0},pendingDecision:mode==="rescue"||sandbox?null:pendingDecision,eventHistory:[lab.id]};
 const snap=async name=>{
   const issues=await page.evaluate(()=>[...document.querySelectorAll("dialog[open],.alert-content,.liquidity-warning,.event-option,.alert-recap,.alert-actions")]
    .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className));
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   console.log(width,name);
   assert.deepEqual(issues,[]);
 };
 await page.addInitScript(game=>{
   if(!sessionStorage.started){
     localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
     sessionStorage.setItem("pharma-campus-session-slot","slot-1");
     sessionStorage.started="yes";
   }
 },g);
 try{
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  if(closed){
    await id("campus-closure").waitFor();
    assert.equal(await id("campus-event").count(),0);
    await page.keyboard.press("Escape");
    assert.ok(await id("campus-closure").evaluate(d=>d.open&&d.contains(document.activeElement)));
    await snap("closure");
    await tap("closure-new");
    await tap("foundation-customize");
    await id("foundation-campaign").waitFor();
    await press(page.locator(".aurelia-foundation-slot-pills button").first());
    await press(page.getByRole("button",{name:"Apri il campus",exact:true}));
    await id("campus-confirm").waitFor();
    await snap("replace");
    await press(page.getByRole("button",{name:"Annulla",exact:true}));
    assert.equal((await read()).name,g.name);
    if(mode==="replace"){
      // Disposable browser context only. Check both accepting the replacement and reloading.
      await id("foundation-company-input").fill("Nuovo campus");
      await press(page.getByRole("button",{name:"Apri il campus",exact:true}));
      await tap("confirm-campus-action");
      await id("aurelia-game").waitFor();
      assert.equal((await read()).name,"Nuovo campus");
      await page.reload({waitUntil:"domcontentloaded"});
      await id("aurelia-game").waitFor();
      assert.equal((await read()).name,"Nuovo campus");
      assert.deepEqual(errors,[]);
      console.log(mode,"ok");
      return;
    }
    await tap("foundation-back");
    await id("main-menu").waitFor();
    assert.equal((await read()).cash,funds);
    assert.ok(await page.evaluate(()=>!!JSON.parse(localStorage.getItem("pharma-campus-slots-v1")).slots["slot-1"]));
  }else if(sandbox){
    await id("liquidity-warning").waitFor();
    assert.match(await id("liquidity-warning").innerText(),/Nessuna insolvenza/);
    assert.equal(await page.locator(".aurelia-objective").count(),0);
    await snap("sandbox");
    await tap("campus-next-action");
    await id("finance-console").waitFor();
  }else if(mode==="rescue"){
    await id("liquidity-warning").waitFor();
    await id("campus-scene").locator("canvas").waitFor();
    await snap("warning");
    const trigger=id("liquidity-warning").getByTestId("review-rescue");
    await press(trigger);
    await snap("rescue");
    await page.keyboard.press("Escape");
    await id("campus-confirm").waitFor({state:"detached"});
    assert.equal((await read()).cash,funds);
    await press(trigger);
    await tap("confirm-campus-action");
    await id("liquidity-warning").waitFor({state:"detached"});
    const after=await read();
    assert.equal(after.cash,280000);assert.equal(after.finance.equityOwned,60);
    assert.equal(after.finance.loan,20000);assert.equal(after.reputation,Math.max(0,g.reputation-10));
    assert.equal(after.refinanced,true);
  }else{
    await id("campus-event").waitFor();
    await page.keyboard.press("Escape");
    assert.ok(await id("campus-event").evaluate(d=>d.open&&d.contains(document.activeElement)));
    await snap(mode);
    if(mode==="legacy"){
      assert.equal(await id("event-choice").count(),2);
      assert.ok(await id("event-choice").first().isDisabled()&&await id("event-choice").last().isDisabled());
      await tap("defer-event");
      assert.ok(!(await read()).eventHistory.includes(lab.id));
    }else{
      await press(id("event-choice").first());
      await snap("confirmation");
      await page.keyboard.press("Escape");
      await id("event-choice").first().waitFor();
      assert.equal((await read()).cash,funds);
      await press(id("event-choice").first());
      await tap("confirm-event");
      assert.equal((await read()).quality,Math.min(100,g.quality+6));
    }
    await id("campus-event").waitFor({state:"detached"});
    const after=await read();
    assert.equal(after.pendingDecision,null);
    assert.equal(after.week,g.week);
    assert.equal(after.cash,mode==="legacy"?funds:0);
  }
  assert.deepEqual(errors,[]);
  console.log(mode,"ok");
 }catch(err){
   console.log(errors);
   await page.screenshot({path:out+"/"+width+"-"+mode+"-failure.png"});
   throw err;
 }finally{await page.close();}
}
try{for(const scenario of scenarios)await check(scenario);}finally{await browser.close();}
