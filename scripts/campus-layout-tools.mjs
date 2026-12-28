import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/campus-layout-tools";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});

// A staffed room with three reachable entrances.
function fixture(){
 let g=model.newGame("Nuova Pharma","sintesi",2);
 for(const [type,r,gear] of [["pilot",0,"reattore"],["qc",3,"bilancia"]]){
   g=model.placeRoom(g,type,4,r);
   const id=g.rooms.find(s=>s.type===type).id;
   g=model.installGear(g,id,0,gear);
   if(type==="pilot")g=model.assign(g,g.staff.find(s=>s.role==="operator").id,id);
 }
 return g;
}

async function check(width,height){
 const mobile=width<1100,errors=[];
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(45000);
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 const id=x=>page.getByTestId(x);
 const press=el=>mobile?el.tap():el.click();
 const tap=x=>press(id(x));
 const button=name=>press(page.getByRole("button",{name,exact:true}));
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 let seed=fixture();
 const qa=seed.candidates.find(c=>c.role==="qa"),qc=seed.rooms.find(r=>r.type==="qc");
 seed=model.assign(model.hire(seed,qa.id),qa.id,qc.id);
 seed.guideHidden=true;
 seed.stats.batches=1;
 seed.tech.push("sviluppo-prodotto");
 for(const decor of ["pannello-iridescente","carrello-ordine"])seed=model.buyRoomDecor(seed,qc.id,decor);
 const room=async()=>(await read()).rooms.find(r=>r.id===qc.id);
 const expand=async()=>{
   await id("room-management").waitFor();
   if(width<760&&height>520&&await id("sheet-resize-handle").getAttribute("aria-expanded")==="false")await tap("sheet-resize-handle");
 };
 const canvas=id("campus-scene").locator("canvas");
 const snap=async name=>{
   await page.waitForTimeout(500);
   const bad=await page.evaluate(()=>{
     const selectors=["body",".aurelia-placement-hud",".aurelia-placement-hud-body",".aurelia-door-editor",".aurelia-sheet-body",".aurelia-placement-actions",".aurelia-resize-edge-pill",".aurelia-wall-sides"];
     return [...document.querySelectorAll(selectors.join(","))].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName);
   });
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
   console.log(width,name);
   assert.deepEqual(bad,[]);
 };
 await page.addInitScript(game=>{
   if(!sessionStorage.started){
     localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
     sessionStorage.setItem("pharma-campus-session-slot","slot-1");
     sessionStorage.started="yes";
   }
 },seed);
 try{
   await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
   await canvas.waitFor();
   await press(id("campus-command-dock").getByRole("button",{name:"Staff",exact:true}));
   await tap("personnel-token-"+qa.id);
   await press(id("personnel-dossier").getByTestId("staff-inspector-room"));
   await expand();
   if(process.argv[4]==="plan"){
     await tap("jump-room-decor-toggle");
     await tap("move-decor-0");
     await tap("toggle-placement-plan");
     for(const [w,h] of [[320,680],[667,375]]){
       await page.setViewportSize({width:w,height:h});
       await id("camera-toggle").waitFor({state:"hidden"});
       await press(page.locator('[data-testid^=wall-side-][aria-pressed=false]').first());
       await snap("parete-"+w);
       for(const key of ["toggle-placement-plan","confirm-decor-move","restore-pose"]){
         assert.ok(await id(key).evaluate(el=>{
           const b=el.getBoundingClientRect();
           return b.height>=44&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
         }),key+" at "+w);
       }
     }
     await tap("toggle-placement-plan");
     await id("camera-toggle").waitFor();
     await press(id("decor-layout-editor").getByRole("button",{name:"Annulla"}));
     assert.deepEqual(errors,[]);
     console.log("plan ok");
     return;
   }
   await tap("jump-room-layout-section");
   if(process.argv[4]==="move"){
     await button("Sposta stanza sulla mappa");
     await id("room-move-hud").waitFor();
     const {OrthographicCamera,Vector3}=await import("three");
     const {cameraOffset}=load("src/tycoon/art/cameraMath.ts");
     const {ROOM_TILE_SIZE}=load("src/tycoon/engine/interiorGeometry.ts");
     // Project free tiles from the actual camera, then use a native tap.
     const choose=async()=>{
       await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid=campus-scene] canvas').dataset.renderStats||"{}").camera?.moving===false);
       const {camera:v,campus}=await canvas.evaluate(el=>JSON.parse(el.dataset.renderStats));
       const b=await canvas.boundingBox(),h=v.zoom/2,w=h*b.width/b.height;
       const cam=new OrthographicCamera(-w,w,h,-h,.1,500);
       const off=cameraOffset(v.angle);
       cam.position.set(v.x+off.x,v.y+off.y,v.z+off.z);
       cam.lookAt(v.x,v.y,v.z);
       cam.updateMatrixWorld(true);
       for(const row of seed.tiles.keys())for(const col of seed.tiles[row].keys()){
         if(seed.tiles[row][col].roomId||model.canMoveRoom(seed,qc.id,col,row))continue;
         const p=new Vector3((col+.5-campus.cols/2)*ROOM_TILE_SIZE,0,(row+.5-campus.rows/2)*ROOM_TILE_SIZE).project(cam);
         const at={x:(1+p.x)*b.width/2,y:(1-p.y)*b.height/2};
         if(!await canvas.evaluate((el,p)=>{const box=el.getBoundingClientRect();return document.elementFromPoint(box.x+p.x,box.y+p.y)===el},at))continue;
         if(mobile)await canvas.tap({position:at});else await canvas.click({position:at});
         if(await id("campus-confirm").isVisible())return;
       }
       throw Error("No reachable relocation candidate");
     };
     await choose();
     await snap("sposta");
     await press(id("campus-confirm").getByRole("button",{name:"Annulla"}));
     assert.equal((await room()).c,qc.c);
     assert.equal((await room()).r,qc.r);
     await choose();
     await tap("confirm-campus-action");
     await expand();
     const moved=await room();
     assert.ok(moved.c!==qc.c||moved.r!==qc.r);
     assert.equal((await read()).cash,seed.cash);
     assert.deepEqual(moved.decor,(seed.rooms.find(r=>r.id===qc.id)).decor);
     assert.deepEqual(errors,[]);
     console.log(width,"move ok");
     return;
   }
   const alt=id("room-door-editor").locator('button[data-active=false]').first();
   const [, ,side,offset]=(await alt.getAttribute("data-testid")).split("-");
   await press(alt);
   await snap("porta");
   assert.equal((await room()).doorPreference,undefined);
   await tap("confirm-room-door");
   assert.deepEqual((await room()).doorPreference,{side,offset:Number(offset)});
   await tap("reset-room-door");
   assert.equal((await room()).doorPreference,undefined);
   await button("Sposta stanza sulla mappa");
   await press(id("room-move-hud").getByRole("button",{name:"Annulla"}));
   await expand();
   await button("Ridimensiona perimetro");
   await tap("resize-W-plus");
   assert.ok(await id("confirm-room-resize").isDisabled());
   await snap("ostacolo");
   await button("Ripristina");
   await tap("resize-E-plus");
   await snap("amplia");
   assert.match(await id("room-resize-editor").innerText(),/22\.500 €/);
   assert.equal((await read()).cash,seed.cash);
   const cost=model.roomResizeQuote(seed,qc.id,{c:qc.c,r:qc.r,w:3,h:2}).cost;
   await tap("confirm-room-resize");
   await expand();
   assert.equal((await room()).w,3);
   assert.equal((await read()).cash,seed.cash-cost);
   await button("Ridimensiona perimetro");
   await tap("resize-E-minus");
   await snap("riduci");
   await tap("confirm-room-resize");
   await expand();
   assert.equal((await room()).w,2);
   assert.equal((await read()).cash,seed.cash-cost);
   await tap("jump-room-decor-toggle");
   await tap("move-decor-0");
   await tap("toggle-placement-plan");
   const wall=page.locator('[data-testid^=wall-side-][aria-pressed=false]').first();
   await press(wall);
   if(await id("wall-slot-next").isVisible())await tap("wall-slot-next");
   await snap("parete");
   await tap("confirm-decor-move");
   await expand();
   assert.ok((await room()).decorPoses[0].side);
   await tap("reset-decor-layout");
   await press(id("campus-confirm").getByRole("button",{name:"Annulla"}));
   assert.ok((await room()).decorPoses[0].side);
   await tap("reset-decor-layout");
   await tap("confirm-campus-action");
   assert.ok(!(await room()).decorPoses?.[0]);
   await tap("move-decor-1");
   await tap("toggle-placement-plan");
   const original=await id("decor-pose-value").innerText();
   await tap("rotate-decor");
   assert.notEqual(await id("decor-pose-value").innerText(),original);
   await snap("arredo");
   await tap("restore-pose");
   assert.equal(await id("decor-pose-value").innerText(),original);
   await press(id("decor-layout-editor").getByRole("button",{name:"Annulla"}));
   await expand();
   await tap("sell-decor-1");
   await tap("confirm-campus-action");
   const cash=seed.cash-cost+Math.round(model.decorDef("carrello-ordine").cost/2);
   assert.equal((await read()).cash,cash);
   await tap("jump-room-equipment-section");
   await tap("gear-slot-0");
   await tap("start-equipment-move");
   await tap("toggle-placement-plan");
   const pose=await id("equipment-pose-value").innerText();
   await tap("rotate-equipment");
   assert.notEqual(await id("equipment-pose-value").innerText(),pose);
   await snap("strumento");
   await tap("restore-pose");
   assert.equal(await id("equipment-pose-value").innerText(),pose);
   await tap("confirm-equipment-move");
   await expand();
   assert.equal((await read()).cash,cash);
   const equip=id("installed-gear-0");
   if(await id("gear-slot-0").getAttribute("aria-pressed")!=="true")await tap("gear-slot-0");
   await press(equip.getByRole("button",{name:"Vendi",exact:true}));
   await tap("confirm-campus-action");
   await tap("jump-room-layout-section");
   const before=await read(),removed=model.removeRoom(before,qc.id);
   assert.notEqual(typeof removed,"string");
   await tap("remove-room");
   await snap("smonta");
   assert.match(await id("campus-confirm").innerText(),/arredi/);
   assert.ok((await room()).decor.length);
   await tap("confirm-campus-action");
   assert.equal(await room(),undefined);
   assert.equal((await read()).cash,removed.cash);
   assert.equal((await read()).staff.find(s=>s.id===qa.id).roomId,null);
   assert.deepEqual(errors,[]);
   console.log(width,"ok");
 }catch(error){
   await page.screenshot({path:out+"/"+width+"-failure.png"});
   throw error;
 }finally{await page.close()}
}
try{
 for(const [w,h] of [[390,844],[667,375],[320,680],[1366,768]]){
   if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
 }
}finally{await browser.close()}
