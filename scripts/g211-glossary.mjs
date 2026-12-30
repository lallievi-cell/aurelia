// Verify the player-facing counts on both founding paths using the served game.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const {newGame}=load("src/tycoon/model.ts");
const {DECOR_CATALOG:catalog}=load("src/tycoon/engine/roomComfort.ts");
const out=process.argv[2]??"test-results/g211/glossary";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const focus of ["sintesi","biologici"]){
    const game=newGame("Riviera",focus,2);
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    page.setDefaultTimeout(150000);
    page.on("pageerror",err=>errors.push(String(err)));
    await page.route("https://**",r=>r.abort());
    await page.addInitScript(game=>{
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },game);
    await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
    const id=name=>page.getByTestId(name);
    await id("campus-scene").waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).focus),focus);
    await page.getByRole("button",{name:"Guida e risorse",exact:true}).tap();
    await id("open-campus-glossary").tap();
    await id("glossary-filter-campus").tap();
    await id("glossary-term-arredi-supporti").tap();
    const details=id("glossary-detail").locator("details");
    await details.locator("summary").tap();
    await details.evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
    const text=await details.innerText();
    assert.ok(text.includes(catalog.length+" oggetti"),text);
    assert.ok(text.includes(catalog.filter(o=>o.weight>0).length+" arredi"),text);
    assert.ok(text.includes(catalog.filter(o=>!o.weight&&o.category==="ordine").length+" supporti"),text);
    assert.ok(text.includes(catalog.filter(o=>!o.weight&&o.category!=="ordine").length+" decori"),text);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.screenshot({path:out+"/"+focus+".png",animations:"disabled"});
    assert.deepEqual(errors,[]);
    console.log(focus,text);
    await page.close();
  }
}finally{await browser.close();}
