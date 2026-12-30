// Run against the built Pages bundle. Only expose the scene to Playwright;
// room placement, a quarter turn and elapsed weeks use normal game actions.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import {chromium} from "playwright";
import { life } from "./b13-life-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const {staffPresentation}=load("src/tycoon/engine/staffPresentation.ts");
const {game,errors}=sim.setupPilot(m.newGame("Riviera Test","sintesi",2));
const g=m.tick(game);g.guideHidden=true;
const pilot=g.rooms.find(r=>r.type==="pilot"),hq=g.rooms.find(r=>r.type==="hq");
const worker=g.staff.find(s=>s.role==="operator"&&s.roomId===pilot.id),offer=g.offers.find(o=>o.tier==="pilota"&&!o.intro)??g.offers[0];
g.jobs=[{...offer,id:"fixture-running-manual-layout",tier:"pilota",intro:false,batches:5,status:"active",done:0,roomId:pilot.id,prefer:pilot.id,progress:0,due:g.week+50,scrap:0,lateHit:false,penalScrap:false,step:"reazione",materialsReserved:true}];
g.staffMotion[worker.id]={cell:{c:hq.c,r:hq.r},target:null,state:"idle",remaining:[],traversed:[{c:hq.c,r:hq.r}]};
const pose={x:4.8,z:3.6,turn:1};
assert.deepEqual(errors,[]);
const manual=m.moveEquipment(g,pilot.id,0,pose);

assert.equal(typeof manual,"object",String(manual));
const live=m.tick(manual);
const duty=staffPresentation(live).find(p=>p.staffId===worker.id);
assert.equal(duty.pose,"working");
assert.ok(duty.path.length>1);
const {working,checking}=life();
const out=process.argv[2]||"test-results/g25-campus";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  page.setDefaultTimeout(180000);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },manual);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  const result=await page.evaluate(({manual,live,working,checking,id})=>{
    const c=window.probe;
    c.stopCameraMotion();
    const take=(id)=>{
      c.publishStaffPositions();
      const p=JSON.parse(c.renderer.domElement.dataset.staffAgents).find(a=>a.id===id);
      return {pose:p.rigPose,room:p.roomId,station:p.stationIndex,weight:p.contactWeight,contact:p.contact,
        route:p.localWalk?.route?.map(({x,z})=>[x,z]),standing:p.stance?.clear,settled:p.settled,
        x:p.position.x,z:p.position.z,action:p.intention,peer:p.coordination};
    };
    const step=(dt,elapsed=dt)=>{
      c.updateAnimations(dt,c.workTime+dt,elapsed);
      c.staffGlb.update(c.staffAgents,dt,false,c.playbackRate);
    };
    const set=(state,playing)=>{c.setPlayback(playing,1);c.update(state,null,null);};
    set(manual,false);
    const before=take(id);
    set(live,true);
    const journey=[];
    for(let i=0;i<42;i++){
      step(.1,.2);
      journey.push(take(id));
    }
    c.setPlayback(false,1);
    step(.1,.2);
    const paused=take(id);
    set(working,false);
    c.setPlayback(true,1);
    const together=[];
    for(let i=0;i<60;i++){
      step(.1);
      together.push([take("p3"),take("p5")]);
    }
    set(checking,true);
    const exit=[];
    for(let i=0;i<72;i++){
      step(1/30);
      exit.push([take("p3"),take("p4")]);
    }
    c.setPlayback(false,1);
    return {before,journey,paused,together,exit};
  },{manual,live,working,checking,id:worker.id});
  await writeFile(out+"/campus.json",JSON.stringify(result,null,2));
  const {before,journey,paused,together,exit}=result;
  const path=journey.find(s=>s.room===pilot.id&&s.station===0&&s.route?.length>1&&
    Math.hypot(s.route[0][0]-s.route.at(-1)[0],s.route[0][1]-s.route.at(-1)[1])>.1);
  assert.ok(path,"no local walk from the door to the rotated bench");
  assert.ok(journey.some(s=>s.pose==="walking" && !s.contact));
  assert.ok(journey.some(s=>s.weight>0 && s.weight<1));
  assert.ok(journey.at(-1).settled && journey.at(-1).standing && journey.at(-1).contact==="reattore");
  assert.notDeepEqual(before,paused);
  assert.deepEqual(journey.at(-1),paused);
  assert.ok(together.some(([a,b])=>a.peer==="show"&&a.contact==="reattore"&&a.weight===1&&b.pose==="support"));
  assert.ok(together.some(([,b])=>b.peer==="answer"));
  const retiring=exit.map(([a])=>a).filter(a=>a.action==="withdraw");
  assert.ok(retiring.length>2 && retiring.every((a,i)=>!i||a.weight<retiring[i-1].weight));
  assert.ok(exit.at(-1)[0].contact===null);
  assert.ok(exit.some(([,b])=>b.contact==="hplc"&&b.weight===1));
  assert.deepEqual(errors,[]);
  console.log("Approach",path.route,"Cooperation and release",retiring.length,"frames");
}finally{await browser.close();}
