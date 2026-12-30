import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {campus,office,rooms,rearrange} from "./b10-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {welfareSeat} from "../src/tycoon/art/staffSeat.ts";
const model=load("src/tycoon/model.ts");
const ready=campus(),active=model.tick(ready);
const out=process.argv[2]||"test-results/b10-campus";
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
  // Expose an accelerated clock only on this Playwright page. Feed both the
  // procedural pose and the visible GLB the same step, including paused frames.
  await page.evaluate(()=>{
    const cam=window.probe;
    window.step=()=>{
      cam.updateAnimations(.1,cam.workTime+.1);
      const names=new Map(cam.currentGame.staff.map(s=>[s.id,s.name]));
      cam.staffGlb.update(cam.staffAgents.map(a=>({
        id:a.id,role:a.role,name:names.get(a.id),group:a.group,rig:a.rig,gait:a.gait
      })),.1,false,cam.playbackRate);
    };
  });

  async function capture(types){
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
          cam.camTarget.copy(center);
          cam.camTarget.y=.8;
          const large=type!=="cafe";
          cam.setZoomSpan(mobile?(large?16:14):(large?7.4:6.7));
          cam.updateCameraPosition();
          return cam.renderedFrames;
        },{mobile,type});
        await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
        await page.screenshot({path:out+"/"+width+"-"+turn+"-"+type+".png",animations:"disabled"});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
    }

    await page.evaluate(()=>{
      const cam=window.probe;
      cam.rotateView(1);
      cam.advanceCameraMotion(performance.now()+2000);
    });
  }

  async function scene(game,state){
    await page.evaluate(({game,state,rooms})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      cam.setPlayback(state==="working",1);
      cam.update(game,null,null);
      const models=new Set();
      for(const type of rooms){
        const room=game.rooms.find(r=>r.type===type);
        const shell=cam.buildingsGroup.children.find(o=>o.userData.roomId===room.id);
        for(const [index,slot] of room.slots.entries()){
          const id=slot.item.defId;
          const item=cam.starterArt.find(a=>a.id===id&&a.asset.root.parent===shell);
          if(item?.asset.root.userData.equipmentSlot!==index)throw Error("Missing model "+id);
          const turn=slot.item.floorPose?.turn??0;
          if(Math.cos(item.asset.root.rotation.y+turn*Math.PI/2)<.999)throw Error("Wrong orientation for "+id);
          if(item.activity!==state)throw Error(id+" "+item.activity+" instead of "+state);
          models.add(id);
        }
      }
      if(models.size!==6)throw Error("Wrong number of stations");
      cam.setPlayback(false,1);
    },{game,state,rooms});
  }

  function reservations(week){
    const targets=[];
    for(const [id,visit] of Object.entries(week.productionReport.staffLoungeVisits)){
      const kind=week.rooms.find(r=>r.id===visit.roomId).slots[visit.stationIndex].item.defId;
      targets.push({id,...visit,kind,...welfareSeat(kind,visit.seat)});
    }
    const cafe=office(week,"cafe"),wellness=office(week,"wellness");
    const barista=week.staff.find(s=>s.roomId===cafe.id),guest=week.staff.find(s=>s.roomId===wellness.id);
    targets.push({id:barista.id,roomId:cafe.id,stationIndex:0,kind:"espresso",x:0,z:.83,yaw:Math.PI});
    targets.push({id:guest.id,roomId:wellness.id,stationIndex:1,kind:"recovery",x:-.13,z:.28,yaw:0});
    assert.equal(targets.length,7);
    return targets;
  }

  async function replay(frames,targets){
    return page.evaluate(({frames,targets})=>{
      const cam=window.probe;
      const seen=new Set(),walking=new Set(),pairs=new Set(),grips={};
      const tracked=targets.map(t=>{
        const agent=cam.staffAgents.find(a=>a.id===t.id);
        const room=cam.buildingsGroup.children.find(o=>o.userData.roomId===t.roomId);
        const root=room.children.find(c=>c.userData.equipmentSlot===t.stationIndex);
        if(!root||!agent)throw Error("Missing station or participant "+t.id);
        return {...t,agent,root};
      });
      const snapshot=()=>JSON.stringify(tracked.map(t=>[t.agent.group.position,t.agent.rig.root.userData.seatBlend,
        t.agent.rig.root.userData.counterBlend,t.agent.routePlayback]));
      cam.setPlayback(true,1);
      let present;
      for(let frame=0;frame<frames;frame++){
        window.step();
        present=new Set();
        for(const {agent,id,root,x,z,yaw,kind,seat} of tracked){
          const u=agent.rig.root.userData;
          if(u.pose==="walking")walking.add(id);
          if(agent.seatApproach&&!agent.seatApproach.route)throw Error("Blocked approach "+id+" "+kind);
          const activity=kind==="recovery"?"recover":kind==="tavolo-gioco"?"play":null;
          if(activity){
            if(!(u.seatBlend>=.999))continue;
            if(u.seatKind!==kind||u.seatedActivity!==activity)throw Error("Wrong seat pose "+id+" "+kind);
          }else{
            if(!(u.counterBlend>=.999))continue;
            if(u.counterKind!==kind)throw Error("Wrong standing interaction "+id+" "+kind);
          }
          const local=root.worldToLocal(agent.group.getWorldPosition(cam.camTarget.clone()));
          if(Math.hypot(local.x-x,local.z-z)>.015||Math.cos(agent.group.rotation.y-root.rotation.y-yaw)<.99){
            throw Error("Alignment "+kind+" "+id+" at "+local.toArray());
          }
          const clone=cam.staffGlb.instances.get(id).clone;
          const cup=clone.getObjectByName("seat-cup");
          if(kind==="banco-rapido"&&!cup?.visible)throw Error("Missing cup on "+id);
          if(kind==="cabinato"||kind==="tavolo-gioco"){
            // Compare the visible fingers with this player's moving control in
            // station space. A correct pivot alone cannot prove hand contact.
            const color=seat===0?"cyan":"coral";
            const contact=(side,part,height)=>{
              const hand=clone.getObjectByName("Fingers"+side);
              const p=root.worldToLocal(hand.getWorldPosition(cam.camTarget.clone()));
              const target=root.getObjectByName(part+"-"+color).position.clone();
              target.y=height??target.y+.033; // Button surface follows the animated carriage.
              const distance=p.distanceTo(target);
              grips[part]=Math.max(grips[part]??0,distance);
            };
            if(kind==="cabinato"){
              contact("L","stick",1.142);
              contact("R","button");
            }else contact("R","pawn",.764);
          }
          present.add(id);
          seen.add(id);
        }
        for(const {id,partnerId,kind} of tracked)if(present.has(id)&&present.has(partnerId))pairs.add(kind);
      }
      cam.setPlayback(false,1);
      const paused=snapshot();
      window.step();
      if(snapshot()!==paused)throw Error("Visit changed while paused");
      return {seen:[...seen],walking:[...walking],pairs:[...pairs],present:[...present],grips};
    },{frames,targets});
  }

  const maximum={};
  for(const turn of [null,1,2,3]){
    const start=turn===null?ready:rearrange(campus(turn),turn);
    const week=turn===null?active:model.tick(start);
    await scene(start,"idle");
    await scene(week,"working");
    const targets=reservations(week);
    const seen=new Set(),walking=new Set(),pairs=new Set();
    // Display each service at the peak of its own reservation. All three
    // captures belong to the same simulated week and the same GLB instances.
    for(const [frames,type] of [[32,"cafe"],[13,"arcade"],[30,"wellness"],[42,null]]){
      const result=await replay(frames,targets);
      for(const [part,d] of Object.entries(result.grips))maximum[part]=Math.max(maximum[part]??0,d);
      for(const id of result.seen)seen.add(id);
      for(const id of result.walking)walking.add(id);
      for(const kind of result.pairs)pairs.add(kind);
      if(turn===null&&type){
        for(const t of targets.filter(t=>t.roomId===office(week,type).id))assert.ok(result.present.includes(t.id),type+" "+t.id);
        console.log("B10",type,"in use");
        await capture([type]);
      }
    }
    assert.deepEqual(seen,new Set(targets.map(t=>t.id)));
    assert.deepEqual(pairs,new Set(["cabinato","tavolo-gioco"]));
    for(const t of targets)if(t.kind!=="espresso")assert.ok(walking.has(t.id),t.id);
    const next=model.tick(week),home=model.tick(next);
    await page.evaluate(({next,home,targets})=>{
      const cam=window.probe;
      function released(t){
        const agent=cam.staffAgents.find(a=>a.id===t.id);
        const clone=cam.staffGlb.instances.get(t.id).clone;
        const u=agent.rig.root.userData;
        if(agent.routePlayback.pending.length||u.seatBlend||u.counterBlend||clone.getObjectByName("seat-cup")){
          throw Error("Incomplete return or leftover cup on "+t.id);
        }
      }
      for(const t of targets)if(t.kind!=="recovery"&&t.kind!=="espresso")released(t);
      cam.setPlayback(true,1);
      for(const state of [next,home]){
        cam.update(state,null,null);
        for(let i=0;i<116;i++)window.step();
      }
      cam.setPlayback(false,1);
      for(const t of targets){
        released(t);
        const agent=cam.staffAgents.find(a=>a.id===t.id);
        if(agent.roomId!==home.staff.find(s=>s.id===t.id).roomId)throw Error("Wrong department "+t.id);
      }
    },{next,home,targets});
    console.log("B10",turn??"automatic",seen.size,"participants returned",maximum);
  }
  const stopped=structuredClone(active);
  for(const type of rooms)office(stopped,type).fault=1;
  await scene(stopped,"offline");
  await scene(ready,"idle");
  const point=await page.evaluate(()=>{
    const cam=window.probe;
    const root=cam.starterArt.find(a=>a.id==="cabinato").asset.root;
    const target=root.getWorldPosition(cam.camTarget.clone());
    target.y+=.75;
    cam.camTarget.copy(target);
    cam.updateCameraPosition();
    target.project(cam.camera);
    const r=cam.renderer.domElement.getBoundingClientRect();
    return [r.left+(1+target.x)*.5*r.width,r.top+(1-target.y)*.5*r.height];
  });
  await page.touchscreen.tap(...point);
  await page.waitForFunction(id=>window.probe.selectedRoomId===id,office(ready,"arcade").id,{timeout:45000});
  console.log("B10 mobile tap · arcade selected");
  for(const part of ["stick","button","pawn"])assert.ok(maximum[part]<=.06,part+" contact "+maximum[part]);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
