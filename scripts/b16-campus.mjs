import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
import {passages,traffic} from "./b16-traffic-fixture.mjs";
import {STAFF_SEPARATION} from "../src/tycoon/art/staffStance.ts";
import {ROOM_TILE_SIZE} from "../src/tycoon/engine/interiorGeometry.ts";

// --baseline measures pre-B16 overlap without expecting the new gestures.
// --audit runs all measurements without capturing five additional screenshots.
const audit=process.argv.includes("--audit"),baseline=process.argv.includes("--baseline");
const games=traffic(),out=process.argv[2]||"test-results/b16-campus";
const errors=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:audit?{width:640,height:420}:{width:1280,height:800},deviceScaleFactor:1});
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
  },games.base);
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.probe?.renderedFrames>1&&window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  await page.evaluate(games=>{
    const c=window.probe;
    const dt=1/30,flat=p=>[p.x,p.z];
    const sample=()=>c.staffAgents.map(a=>({
      id:a.id,pos:flat(a.group.position),centre:flat(a.currentPos),cell:a.routePlayback.cell,
      pending:a.routePlayback.pending.length,clock:a.traffic?.clock,pose:a.rig.root.userData.intention,
      signal:a.rig.root.userData.passing?.kind,settled:a.currentPos.distanceTo(c.staffStation(a.presentation))<.01,
    }));
    window.run=(from,to,speed,frames,show=false,changeSpeed=false)=>{
      c.stopCameraMotion();
      c.setPlayback(false,speed);
      c.update(games[from],null,null);
      c.setPlayback(true,speed);
      c.update(games[to+"Order"],null,null);
      c.update(games[to],null,null);
      const holds=c.staffAgents.flatMap(a=>a.traffic?.plan.holds.map(h=>({id:a.id,...h}))??[]);
      const rows=[sample()];
      const pauseAt=Math.ceil(12/speed);
      for(let f=1;f<=frames;f++){
        if(changeSpeed&&f===15)c.setPlayback(true,4);
        if(changeSpeed&&f===23)c.setPlayback(true,2);
        c.updateAnimations(dt,c.workTime+dt);
        if(show){
          const cast=c.staffAgents.map(a=>({id:a.id,name:games[to].staff.find(s=>s.id===a.id).name,role:a.role,group:a.group,rig:a.rig,gait:a.gait}));
          c.staffGlb.update(cast,dt,false,c.playbackRate,c.camera);
        }
        rows.push(sample());
        if(f===pauseAt){
          c.setPlayback(false,speed);
          c.updateAnimations(.5,c.workTime+.5);
          if(JSON.stringify(sample())!==JSON.stringify(rows.at(-1)))throw Error("Movement during pause");
          c.setPlayback(true,speed);
        }
      }
      c.setPlayback(false,speed);
      return {from,to,speed,holds,rows};
    };
    window.capture=(from,to,frame)=>{
      c.camTarget.copy(c.staffWorld({c:3,r:to==="crossing"?4:2.5}));
      c.camTarget.y=.85;
      c.setZoomSpan(to==="crossing"?8.5:10);
      c.updateCameraPosition();
      window.run(from,to,1,frame,true);
      c.frameDirty=true;
      return c.renderedFrames;
    };
  },games);
  const runs=await page.evaluate(passages=>{
    const all=[];
    for(const speed of [1,2,4])for(const [from,to] of passages){
      all.push(window.run(from,to,speed,Math.ceil(180/speed)));
    }
    return all;
  },passages);
  for(const run of runs){
    run.result=measure(run);
    console.log(JSON.stringify(run.result));
  }
  await writeFile(out+"/metrics.json",JSON.stringify(runs));
  const replay=await page.evaluate(()=>window.run("pair","exchange",1,60));
  const track=({rows})=>rows.slice(0,61).map(row=>row.filter(a=>["p3","p5"].includes(a.id)).map(a=>[a.id,...a.pos,a.pending,a.signal]));
  assert.deepEqual(track(replay),track(runs[0]),"a replay must retrace the same paths");
  if(!baseline){
    const changed=measure(await page.evaluate(()=>window.run("crowd","back",1,120,false,true)));
    assert.ok(changed.last<runs.find(r=>r.to==="back"&&r.speed===1).result.last);
    assert.ok(changed.swept>=STAFF_SEPARATION&&changed.roomMin>=STAFF_SEPARATION);
    console.log("speed change 1x-4x-2x",JSON.stringify(changed));
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  const reduced=await page.evaluate(()=>window.run("pair","exchange",1,180));
  assert.deepEqual(measure(reduced).signals,[]);
  assert.deepEqual(track(reduced).flat().map(r=>r.slice(0,4)),track(replay).flat().map(r=>r.slice(0,4)));
  await page.emulateMedia({reducedMotion:"no-preference"});
  if(!audit){
    for(const [from,to] of passages){
      const frame=await page.evaluate(args=>window.capture(...args),[from,to,to==="crossing"?23:31]);
      await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      await page.screenshot({path:out+"/"+to+".png",animations:"disabled",timeout:60000});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
        !window.probe.renderer.getContext().isContextLost()));
    }
  }
  if(!baseline){
    const model=load("src/tycoon/model.ts"),{setupPilot}=load("src/tycoon/engine/simulator.ts");
    const {game}=setupPilot(model.newGame("Officina","sintesi",2));
    game.tech.push("acquisti");
    const from=model.acceptOffer(game,game.offers.find(o=>!o.intro).id),to=model.tick(from);
    assert.equal(to.productionReport.supplies.length,1);
    const trips=await page.evaluate(({from,to,reset})=>{
      const c=window.probe;
      return [0,1,2,4].map(speed=>{
        c.setPlayback(false,1);c.update(structuredClone(reset),null,null);c.update(structuredClone(from),null,null);
        c.setPlayback(!!speed,speed||1);c.update(structuredClone(to),null,null);
        const m=c.activityMotions.find(m=>m.kind==="transfer");
        if(!m)throw Error("No cart for supply at "+speed+"×");
        const snap=()=>JSON.stringify([m.age,m.object.position,m.object.rotation.y,m.crossing.clock,m.object.visible]);
        let min=Infinity,frames=0;
        for(let i=0;i<420&&c.activityMotions.includes(m);i++){
          if(!i||frames===1){
            c.setPlayback(false,speed||1);
            const before=snap();c.updateAnimations(.5,c.workTime+.5);
            if(before!==snap())throw Error("Cart changed while paused");
            c.setPlayback(true,speed||1);
          }
          // A slow frame must not advance walkers ahead of a cart whose
          // reservation was made in the same corridor clock.
          const clock=m.crossing.clock;
          const flows=c.staffAgents.filter(a=>a.traffic&&a.routePlayback.pending.length).map(a=>[a.traffic,a.traffic.clock]);
          c.updateAnimations(1/60,c.workTime+1/60,i%3===0?.23:1/60);
          for(const [flow,from] of flows)if(Math.abs((flow.clock-from)-(m.crossing.clock-clock))>1e-7)
            throw Error("Cart and pedestrian clocks diverged");
          if(!m.object.visible)continue;
          frames++;
          const {x,z}=m.object.position;
          for(const pos of c.trafficPositions())min=Math.min(min,Math.hypot(pos.x-x,pos.z-z));
        }
        c.setPlayback(false,1);
        return {speed,frames,min,done:!c.activityMotions.includes(m)};
      });
    },{from,to,reset:games.base});
    console.log("Supply route",trips);
    for(const trip of trips)assert.ok(trip.done&&trip.frames>1&&trip.min>.68);
  }
  assert.deepEqual(errors,[]);
  if(!baseline){
    assert.deepEqual(runs.filter(r=>r.result.tight>0||r.result.swept<STAFF_SEPARATION-1e-8||r.result.roomMin<STAFF_SEPARATION-1e-8).map(r=>r.result),[],"overlapping travellers");
    for(const run of runs){
      if(run.to==="exchange")assert.ok(["greet","thank"].every(g=>run.result.signals.includes(g)));
      if(run.to==="back")assert.ok(run.result.signals.includes("yield"));
      if(run.to==="crossing"){
        const wait=run.holds.find(h=>h.reason==="crossing");
        assert.ok(wait&&run.rows.some(row=>row.some(a=>a.id===wait.id&&a.pose==="yield")));
      }
    }
  }
}finally{await browser.close();}

