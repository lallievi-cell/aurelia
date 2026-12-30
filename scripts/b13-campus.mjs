import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {shift} from "./b13-shift.mjs";
import {beforeVisits,campus} from "./b13-free-fixture.mjs";

const states=shift(),before=beforeVisits(),free=campus(),out=process.argv[2]||"test-results/b13-campus";
const errors=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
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
  },states.idle);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  await page.evaluate(()=>{
    const c=window.probe;
    window.snap=()=>c.staffAgents.map(a=>{
      const d=a.rig.root.userData;
      return [a.id,a.presentation.pose,d.intention,d.subject,d.workContact?.weight>.98?d.workContact.id:null,d.socialGesture,d.gestureCue?.activity,
        ...[a.group.position.x,a.group.position.z].map(v=>Math.round(v*100)/100),d.workContact?.yaw??0,d.gestureCue?.strength??0];
    });
    window.step=(n,g,live=false,stopAt=null)=>{
      c.stopCameraMotion();
      if(g){c.setPlayback(live,1);c.update(g,null,null);}
      const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
      const names=new Map(c.currentGame.staff.map(s=>[s.id,s.name]));
      c.setPlayback(true,1);
      const samples=[];
      for(let f=0;f<n;f++){
        c.updateAnimations(.1,c.workTime+.1);
        const cast=c.staffAgents.map(a=>({id:a.id,role:a.role,name:names.get(a.id),group:a.group,rig:a.rig,gait:a.gait}));
        c.staffGlb.update([...cast,...c.couriers],.1,reduced,c.playbackRate);
        samples.push(window.snap());
        if(stopAt?.(samples.at(-1)))break;
      }
      c.setPlayback(false,1);
      return samples;
    };
    window.plan=()=>[...c.visits].map(([id,v])=>[id,...v.map(i=>[i.key,i.gear,i.contact,Number(i.length.toFixed(2))])]);
    window.checkTransition=(game,ids)=>{
      const spots=()=>ids.map(id=>c.staffAgents.find(a=>a.id===id).group.position.clone());
      const from=spots();
      c.setPlayback(true,1);c.update(game,null,null);
      const sync=spots();
      c.updateAnimations(1/60,c.workTime+1/60);
      c.setPlayback(false,1);
      return spots().map((p,i)=>[ids[i],sync[i].distanceTo(from[i]),p.distanceTo(from[i])]);
    };
    window.look=(type,turn)=>{
      c.stopCameraMotion();
      const room=c.currentGame.rooms.find(r=>r.type===type);
      c.camTarget.copy(c.staffWorld({c:room.c+(room.w-1)/2,r:room.r+(room.h-1)/2}));
      c.camTarget.y=.76;
      c.cameraAngle=Math.PI/4+turn*Math.PI/2;
      const radius=Math.hypot(c.camOffset.x,c.camOffset.z);
      c.camOffset.x=Math.sin(c.cameraAngle)*radius;c.camOffset.z=Math.cos(c.cameraAngle)*radius;
      c.setZoomSpan(innerWidth===390?Math.max(room.w,room.h)*3.35+2:6.5);
      c.updateCameraPosition();c.frameDirty=true;
      return c.renderedFrames;
    };
  });
  async function capture(name,type,turn=0){
    const frame=await page.evaluate(([type,turn])=>window.look(type,turn),[type,turn]);
    await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
    await page.screenshot({path:out+"/"+name+".png",animations:"disabled",timeout:60000});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      !document.querySelector('[role="dialog"][aria-modal="true"]')&&!window.probe.renderer.getContext().isContextLost()));
    console.log("captured",name);
  }
  async function step(n,g,live=false){
    return page.evaluate(([n,g,live])=>window.step(n,g,live),[n,g,live]);
  }
  async function checkTransition(g,ids){
    const changes=await page.evaluate(([game,ids])=>window.checkTransition(game,ids),[g,ids]);
    console.log("transfer",changes);
    for(const [id,sync,walk] of changes)assert.ok(sync<.001&&walk<.105,JSON.stringify({id,sync,walk}));
  }
  function report(name,frames){
    const seen={};
    for(const rows of frames)for(const [id,pose,intent,subject,contact,gesture,cue,x,z] of rows){
      assert.ok(Number.isFinite(x+z));
      (seen[id]??=new Set()).add([pose,intent,subject,contact,gesture,cue].filter(Boolean).join("/"));
    }
    console.log(name,JSON.stringify(Object.fromEntries(Object.entries(seen).map(([id,items])=>[id,[...items]]))));
  }
  const has=(frames,predicate)=>frames.some(rows=>rows.some(predicate));
  const contact=(frames,id)=>has(frames,r=>r[2]==="inspection"&&r[4]===id&&["idle","waiting"].includes(r[1]));
  const plan=async()=>console.log("plan",JSON.stringify(await page.evaluate(()=>window.plan())));
  if(process.argv.includes("--people")){
    const {testPeople}=await import("./b15-campus.mjs");
    await testPeople({step,capture,page,has,free,checkTransition});
  }else if(process.argv.includes("--life")){
    const {testLife}=await import("./b13-life-campus.mjs");
    await testLife({step,report,capture,page,has});
  }else{
    await plan();
    const waiting=await step(280);
    report("idle",waiting);
    for(const id of ["scrivania","bilancia","cappa"])assert.ok(contact(waiting,id),id);
    assert.ok(!has(waiting,r=>r[5]||r[2]==="handoff"));
    const duo=await step(690,states.pair);
    await plan();report("pair",duo);
    for(const id of ["p3","p5"]){
      assert.ok(duo.some(rows=>rows.some(r=>r[0]===id&&r[5]==="speak"&&r[6]==="point"&&
        rows.some(o=>o[0]===r[3]&&o[3]===id&&o[5]==="listen"&&o[6]==="nod"))));
    }
    assert.ok(contact(duo,"reattore")&&contact(duo,"cappa"));
    const busy=await step(165,states.working,true);
    report("work",busy);
    const moment=(who,pose,peer,cue)=>busy.findIndex(rows=>rows.some(r=>
      r[0]===who&&r[1]===pose&&r[2]==="handoff"&&r[3]===peer&&(r[6]===cue||cue==="point"&&r[4]==="reattore")));
    const call=moment("p3","working","p5","point"),reply=moment("p5","support","p3","nod");
    assert.ok(call>=0&&reply>call&&reply-call<=15,JSON.stringify({call,reply}));
    assert.ok(!has(busy,r=>["p3","p5"].includes(r[0])&&((r[4]&&r[4]!=="reattore")||r[5])));
    await checkTransition(states.next,["p3","p5"]);
    const receipt=await step(110);
    report("released",receipt);
    assert.ok(!has(receipt,r=>["working","support"].includes(r[1])||r[2]==="handoff"));
    const turned=await step(260,states.rotated);
    await plan();report("rotated",turned);
    assert.ok(contact(turned,"cappa"));
    const off=await step(180,states.offline);
    assert.ok(!has(off,r=>r[4]==="cappa"||r[3]==="cappa"));
    await step(1,states.desk);
    let seated=false;
    for(let i=0;i<38&&!seated;i++)seated=(await step(6)).at(-1).some(r=>r[0]==="p2"&&r[4]==="scrivania");
    assert.ok(seated);
    await checkTransition(states.transfer,["p2"]);
    const interrupted=await step(55);
    assert.ok(has(interrupted,r=>r[0]==="p2"&&r[2]==="withdraw"));
    assert.ok(!interrupted.at(-1).find(r=>r[0]==="p2")[4]);
    await step(1,before);
    const visitors=await step(250,free,true);
    await plan();report("visitors",visitors);
    assert.ok(has(visitors,r=>r[2]==="rest"&&r[3]==="angolo-lettura"));
    assert.ok(has(visitors,r=>r[2]==="conversation"&&r[5]==="speak"&&r[0]==="b13-elena"));
    if(!process.argv.includes("--audit")){
      await capture("390-visitors","arcade",2);
      await page.setViewportSize({width:1280,height:800});
      await capture("1280-visitors","canteen");
      await step(1,states.idle);
      await plan();
      const active=new Set();
      for(let i=0;i<36;i++){
        const rows=(await step(5)).at(-1);
        for(const row of rows){
          const id=row[4];if(!["scrivania","cappa","bilancia"].includes(id)||active.has(id))continue;
          const type={scrivania:"hq",cappa:"pilot",bilancia:"qc"}[id];
          await capture("1280-"+id,type);
          active.add(id);
        }
        if(active.size===3)break;
      }
      assert.equal(active.size,3);
      console.log("contacts",Array.from(active));
      await step(1,states.pair);
      async function until(predicate){
        for(let f=0;f<120;f++){
          if((await step(2)).at(-1).some(predicate))return;
        }
        assert.fail("Expected gesture not reached");
      }
      await until(r=>r[0]==="p3"&&r[5]==="speak");
      await step(5);
      await capture("1280-pair","pilot");
      await step(1,states.working,true);
      await until(r=>r[0]==="p3"&&r[2]==="handoff");
      await step(5);
      for(let k=0;k<4;k++)await capture("1280-work-"+k,"pilot",k);
      await page.setViewportSize({width:390,height:844});
      await capture("390-work","pilot");
      await page.emulateMedia({reducedMotion:"reduce"});
      await step(10,states.idle);
      const rest=await step(90);
      assert.ok(rest.flat().every(row=>!row[4]&&!row[5]&&!row[6]));
      await capture("390-reduced","qc");
    }
  }
  assert.deepEqual(errors,[]);
  console.log("No page errors");
}finally{await browser.close()}
