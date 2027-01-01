import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {guests} from "./b17-guest-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {office,ok} from "./b13-free-fixture.mjs";
import {STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";

const audit=process.argv.includes("--audit"),mobile=process.argv.includes("--mobile");
const out=process.argv.slice(2).find(arg=>!arg.startsWith("--"))??"test-results/b18-campus";
const model=load("src/tycoon/model.ts");
const {requested,interview,interviewBlocked,hired}=guests();
const hr=office(interview,"hr"),host=interview.staff.find(s=>s.roomId===hr.id).id;
const ids=interview.candidates.filter(c=>c.shortlist).map(c=>c.id);
assert.equal(ids.length,2);
const hires=[hired,ok(model.hire(interview,ids[1]))];
const games={requested,interview,interviewBlocked,unassigned:ok(model.assign(interview,host,null)),
  following:model.tick(interview)};
for(const i of [0,1]){
  games["hire"+i]=hires[i];
  games["finish"+i]=ok(model.hire(hires[i],ids[1-i]));
  assert.equal(games["finish"+i].candidates.filter(c=>c.shortlist).length,0);
}
for(const turn of [1,2,3]){
  const moved=ok(model.moveEquipment(requested,hr.id,0,{x:2.4,z:2.4,turn}));
  games["requested"+turn]=moved;
  games["interview"+turn]=model.tick(moved);
  games["rotate"+turn]=ok(model.moveEquipment(interview,hr.id,0,{x:2.4,z:2.4,turn}));
  assert.deepEqual(games["interview"+turn].candidates.filter(c=>c.shortlist).map(c=>c.id),ids);
}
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
  },games.requested);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  await page.evaluate(({games,ids,hr,host})=>{
    const c=window.probe,dt=1/30;
    const advance=()=>c.updateAnimations(dt,c.workTime+dt);
    const step=n=>{for(let i=0;i<n;i++)advance();};
    const pos=a=>[a.group.position.x,a.group.position.z];
    const start=(speed=1,turn="",live=true)=>{
      c.stopCameraMotion();
      c.setPlayback(false,speed);
      c.update(games["requested"+turn],null,null);
      if(c.visitors.length)throw Error("Guests present before the interview");
      c.setPlayback(live,speed);
      c.update(games["interview"+turn],null,null);
    };
    const people=()=>c.visitors.map(g=>{
      const data=g.rig.root.userData;
      return {id:g.id,identity:data.visitorIdentity,phase:g.phase,t:g.elapsed,visible:g.group.visible,
        pos:pos(g),gesture:data.serviceGesture?.kind,seat:data.seatBlend??0,kind:data.seatKind};
    });
    const sample=()=>({pair:people(),team:c.staffAgents.map(a=>[a.id,...pos(a)]),
      reply:c.staffAgents.find(a=>a.id===host)?.rig.root.userData.serviceGesture?.kind});
    const snapshot=()=>JSON.stringify([people(),c.workTime,c.visitors.map(g=>[
      g.group.rotation.y,g.gait,g.rig.head.quaternion,g.rig.arms.map(a=>a.pivot.quaternion)])]);
    window.run=(speed=1,turn="",live=true)=>{
      const save=JSON.stringify(games["interview"+turn]);
      start(speed,turn,live);
      const door=c.visitors[0]?.floor.path[0];
      const rows=[sample()],paused=new Set();
      for(let f=0;f<300/speed;f++){
        advance();
        rows.push(sample());
        const stage=rows.at(-1).pair.map(p=>p.phase).join("/");
        if(!paused.has(stage)){
          const before=snapshot();
          c.setPlayback(false,speed);
          c.updateAnimations(.5,c.workTime+.5);
          if(snapshot()!==before)throw Error(stage+": moved during pause");
          paused.add(stage);
          c.setPlayback(live,speed);
        }
      }
      c.setPlayback(false,speed);
      if(save!==JSON.stringify(games["interview"+turn]))throw Error("Mutated save");
      const chair=c.propsGroup.getObjectByName("aurelia-interview-seat")?.position;
      return {speed,turn,rows,door:door?[door.x,door.z]:null,chair:chair?[chair.x,chair.z]:null};
    };
    window.interrupt=(frame,key)=>{
      start();
      step(frame);
      const before=sample();
      c.update(games[key],null,null);
      const after=sample(),rows=[after];
      const chair=!!c.propsGroup.getObjectByName("aurelia-interview-seat");
      for(let f=0;f<240&&c.visitors.some(g=>g.group.visible);f++){
        advance();rows.push(sample());
      }
      const release=[pos(c.staffAgents.find(a=>a.id===host))];
      for(let f=0;f<90;f++){advance();release.push(pos(c.staffAgents.find(a=>a.id===host)));}
      c.update(structuredClone(games[key]),hr.id,null);
      c.setPlayback(false,1);
      return {key,before,after,rows,chair,release,last:sample()};
    };
    window.hire=(frame,i)=>{
      start();
      step(frame);
      const before=sample(),key="hire"+i;
      c.update(games[key],null,null);
      const after=sample(),rows=[after];
      for(let f=frame;f<300;f++){advance();rows.push(sample());}
      c.update(games["finish"+i],null,null);
      step(6);
      c.setPlayback(false,1);
      return {frame,i,before,after,rows,last:sample()};
    };
    window.select=frame=>{
      start();
      step(frame);
      const before=people();
      c.update(games.interview,hr.id,null);
      c.rotateView(1);
      c.advanceCameraMotion(performance.now()+1000);
      const selected=people();
      c.rotateView(-1);
      c.advanceCameraMotion(performance.now()+1000);
      c.update(structuredClone(games.interview),null,null);
      const rebuilt=people();
      step(300-frame);
      c.setPlayback(false,1);
      return {before,selected,rebuilt,last:people()};
    };
    window.rotate=(frame,key)=>{
      start();
      step(frame);
      const before=sample();
      c.update(games[key],hr.id,null);
      const rows=[sample()];
      for(let f=0;f<300;f++){advance();rows.push(sample());}
      c.setPlayback(false,1);
      return {before,rows,key,frame};
    };
    window.capture=frame=>{
      start();
      step(frame);
      c.setPlayback(false,1);
      c.camTarget.copy(c.staffWorld({c:hr.c+(hr.w-1)/2,r:hr.r+(hr.h-1)/2}));
      c.camTarget.y=.8;
      c.setZoomSpan(9);
      c.updateCameraPosition();
      return c.renderedFrames;
    };
    window.accept=i=>{
      c.update(games["hire"+i],null,null);
      c.frameDirty=true;
      return c.renderedFrames;
    };
    window.inspect=()=>{
      if(c.renderer.getContext().isContextLost())throw Error("Lost WebGL");
      const instances=c.staffGlb.instances,targets=[];
      c.staffGlb.pick({intersectObjects(meshes){targets.push(...meshes);return [];}});
      const visible=c.visitors.filter(g=>g.group.visible);
      if(instances.size!==c.staffAgents.length+visible.length)throw Error("GLB count");
      for(const g of visible){
        const inst=instances.get(g.id);
        if(!inst.visitor||inst.marker.visible||!inst.root.parent||!inst.root.position.equals(g.group.position)){
          throw Error(g.id+": expected guest on screen without staff marker");
        }
        if(targets.some(t=>t===inst.marker||inst.pickMeshes.includes(t)))throw Error(g.id+": selectable");
      }
      const appearance=id=>{
        const inst=instances.get(id);
        return inst?{colours:Array.from(inst.texture.image.data.slice(0,12)),stride:inst.stepLength}:null;
      };
      return {staff:ids.map(appearance),guests:ids.map(id=>appearance("interview/"+id)),
        clips:ids.map(id=>instances.get("interview/"+id)?.currentClip)};
    };
  },{games,ids,hr,host});
  const runs=await page.evaluate(()=>[1,2,4].map(speed=>window.run(speed))
    .concat([1,2,3].map(turn=>window.run(1,turn))));
  await writeFile(out+"/metrics.json",JSON.stringify(runs));
  for(const run of runs)console.log(JSON.stringify(measure(run)));
  const regular=runs[0].rows;
  const at=(phase,index=1)=>regular.findIndex(r=>r.pair[index]?.phase===phase);
  const overlap=regular.findIndex(r=>r.pair[0]?.phase==="service"&&r.pair[0].seat===1&&r.pair[1]?.phase==="queue"&&r.pair[1].seat===1);
  const call=at("called"),leave=at("leave",0),second=at("service");
  assert.ok(0<overlap&&overlap<leave&&leave<call&&call<second,"Expected simultaneous seated guests and handover");
  const changes=await page.evaluate(frames=>frames.flatMap(f=>[0,1].map(i=>window.hire(f,i))),
    [18,at("service",0)+9,overlap,leave-5,leave+3,call+4,second+4]);
  await writeFile(out+"/changes.json",JSON.stringify(changes));
  for(const {i,frame,before,after,rows} of changes){
    console.log("hire",frame,ids[i],before.pair.map(p=>p.phase),after.pair.map(p=>p.phase),rows.at(-1).pair.map(p=>p.phase));
  }
  const trials=await page.evaluate(({overlap,leave,call,second})=>({
    selected:[18,overlap,leave+3,call+4,second+4].map(window.select),
    interruptions:[[18,"interviewBlocked"],[overlap,"unassigned"],[call+4,"interviewBlocked"],[299,"following"]]
      .map(([f,key])=>window.interrupt(f,key)),
    paused:window.run(1,"",false),
    rotations:[[overlap,"rotate1"],[leave+3,"rotate2"],[call+4,"rotate1"],[second+4,"rotate3"]]
      .map(([f,key])=>window.rotate(f,key)),
  }),{overlap,leave,call,second});
  await page.emulateMedia({reducedMotion:"reduce"});
  const reduced=await page.evaluate(()=>window.run());
  await page.emulateMedia({reducedMotion:"no-preference"});
  await writeFile(out+"/trials.json",JSON.stringify({...trials,reduced}));
  const present=async frame=>{
    await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
    return page.evaluate(()=>window.inspect());
  };
  const capture=async (name,when)=>{
    const data=await present(await page.evaluate(frame=>window.capture(frame),when));
    if(!audit){
      await page.screenshot({path:out+"/"+name+".png",animations:"disabled",timeout:60000});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    console.log("frame",when,name,data.clips);
    return data;
  };
  const turns=await capture("queue",overlap);
  for(const i of [0,1]){
    if(i)await capture("leaving",leave+3);
    const hired=await present(await page.evaluate(i=>window.accept(i),i));
    assert.ok(turns.guests[i]);
    assert.deepEqual(hired.staff[i],turns.guests[i]);
    assert.equal(hired.guests[i],null);
  }
  assert.notDeepEqual(turns.guests[0],turns.guests[1]);
  await capture("called",call+9);
  const final=await capture("second",299);
  assert.equal(final.guests[0],null);
  assert.deepEqual(final.guests[1],turns.guests[1]);
  assert.deepEqual(turns.clips,["Sit","Sit"]);
  assert.equal(final.clips[1],"Sit");
  const stages=[["arrive","wait","approach","service","leave","done"],["arrive","queue","called","approach","service"]];
  for(const run of runs){
    const result=measure(run);
    assert.deepEqual(result.phases.map(p=>p.map(([stage])=>stage)),stages);
    assert.ok(result.gate>.75&&run.chair);
    assert.ok(result.pair>=STAFF_SEPARATION&&result.staff>=STAFF_SEPARATION);
    assert.ok(result.max<.35*run.speed);
    // On the longest route the first guest starts to rise on the same
    // sample that the second guest finishes settling on the waiting chair.
    assert.ok(run.rows.some(({pair:[a,b]})=>a.visible&&b.visible&&a.seat>=.99&&b.seat===1&&
      a.kind==="lesson"&&b.kind==="poltrona"&&separation(run.chair,b.pos)<1e-6));
    assert.ok(run.rows.some(({pair:[,p],reply})=>p.phase==="called"&&reply==="invite"));
    assert.ok(run.rows.some(({pair:[,p]})=>p.phase==="called"&&p.gesture==="confirm"));
    assert.equal(run.rows.at(-1).pair[1].seat,1);
    for(const [f,{pair}] of run.rows.entries()){
      assert.deepEqual(pair.map(p=>p.identity),ids);
      assert.deepEqual(pair.map(p=>p.id),ids.map(id=>"interview/"+id));
      assert.ok(pair.filter(p=>p.phase==="service").length<=1);
      assert.equal(pair[0].visible,pair[0].phase!=="done");
      if(pair[1].phase==="service")assert.equal(pair[0].phase,"done");
      if(!run.turn&&run.speed!==1){
        const earlier=regular[run.speed*f].pair;
        for(const [i,p] of pair.entries()){
          assert.equal(p.phase,earlier[i].phase);
          assert.equal(p.visible,earlier[i].visible);
          if(p.visible)assert.ok(separation(p.pos,earlier[i].pos)<1e-6);
        }
      }
    }
  }
  for(const {rows} of [trials.paused,reduced]){
    const initial=rows[0].pair;
    assert.deepEqual(initial.map(p=>[p.phase,p.seat,p.visible]),[["service",1,true],["queue",1,true]]);
    for(const {pair,reply} of rows){
      assert.deepEqual(pair,initial);
      assert.ok(!reply&&!pair.some(p=>p.gesture));
    }
  }
  for(const {key,before,after,last,rows,chair,release} of trials.interruptions){
    assert.equal(before.pair.length,2);
    const active=before.pair.filter(p=>p.visible);
    assert.deepEqual(after.pair.map(p=>p.id),active.map(p=>p.id));
    for(const [i,p] of active.entries()){
      assert.ok(separation(p.pos,after.pair[i].pos)<1e-6);
      assert.ok(Math.abs(p.seat-after.pair[i].seat)<1e-6);
      if(p.kind==="poltrona"&&p.seat>0)assert.ok(chair);
      const motion=rows.map(row=>row.pair.find(g=>g.id===p.id));
      assert.ok(motion.some(g=>g?.phase==="leave"));
      assert.ok(motion.every(g=>!g?.gesture));
    }
    for(const {pair,team} of rows){
      const visible=pair.filter(g=>g.visible);
      if(visible.length===2)assert.ok(separation(visible[0].pos,visible[1].pos)>=STAFF_SEPARATION,
        key+": applicants crossed on the way out");
      for(const guest of visible)for(const [id,x,z] of team){
        assert.ok(separation(guest.pos,[x,z])>=STAFF_SEPARATION,key+": "+id+" crossed "+guest.id+" on the way out");
      }
    }
    assert.ok(!rows.at(-1).pair.some(g=>g.visible));
    assert.ok(!last.pair.some(g=>g.visible));
    assert.ok(separation(release[0],release.at(-1))>.5,key+": recruiter remained at the table");
    assert.ok(release.slice(1).every((p,i)=>separation(p,release[i])<.35),key+": recruiter snapped after departure");
  }
  for(const {before,selected,rebuilt,last} of trials.selected){
    const track=guests=>guests.map(g=>[g.identity,g.visible,g.phase,g.t,...g.pos]);
    assert.deepEqual(track(selected),track(before));
    assert.deepEqual(track(rebuilt),track(before));
    assert.deepEqual(last.map(p=>p.phase),["done","service"]);
  }
  for(const {before,rows,key,frame} of trials.rotations){
    const result=measure({rows,door:runs[0].door});
    console.log("in-place rotation",key,result.phases,result.staff);
    assert.ok(result.staff>=STAFF_SEPARATION&&result.pair>=STAFF_SEPARATION);
    for(const [i,p] of before.pair.entries())if(p.phase==="service"){
      assert.equal(rows[0].pair[i].t,p.t,"Table rotation replayed the interview");
    }
    if(before.pair[0].phase==="leave"){
      const guest=rows[0].pair[0];
      assert.ok(guest.visible&&guest.phase==="leave","Rotation cut the exit short");
      if(before.pair[1].phase==="called")assert.ok(separation(guest.pos,before.pair[0].pos)<1e-6);
    }
    for(const {pair} of rows){
      assert.deepEqual(pair.map(p=>p.identity),ids);
      assert.ok(pair.filter(p=>p.phase==="service").length<=1);
      if(["leave","done"].includes(before.pair[0].phase))assert.ok(!pair[0].visible||pair[0].phase==="leave");
    }
    assert.deepEqual(rows[300-frame].pair.map(p=>p.phase),["done","service"]);
    assert.equal(rows[300-frame].pair[1].seat,1);
  }
  for(const {i,frame,before,after,rows,last} of changes){
    const survivor=before.pair[1-i];
    assert.ok(separation(survivor.pos,after.pair[0].pos)<1e-6,"Position jump on hire at "+frame);
    assert.ok(Math.abs(survivor.seat-after.pair[0].seat)<1e-6,"Pose jump on hire at "+frame);
    for(const {pair,team} of rows){
      assert.deepEqual(pair.map(p=>p.identity),[ids[1-i]]);
      assert.equal(team.filter(([id])=>id===ids[i]).length,1);
      assert.ok(team.every(([id])=>id!==ids[1-i]));
      if(["leave","done"].includes(survivor.phase))assert.ok(["leave","done"].includes(pair[0].phase));
    }
    if(!i)assert.equal(rows.at(-1).pair[0].phase,"service");
    assert.deepEqual(last.pair,[]);
    for(const id of ids)assert.equal(last.team.filter(([person])=>person===id).length,1);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}

function separation(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
// Closest point of the relative motion between frames catches a crossing
// that 4x playback could otherwise skip entirely.
function swept(a,b,c,d){
  const x=a[0]-b[0],z=a[1]-b[1],dx=c[0]-d[0]-x,dz=c[1]-d[1]-z;
  const s=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x+s*dx,z+s*dz);
}
function measure({speed,turn,rows,door}){
  let pair=Infinity,staff=Infinity,gate=Infinity,max=0;
  const phases=rows[0].pair.map(()=>[]),seats=[],cues=new Set();
  for(const [f,row] of rows.entries()){
    if(row.reply)cues.add("host/"+row.reply);
    for(const [i,p] of row.pair.entries()){
      const prev=rows[f-1]?.pair[i];
      if(p.phase!==prev?.phase)phases[i].push([p.phase,f]);
      if(p.phase==="service"&&p.seat>=.999&&!seats[i])seats[i]=f;
      if(p.gesture)cues.add(i+"/"+p.gesture);
      if(!p.visible)continue;
      if(prev?.visible)max=Math.max(max,separation(p.pos,prev.pos));
      if(p.phase==="queue")gate=Math.min(gate,separation(p.pos,door));
      for(const [id,x,z] of row.team){
        const old=rows[f-1]?.team.find(a=>a[0]===id);
        staff=Math.min(staff,prev?.visible&&old?swept(prev.pos,old.slice(1),p.pos,[x,z]):separation(p.pos,[x,z]));
      }
      if(i&&row.pair[0].visible){
        const old=rows[f-1]?.pair[0];
        pair=Math.min(pair,prev?.visible&&old?.visible?swept(prev.pos,old.pos,p.pos,row.pair[0].pos):separation(p.pos,row.pair[0].pos));
      }
    }
  }
  return {speed,turn,phases,seats,pair,staff,gate,max,cues:[...cues]};
}
