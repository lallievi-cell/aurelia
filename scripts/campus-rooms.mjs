import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";

const out=process.argv[2]||"test-results/campus-rooms";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function check(width,height){
  const mobile=width<1100,errors=[];
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(75000);
  page.on("pageerror",e=>errors.push(e.message));
  const item=id=>page.getByTestId(id);
  const press=locator=>mobile?locator.tap():locator.click();
  const tap=id=>press(item(id));
  const button=name=>press(page.getByRole("button",{name,exact:true}));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const canvas=item("campus-scene").locator("canvas");
  // Keep the transient receipt open with its keyboard control while capturing
  // slow software-rendered frames. The next tap returns focus to the game.
  async function purchase(id,kind){
    if(!mobile||height>=width)return tap(id);
    const notice=page.locator('[data-testid="campus-feedback"][data-kind="'+kind+'"]');
    await Promise.all([tap(id),notice.getByRole("button",{name:"Chiudi notifica"}).focus()]);
    assert.equal(await notice.getAttribute("data-paused"),"true");
  }
  const snap=async name=>{
    await page.waitForTimeout(450);
    if(width>height&&mobile&&["room","assigned"].includes(name)){
      const message=await item("campus-feedback").boundingBox();
      const panel=await item("campus-inspector").boundingBox();
      assert.ok(message&&message.x>=72&&message.x+message.width<=panel.x,"notification overlaps landscape controls");
    }
    console.log(width,name);
    await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
    assert.ok(await page.locator(".aurelia-sheet-body,.build-dock-inner").evaluate(el=>el.scrollWidth<=el.clientWidth+1),"sheet width");
  };
  async function checkout(id){
    await item(id).waitFor();
    await page.waitForTimeout(400);
    const metrics=await item(id).evaluate(el=>{
      const r=el.getBoundingClientRect(),body=el.closest(".aurelia-sheet-body,.build-dock-inner"),b=body.getBoundingClientRect();
      const options=body.querySelector(".order-options,.build-tools");
      return {height:r.height,shown:r.top>=b.top-1&&r.bottom<=b.bottom+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
        options:options.clientHeight,overflow:options.scrollWidth-options.clientWidth};
    });
    assert.ok(metrics.shown&&metrics.height>=44&&metrics.options>=44&&metrics.overflow<=1,JSON.stringify(metrics));
    assert.match(await item(id).innerText(),/€/);
  }
  async function catalog(){
    await tap("campus-next-action");
    await tap("change-project");
    await press(item("campus-inspector").getByRole("button",{name:/^Stanza/}));
  }
  async function equip(gear){
    assert.match(await item("room-primary-action").innerText(),/Scegli attrezzatura/);
    await tap("room-primary-action");
    await item("gear-catalog").waitFor();
    const before=await read();
    if(gear==="reattore")await snap("slot");
    await tap("install-gear-"+gear);
    if(width===390){
      await button("Torna alle attrezzature");
      assert.equal((await read()).cash,before.cash);
      await tap("install-gear-"+gear);
    }
    await checkout("confirm-gear-install");
    await snap(gear==="reattore"?"gear":gear);
    await purchase("confirm-gear-install","equipment");
    await item(gear==="bilancia"?"room-hire-compare":"room-primary-action").waitFor();
    // Tutorial rewards can offset an entire purchase in the same turn.
    const installed=await read(),transactions=installed.pendingCash.slice(before.pendingCash.length);
    assert.deepEqual(transactions.filter(e=>e.kind==="capex").map(e=>e.amount),[gear==="reattore"?-85000:-12000]);
    assert.equal(installed.cash,before.cash+transactions.reduce((sum,e)=>sum+e.amount,0));
    assert.equal(installed.rooms.find(r=>r.type===(gear==="reattore"?"pilot":"qc")).slots[0].item.defId,gear);
  }
  try{
    await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});
    await tap("menu-new-game");
    await button("Inizia da L’officina");
    await canvas.waitFor();
    await catalog();
    const start=await read();
    await item("room-thumbnail-pilot").locator("img").waitFor();
    await snap("catalog");
    await tap("compare-pilot");
    await tap("compare-warehouse");
    assert.equal(await item("compare-rooms").locator("article").count(),2);
    await snap("comparison");
    await tap("choose-pilot");
    await button("Torna al confronto");
    await button("Torna al catalogo");
    await tap("build-room-pilot");
    await checkout("confirm-room-build");
    await snap("pilot");
    assert.equal(await item("toggle-room-example").getAttribute("aria-pressed"),"false");
    await tap("toggle-room-example");
    assert.equal(await item("toggle-room-example").getAttribute("aria-pressed"),"true");
    await tap("toggle-room-example");
    if(width===390){
      await page.waitForFunction(()=>document.querySelector('[data-testid="campus-scene"] canvas').dataset.buildHandles);
      const cdp=await page.context().newCDPSession(page);
      const handles=async()=>canvas.evaluate(el=>{
        const b=el.getBoundingClientRect();
        return Object.fromEntries(JSON.parse(el.dataset.buildHandles).map(({edge,x,y})=>[edge,{x:x+b.x,y:y+b.y}]));
      });
      const preview=()=>canvas.evaluate(el=>JSON.parse(el.dataset.buildPreview));
      async function drag(from,to){
        for(let i=0;i<=6;i++){
          await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6,id:1}]});
        }
        await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        await page.waitForTimeout(300);
      }
      const {E,W}=await handles(),initial=await preview();
      const dx=(E.x-W.x)/initial.w,dy=(E.y-W.y)/initial.w;
      const center={x:(E.x+W.x)/2,y:(E.y+W.y)/2};
      await drag(center,{x:center.x+dx,y:center.y+dy});
      assert.equal((await preview()).c,initial.c+1);
      await button(/Sposta a passi/);
      await button("Ripristina");
      await button(/Modifica misure/);
      await drag(E,{x:E.x+dx,y:E.y+dy});
      assert.equal((await preview()).w,initial.w+1);
      await snap("drag-size");
      await button("Dimensioni iniziali");
      await checkout("confirm-room-build");
      assert.equal((await read()).cash,start.cash);
    }
    await button("Ruota stanza");
    await page.waitForFunction(()=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.buildPreview||"{}");return p.w===2&&p.h===3;});
    await button("Dimensioni iniziali");
    if(width===390||width===320){
      await button(/Sposta a passi/);
      for(let i=0;i<20&&await item("build-placement").getAttribute("data-valid")==="true";i++)await button("Colonna successiva");
      assert.ok(await item("confirm-room-build").isDisabled());
      await snap("blocked");
      await button("Ripristina");
    }
    await checkout("confirm-room-build");
    assert.equal((await read()).cash,start.cash);
    assert.equal((await read()).rooms.length,start.rooms.length);
    await purchase("confirm-room-build","construction");
    await item("room-management").waitFor();
    assert.equal((await read()).rooms.length,start.rooms.length+1);
    await snap("room");
    await equip("reattore");
    await snap("assigned");
    await tap("room-primary-action");
    await press(item("assign-operator").first());
    const built=await read();
    assert.ok(built.staff.some(s=>s.role==="operator"&&s.roomId===built.rooms.find(r=>r.type==="pilot").id));
    if(width===390){
      await catalog();
      await tap("build-room-qc");
      await button("Aumenta larghezza");
      await button("Ruota stanza");
      assert.match(await item("pilot-size-value").innerText(),/2 × 3/);
      await button("Dimensioni iniziali");
      await checkout("confirm-room-build");
      await snap("qc");
      await purchase("confirm-room-build","construction");
      await equip("bilancia");
      await tap("room-hire-compare");
      const staff=item("staff-console");
      await staff.waitFor();
      if(await staff.getAttribute("data-view")==="deck")await tap("personnel-management");
      await press(item("hire-qa").first());
      await page.getByTestId("confirm-campus-action").click();
      await tap("campus-next-action");
      await press(item("assign-qa").first());
      const game=await read();
      assert.ok(game.staff.some(s=>s.role==="qa"&&s.roomId===game.rooms.find(r=>r.type==="qc").id));
    }
    const saved=await read();
    await page.reload({waitUntil:"domcontentloaded"});
    await canvas.waitFor();
    const after=await read();
    assert.deepEqual(after.rooms,saved.rooms);
    assert.equal(after.cash,saved.cash);
    assert.deepEqual(after.staff.map(s=>s.roomId),saved.staff.map(s=>s.roomId));
    assert.deepEqual(errors,[]);
    console.log(width,"ok");
  }catch(error){
    await page.screenshot({path:out+"/"+width+"-failure.png"});
    throw error;
  }finally{await page.close()}
}
try{
  for(const [w,h] of [[390,844],[320,640],[844,390],[667,375],[1366,768]]){
    if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
  }
}finally{await browser.close()}