// Include every pair on a journey while either still has a route to finish.
// Also isolate samples with both rendered centres on real corridor tiles.
function measure({to,speed,rows,holds}){
  const g=games[to],motion=g.staffMotion;
  const ids=g.staff.filter(s=>motion[s.id].traversed.length>1).map(s=>s.id);
  const corridor=([x,z])=>g.tiles[Math.floor(z/ROOM_TILE_SIZE+g.tiles.length/2)]?.[
    Math.floor(x/ROOM_TILE_SIZE+g.tiles[0].length/2)]?.corridor;
  let min=Infinity,swept=Infinity,who,tight=0,frame=0,last=0,corridorMin=Infinity,corridorTight=0;
  const signals=new Set();
  let samples=0,roomMin=Infinity,arrived=false;
  for(const id of ids){
    const first=rows[0].find(a=>a.id===id),end=rows.at(-1).find(a=>a.id===id);
    assert.deepEqual(first.cell,motion[id].traversed[0]);
    assert.equal(first.pending,motion[id].traversed.length-1);
    assert.deepEqual(end.cell,motion[id].cell);
    assert.ok(!end.pending&&end.settled,to+" "+id+" did not settle");
  }
  for(const [f,row] of rows.entries()){
    const people=row.filter(a=>ids.includes(a.id));
    if(!arrived){
      // Check the approach inside the rooms, including colleagues already
      // standing at the destination and the last step after path playback.
      for(const [i,a] of row.entries())for(const b of row.slice(i+1)){
        roomMin=Math.min(roomMin,Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1]));
      }
      arrived=people.every(a=>a.settled&&!a.pending);
    }
    for(const [i,a] of people.entries()){
      if(a.signal)signals.add(a.signal);
      for(const b of people.slice(i+1)){
        const prev=rows[f-1];
        if(prev?.some(p=>(p.id===a.id||p.id===b.id)&&p.pending)){
          swept=Math.min(swept,sweptSeparation(a,b,prev));
        }
        if(!(a.pending||b.pending))continue;
        samples++;last=f;
        const d=Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1]);
        assert.ok(Number.isFinite(d));
        if(d<min){min=d;frame=f;who=[a.id,b.id];}
        if(d<STAFF_SEPARATION-1e-8)tight++;
        if(corridor(a.pos)&&corridor(b.pos)){
          corridorMin=Math.min(corridorMin,d);
          if(d<STAFF_SEPARATION-1e-8)corridorTight++;
        }
      }
    }
  }
  assert.ok(Number.isFinite(corridorMin));
  return {to,speed,min,swept,roomMin,frame,who,samples,tight,corridorMin,corridorTight,last,signals:[...signals],holds:holds.length};
}

// A fast pair could cross between samples at 4×. Measure the closest
// relative approach along the two straight segments joining adjacent frames.
function sweptSeparation(a,b,previous){
  const [ax,az]=previous.find(p=>p.id===a.id).pos;
  const [bx,bz]=previous.find(p=>p.id===b.id).pos;
  const x=ax-bx,z=az-bz,dx=a.pos[0]-b.pos[0]-x,dz=a.pos[1]-b.pos[1]-z;
  const t=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x+t*dx,z+t*dz);
}
