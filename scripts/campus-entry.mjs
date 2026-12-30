import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/entry";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(75000);
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 const item=id=>page.getByTestId(id);
 const tap=id=>item(id).tap();
 const shot=async label=>{
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()));});
  await page.screenshot({path:out+"/"+label+".png",animations:"disabled"});
  const metrics=await page.locator("main").first().evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
  console.log(label,metrics);
  if(metrics.some(n=>n>1))errors.push(label+" "+metrics);
 };
 await item("main-menu").waitFor();
 for(const [width,height] of [[320,640],[390,844],[667,375],[1366,768]]){
  await page.setViewportSize({width,height});
  await shot(width+"-menu");
  if(width===390){
   await tap("menu-audio");await shot("audio");
   await page.keyboard.press("Escape");await tap("menu-load-game");
   await shot("saves");await page.keyboard.press("Escape");
  }
  await tap("menu-new-game");
  await tap("foundation-customize");
  await tap("foundation-focus-biologici");
  await tap("foundation-difficulty-sfida");
  await item("foundation-company-input").fill("Nova Laboratori Milano");
  await page.keyboard.press("Enter");
  await shot(width+"-setup");
  assert.equal(await item("foundation-focus-biologici").getAttribute("aria-pressed"),"true");
  await tap("foundation-back");
 }
 await page.setViewportSize({width:390,height:844});
 await tap("menu-new-game");
 await tap("foundation-customize");
 await item("foundation-company-input").fill("Nova Laboratori Milano");
 await tap("foundation-focus-biologici");
 await tap("foundation-difficulty-sfida");
 await page.getByRole("button",{name:"Apri il campus",exact:true}).tap();
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 await item("campus-scene").waitFor();
 const state=await read();
 assert.equal(state.name,"Nova Laboratori Milano");
 assert.equal(state.difficulty,"sfida");
 assert.ok(state.tech.includes("gmp"));
 await page.getByRole("button",{name:"Guida e risorse",exact:true}).tap();
 await tap("return-to-menu");
 await item("menu-continue").waitFor();
 await shot("resume");
 await tap("menu-load-game");
 assert.ok(await item("load-slot-slot-1").isVisible());
 await shot("saved");
 await page.getByRole("button",{name:"Chiudi salvataggi",exact:true}).tap();
 await tap("menu-continue");
 await item("campus-scene").waitFor();
 assert.equal((await read()).name,state.name);
 assert.equal((await read()).cash,state.cash);
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
