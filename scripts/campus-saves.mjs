import {chromium} from "playwright";
import {mkdir,readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/saves",width=Number(process.argv[3]||390);
const height=({320:640,390:844,667:375,1366:768})[width],mobile=width<1100;
const names=["Aurora","Nova Laboratori Milano","Menta","Riviera"];
const slots={};
for(const [i,name] of names.entries()){
 const game=model.newGame(name,i%2?"biologici":"sintesi",2,i===1?"sfida":"standard");
 game.week=5+i*4;
 slots["slot-"+(i+1)]={raw:JSON.stringify(game),savedAt:Date.UTC(2026,11,10+i,10)};
}
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(40000);
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 const item=name=>page.getByTestId(name);
 const press=el=>mobile?el.tap():el.click();
 const tap=name=>press(item(name));
 const role=name=>page.getByRole("button",{name,exact:true});
 const button=name=>press(role(name));
 const store=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("pharma-campus-slots-v1")));
 const game=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 const snap=async name=>{
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()));});
   const issues=await page.evaluate(()=>[...document.querySelectorAll("dialog[open],.pct-save-board,.pct-slot-tile,.pct-save-detail,.pct-slot-tile span,.pct-save-actions,.pct-save-stats,main")]
    .filter(e=>e.clientWidth&&(e.scrollWidth>e.clientWidth+1||e.matches(".pct-slots-overlay")&&e.scrollHeight>e.clientHeight+1))
    .map(e=>[e.className,e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight]));
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   console.log(width,name);
   assert.deepEqual(issues,[]);
 };
 await page.addInitScript(records=>{
   if(sessionStorage.seeded)return;
   localStorage.setItem("aurelia-cdmo-v1",records["slot-4"].raw);
   localStorage.setItem("pharma-campus-slots-v1",JSON.stringify({version:1,activeSlot:"slot-4",slots:records}));
   sessionStorage.seeded="yes";
 },slots);
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 await tap("menu-load-game");
 await tap("save-slot-slot-2");
 await snap("archivio");
 await button("Elimina");
 await snap("elimina");
 await page.keyboard.press("Escape");
 await item("load-slot-slot-2").waitFor();
 assert.deepEqual((await store()).slots,slots);
 await tap("load-slot-slot-2");
 await item("campus-scene").waitFor();
 assert.equal((await game()).name,names[1]);
 assert.equal((await store()).slots["slot-2"].savedAt,slots["slot-2"].savedAt);
 const menu=async()=>{await button("Guida e risorse");await tap("return-to-menu");await item("menu-continue").waitFor();};
 await menu();
 assert.ok((await item("menu-continue").textContent()).includes(names[1]));
 await snap("continua");
 await tap("menu-continue");
 await item("campus-scene").waitFor();
 await button("Fai scorrere le settimane");
 await role("Metti in pausa").waitFor();
 const before=await game();
 await page.reload({waitUntil:"domcontentloaded"});
 await item("campus-scene").waitFor();
 assert.equal(await role("Fai scorrere le settimane").getAttribute("aria-pressed"),"false");
 assert.equal((await game()).name,before.name);
 assert.equal((await game()).week,before.week);
 await menu();
 await tap("menu-new-game");
 await tap("foundation-customize");
 await tap("foundation-slot-2");
 await button("Apri il campus");
 await item("campus-confirm").waitFor();
 await snap("sostituisci");
 await button("Annulla");
 await tap("foundation-back");
 assert.deepEqual((await store()).slots,slots);
 await tap("menu-load-game");
 const pending=page.waitForEvent("download");
 await button("Esporta");
 const download=await pending;
 const backup=await readFile(await download.path());
 assert.equal(JSON.parse(backup.toString()).name,names[1]);
 await button("Elimina");
 await tap("delete-confirm");
 assert.equal((await store()).activeSlot,"slot-4");
 assert.equal((await game()).name,names[3]);
 assert.ok(!(await store()).slots["slot-2"]);
 const picker=page.waitForEvent("filechooser");
 await button("Importa backup JSON");
 await (await picker).setFiles({name:"backup.json",mimeType:"application/json",buffer:backup});
 await item("import-preview").waitFor();
 assert.equal((await store()).slots["slot-2"],undefined);
 await tap("import-confirm");
 await item("load-slot-slot-2").waitFor();
 assert.equal((await game()).name,names[1]);
 for(const index of [1,3,4])assert.deepEqual((await store()).slots["slot-"+index],slots["slot-"+index]);
 await snap("ripristino");
 if(width===390){
   await tap("load-slot-slot-2");
   await item("campus-scene").waitFor();
   const saved=await store();
   // Only the second key fails. Neither the old archive nor the old mirror may change.
   await page.evaluate(()=>{
     const write=Storage.prototype.setItem;
     window.restoreWrites=()=>{Storage.prototype.setItem=write;};
     Storage.prototype.setItem=function(key,value){
       if(key==="aurelia-cdmo-v1") throw new DOMException("Test","QuotaExceededError");
       return write.call(this,key,value);
     };
   });
   await button("Avanza di una settimana");
   await button("Guida e risorse");
   await tap("return-to-menu");
   await item("campus-confirm").waitFor();
   await snap("spazio");
   assert.deepEqual(await store(),saved);
   assert.equal((await game()).week,before.week);
   await button("Annulla");
   await page.evaluate(()=>window.restoreWrites());
   await tap("return-to-menu");
   await item("menu-continue").waitFor();
   assert.equal((await game()).week,before.week+1);
   assert.equal((await store()).activeSlot,"slot-2");
 }
 assert.deepEqual(errors,[]);
 console.log(width,"ok");
}finally{await browser.close();}
