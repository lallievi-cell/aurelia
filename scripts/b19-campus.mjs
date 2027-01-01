import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {coffee} from "./b19-fixture.mjs";
import {STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";
import {CUP_RADIUS} from "../src/tycoon/art/cafeCup.ts";

const audit=process.argv.includes("--audit"),mobile=process.argv.includes("--mobile");
const out=process.argv.slice(2).find(arg=>!arg.startsWith("--"))??"test-results/b19-campus";
const games=coffee();
const cases=[["before","serving"],["open","free"],["busy","crowd"],["linger","pair"],["parallel","dual"]];
const errors=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const viewport=mobile?{width:390,height:844}:audit?{width:640,height:420}:{width:1280,height:800};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  page.setDefaultTimeout(180000);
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
  },games.serving);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  await page.evaluate(games=>{
    const c=window.probe,dt=1/30;
    const saved=games.serving;
    if(c.currentGame.week!==saved.week||c.currentGame.name!==saved.name||c.staffAgents.length!==saved.staff.length){
      throw Error("The booked save did not load");
    }
    const pos=a=>[a.group.position.x,a.group.position.z];
    const agent=a=>({id:a.id,pos:pos(a),cue:a.rig.root.userData.cafeGesture?.kind,
      seat:a.rig.root.userData.seatBlend??0,pending:a.routePlayback?.pending.length,
      stop:a.routePlayback?.stops?.[0]?.remaining,age:a.rig.root.userData.cafeGesture?.progress});
    const sample=()=>({
      people:c.staffAgents.map(agent),
      orders:c.cafeVisits.map(v=>({
        guest:v.guest.id,host:v.host.id,quick:v.quick,phase:v.phase,progress:v.progress,
        cup:v.cup.visible?v.cup.position.toArray():null,holder:v.cup.visible?v.cup.userData.holder:null,
        press:v.machine.root.getObjectByName("espresso-head").position.y,
        tray:v.counter.root.getObjectByName("quick-tray").position.z,
      })),
    });
    const advance=()=>c.updateAnimations(dt,c.workTime+dt);
    const step=n=>{for(let f=0;f<n;f++)advance();};
    const start=(from,to,speed)=>{
      c.stopCameraMotion();
      c.setPlayback(false,speed);
      c.update(games[from],null,null);
      c.setPlayback(true,speed);
      c.update(games[to],null,null);
    };
    window.run=(from,to,speed=1,change=false)=>{
      const save=JSON.stringify(games[to]);
      if(from)start(from,to,speed);
      else c.setPlayback(true,speed);
      const routes=c.cafeVisits.map(v=>({guest:v.guest.id,host:v.host.id,room:v.roomId,quick:v.quick,
        chair:v.route.chair,exchange:v.route.exchange,order:v.route.order,hand:v.route.hand,timing:v.timeline}));
      const rows=[sample()],paused=new Set();
      for(let f=0;f<360/speed;f++){
        if(change&&f===70)c.setPlayback(true,4);
        if(change&&f===78)c.setPlayback(true,2);
        advance();
        const row=sample();
        rows.push(row);
        const stage=row.orders.map(p=>p.phase).join("/");
        if(!change&&!paused.has(stage)){
          c.setPlayback(false,speed);
          c.updateAnimations(.5,c.workTime+.5);
          if(JSON.stringify(sample())!==JSON.stringify(row))throw Error(to+" moved during pause in "+stage);
          paused.add(stage);
          c.setPlayback(true,speed);
        }
      }
      c.setPlayback(false,speed);
      if(JSON.stringify(games[to])!==save)throw Error(to+": mutated save");
      return {from,to,speed,rows,routes};
    };
    window.interrupt=(from,to,frame,after)=>{
      start(from,to,1);
      step(frame);
      const current=c.cafeVisits[0];
      const before=sample();
      c.update(games[after],null,null);
      const change=sample();
      step(300-frame);
      c.setPlayback(false,1);
      return {to,after,before,change,last:sample(),removed:!current.cup.parent,
        tables:c.propsGroup.getObjectsByProperty("name","aurelia-cafe-table").length};
    };
    window.select=(from,to,frame)=>{
      start(from,to,1);
      step(frame);
      const before=sample(),v=c.cafeVisits[0];
      c.update(games[to],v.roomId,null);
      c.rotateView(1);
      c.advanceCameraMotion(performance.now()+1000);
      const selected=sample();
      c.rotateView(-1);
      c.advanceCameraMotion(performance.now()+1000);
      c.update(structuredClone(games[to]),null,null);
      const rebuilt=sample();
      step(360-frame);
      c.setPlayback(false,1);
      return {to,before,selected,rebuilt,last:sample()};
    };
    window.capture=(from,to,frame)=>{
      start(from,to,1);
      step(frame);
      c.setPlayback(false,1);
      const v=c.cafeVisits[0];
      const room=games[to].rooms.find(r=>r.id===v.roomId);
      c.camTarget.copy(c.staffWorld({c:room.c+(room.w-1)/2,r:room.r+.59}));
      c.camTarget.y=.8;
      c.setZoomSpan(9);
      c.updateCameraPosition();
      return c.renderedFrames;
    };
    window.inspect=()=>{
      const v=c.cafeVisits[0],{cup}=v;
      if(c.renderer.getContext().isContextLost())throw Error("Lost WebGL");
      if(c.staffGlb.stats().instances!==c.staffAgents.length)throw Error("Unexpected staff count");
      const people=[v.host,v.guest].map(a=>{
        const inst=c.staffGlb.instances.get(a.id);
        if(!inst.root.parent||!inst.root.position.equals(a.group.position))throw Error(a.id+" GLB outside frame");
        const gap=bone=>inst.skeleton.getBoneByName(bone).getWorldPosition(c.camTarget.clone()).distanceTo(cup.position);
        const finger=Math.min(gap("FingersL"),gap("FingersR"));
        return {id:a.id,clip:inst.currentClip,finger,hand:Math.min(gap("HandL"),gap("HandR")),lip:gap("Mouth")};
      });
      return {phase:v.phase,holder:cup.userData.holder,cup:cup.visible,
        cups:c.propsGroup.getObjectsByProperty("name","aurelia-cafe-cup").length,people};
    };
  },games);
  const runs=await page.evaluate(cases=>[window.run(null,"serving"),...cases.map(args=>window.run(...args)),
    ...[2,4].flatMap(speed=>cases.slice(0,2).map(([a,b])=>window.run(a,b,speed)))],cases);
  await writeFile(out+"/metrics.json",JSON.stringify(runs));
  for(const run of runs)console.log(JSON.stringify(measure(run)));
  const moment=(run,phase,t=.5)=>{
    const index=run.rows.findIndex(r=>r.orders[0]?.phase===phase);
    const end=run.rows.findLastIndex(r=>r.orders[0]?.phase===phase);
    assert.ok(index>=0,"No "+phase+" in "+run.to);
    return Math.round(index+(end-index)*t);
  };
  const [,quick,free]=runs;
  const trials=await page.evaluate(({interrupt,select})=>({
    interruptions:interrupt.map(x=>window.interrupt(...x)),
    redraws:select.map(x=>window.select(...x)),
    changed:window.run("before","serving",1,true),
  }),{
    interrupt:[[quick,"closed","handoff"],[quick,"unassigned","sip"],[quick,"off","brew"],[free,"freeClosed","carry"]]
      .map(([r,key,phase])=>[r.from,r.to,moment(r,phase),key]),
    select:[quick,free].flatMap(r=>["brew","handoff","sip"].map(p=>[r.from,r.to,moment(r,p)])),
  });
  await page.emulateMedia({reducedMotion:"reduce"});
  const reduced=await page.evaluate(cases=>cases.map(args=>window.run(...args)),cases.slice(0,2));
  await page.emulateMedia({reducedMotion:"no-preference"});
  await writeFile(out+"/trials.json",JSON.stringify({...trials,reduced}));
  const snapshots=[];
  for(const run of [quick,free]){
    // Measure both sides of the actual change of hands, even if timing changes.
    const pass=run.rows.findIndex(row=>row.orders[0]?.holder==="guest");
    assert.ok(pass>0);
    for(const [phase,f,holder,suffix] of [
      ["handoff",pass-1,"barista",run===quick?"":"-barista"],
      ["handoff",pass,"guest",run===quick?"-guest":""],
      ["sip",moment(run,"sip"),"guest",""],
    ]){
      const previous=await page.evaluate(args=>window.capture(...args),[run.from,run.to,f]);
      await page.waitForFunction(f=>window.probe.renderedFrames>f,previous);
      const shot=await page.evaluate(()=>window.inspect());
      assert.deepEqual([shot.phase,shot.holder],[phase,holder]);
      console.log(run.to,f,JSON.stringify(shot));
      snapshots.push({...shot,frame:f,scenario:run.to});
      if(!audit){
        await page.screenshot({path:out+"/"+run.to+"-"+phase+suffix+".png",animations:"disabled",timeout:60000});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
    }
  }
  await writeFile(out+"/snapshots.json",JSON.stringify(snapshots));
  for(const shot of snapshots){
    assert.ok(shot.cup&&shot.cups===1);
    if(shot.phase==="handoff"){
      for(const person of shot.people)assert.ok(Math.abs(person.finger-CUP_RADIUS)<.025,
        shot.scenario+" frame "+shot.frame+" "+person.id+" finger misses cup ("+person.finger+")");
    }else{
      assert.equal(shot.phase,"sip");
      assert.equal(shot.people[1].clip,"Sit");
      assert.equal(shot.holder,"guest");
      assert.ok(shot.people[1].lip<.14);
    }
  }
  assert.ok(runs[0].rows.every(r=>r.orders.every(o=>o.phase==="idle"&&!o.cup)),"Reload repeated a booking");
  // Change speed while ordering, then during the carry. The rest clock
  // must still match the exact same instant of the 1x booking.
  for(const [f,row] of trials.changed.rows.entries()){
    const frame=f<=70?f:f<=78?70+(f-70)*4:102+(f-78)*2;
    const earlier=quick.rows[frame]?.orders[0];
    if(!earlier)break;
    const now=row.orders[0];
    assert.equal(now.phase,earlier.phase);
    if(now.phase!=="done")assert.ok(Math.abs(now.progress-earlier.progress)<1e-6);
  }
  for(const run of runs.slice(1)){
    const report=measure(run);
    assert.ok(report.min>=STAFF_SEPARATION);
    assert.ok(report.inside>=STAFF_SEPARATION);
    assert.ok(report.max<=.35*run.speed);
    const scheduled=Object.keys(games[run.to].productionReport.staffLoungeVisits);
    assert.deepEqual(run.routes.filter(v=>v.quick).map(v=>v.guest).sort(),scheduled.sort());
    assert.equal(run.routes.length,run.to==="dual"?2:1);
    for(const [i,v] of run.routes.entries()){
      const orders=run.rows.map(r=>r.orders[i]);
      assert.ok(v.chair&&v.exchange);
      assert.ok(orders.every(o=>o.tray===-.013),"walked handoff must leave the tray parked");
      assert.ok(orders.some(o=>o.phase==="brew"&&o.press<1.12),"the press must engage during brewing");
      assert.ok(orders.every(o=>o.phase==="brew"||o.press===1.132),"the press must return after brewing");
      assert.equal(orders[300/run.speed].phase,"done");
      if(v.quick){
        const rest=games[run.to].productionReport.staffLoungeVisits[v.guest].rest;
        const frames=orders.findIndex(o=>o.phase==="done")-orders.findIndex(o=>o.phase==="approach");
        assert.ok(Math.abs(frames-300*rest/run.speed)<=1,"Booking duration changed");
      }
      if(run.speed===1){
        const stages=report.phases[i].map(([stage])=>stage).filter(s=>s!=="idle");
        assert.deepEqual(stages,["approach","order","brew","deliver","handoff","carry","sit","sip","rise","exit","done"]);
      }
      const holders=orders.map(o=>o.holder).filter((h,j)=>h&&h!==orders[j-1]?.holder);
      assert.deepEqual(holders,["barista","guest"]);
      const pass=orders.findIndex(o=>o.holder==="guest");
      const a=orders[pass-1],b=orders[pass];
      assert.equal(a.holder,"barista");
      assert.equal(b.phase,"handoff");
      assert.ok(Math.hypot(...a.cup.map((x,j)=>x-b.cup[j]))<=CUP_RADIUS,"Cup jumped at handoff");
      assert.ok(orders.some(o=>o.phase==="sip"&&o.holder==="guest"));
    }
  }
  for(const {change,last,tables,removed} of trials.interruptions){
    assert.deepEqual([change.orders,last.orders,tables,removed],[[],[],0,true]);
    assert.ok(change.people.every(p=>!p.cue));
  }
  for(const {before,selected,rebuilt,last} of trials.redraws){
    assert.deepEqual(before,selected);
    assert.deepEqual(before.orders,rebuilt.orders);
    assert.equal(last.orders[0].phase,"done");
  }
  for(const {rows,routes} of reduced){
    assert.ok(rows.every(r=>r.people.every(p=>!p.cue)&&r.orders.every(o=>!o.cup)));
    assert.ok(rows.every(r=>r.orders.every(o=>o.tray===-.013&&o.press===1.132)));
    assert.ok(rows.some(r=>r.people.find(p=>p.id===routes[0].guest).seat===1));
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}

function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
// Evaluate the entire relative segment, including between frames at 4x.
function swept(a,b,previous){
  if(!previous)return distance(a.pos,b.pos);
  const [ax,az]=previous.people.find(p=>p.id===a.id).pos;
  const [bx,bz]=previous.people.find(p=>p.id===b.id).pos;
  const x=ax-bx,z=az-bz,dx=a.pos[0]-b.pos[0]-x,dz=a.pos[1]-b.pos[1]-z;
  const s=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x+s*dx,z+s*dz);
}
function measure({from,to,speed,rows,routes}){
  let min=Infinity,inside=Infinity,at,max=0,hop;
  const phases=routes.map(()=>[]);
  for(const [f,row] of rows.entries()){
    for(const [i,order] of row.orders.entries()){
      if(order.phase!==rows[f-1]?.orders[i]?.phase)phases[i].push([order.phase,f]);
      for(const id of [order.guest,order.host]){
        const a=row.people.find(p=>p.id===id);
        const prev=rows[f-1]?.people.find(p=>p.id===id);
        const d=prev?distance(a.pos,prev.pos):0;
        if(d>max){max=d;hop=[f,id,order.phase];}
        for(const b of row.people)if(a!==b){
          const gap=swept(a,b,rows[f-1]);
          if(!["idle","done"].includes(order.phase))inside=Math.min(inside,gap);
          if(gap<min){min=gap;at=[f,a.id,b.id,order.phase];}
        }
      }
    }
  }
  return {from,to,speed,min,inside,at,max,hop,turns:routes.map(r=>[r.guest,r.host,r.exchange,!!r.chair]),phases};
}
