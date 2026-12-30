import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const errors=[],out=process.argv[2]||"test-results/guide",width=Number(process.argv[3]||390);
const mode=process.argv[4]||"fresh",mobile=width<1100;
const reduced=process.argv.includes("--reduced-motion");
const height=({320:680,390:844,667:375,1120:700,1366:768})[width];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 if(reduced)await page.emulateMedia({reducedMotion:"reduce"});
 page.setDefaultTimeout(reduced?65000:25000);
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 const id=x=>page.getByTestId(x);
 const press=el=>mobile?el.tap():el.click();
 const tap=x=>press(id(x));
 // Catch the first render even when software rendering delays the next
 // Playwright command beyond the lifetime of a transient notification.
 const confirmAndFocus=async testId=>{
   await page.evaluate(()=>{
     const observer=new MutationObserver(()=>{
       const el=document.querySelector('[data-testid="notice-news"]');
       if(!el)return;
       observer.disconnect();
       el.focus({preventScroll:true});
     });
     observer.observe(document.body,{childList:true,subtree:true});
   });
   await tap(testId);
   await page.waitForFunction(()=>document.activeElement?.dataset.testid==="notice-news");
 };
 const button=name=>press(page.getByRole("button",{name,exact:true}));
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 const snap=async name=>{
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   console.log(width,name);
   const issues=await page.evaluate(()=>[...document.querySelectorAll(".first-journey,.journey-card,.journey-path button,.aurelia-guide,.aurelia-guide-head,.atelier-deck-resources,.atelier-deck,.news-open")]
    .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
   assert.deepEqual(issues,[]);
 };
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 await tap("menu-new-game");
 await button("Inizia da L’officina");
 await id("atelier-command-deck").waitFor();
 const before=await read();
 const guide=()=>button("Guida e risorse");
 const journey=id("guide-journey");
 const next=()=>tap("campus-next-action");
 const action=()=>tap("guide-action");
 await guide();
 await button("Audio e menù");
 await id("audio-settings").getByRole("button").first().waitFor();
 await button("Chiudi guida");
 await guide();
 await id("first-journey").locator("img").waitFor();
 await snap("guida");
 assert.equal(await journey.locator("span").count(),8);
 await press(journey.getByRole("button").nth(4));
 await id("first-journey").locator("img").waitFor();
 await snap("anteprima");
 await action();
 assert.equal(await journey.locator('[aria-current=step]').textContent(),"1Pilota");
 await tap("guide-news");
 await page.keyboard.press("Escape");
 await id("campus-guide").waitFor();
 assert.deepEqual(await read(),before);
 await action();
 const inspector=id("campus-inspector");
 await inspector.waitFor();
 if(mode==="fresh"||mode==="session"){
    const build=async type=>{
      await tap("change-project");
      await press(inspector.getByRole("button",{name:/^Stanza/}));
      await tap("build-room-"+type);
      // Hold the short-lived notification on slow software-rendered frames.
      if(type==="pilot")await confirmAndFocus("confirm-room-build");
      else await tap("confirm-room-build");
    };
    const equip=async gear=>{
      await next();
      await tap("gear-slot-0");
      await tap("install-gear-"+gear);
      if(mobile&&gear==="reattore")await confirmAndFocus("confirm-gear-install");
      else await tap("confirm-gear-install");
    };
    await build("pilot");
    await tap("notice-news");
    await id("campus-news").locator('article[data-kind="construction"]').first().waitFor();
    await button("Chiudi notizie");
    assert.ok(await inspector.isVisible());
    await guide();
    await id("first-journey").locator("img").waitFor();
    await snap("reattore");
    await button("Chiudi guida");
    await equip("reattore");
    if(mobile){
      const notice=id("campus-feedback");
      await notice.locator('[role=status]').waitFor();
      const box=await notice.locator('[role=status]').boundingBox();
      const finger=await page.context().newCDPSession(page);
      const touch=(type,x)=>finger.send("Input.dispatchTouchEvent",{type,touchPoints:x===null?[]:[{x:box.x+x,y:box.y+box.height/2}]});
      await touch("touchStart",10);
      await touch("touchMove",75);
      await touch("touchEnd",null);
      await notice.waitFor({state:"detached",timeout:1800});
      assert.equal(await id("campus-news").count(),0);
      assert.ok(await inspector.isVisible());
    }
    await next();
    await press(id("assign-operator").first());
    await next();
    await build("qc");
    await equip("bilancia");
    await next();
    const staff=id("staff-console");
    await staff.waitFor();
    if(await staff.getAttribute("data-view")==="deck")await tap("personnel-management");
    await press(id("hire-qa").first());
    await tap("confirm-campus-action");
    await next();
    await press(id("assign-qa").first());
    await next();
    await page.getByTestId("compare-offers").click();
    await press(id("board-offer").filter({hasText:"Primo ordine"}).first());
    await tap("sign-offer");
    await id("contract-arrival").waitFor();
    const signed=await read();
    await page.reload({waitUntil:"domcontentloaded"});
    await id("atelier-command-deck").waitFor();
    assert.equal((await read()).jobs[0].id,signed.jobs[0].id);
    await tap("simulation-speed");
    await tap("simulation-speed");
    if(reduced){
      // Avoid the automation roundtrip between the first tick and opening the guide.
      // At 4x a slow WebGL frame can let the entire order complete before Playwright taps.
      const openDuringLot=page.waitForFunction(week=>{
        if(JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week<=week)return false;
        const button=document.querySelector('button[aria-label="Guida e risorse"]');
        if(!button||!button.offsetWidth||button.disabled||document.querySelector("dialog[open]"))return false;
        button.click();
        return true;
      },signed.week);
      await next();
      await openDuringLot;
      await id("campus-guide").waitFor();
    }else{
      await next();
      await page.waitForFunction(week=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week>week,signed.week);
      await guide();
    }
    const paused=await read();
    await id("guide-lot").waitFor();
    assert.ok(Number(await id("guide-lot").locator("progress").getAttribute("value"))>0);
    await tap("guide-news");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(2800);
    assert.equal((await read()).week,paused.week);
    await snap("lotto");
    await action();
    await id("contract-board-drawer").waitFor();
    await snap("ordine");
    await id("campus-award").waitFor({timeout:60000});
    const paid=await read();
    assert.ok(paid.stats.batches>0);
    await tap("first-delivery-growth");
    await id("first-improvements").waitFor();
    assert.equal((await read()).cash,paid.cash);
    await snap("crescita");
    await button("Chiudi guida");
    await next();
    await tap("first-upgrade-quality");
    assert.equal((await read()).firstImprovement,"quality");
    await page.reload({waitUntil:"domcontentloaded"});
    await id("atelier-command-deck").waitFor();
    assert.equal(await id("campus-award").count(),0);
    await guide();
    assert.equal(await journey.locator('[data-complete=true]').count(),8);
    await snap("completa");
    if(mode==="session"){
      const checkpoint=await read();
      await button("Audio e menù");
      await tap("return-to-menu");
      await page.setViewportSize({width:667,height:375});
      await tap("menu-load-game");
      await tap("load-slot-slot-1");
      await id("campus-scene").waitFor();
      assert.equal((await read()).cash,checkpoint.cash);
      assert.equal((await read()).week,checkpoint.week);
      await button("Staff");
      if(await staff.getAttribute("data-view")==="deck")await tap("personnel-management");
      await tap("inspect-staff-"+checkpoint.staff.find(member=>member.role==="qa").id);
      await id("staff-inspector").waitFor();
      for(let i=0;i<20&&!(await read()).pendingDecision;i++)await button("Avanza di una settimana");
      await id("campus-event").waitFor();
      const pending=await read();
      await snap("evento-orizzontale");
      await page.setViewportSize({width:390,height:844});
      await press(page.locator('[data-testid="event-choice"]:enabled').first());
      await tap("confirm-event");
      await id("campus-event").waitFor({state:"detached"});
      assert.ok(await id("staff-inspector").isVisible());
      const settled=await read();
      assert.equal(settled.log[0].decision.title,pending.pendingDecision.title);
      await page.reload({waitUntil:"domcontentloaded"});
      await id("atelier-command-deck").waitFor();
      await tap("deck-resource-toggle");
      await tap("deck-news");
      await tap("journal-decisions");
      const receipts=id("campus-news").locator("article");
      assert.equal(await receipts.count(),1);
      assert.ok((await receipts.first().innerText()).includes(pending.pendingDecision.title));
      assert.equal((await read()).cash,settled.cash);
      await snap("diario");
    }
 }
 assert.deepEqual(errors,[]);
 console.log(width,mode,"ok");
}finally{await browser.close();}
