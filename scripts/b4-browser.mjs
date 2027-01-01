import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {campus} from "./b4-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const g=campus();
g.guideHidden=true;
const order=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
assert.equal(typeof order,"object");
const ready=model.tick(model.tick(order));
assert.ok(ready.productionReport.qcUsed>0);
assert.equal(ready.productionReport.deliveries.length,0);
// Combine one week of sales and a live dossier with the release, then end both.
const next=structuredClone(ready);
// UX8.7 ties sales to customers. The last unit must actually sell this week.
next.playerShare=1;
next.products=[{id:"prod1",code:"B4-1",indication:model.INDICATIONS[0],price:100,patented:true,patentLeft:40,
  stock:1,targetStock:0,productionMode:"inhouse",weeklyDemand:6,lastSold:0,stockoutWeeks:0,modality:"chimica"}];
next.pipeline=[{id:"d1",code:"B4-2",indication:model.INDICATIONS[0],stage:"dossier",progress:0,waiting:false,
  reviewLeft:0,authority:null,patented:true,modality:"chimica",heat:0,rivalId:null}];
const release=model.tick(next);
assert.ok(release.productionReport.deliveries.length&&release.products[0].lastSold&&release.pipeline[0].progress);
const stopped=structuredClone(release);
for(const r of stopped.rooms)if(["pack","stability"].includes(r.type))r.fault=1;
const done=structuredClone(release);
done.pipeline[0].waiting=true;
const idle=model.tick(done);

const parts={
  blister:"blister-press",astuccio:"astuccio-cartons",serial:"serial-scanner",
  climatica:"climate-lift","archivio-stab":"archive-drawer",
};
const ids=Object.keys(parts);
const out=process.argv[2]||"test-results/b4-campus";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.setDefaultTimeout(120000);
  await page.route("https://fonts.**/*",route=>route.abort());
  // Expose only this local Playwright page's renderer. No production hook.
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },ready);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);

  async function check(name,game,working,off=false){
    const result=await page.evaluate(({game,parts})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      cam.setPlayback(false,1);
      if(game)cam.update(game,null,null);
      const entries=Object.entries(parts).map(([id,node])=>{
        const item=cam.starterArt.find(a=>a.id===id);
        const part=item?.asset.root.getObjectByName(node);
        if(!part?.parent||!item.asset.root.parent)throw Error("Missing "+node);
        return {id,state:item.activity,part,start:part.position.clone(),distance:0};
      });
      const advance=()=>cam.updateAnimations(.2,cam.workTime+.2);
      advance();
      if(entries.some(p=>!p.start.equals(p.part.position)))throw Error("Moved while paused");
      cam.setPlayback(true,1);
      for(let i=0;i<16;i++){
        advance();
        for(const p of entries)p.distance=Math.max(p.distance,p.start.distanceTo(p.part.position));
      }
      cam.setPlayback(false,1);
      const staff=["b4-operator","b4-qa"].map(id=>{
        const person=cam.staffAgents.find(a=>a.id===id);
        if(!person?.group.parent||!cam.staffGlb.instances.has(id))throw Error("Missing "+id);
        return person.group.uuid;
      });
      return {staff,states:entries.map(p=>p.state),moving:entries.filter(p=>p.distance>.001).map(p=>p.id)};
    },{game,parts});
    assert.deepEqual(result.states,ids.map(id=>off?"offline":working.includes(id)?"working":"idle"),name);
    assert.deepEqual(result.moving,working.filter(id=>id!=="archivio-stab"),name+" motion");
    console.log("B4",name,result.states);
    return result.staff;
  }
  const people=await check("ready",null,["climatica"]);
  assert.deepEqual(await check("release",release,ids),people);
  assert.deepEqual(await check("fault",stopped,[],true),people);
  assert.deepEqual(await check("restored",release,ids),people);

  for(const width of [1280,390]){
    const mobile=width===390;
    await page.setViewportSize({width,height:mobile?844:800});
    for(const type of ["pack","stability"]){
      const frame=await page.evaluate(({mobile,type})=>{
        const cam=window.probe;
        cam.stopCameraMotion();
        const room=cam.currentGame.rooms.find(r=>r.type===type);
        const center=cam.staffWorld({c:room.c+(room.w-1)/2,r:room.r+(room.h-1)/2});
        cam.camTarget.copy(center);
        cam.camTarget.y=.8;
        cam.setZoomSpan(mobile?(type==="pack"?19:16):8.3);
        cam.updateCameraPosition();
        return cam.renderedFrames;
      },{mobile,type});
      await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      await page.screenshot({path:out+"/"+width+"-"+type+".png",animations:"disabled"});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
  }
  assert.deepEqual(await check("idle",idle,[]),people);
  const target=await page.evaluate(()=>{
    const cam=window.probe;
    const root=cam.starterArt.find(a=>a.id==="climatica").asset.root;
    const point=root.getWorldPosition(cam.camTarget.clone());
    point.y+=.87;
    point.project(cam.camera);
    const r=cam.renderer.domElement.getBoundingClientRect();
    return [r.left+(1+point.x)*.5*r.width,r.top+(1-point.y)*.5*r.height];
  });
  await page.touchscreen.tap(...target);
  await page.waitForFunction(id=>window.probe.selectedRoomId===id,g.rooms.find(r=>r.type==="stability").id,{timeout:15000});
  console.log("B4 mobile tap · stability selected");
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
