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
async function checkStaffAgents(page){
  const g=await read(page);
  await page.waitForFunction(expected=>{
    const canvas=document.querySelector('[data-testid="campus-scene"] canvas');
    const raw=canvas?.dataset.staffAgents;if(!raw)return false;
    const rows=JSON.parse(raw);
    return rows.length===expected.length&&new Set(rows.map(r=>r.id)).size===rows.length&&expected.every(s=>rows.some(r=>r.id===s.id&&r.roomId===(s.roomId??"corridor")&&r.meshId&&typeof r.identity==="string"&&r.identity.length>0));
  },g.staff.map(({id,roomId})=>({id,roomId})));
  return JSON.parse(await page.getByTestId("campus-scene").locator("canvas").getAttribute("data-staff-agents"));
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
    const initialAgents=await checkStaffAgents(page);
    assert.equal((await read(page)).stats.batches,0);
    result.initialLayout=await checkLayout(page,name+" initial");
    await snap("01-new-campus");
    await page.getByRole("button",{name:"Guida e risorse"}).click();
    await page.getByTestId("guide-visibility").click();
    assert.equal((await read(page)).guideHidden,true);
    assert.equal(await page.getByTestId("campus-next-action").count(),0);
    await page.getByRole("button",{name:"Guida e risorse"}).click();
    await page.getByTestId("guide-visibility").click();
    assert.equal((await read(page)).guideHidden,false);
    result.steps.push("guide-hide-reopen");
    await build("pilot");
    await equip("pilot","reattore");
    await assign("operator","pilot");
    const assignedAgents=await checkStaffAgents(page);
    for(const a of initialAgents){
      const same=assignedAgents.find(r=>r.id===a.id);
      assert.equal(same?.meshId,a.meshId,"staff mesh must survive room construction and assignment");
      assert.equal(same?.identity,a.identity,"appearance must survive assignment and construction");
    }
    result.steps.push("persistent-staff-agents");
    await build("qc");
    await equip("qc","bilancia");
    await next();
    await page.getByTestId("hire-qa").first().click();
    assert.ok((await read(page)).staff.some(s=>s.role==="qa"));
    result.steps.push("hire-qa");
    await assign("qa","qc");
    await page.getByTestId("campus-inspector").getByTestId("unassign-qa").click();
    assert.equal((await read(page)).staff.some(s=>s.role==="qa"&&s.roomId),false);
    await assign("qa","qc");
    await checkStaffAgents(page);
    result.steps.push("qc-recovery");
    await next();
    const offer=page.getByTestId("offer-pilota").filter({hasText:"Primo ordine"}).first();
    await offer.getByTestId("contract-readiness").getByText("Pronto da accettare",{exact:true}).waitFor({state:"visible"});
    const offerId=await offer.getAttribute("data-offer-id");
    await offer.getByTestId("sign-offer").click();
    assert.ok((await read(page)).jobs.some(j=>j.id===offerId));
    result.steps.push("sign-order");
    await page.getByTestId("production-overview").getByText("Ordini in coda",{exact:true}).waitFor({state:"visible"});
    await page.getByTestId("production-overview").getByText("Nessun ordine bloccato.",{exact:true}).waitFor({state:"visible"});
    result.steps.push("production-overview");
    await snap("02-order");
    await page.getByTestId("simulation-speed").click();
    await page.getByTestId("simulation-speed").click();
    await next();
    await checkScene(page);
    await page.getByRole("button",{name:"Metti in pausa",exact:true}).click();
    const pausedWeek=(await read(page)).week;
    await page.waitForTimeout(2800);
    assert.equal((await read(page)).week,pausedWeek,"paused clock cannot advance");
    result.steps.push("pause");
    await page.getByRole("button",{name:"Staff",exact:true}).click();
    await page.getByTestId("staff-qa").getByRole("button",{name:"Panchina",exact:true}).click();
    for(let i=0;i<4;i++)await page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
    const held=await read(page);
    assert.equal(held.stats.batches,0,"no payout without staffed QC");
    assert.equal(held.jobs.find(j=>j.id===offerId).step,"rilascio");
    await page.getByTestId("staff-assignment-preview").waitFor({state:"visible"});
    await page.getByTestId("staff-auto-assign").click();
    assert.ok((await read(page)).staff.some(s=>s.role==="qa"&&s.roomId===held.rooms.find(r=>r.type==="qc").id));
    result.steps.push("assisted-assignment","held-lot-recovered");
    await next();
    await page.getByTestId("campus-feedback").filter({hasText:"Lotto consegnato"}).waitFor({state:"visible",timeout:60000});
    let g=await read(page);
    await page.getByRole("button",{name:"Fai scorrere le settimane",exact:true}).waitFor({state:"visible",timeout:5000});
    assert.ok(g.stats.batches>0,"first lot must be delivered through UI");
    assert.ok(g.lastWeekSummary.transactions.some(x=>x.kind==="batches"&&x.amount>0),"lot pays immediately");
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation,0);
    assert.ok([g.api,g.solvent,g.eccipient,g.vials].every(n=>n>=0));
    result.steps.push("first-payout","delivery-feedback","first-delivery-auto-pause");
    result.firstPayoutWeek=g.week;
    result.batches=g.stats.batches;
    result.cash=g.cash;
    await page.getByRole("button",{name:"Campus",exact:true}).click();
    await checkScene(page);
    await snap("03-first-payout");
    await next();
    await page.getByTestId("first-improvements").waitFor({state:"visible"});
    const improvement=name==="desktop"?"speed":"quality";
    await snap("04-first-choice");
    await page.getByTestId("first-upgrade-"+improvement).click();
    g=await read(page);
    assert.equal(g.firstImprovement,improvement);
    assert.ok(g.rooms.some(r=>r.slots.some(s=>improvement==="speed"?s.item?.defId==="filtro-pilota":s.item?.defId==="bilancia"&&s.item.level===2)));
    result.steps.push("upgrade-"+improvement);
    await page.getByRole("button",{name:"Tecnologie",exact:true}).click();
    await page.getByTestId("unlock-research").click();
    assert.ok((await read(page)).tech.includes("scoperta"));
    await page.getByTestId("research-priority-knowledge").click();
    g=await read(page);
    assert.equal(g.researchPriority,"knowledge");
    await snap("05-research");
    result.steps.push("research-unlock","research-priority");
    await page.getByRole("button",{name:"Campus",exact:true}).click();
    await page.reload({waitUntil:"domcontentloaded"});
    await checkScene(page);
    const restoredAgents=await checkStaffAgents(page);
    for(const a of initialAgents)assert.equal(restoredAgents.find(r=>r.id===a.id)?.identity,a.identity,"appearance must survive reload");
    result.steps.push("stable-staff-identity");
    const restored=await read(page);
    assert.equal(restored.cash,g.cash);
    assert.equal(restored.stats.batches,g.stats.batches);
    assert.equal(restored.week,g.week);
    assert.equal(restored.jobs.length,g.jobs.length);
    assert.equal(restored.firstImprovement,g.firstImprovement);
    assert.equal(restored.researchPriority,"knowledge");
    assert.ok(restored.tech.includes("scoperta"));
    result.steps.push("reload");
    // Exercise the new feature with real UI purchases. Lower saved energy
    // deliberately only to accelerate the recovery scenario, not to create assets.
    const openComfort=async()=>{
      await page.getByRole("navigation",{name:"Gestione campus"}).getByRole("button",{name:"Staff",exact:true}).click();
      await page.getByTestId("staff-comfort-action").click();
      await page.getByTestId("campus-inspector").waitFor({state:"visible"});
    };
    await openComfort();
    const inspector=page.getByTestId("campus-inspector");
    await inspector.getByRole("button",{name:/^Stanza/}).click();
    await inspector.getByTestId("build-room-lounge").click();
    assert.ok((await read(page)).rooms.some(r=>r.type==="lounge"));
    await openComfort();
    await inspector.getByTestId("gear-slot-0").click();
    await inspector.getByTestId("install-gear-divano").click();
    assert.ok((await read(page)).rooms.find(r=>r.type==="lounge").slots.some(s=>s.item?.defId==="divano"));
    await inspector.getByTestId("gear-slot-1").click();
    await inspector.getByTestId("install-gear-caffe").click();
    assert.ok((await read(page)).rooms.find(r=>r.type==="lounge").slots.some(s=>s.item?.defId==="caffe"));
    result.steps.push("lounge-purchase","lounge-equipment");
    await snap("06-lounge");
    await page.evaluate(key=>{
      const g=JSON.parse(localStorage.getItem(key));
      for(const s of g.staff.filter(s=>s.role==="operator"||s.role==="qa")){s.energy=50;s.resting=false;}
      localStorage.setItem(key,JSON.stringify(g));
    },saveKey);
    await page.reload({waitUntil:"domcontentloaded"});
    await checkScene(page);
    await page.getByRole("navigation",{name:"Gestione campus"}).getByRole("button",{name:"Staff",exact:true}).click();
    await page.getByTestId("staff-energy").first().waitFor({state:"visible"});
    await page.getByRole("button",{name:"Avanza di una settimana",exact:true}).click();
    const recovered=await read(page);
    assert.ok(Object.keys(recovered.productionReport.staffLoungeVisits??{}).length>0,"at least one preventive visit on the legal starter site");
    assert.ok(recovered.staff.some(s=>(s.role==="operator"||s.role==="qa")&&s.energy>50));
    result.steps.push("lounge-recovery","energy-feedback");
    await page.getByRole("navigation",{name:"Gestione campus"}).getByRole("button",{name:"Campus",exact:true}).click();
    await checkScene(page);
    await snap("07-comfort");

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
