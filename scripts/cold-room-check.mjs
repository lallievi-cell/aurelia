import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const model=load("src/tycoon/model.ts");
const ok=x=>{assert.equal(typeof x,"object",String(x));return x};
let g=model.newGame("Riviera","sintesi",2);
g.stats.batches=1;g.guideHidden=true;g.cash=1e7;g.tech.push("freddo");
g=ok(model.buyParcel(g,"logistica"));
let room;
for(let r=0;r<g.tiles.length&&!room;r++)for(let c=0;c<g.tiles[r].length;c++){
 const n=model.placeRoom(g,"cold",c,r);
 if(typeof n==="object"){g=n;room=g.rooms.at(-1);break;}
}
assert.ok(room);
g=ok(model.installGear(g,room.id,0,"freezer"));
g=ok(model.installGear(g,room.id,1,"allarme"));
console.log("placed",room.id,room.c,room.r,g.rooms.at(-1).slots.map(x=>x.item?.defId));
// Distinguish the level of a cabinet from the capacity of the whole room.
// Simulate upgrades on copies. Keep the two screenshots at level one.
let upgraded=g;
for(let level=1;level<=3;level++){
 let probe=upgraded;
 for(let gear=1;gear<=3;gear++){
  const capacity=model.capOf(probe,"vials");
  assert.ok(model.gearOn(probe,room.id,0));
  assert.equal(capacity,18*level*gear);
  assert.equal(model.capOf({...probe,mastered:["freddo"]},"vials"),Math.round(capacity*1.15));
  if(gear<3)probe=ok(model.upgradeGear(probe,room.id,0));
 }
 if(level<3)upgraded=ok(model.upgradeRoom(upgraded,room.id));
}
const halted=structuredClone(g);
halted.rooms.at(-1).halt=1;
assert.equal(model.capOf(halted,"vials"),0);
assert.equal(model.gearOn(halted,room.id,1),false);
assert.ok(model.hasGear(halted,"allarme"),"installed and powered are separate checks");
const out=process.argv[2]||"test-results/cold-room";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const width of [1280,390]){
  const mobile=width===390;
  const p=await browser.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(75000);
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  await p.route("https://fonts.**/*",route=>route.abort());
  // Expose the camera in this local Playwright page only. No test hooks in the game.
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await p.addInitScript(game=>{
   localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
   sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },g);
  await p.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>window.probe?.renderedFrames>=2);
  const frame=await p.evaluate(mobile=>{
   const cam=window.probe;
   cam.stopCameraMotion();
   const units=["freezer","allarme"].map(id=>cam.starterArt.find(a=>a.id===id));
   if(units.some(x=>!x))throw Error("Missing appliance");
   const points=units.map(a=>a.asset.root.getWorldPosition(cam.camTarget.clone()));
   cam.camTarget.copy(points[0]).lerp(points[1],.5);
   cam.camTarget.y=.8;
   cam.setZoomSpan(mobile?11:6.5);
   cam.updateCameraPosition();
   cam.frameDirty=true;
   return {frame:cam.renderedFrames,equipment:units.map(a=>[a.id,a.activity,a.level])};
  },mobile);
  await p.waitForFunction(f=>window.probe.renderedFrames>f,frame.frame);
  await p.screenshot({path:out+"/"+width+".png",animations:"disabled"});
  assert.deepEqual(frame.equipment,[["freezer","working",1],["allarme","working",1]]);
  console.log(width,frame.equipment,errors);
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await browser.close()}
