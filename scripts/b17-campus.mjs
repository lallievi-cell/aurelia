import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {guests} from "./b17-guest-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {office,ok} from "./b13-free-fixture.mjs";
import {STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";

const audit=process.argv.includes("--audit"),mobile=process.argv.includes("--mobile");
// Preserve the single-candidate regression using a real hiring decision.
// B18 exercises the original two-person shortlist in b18-campus.mjs.
const model=load("src/tycoon/model.ts"),story=guests();
const [first,second]=story.interview.candidates.filter(c=>c.shortlist);
const interview=ok(model.hire(story.interview,second.id));
assert.deepEqual(interview.candidates.filter(c=>c.shortlist),[first]);
const games={...story,interview,
  interviewBlocked:ok(model.removeGear(interview,office(interview,"hr").id,1)),
  hired:ok(model.hire(interview,first.id))};
const out=process.argv.slice(2).find(arg=>!arg.startsWith("--"))??"test-results/b17-campus";
const cases=[["booked","receiving"],["requested","interview"],["meetingReady","signed"]];
const errors=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const viewport=mobile?{width:390,height:844}:audit?{width:640,height:420}:{width:1280,height:800};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  page.setDefaultTimeout(120000);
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
  },games.booked);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  await page.evaluate(games=>{
    const c=window.probe,dt=1/30;
    const all=()=>[...c.couriers,...c.visitors];
    const pos=a=>[a.group.position.x,a.group.position.z];
    const advance=()=>c.updateAnimations(dt,c.workTime+dt);
    const start=(from,to,speed=1,live=true)=>{
      c.stopCameraMotion();
      c.setPlayback(false,speed);
      c.update(games[from],null,null);
      if(all().length)throw Error(from+": premature guest");
      c.setPlayback(live,speed);
      c.update(games[to],null,null);
      if(all().length!==1)throw Error(to+": expected one guest");
      if(c.staffAgents.length!==games[to].staff.length)throw Error(to+": staff count");
      if(to==="receiving"){
        const [courier]=c.couriers;
        if(!courier||c.activityMotions.some(m=>m.kind==="unload"&&m.object.userData.dock===courier.roomId)){
          throw Error("A second pallet was dispatched for the courier's delivery");
        }
        const desk=c.stationModels.get(courier.roomId+":"+courier.slot);
        if(desk.getObjectsByProperty("name","receiving-parcel").length!==1)throw Error("Missing or duplicate parcel");
      }
      return all()[0];
    };
    const sample=g=>{
      const host=c.guestHost(g);
      const data=g.rig.root.userData;
      return {phase:g.phase,t:g.elapsed,pos:pos(g),visible:g.group.visible,
        contact:data.workContact?.id,seat:data.seatBlend,gesture:data.serviceGesture?.kind,
        host:host?.id,reply:host?.rig.root.userData.serviceGesture?.kind,
        min:Math.min(...c.staffAgents.map(a=>Math.hypot(a.group.position.x-g.group.position.x,
          a.group.position.z-g.group.position.z)))};
    };
    const freeze=g=>JSON.stringify([sample(g),g.group.rotation.y,g.gait,g.rig.head.quaternion,
      g.rig.arms.map(a=>a.pivot.quaternion),c.guestHost(g)?.rig.head.quaternion,c.workTime]);
    window.run=(from,to,speed=1,live=true)=>{
      const original=JSON.stringify(games[to]);
      const g=start(from,to,speed,live);
      const rows=[sample(g)],paused=new Set();
      for(let f=0;f<360/speed;f++){
        advance();
        rows.push(sample(g));
        if(g.elapsed>=.45&&!paused.has(g.phase)){
          const before=freeze(g);
          c.setPlayback(false,speed);
          c.updateAnimations(.5,c.workTime+.5);
          if(before!==freeze(g))throw Error(to+": movement during pause in "+g.phase);
          paused.add(g.phase);
          c.setPlayback(live,speed);
        }
      }
      c.setPlayback(false,speed);
      if(JSON.stringify(games[to])!==original)throw Error(to+": mutated save");
      return {to,id:g.id,speed,rows,paused:[...paused],floor:g.floor};
    };
    window.transition=sequence=>{
      const events=[];
      for(const [i,key] of sequence.entries()){
        c.setPlayback(i>0,1);
        c.update(games[key],null,null);
        for(let f=0;f<12;f++)advance();
        events.push(all().filter(g=>!g.departing).map(g=>g.id));
      }
      for(let f=0;f<180&&all().some(g=>g.departing&&g.group.visible);f++)advance();
      c.setPlayback(false,1);
      return events;
    };
    window.endVisit=(from,to,blocked)=>{
      const current=start(from,to);
      for(let f=0;f<300&&current.rig.root.userData.seatBlend!==1;f++)advance();
      const before=sample(current);
      c.update(games[blocked],null,null);
      const exit=all().find(g=>g.id===current.id&&g.departing);
      if(!exit)throw Error(to+": interrupted seated visit disappeared");
      const rows=[sample(exit)];
      for(let f=0;f<180&&exit.group.visible;f++){advance();rows.push(sample(exit));}
      c.setPlayback(false,1);
      return {before,rows};
    };
    // These frames are presented by the production renderer. Only the
    // animation clock is stepped explicitly to make captures reproducible.
    window.capture=(from,to,phase,time)=>{
      const g=start(from,to);
      for(let f=0;f<360&&(g.phase!==phase||g.elapsed<time);f++)advance();
      if(g.phase!==phase)throw Error(to+": no "+phase);
      c.setPlayback(false,1);
      const room=games[to].rooms.find(r=>r.id===g.roomId);
      c.camTarget.copy(c.staffWorld({c:room.c+(room.w-1)/2,r:room.r+(room.h-1)/2}));
      c.camTarget.y=.8;
      c.setZoomSpan(7.5);
      c.updateCameraPosition();
      c.frameDirty=true;
      return c.renderedFrames;
    };
    window.inspect=()=>{
      const g=all()[0],inst=c.staffGlb.instances.get(g.id);
      if(c.renderer.getContext().isContextLost())throw Error("Lost WebGL");
      if(c.staffGlb.stats().instances!==c.staffAgents.length+Number(g.group.visible))throw Error("GLB count");
      if(!g.group.visible)return {removed:!inst};
      const targets=[];
      c.staffGlb.pick({intersectObjects(meshes){targets.push(...meshes);return [];}});
      // On a portrait crop of an automated warehouse every employee can
      // be off screen. Only the visible employees have pickable geometry.
      const expected=c.staffAgents.flatMap(a=>{
        const employee=c.staffGlb.instances.get(a.id);
        return employee.root.parent?[...employee.pickMeshes,employee.marker]:[];
      });
      if(targets.length!==expected.length||targets.some(t=>!expected.includes(t))){
        throw Error(g.id+": unexpected staff picking targets");
      }
      if(!inst.visitor||inst.marker.visible||!inst.root.parent||!inst.root.position.equals(g.group.position)){
        throw Error(g.id+": expected visible guest without staff marker");
      }
      return {phase:g.phase,clip:inst.currentClip,meshes:inst.pickMeshes.length};
    };
    window.advanceStory=key=>{
      c.update(games[key],null,null);
      c.frameDirty=true;
      return c.renderedFrames;
    };
    window.appearance=id=>{
      const inst=c.staffGlb.instances.get(id);
      if(!inst)return null;
      // The first three RGBA palette swatches encode skin, cheeks and hair.
      return {colours:Array.from(inst.texture.image.data.slice(0,12)),stride:inst.stepLength};
    };
  },games);
  const runs=await page.evaluate(cases=>[1,2,4].flatMap(speed=>
    cases.map(([a,b])=>window.run(a,b,speed))),cases);
  await writeFile(out+"/metrics.json",JSON.stringify(runs));
  for(const {to,id,speed,rows,paused,floor} of runs){
    const stages=rows.filter((a,i)=>!i||a.phase!==rows[i-1].phase).map(a=>a.phase);
    const min=Math.min(...rows.map(a=>a.min));
    const maxStep=Math.max(...rows.slice(1).map((a,i)=>Math.hypot(a.pos[0]-rows[i].pos[0],a.pos[1]-rows[i].pos[1])));
    const service=rows.findIndex(a=>a.phase==="service");
    console.log(JSON.stringify({to,id,speed,stages,min,maxStep,service,paused}));
    const courier=to==="receiving";
    const phases=["arrive","wait","approach","service"];
    if(courier)phases.push("leave","done");
    assert.deepEqual(stages,phases);
    assert.ok(min>=STAFF_SEPARATION&&maxStep<.35*speed);
    assert.ok(paused.includes("wait")&&paused.includes("service"));
    assert.ok(rows.every(a=>a.visible===(a.phase!=="done")));
    assert.ok(rows.filter(a=>a.phase==="wait").every(a=>a.pos[0]===floor.wait.x&&a.pos[1]===floor.wait.z));
    const base=runs.find(r=>r.to===to&&r.speed===1).rows;
    for(const [f,a] of rows.entries()){
      const b=base[f*speed];
      assert.equal(a.phase,b.phase);
      if(a.visible)assert.ok(Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1])<1e-6);
    }
    if(courier){
      assert.ok(rows.some(a=>a.gesture==="wait"));
      assert.ok(rows.some(a=>a.phase==="service"&&a.contact==="accettazione"));
      assert.ok(rows.every(a=>!a.host&&!a.reply));
    }else{
      const room=games[to].rooms.find(r=>r.type===(to==="signed"?"meeting":"hr"));
      const host=games[to].staff.find(s=>s.roomId===room.id).id;
      assert.equal(rows.at(-1).seat,1);
      for(const [phase,key,cue] of [["wait","gesture","greet"],["wait","reply","invite"],
        ["service","gesture","confirm"],["service","reply","confirm"]]){
        assert.ok(rows.some(a=>a.phase===phase&&a.host===host&&a[key]===cue),to+" "+speed+"× "+phase+" "+cue);
      }
    }
  }

  const paths=[
    ["delivered","booked","cancelled","skipped"],["booked","failed"],["ready","requested","absent"],
    ["booked","receiving","received"],["requested","interview","interviewBlocked"],
    ["meetingReady","signed","meetingBlocked"],
  ];
  const events=await page.evaluate(paths=>paths.map(window.transition),paths);
  const expected=new Map(runs.map(r=>[r.to,r.id]));
  assert.deepEqual(events,paths.map(path=>path.map(k=>expected.has(k)?[expected.get(k)]:[])));
  for(const path of paths.slice(-2)){
    const {before,rows}=await page.evaluate(args=>window.endVisit(...args),path);
    assert.equal(before.seat,1);
    assert.deepEqual(rows[0].pos,before.pos);
    assert.equal(rows[0].seat,before.seat);
    assert.deepEqual([...new Set(rows.map(r=>r.phase))],["rise","leave","done"]);
    assert.ok(rows.some(r=>r.seat>0&&r.seat<1));
    assert.ok(rows.every(r=>!r.gesture&&r.visible===(r.phase!=="done")));
    assert.ok(rows.every(r=>!r.visible||r.min>=STAFF_SEPARATION),path[1]+": host crossed the returning visitor");
  }
  const still=async live=>{
    const fixed=await page.evaluate(({cases,live})=>cases.map(([a,b])=>window.run(a,b,1,live)),{cases,live});
    for(const {to,rows} of fixed){
      assert.ok(rows.every(a=>a.phase==="service"&&a.t===rows[0].t&&a.pos[0]===rows[0].pos[0]&&
        a.pos[1]===rows[0].pos[1]&&!a.gesture&&!a.reply),to+" should remain static");
      if(to==="receiving")assert.equal(rows.at(-1).contact,"accettazione");
      else assert.equal(rows.at(-1).seat,1);
    }
  };
  await still(false);
  await page.emulateMedia({reducedMotion:"reduce"});
  await still(true);
  await page.emulateMedia({reducedMotion:"no-preference"});

  for(const [from,to] of cases){
    const frames=[["service",2.5]];
    if(!audit)frames.unshift(["wait",.57]);
    if(to==="receiving")frames.push(["done",0]);
    for(const [phase,time] of frames){
      const frame=await page.evaluate(args=>window.capture(...args),[from,to,phase,time]);
      await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      const glb=await page.evaluate(()=>window.inspect());
      console.log(to,phase,glb);
      if(phase==="done")assert.ok(glb.removed);
      else assert.ok(glb.meshes>0&&glb.phase===phase);
      if(phase==="service")assert.equal(glb.clip,to==="receiving"?"Work":"Sit");
      if(!audit){
        await page.screenshot({path:out+"/"+to+"-"+phase+".png",animations:"disabled",timeout:60000});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
    }
    if(to==="interview"){
      const id=games.interview.candidates.find(c=>c.shortlist).id;
      const guest=expected.get(to);
      const appearance=await page.evaluate(id=>window.appearance(id),guest);
      const frame=await page.evaluate(()=>window.advanceStory("hired"));
      await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      assert.ok(appearance);
      assert.equal(await page.evaluate(id=>window.appearance(id),guest),null);
      assert.deepEqual(await page.evaluate(id=>window.appearance(id),id),appearance);
    }
    if(to==="signed"){
      const frame=await page.evaluate(()=>window.advanceStory("later"));
      await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      const client=await page.evaluate(()=>window.probe.visitors.map(g=>[g.id,g.phase,g.elapsed]));
      assert.equal(client.length,1);
      assert.deepEqual(client[0].slice(0,2),[expected.get(to),"service"]);
      assert.ok(client[0][2]>=2.5,"Continuing an appointment must not replay arrival");
    }
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
