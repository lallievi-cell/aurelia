import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {campus,workingCampus} from "./b7-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const ready=campus();
const active=workingCampus();
ready.guideHidden=active.guideHidden=true;
const types=["power","water","workshop"];
const stopped=structuredClone(active);
for(const r of stopped.rooms)if(types.includes(r.type))r.fault=1;
const full=structuredClone(active);
const bank=full.rooms.find(r=>r.type==="power");
bank.reserveCharge=model.reserveLimits(full).maxCharge;
const parts={
  generatore:"genset-rotor","quadro-consumi":"grid-cursor",accumulatore:"reserve-level",
  pw:"pw-wave",wfi:"wfi-wave","banco-riparazioni":"bench-jaw",
  "armadio-ricambi":"spares-drawer","carrello-diagnostico":"cart-scanner",
};
const ids=Object.keys(parts);
const out=process.argv[2]||"test-results/b7-campus";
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
    const result=await page.evaluate(({game,parts,types})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      cam.setPlayback(false,1);
      if(game)cam.update(game,null,null);
      const entries=Object.entries(parts).map(([id,node])=>{
        const item=cam.starterArt.find(a=>a.id===id);
        const part=item?.asset.root.getObjectByName(node);
        if(!part?.parent||!item.asset.root.parent)throw Error("Missing "+node);
        return {id,state:item.activity,part,start:part.position.clone(),angle:part.rotation.y,distance:0};
      });
      const advance=()=>cam.updateAnimations(.2,cam.workTime+.2);
      advance();
      if(entries.some(p=>!p.start.equals(p.part.position)||p.angle!==p.part.rotation.y))throw Error("Moved while paused");
      cam.setPlayback(true,1);
      for(let i=0;i<16;i++){
        advance();
        for(const p of entries)p.distance=Math.max(p.distance,p.start.distanceTo(p.part.position),Math.abs(p.angle-p.part.rotation.y));
      }
      // A real intervention includes the round trip to the broken line.
      // Measure the mechanic at the bench only once the route has finished.
      const mechanic=cam.staffAgents.find(a=>a.id==="b7-workshop");
      for(let i=0;i<150&&mechanic.routePlayback.pending.length;i++)advance();
      if(mechanic.routePlayback.pending.length)throw Error("Service route incomplete");
      for(let i=0;i<12;i++)advance();
      cam.setPlayback(false,1);
      const staff=types.filter(type=>type==="workshop").map(type=>{
        const id="b7-"+type;
        const person=cam.staffAgents.find(a=>a.id===id);
        if(!person?.group.parent||!cam.staffGlb.instances.has(id))throw Error("Missing "+id);
        const room=cam.currentGame.rooms.find(r=>r.type===type);
        const point=person.group.position,bounds=cam.roomStaffBounds(room);
        if(person.roomId!==room.id||point.x<bounds.minX||point.x>bounds.maxX||point.z<bounds.minZ||point.z>bounds.maxZ){
          throw Error("Technician outside "+type);
        }
        return person.group.uuid;
      });
      return {staff,states:entries.map(p=>p.state),moving:entries.filter(p=>p.distance>.001).map(p=>p.id)};
    },{game,parts,types});
    assert.deepEqual(result.states,ids.map(id=>off?"offline":working.includes(id)?"working":"idle"),name);
    assert.deepEqual(result.moving,working.filter(id=>id!=="armadio-ricambi"),name+" motion");
    console.log("B7",name,result.states);
    return result.staff;
  }
  const people=await check("ready",null,ids.slice(0,5));
  assert.deepEqual(await check("working",active,ids),people);
  assert.deepEqual(await check("fault",stopped,[],true),people);
  // Restore before advancing. Rewinding a week intentionally reloads the staff.
  assert.deepEqual(await check("restored",active,ids),people);

  for(const [width,turn] of [[1280,0],[390,0],[390,1],[390,2],[390,3]]){
    if(turn)await page.evaluate(()=>{
      const cam=window.probe;
      cam.rotateView(1);
      cam.advanceCameraMotion(performance.now()+2000);
    });
    const mobile=width===390;
    await page.setViewportSize({width,height:mobile?844:800});
    for(const type of types){
      const frame=await page.evaluate(({mobile,type})=>{
        const cam=window.probe;
        cam.stopCameraMotion();
        const room=cam.currentGame.rooms.find(r=>r.type===type);
        const center=cam.staffWorld({c:room.c+(room.w-1)/2,r:room.r+(room.h-1)/2});
        const person=cam.staffAgents.find(a=>a.id==="b7-"+type);
        cam.camTarget.copy(center);
        cam.camTarget.y=.8;
        const large=type==="workshop";
        cam.setZoomSpan(mobile?(large?19:16):(large?8.7:7.4));
        cam.updateCameraPosition();
        const head=(person?.group.position??center).clone();
        head.y+=1;
        head.project(cam.camera);
        if(Math.abs(head.x)>.95||Math.abs(head.y)>.75)throw Error("Technician outside view in "+type);
        return cam.renderedFrames;
      },{mobile,type});
      await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      await page.screenshot({path:out+"/"+width+"-"+turn+"-"+type+".png",animations:"disabled"});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
  }
  assert.deepEqual(await check("full",full,ids.filter(id=>id!=="accumulatore")),people);
  const target=await page.evaluate(()=>{
    const cam=window.probe;
    const root=cam.starterArt.find(a=>a.id==="banco-riparazioni").asset.root;
    const point=root.getWorldPosition(cam.camTarget.clone());
    point.y+=.87;
    point.project(cam.camera);
    const r=cam.renderer.domElement.getBoundingClientRect();
    return [r.left+(1+point.x)*.5*r.width,r.top+(1-point.y)*.5*r.height];
  });
  await page.touchscreen.tap(...target);
  await page.waitForFunction(id=>window.probe.selectedRoomId===id,active.rooms.find(r=>r.type==="workshop").id,{timeout:45000});
  console.log("B7 mobile tap · workshop selected");
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
