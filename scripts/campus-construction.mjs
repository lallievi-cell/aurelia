import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/campus-construction";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const game=model.placeRoom(model.newGame("Portico","sintesi",2),"qc",4,4);
game.stats.batches=1;
game.guideHidden=true;
game.freeConnectionTiles=["3,3"];
const qc=game.rooms.find(r=>r.type==="qc").id;
const connected=g=>model.roomOnline(g,g.rooms.find(r=>r.id===qc));
assert.ok(connected(game));

async function run(width,height){
 const mobile=width<1100,errors=[];
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 page.setDefaultTimeout(40000);
 page.on("pageerror",err=>errors.push(err.message));
 const id=name=>page.getByTestId(name);
 const press=el=>mobile?el.tap():el.click();
 const tap=name=>press(id(name));
 const btn=name=>page.getByRole("button",{name,exact:true});
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 const reveal=async(name="views")=>{
   const trigger=id(name+"-toggle");
   if(mobile&&await trigger.getAttribute("aria-expanded")==="false")await press(trigger);
 };
 const snap=async(name,test)=>{
   await page.waitForTimeout(330);
   const bad=await id(test).evaluate(root=>[root,...root.querySelectorAll("button")].filter(el=>el.offsetWidth>0&&(el.scrollWidth>el.clientWidth+1||(el.tagName==="BUTTON"&&(el.offsetWidth<44||el.offsetHeight<44)))).map(el=>[el.dataset.testid||el.innerText,el.offsetWidth,el.offsetHeight,el.scrollWidth,el.clientWidth]));
   await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled"});
   assert.deepEqual(bad,[],name);
   if(name==="plan"||name==="land"){
     const inFrame=await id(name==="plan"?"path-build":"buy-parcel").evaluate(el=>{
       const b=el.getBoundingClientRect(),frame=el.closest(".aurelia-sheet-body").getBoundingClientRect();
       return b.bottom<=frame.bottom+1&&b.top>=frame.top-1;
     });
     assert.ok(inFrame,name+" action outside the sheet");
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   console.log(width,name,"OK");
 };
 const close=()=>press(id("campus-inspector").getByRole("button",{name:"Chiudi",exact:true}));
 await page.addInitScript(g=>{
   if(!sessionStorage.started){
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(g));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    sessionStorage.started="yes";
   }
 },game);
 try{
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/");
  await id("campus-tools").waitFor();
  await reveal();
  await snap("tools","campus-tools");
  for(const name of ["Rete kW","Qualità","Personale","Normale"]){
    await reveal();
    await press(id("campus-tools").getByRole("button",{name,exact:true}));
    if(name==="Personale")await snap("staff","campus-tools");
    if(name!=="Normale")assert.ok((await id("campus-overlay-legend").innerText()).includes(name));
  }
  await reveal("camera");
  await press(btn("Ruota 3D a destra"));
  await press(btn("Zoom avanti 3D"));
  await snap("camera","campus-camera-controls");
  await press(btn("Ricentra vista 3D"));
  await reveal();
  await press(btn("Demolisci"));
  await snap("demolish","campus-tools");
  if(width===390){
    // Project the QC floor with the actual camera. The home framing changes with the campus.
    await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera.moving===false);
    const canvas=id("campus-scene").locator("canvas");
    const {camera,campus}=await canvas.evaluate(el=>JSON.parse(el.dataset.renderStats));
    const {ROOM_TILE_SIZE}=load("src/tycoon/engine/interiorGeometry.ts");
    const {CAMERA_ELEVATION}=load("src/tycoon/art/cameraMath.ts");
    const room=game.rooms.find(r=>r.id===qc),box=await canvas.boundingBox();
    const x=(room.c+room.w/2-campus.cols/2)*ROOM_TILE_SIZE-camera.x;
    const z=(room.r+room.h/2-campus.rows/2)*ROOM_TILE_SIZE-camera.z;
    const scale=box.height/camera.zoom,s=Math.sin(camera.angle),c=Math.cos(camera.angle);
    const dx=x*c-z*s,dy=(x*s+z*c)*Math.sin(CAMERA_ELEVATION)+camera.y*Math.cos(CAMERA_ELEVATION);
    await page.touchscreen.tap(box.x+box.width/2+dx*scale,box.y+box.height/2+dy*scale);
    await id("campus-confirm").waitFor({timeout:8000});
    assert.match(await id("campus-confirm").innerText(),/Laboratorio QC/);
    await press(btn("Annulla"));
    assert.ok(connected(await read()));
  }
  await press(btn("Fine"));
  await reveal();
  await tap("tools-land");
  await id("parcel-dossier").waitFor();
  await tap("parcel-select-scienza");
  assert.ok(await id("buy-parcel").isDisabled());
  await snap("locked","parcel-dossier");
  await tap("parcel-select-logistica");
  await snap("land","parcel-dossier");
  const balance=await id("land-balance").innerText();
  const before=await read();
  await tap("buy-parcel");
  await snap("purchase","campus-confirm");
  assert.equal((await read()).cash,before.cash);
  await page.keyboard.press("Escape");
  await id("campus-confirm").waitFor({state:"detached"});
  assert.equal((await read()).cash,before.cash);
  assert.equal(await id("parcel-dossier").getAttribute("data-parcel"),"logistica");
  await tap("buy-parcel");
  await tap("confirm-campus-action");
  const bought=await read();
  assert.equal(balance,bought.cash.toLocaleString("it-IT")+" €");
  assert.ok(bought.owned.includes("logistica"));
  assert.equal(bought.pendingCash.filter(e=>e.kind==="capex").at(-1).amount,-120000);
  await reveal();
  await tap("tools-roads");
  await tap("path-cell-3,2");
  await tap("path-cell-3,3");
  await tap("path-remove");
  assert.match(await id("campus-confirm").innerText(),/Nessun rimborso/);
  assert.match(await id("campus-confirm").innerText(),/Laboratorio QC/);
  await snap("free","campus-confirm");
  await press(btn("Annulla"));
  assert.ok(connected(await read()));
  await tap("path-cell-3,2");
  await tap("path-remove");
  await snap("refund","campus-confirm");
  await tap("confirm-campus-action");
  const after=await read();
  assert.equal(after.cash,bought.cash+4000);
  assert.ok(!connected(after));
  await reveal();
  await tap("tools-roads");
  await tap("path-cell-3,2");
  assert.match(await id("path-impact").innerText(),/Laboratorio QC/);
  await close();
  assert.equal((await read()).cash,after.cash);
  assert.ok(!connected(await read()));
  await reveal();
  await tap("tools-roads");
  await tap("path-cell-3,2");
  await snap("reconnect","corridor-planner");
  await tap("path-build");
  const reconnected=await read();
  assert.ok(connected(reconnected));
  assert.equal(reconnected.cash,after.cash-8000);
  await reveal();
  await tap("tools-roads");
  await tap("path-cell-3,0");
  await tap("path-cell-2,0");
  await tap("path-cell-1,0");
  await tap("path-undo");
  await snap("plan","corridor-planner");
  assert.equal((await read()).cash,reconnected.cash);
  await tap("path-build");
  const built=await read();
  assert.equal(built.cash,reconnected.cash-16000);
  assert.ok(built.tiles[0][3].corridor&&built.tiles[0][2].corridor&&!built.tiles[0][1].corridor);
  await page.reload();
  await id("campus-tools").waitFor();
  assert.equal((await read()).cash,built.cash);
  assert.ok((await read()).owned.includes("logistica"));
  await reveal();
  await tap("tools-roads");
  await press(btn("Fai scorrere le settimane"));
  await tap("path-remove");
  await id("campus-confirm").waitFor();
  const frozen=await read();
  assert.equal(await page.locator('[aria-label="Fai scorrere le settimane"]').count(),1);
  await press(btn("Annulla"));
  await press(btn("Metti in pausa"));
  assert.equal((await read()).week,frozen.week);
  assert.equal((await read()).cash,frozen.cash);
  assert.deepEqual(errors,[]);
  console.log(width,"complete");
 }catch(err){
  await page.screenshot({path:out+"/"+width+"-failure.png"});
  throw err;
 }finally{await page.close();}
}
try{
 for(const [w,h] of [[390,844],[320,680],[667,375],[1366,768]])if(!process.argv[3]||Number(process.argv[3])===w)await run(w,h);
}finally{await browser.close();}
