// Serve a Pages build, set AURELIA_TEST_URL and optional CHROMIUM_PATH.
// Exercise real UI gestures without modifying the bundle or injecting a game API.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m=load("src/tycoon/model.ts");
const valid=result=>{assert.equal(typeof result,"object",String(result));return result;};
let game=m.newGame("Villa Sole","sintesi",2);
game.guideHidden=true;
game.cash=4e6;
game.stats.batches=3;
game.tech.push("gmp","reattore50","scaleup","turni","acquisti","analitica");
game=valid(m.placeCorridors(game,[{c:3,r:6},{c:3,r:7},{c:3,r:8}]));
for(const [type,c,r] of [["pilot",4,0],["warehouse",0,6],["qc",1,3]])game=valid(m.placeRoom(game,type,c,r));
const pilot=game.rooms.find(r=>r.type==="pilot").id;
const output=process.argv[2]||"test-results/g212/catalog";
await mkdir(output,{recursive:true});
const errors=[],samples=[],previous=new Map(),heap=[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:"reduce"});
page.setDefaultTimeout(90000);
page.on("pageerror",error=>errors.push(String(error)));
const id=key=>page.getByTestId(key);
const panel=id("campus-inspector");
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
const cdp=await page.context().newCDPSession(page);
async function memory(step){
  await cdp.send("HeapProfiler.collectGarbage");
  const {usedSize,backingStorageSize}=await cdp.send("Runtime.getHeapUsage");
  heap.push({step,usedSize,backingStorageSize});
}
async function measure(pass,kind,button,root,selector){
  // Start at the click handler, excluding Playwright actionability checks.
  await button.evaluate(el=>el.addEventListener("click",()=>{
    window.catalogStart={time:performance.now(),...window.catalogCounters};
  },{once:true,capture:true}));
  await button.tap();
  await root.waitFor();
  const result=await root.evaluate(async (host,selector)=>{
    const start=window.catalogStart;
    const cards=[...host.querySelectorAll(selector)];
    if(!cards.length)throw Error("Empty catalogue");
    const imgs=[],frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    let firstMs;
    for(const card of cards){
      card.scrollIntoView({block:"nearest",behavior:"instant"});
      while(!card.querySelector("img")){
        if(card.dataset.previewState==="unavailable"||performance.now()-start.time>90000)
          throw Error("No image for "+card.dataset.testid);
        await frame();
      }
      const img=card.querySelector("img");
      await img.decode();
      firstMs??=Math.round(performance.now()-start.time);
      imgs.push(img.src);
    }
    const allMs=Math.round(performance.now()-start.time);
    const delta=Object.fromEntries(Object.entries(window.catalogCounters).map(([k,v])=>[k,v-start[k]]));
    cards[0].scrollIntoView({block:"nearest",behavior:"instant"});
    return {imgs,firstMs,allMs,...delta};
  },selector);
  const {imgs,...metrics}=result;
  assert.ok(imgs.every(src=>src.startsWith("data:image/png;base64,")));
  assert.equal(new Set(imgs).size,imgs.length);
  assert.equal(metrics.contexts,metrics.releases);
  if(pass===1){
    assert.equal(metrics.encoded,imgs.length);
    previous.set(kind,imgs);
    await page.screenshot({path:output+"/"+kind+".png",animations:"disabled",timeout:90000});
  }else{
    assert.ok(imgs.every((url,i)=>url===previous.get(kind)[i])&&imgs.length===previous.get(kind).length);
    assert.equal(metrics.encoded,0);
    assert.equal(metrics.contexts,0);
  }
  const sample={pass,kind,images:imgs.length,...metrics};
  console.log(sample);
  samples.push(sample);
}
try{
  await page.route("https://**",r=>r.abort());
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    const proto=HTMLCanvasElement.prototype,context=proto.getContext,png=proto.toDataURL;
    const counters=window.catalogCounters={contexts:0,releases:0,encoded:0};
    const seen=new WeakSet();
    proto.getContext=function(...args){
      const ctx=context.apply(this,args);
      if(args[0]==="webgl2"&&args[1]?.powerPreference==="low-power"&&ctx&&!seen.has(this)){
        counters.contexts++;
        seen.add(this);
        const ext=ctx.getExtension("WEBGL_lose_context");
        const lose=ext.loseContext.bind(ext);
        ext.loseContext=()=>{counters.releases++;lose();};
      }
      return ctx;
    };
    proto.toDataURL=function(...args){
      if(seen.has(this))counters.encoded++;
      return png.apply(this,args);
    };
  },game);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  const canvas=id("campus-scene").locator("canvas");
  await canvas.waitFor();
  const initial=await read();
  await memory("map");
  for(let pass=1;pass<=2;pass++){
    if(await id("views-toggle").isVisible())await id("views-toggle").tap();
    await measure(pass,"rooms",id("tools-rooms"),id("campus-directory"),".atelier-room-thumbnail");
    await id("visit-"+pilot).tap();
    await panel.getByTestId("room-management").waitFor();
    const handle=id("sheet-resize-handle");
    if(await handle.isVisible()&&await handle.getAttribute("aria-expanded")!=="true")await handle.tap();
    await panel.getByTestId("jump-room-equipment-section").tap();
    await measure(pass,"gear",id("gear-slot-0"),id("gear-catalog"),".atelier-gear-grid .aurelia-gear-preview");
    await panel.getByRole("button",{name:/^Chiudi( scheda)?$/}).tap();
    await panel.waitFor({state:"hidden"});
    assert.ok(await canvas.evaluate(c=>!c.getContext("webgl2").isContextLost()));
    await memory("return-"+pass);
  }
  const saved=await read();
  assert.equal(saved.cash,initial.cash);
  assert.equal(saved.week,initial.week);
  assert.deepEqual(saved.rooms,initial.rooms);
  assert.deepEqual(errors,[]);
  const contexts=await page.evaluate(()=>window.catalogCounters);
  assert.equal(contexts.contexts,contexts.releases);
  console.log({heap,contexts});
  await writeFile(output+"/report.json",JSON.stringify({samples,heap,contexts,errors},null,2));
}catch(error){
  console.log(errors);
  await page.screenshot({path:output+"/failure.png",animations:"disabled"});
  throw error;
}finally{await browser.close()}
