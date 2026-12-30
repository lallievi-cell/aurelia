import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {campus,workingCampus,office,offices,ok} from "./b8-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const placement=load("src/tycoon/engine/equipmentPlacement.ts");
const {campusNavigation}=load("src/tycoon/engine/navigation.ts");
// Check a full-length, uninterrupted conversation at every desk angle.
// The two-person changeover has its own travel and handover checks in B18.
const ready=campus(),pair=workingCampus(ready);
const active=ok(model.hire(pair,pair.candidates.filter(c=>c.shortlist)[1].id));
assert.equal(active.candidates.filter(c=>c.shortlist).length,1);
const stopped=structuredClone(active);
for(const type of offices)office(stopped,type).fault=1;
const out=process.argv[2]||"test-results/b8-campus";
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

  async function check(name,game,seated){
    const summary=await page.evaluate(({game,offices})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      cam.setPlayback(false,1);
      if(game)cam.update(game,null,null);
      const guests=[],states={},people=[];
      for(const type of offices){
        const room=cam.currentGame.rooms.find(r=>r.type===type);
        const shell=cam.buildingsGroup.children.find(o=>o.userData.roomId===room.id);
        for(const [index,slot] of room.slots.entries()){
          const id=slot.item.defId;
          const item=cam.starterArt.find(a=>a.id===id);
          const root=item?.asset.root;
          if(root?.parent!==shell||root.userData.equipmentSlot!==index||item.level!==slot.item.level)throw Error("Wrong model or level "+id);
          states[id]=item.activity;
        }
        const person=cam.staffAgents.find(a=>a.id==="b8-"+type);
        if(!person?.group.parent||!cam.staffGlb.instances.has(person.id)||person.roomId!==room.id)throw Error("Missing staff in "+type);
        people.push(person.group.uuid);
        const tag=type==="hr"?"interview":"partner";
        const desk=shell.children.find(o=>o.userData.equipmentSlot===0);
        const visitors=cam.visitors.filter(o=>o.roomId===room.id);
        for(const {group:guest,rig} of visitors){
          const expectedId=type==="hr"?cam.currentGame.candidates.find(c=>c.shortlist)?.id:cam.currentGame.partnership?.id;
          if(!expectedId||rig.root.userData[tag]!==expectedId||rig.root.userData.seatBlend!==1)throw Error("Guest identity or pose mismatch "+type);
          const stance=cam.staffStances.get(person.id);
          if(person.presentation.stationIndex!==0||!stance?.clear)throw Error("Staff cannot reach desk in "+type);
          const agent=desk.worldToLocal(stance.point.clone());
          if(agent.z>.15)throw Error("Staff behind guest in "+type+" at "+agent.toArray());
          const local=desk.worldToLocal(guest.getWorldPosition(cam.camTarget.clone()));
          if(Math.abs(local.x)>.02||Math.abs(local.z-.49)>.03||Math.abs(local.y-.14)>.01||Math.cos(guest.rotation.y-desk.rotation.y)>-.99)throw Error("Guest detached from chair "+type);
          // Measure the actual soles in desk space so an origin that ignores
          // the pedestal cannot pass even when the camera hides the feet.
          const soles=guest.getObjectsByProperty("name","staff-shoe-sole");
          if(soles.length!==2)throw Error("Missing visitor footwear in "+type);
          for(const sole of soles){
            sole.geometry.computeBoundingBox();
            const box=sole.geometry.boundingBox;
            const bottom=box.getCenter(cam.camTarget.clone());
            bottom.y=box.min.y;
            const point=desk.worldToLocal(sole.localToWorld(bottom));
            if(Math.abs(point.y-.14)>.01)throw Error("Shoe at "+point.y+" above floor of "+type);
          }
          const head=guest.getObjectByName("visitor-head");
          if(!head||rig.root.userData.seatedActivity!==(type==="hr"?"interview":"meeting"))throw Error("Missing conversation pose "+type);
          if(rig.marker.visible)throw Error("Floating visitor marker in "+type);
          const palms=guest.getObjectsByProperty("name","staff-hand-palm");
          if(palms.length!==2)throw Error("Missing visitor hands in "+type);
          guests.push({type,head,start:head.rotation.x,palms,desk});
        }
      }
      const advance=()=>cam.updateAnimations(.2,cam.workTime+.2);
      advance();
      if(guests.some(g=>g.head.rotation.x!==g.start))throw Error("Guest moved in pause");
      cam.setPlayback(true,1);
      const animated=new Set();
      for(let i=0;i<24;i++){
        advance();
        for(const g of guests){
          if(Math.abs(g.head.rotation.x-g.start)>.0001)animated.add(g.type);
          for(const palm of g.palms){
            const p=g.desk.worldToLocal(palm.getWorldPosition(cam.camTarget.clone()));
            if(p.y<.78||Math.abs(p.x)>.32||Math.abs(p.z)>.255)throw Error("Hand outside writing surface in "+g.type);
          }
        }
      }
      cam.setPlayback(false,1);
      if(animated.size!==guests.length)throw Error("Missing visitor animation");
      return {people,states,seated:guests.map(g=>g.type)};
    },{game,offices});
    assert.deepEqual(summary.seated,seated,name);
    assert.equal(Object.keys(summary.states).length,6);
    if(game===stopped)assert.ok(Object.values(summary.states).every(s=>s==="offline"));
    else for(const type of ["hr","meeting"])for(const slot of office(active,type).slots){
      assert.equal(summary.states[slot.item.defId],seated.includes(type)?"working":"idle",name+" "+slot.item.defId);
    }
    console.log("B8",name,summary.seated);
    return summary.people;
  }
  const people=await check("ready",null,[]);
  const both=["hr","meeting"];
  assert.deepEqual(await check("working",active,both),people);
  assert.deepEqual(await check("fault",stopped,[]),people);
  let upgraded=active;
  for(const level of [2,3]){
    const {id}=office(upgraded,"regulatory");
    upgraded=ok(model.upgradeGear(ok(model.upgradeRoom(upgraded,id)),id,0));
    assert.deepEqual(await check("dossier-L"+level,upgraded,both),people);
  }
  // Rotate the individual tables as well as the camera. The two guests must
  // follow their own furniture on any legal floor layout.
  for(const turn of [1,2,3]){
    let rotated=active;
    for(const type of both){
      const room=office(rotated,type);
      const pose=placement.equipmentPose(room,0,campusNavigation(rotated).doors.get(room.id));
      rotated=ok(model.moveEquipment(rotated,room.id,0,{...pose,turn}));
    }
    assert.deepEqual(await check("tables-"+turn,rotated,both),people);
  }
  assert.deepEqual(await check("restored",active,both),people);
  for(const [width,turn] of [[1280,0],[390,0],[390,1],[390,2],[390,3]]){
    if(turn)await page.evaluate(()=>{
      const cam=window.probe;
      cam.rotateView(1);
      cam.advanceCameraMotion(performance.now()+2000);
    });
    const mobile=width===390;
    await page.setViewportSize({width,height:mobile?844:800});
    for(const type of offices){
      const frame=await page.evaluate(({mobile,type})=>{
        const cam=window.probe;
        cam.stopCameraMotion();
        const room=cam.currentGame.rooms.find(r=>r.type===type);
        const center=cam.staffWorld({c:room.c+(room.w-1)/2,r:room.r+(room.h-1)/2});
        cam.camTarget.copy(center);
        cam.camTarget.y=.8;
        const large=type!=="regulatory";
        cam.setZoomSpan(mobile?(large?19:16):(large?8.7:7.4));
        cam.updateCameraPosition();
        for(const {group:guest} of cam.visitors.filter(o=>o.roomId===room.id)){
          const head=guest.getObjectByName("visitor-head").getWorldPosition(center.clone()).project(cam.camera);
          if(Math.abs(head.x)>.95||Math.abs(head.y)>.75)throw Error("Visitor outside view in "+type);
        }
        return cam.renderedFrames;
      },{mobile,type});
      await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      await page.screenshot({path:out+"/"+width+"-"+turn+"-"+type+".png",animations:"disabled"});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
  }
  const later=model.tick(active);
  assert.ok(later.candidates.some(c=>c.shortlist));
  assert.deepEqual(await check("interview over",later,["meeting"]),people);
  const target=await page.evaluate(()=>{
    const cam=window.probe;
    const root=cam.starterArt.find(a=>a.id==="tavolo-negoziale").asset.root;
    const point=root.getWorldPosition(cam.camTarget.clone());
    point.y+=.61;
    point.project(cam.camera);
    const r=cam.renderer.domElement.getBoundingClientRect();
    return [r.left+(1+point.x)*.5*r.width,r.top+(1-point.y)*.5*r.height];
  });
  await page.touchscreen.tap(...target);
  await page.waitForFunction(id=>window.probe.selectedRoomId===id,office(later,"meeting").id,{timeout:45000});
  console.log("B8 mobile tap · meeting selected");
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
