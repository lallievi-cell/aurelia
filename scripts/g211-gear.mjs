// Real inspector, shop, material changes, purchase, upgrade and placement from the Pages bundle.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const out=process.argv[2]??"test-results/g211-gear";
const before=process.argv.includes("--before");
const model=load("src/tycoon/model.ts");
const valid=g=>{assert.equal(typeof g,"object",String(g));return g;};
let game=model.newGame("Villa Sole","sintesi",2);
game.guideHidden=true;
game.cash=4e6;
game.tech.push("gmp","reattore50","scaleup","turni","acquisti","analitica");
game.stats.batches=3;
game=valid(model.placeCorridors(game,[{c:3,r:6},{c:3,r:7},{c:3,r:8}]));
for(const [type,c,r] of [["pilot",4,0],["warehouse",0,6],["qc",1,3]])game=valid(model.placeRoom(game,type,c,r));
const errors=[],steps=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:"reduce"});
page.setDefaultTimeout(90000);
page.on("pageerror",error=>errors.push(error.message));
const id=name=>page.getByTestId(name);
const panel=id("campus-inspector");
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
const image=async locator=>{
  await locator.scrollIntoViewIfNeeded();
  await locator.locator("img").waitFor();
  return locator.locator("img").evaluate(async img=>{await img.decode();return img.src;});
};
const snap=async label=>{
  const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-gear-thumb,.aurelia-placement-hud-head,.gear-comparison,.gear-level-caption,.gear-placement-picture")]
    .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+1).map(el=>el.className));
  if(!before){
    assert.deepEqual(issues,[],label);
    const clipped=await page.evaluate(()=>[...document.querySelectorAll(".aurelia-gear-preview img,.gear-placement-picture img,.aurelia-gear-thumb img")]
      .filter(el=>{
        const item=el.getBoundingClientRect(),box=el.parentElement.getBoundingClientRect();
        const badge=el.nextElementSibling?.getBoundingClientRect();
        return item.left<box.left-1||item.right>box.right+1||item.top<box.top-1||item.bottom>box.bottom+1||
          (badge?.height&&item.bottom>badge.top+1);
      }).map(el=>el.alt));
    assert.deepEqual(clipped,[],label);
  }
  await page.screenshot({path:out+"/"+label+".png",animations:"disabled",timeout:120000});
  steps.push(label);
  console.log(label);
};
async function open(type,gear){
  const room=game.rooms.find(r=>r.type===type);
  await page.evaluate(id=>window.probe.options.onSelectRoom(id),room.id);
  await panel.getByTestId("room-management").waitFor();
  const handle=id("sheet-resize-handle");
  if(await handle.isVisible()&&await handle.getAttribute("aria-expanded")!=="true")await handle.click();
  await panel.getByTestId("jump-room-equipment-section").click();
  await id("gear-slot-0").click();
  if(!before&&type==="qc"){
    const fallback=await image(id("gear-preview-hplc"));
    assert.match(fallback,/^data:image\//);
  }
  const card=id("install-gear-"+gear);
  const thumb=await image(card.getByTestId("gear-preview-"+gear));
  await card.click();
  await id("gear-install-detail").waitFor();
  const detail=await image(id("gear-preview-"+gear));
  assert.equal(thumb,detail);
  return detail;
}
async function levels(defId,n,material=""){
  const row=id("gear-level-comparison");
  await row.scrollIntoViewIfNeeded();
  await row.locator("img").nth(n-1).waitFor();
  const sources=await row.locator("img").evaluateAll(async images=>Promise.all(images.map(async img=>{await img.decode();return img.src;})));
  assert.equal(new Set(sources).size,n);
  assert.deepEqual(await row.locator("[data-level]").evaluateAll(els=>els.map(e=>[e.dataset.gear,Number(e.dataset.level),e.dataset.material])),
    sources.map((_,i)=>[defId,i+1,material]));
  return sources;
}
async function close(){
  await panel.getByRole("button",{name:/^Chiudi( scheda)?$/}).click();
  await panel.waitFor({state:"hidden"});
}
try{
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    assert.match(body,/window\.probe=this/);
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>0);
  const base=await open("pilot","reattore");
  const previews=before?[]:await levels("reattore",3);
  if(!before)assert.equal(previews[0],base);
  await snap("01-reactor");
  assert.equal((await read()).cash,game.cash);
  await id("confirm-gear-install").click();
  const slot=id("gear-slot-0"),installed=id("installed-gear-0");
  await installed.waitFor();
  if(await slot.getAttribute("aria-pressed")!=="true")await slot.click();
  assert.equal(await image(id("installed-gear-thumb-0")),base);
  const next=await image(id("gear-upgrade-preview"));
  if(!before)assert.equal(next,previews[1]);
  await installed.getByRole("button",{name:/^Potenzia/}).click();
  const paid=await read();
  assert.equal(paid.rooms.find(r=>r.type==="pilot").slots[0].item.level,2);
  if(await slot.getAttribute("aria-pressed")!=="true")await slot.click();
  assert.equal(await image(id("installed-gear-thumb-0")),next);
  const third=await image(id("gear-upgrade-preview"));
  if(!before){
    assert.equal(third,previews[2]);
    assert.match(await id("installed-gear-thumb-0").locator("img").getAttribute("alt"),/50 L/);
    assert.match(await id("gear-upgrade-preview").locator("img").getAttribute("alt"),/200 L/);
  }
  await snap("02-installed");
  await id("start-equipment-move").click();
  await id("toggle-placement-plan").waitFor();
  if(!before){
    assert.equal(await image(id("gear-placement-preview")),next);
    assert.match(await id("equipment-layout-editor").innerText(),/50 L/);
  }
  await snap("03-move");
  await id("toggle-placement-plan").click();
  if(!before)assert.equal(await image(id("gear-placement-preview")),next);
  await snap("04-plan");
  await id("equipment-layout-editor").getByRole("button",{name:"Annulla",exact:true}).click();
  assert.deepEqual((await read()).rooms,paid.rooms);
  await close();
  const rack=await open("warehouse","scaffale");
  await id("gear-material-api").click();
  await id("gear-material-eccipient").click();
  await id("gear-material-solvent").click();
  const material=before?await image(id("gear-preview-scaffale")):(await levels("scaffale",3,"solvent"))[0];
  assert.notEqual(material,rack);
  await snap("05-rack");
  await id("place-gear-manually").click();
  await id("toggle-placement-plan").waitFor();
  if(!before)assert.equal(await image(id("gear-placement-preview")),material);
  await snap("06-placement");
  await id("equipment-layout-editor").getByRole("button",{name:"Annulla",exact:true}).click();
  assert.equal((await read()).cash,paid.cash);
  await close();
  if(!before)await page.route("**/assets/hplc-*.png",r=>r.abort());
  const qc=await open("qc","bilancia");
  if(!before){
    assert.match(qc,/\/assets\/bilancia-[^/]+\.png$/);
    assert.equal((await levels("bilancia",2))[0],qc);
  }
  await snap("07-balance");
  if(!before){
    for(const [width,height,label] of [[320,568,"08-compact"],[1280,800,"09-wide"]]){
      await page.setViewportSize({width,height});
      assert.equal((await levels("bilancia",2))[0],qc);
      await snap(label);
    }
  }
  assert.equal((await read()).cash,paid.cash);
  assert.deepEqual(errors,[]);
}catch(e){
  console.log((await page.locator("body").innerText()).slice(-660));
  await page.screenshot({path:out+"/failure.png",animations:"disabled",timeout:120000});
  throw e;
}finally{
  await browser.close();
  await writeFile(out+"/report.json",JSON.stringify({steps,errors},null,2));
}
