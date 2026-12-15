import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/";
const dir = "test-results/aurelia-browser";
const saveKey = "aurelia-cdmo-v1";
await mkdir(dir,{recursive:true});
const browser = await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const results=[];
const profiles=[
  {name:"desktop",viewport:{width:1366,height:768},deviceScaleFactor:1},
  {name:"mobile",viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true},
];
const read = page => page.evaluate(key=>JSON.parse(localStorage.getItem(key)||"null"),saveKey);
async function checkScene(page){
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor({state:"visible",timeout:60000});
  await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');return c&&c.width>0&&c.height>0;});
  assert.equal(await page.getByText("Accelerazione 3D non disponibile",{exact:true}).count(),0,"3D must not fall back");
}
async function checkLayout(page,label){
  const layout=await page.evaluate(()=>{
    const rect=document.querySelector('[data-testid="game-stage"]').getBoundingClientRect();
    const root=document.documentElement;
    return {width:innerWidth,height:innerHeight,scrollWidth:root.scrollWidth,scrollHeight:root.scrollHeight,stageHeight:rect.height};
  });
  assert.ok(layout.scrollWidth<=layout.width+2,label+": horizontal page overflow "+JSON.stringify(layout));
  assert.ok(layout.scrollHeight<=layout.height+2,label+": vertical page overflow "+JSON.stringify(layout));
  assert.ok(layout.stageHeight>=100,label+": campus squeezed out");
  return layout;
}
async function run(profile){
  const {name,...options}=profile;
  const context=await browser.newContext(options);
  const page=await context.newPage();
  page.setDefaultTimeout(25000);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("console",msg=>{if(msg.type()==="error"&&/ThreeCampus initialization error/i.test(msg.text()))errors.push(msg.text());});
  const result={profile:name,completed:false,steps:[],errors};
  const snap=label=>page.screenshot({path:dir+"/"+name+"-"+label+".png",animations:"disabled",timeout:30000});
  const next=()=>page.getByTestId("campus-next-action").click();
  async function build(type){
    await next();
    const inspector=page.getByTestId("campus-inspector");
    await inspector.getByRole("button",{name:/^Stanza/}).click();
    await inspector.getByTestId("build-room-"+type).click();
    assert.ok((await read(page)).rooms.some(r=>r.type===type),"room must be created by UI");
    result.steps.push("build-"+type);
  }
  async function equip(type,gear){
    await next();
    const inspector=page.getByTestId("campus-inspector");
    await inspector.getByTestId("gear-slot-0").click();
    await inspector.getByTestId("install-gear-"+gear).click();
    assert.ok((await read(page)).rooms.find(r=>r.type===type).slots.some(s=>s.item?.defId===gear));
    result.steps.push("equip-"+gear);
  }
  async function assign(role,type){
    await next();
    await page.getByTestId("campus-inspector").getByTestId("assign-"+role).first().click();
    const g=await read(page);
    assert.ok(g.staff.some(s=>s.role===role&&s.roomId===g.rooms.find(r=>r.type===type).id));
    result.steps.push("assign-"+role);
  }
  try{
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await page.getByRole("button",{name:"Apri il lotto",exact:true}).click();
    await checkScene(page);
    assert.equal((await read(page)).stats.batches,0);
    result.initialLayout=await checkLayout(page,name+" initial");
    await snap("01-new-campus");
    await build("pilot");
    await equip("pilot","reattore");
    await assign("operator","pilot");
    await build("qc");
    await equip("qc","bilancia");
    await next();
    await page.getByTestId("hire-qa").first().click();
    assert.ok((await read(page)).staff.some(s=>s.role==="qa"));
    result.steps.push("hire-qa");
    await assign("qa","qc");
    await next();
    const offer=page.getByTestId("offer-pilota").first();
    const offerId=await offer.getAttribute("data-offer-id");
    await offer.getByTestId("sign-offer").click();
    assert.ok((await read(page)).jobs.some(j=>j.id===offerId));
    result.steps.push("sign-order");
    await snap("02-order");
    let g=await read(page);
    for(let i=0;i<24&&g.stats.batches===0;i++){
      if(g.pendingDecision){
        await page.getByTestId("campus-event").locator('[data-testid="event-choice"]:enabled').first().click();
      }
      await page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
      g=await read(page);
    }
    assert.ok(g.stats.batches>0,"first lot must be delivered through UI");
    assert.ok(g.lastWeekSummary.transactions.some(x=>x.kind==="batches"&&x.amount>0),"lot pays immediately");
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation,0);
    assert.ok([g.api,g.solvent,g.eccipient,g.vials].every(n=>n>=0));
    await page.getByTestId("campus-feedback").filter({hasText:"Lotto consegnato"}).waitFor({state:"visible",timeout:5000});
    result.steps.push("first-payout","delivery-feedback");
    result.firstPayoutWeek=g.week;
    result.batches=g.stats.batches;
    result.cash=g.cash;
    await page.getByRole("button",{name:"Campus",exact:true}).click();
    await checkScene(page);
    await snap("03-first-payout");
    await page.reload({waitUntil:"domcontentloaded"});
    await checkScene(page);
    const restored=await read(page);
    assert.equal(restored.cash,g.cash);
    assert.equal(restored.stats.batches,g.stats.batches);
    assert.equal(restored.week,g.week);
    assert.equal(restored.jobs.length,g.jobs.length);
    result.steps.push("reload");
    result.finalLayout=await checkLayout(page,name+" reload");
    if(name==="mobile"){
      await page.setViewportSize({width:844,height:390});
      await checkScene(page);
      result.landscapeLayout=await checkLayout(page,"landscape");
      await snap("04-landscape");
    }
    assert.deepEqual(errors,[],"uncaught browser errors");
    result.completed=true;
    console.log("AURELIA_BROWSER",JSON.stringify(result));
    return result;
  }catch(err){
    result.failure=String(err);
    await snap("failure").catch(()=>{});
    console.error("AURELIA_BROWSER_FAILURE",JSON.stringify(result));
    return result;
  }finally{
    await context.close();
  }
}
try{
  for(const profile of profiles)results.push(await run(profile));
  await writeFile(dir+"/report.json",JSON.stringify(results,null,2));
  assert.ok(results.every(r=>r.completed),"browser flow failed; inspect report and screenshots");
}finally{
  await browser.close();
}
