import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {campus,office,rooms,rearrange} from "./b10-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {welfareSeat} from "../src/tycoon/art/staffSeat.ts";
const model=load("src/tycoon/model.ts");
const ready=campus(),active=model.tick(ready);
const out=process.argv[2]||"test-results/b10-campus";
const audit=process.argv.includes("--audit");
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
    window.step=(dt=.1)=>{
      cam.updateAnimations(dt,cam.workTime+dt);
      const names=new Map(cam.currentGame.staff.map(s=>[s.id,s.name]));
      cam.staffGlb.update(cam.staffAgents.map(a=>({
        id:a.id,role:a.role,name:names.get(a.id),group:a.group,rig:a.rig,gait:a.gait
      })),dt,false,cam.playbackRate);
    };
  });

  async function capture(types){
    if(audit)return;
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

  async function replay(ticks,targets,untilSip){
    return page.evaluate(({ticks,targets,untilSip})=>{
      const cam=window.probe;
      const seen=new Set(),walking=new Set(),pairs=new Set(),grips={};
      const tracked=targets.map(t=>{
        const agent=cam.staffAgents.find(a=>a.id===t.id);
        const room=cam.buildingsGroup.children.find(o=>o.userData.roomId===t.roomId);
        const root=room.children.find(c=>c.userData.equipmentSlot===t.stationIndex);
        if(!root||!agent)throw Error("Missing station or participant "+t.id);
        return {...t,agent,root};
      });
      const coffee=cam.cafeVisits?.find(v=>v.quick);
      const snapshot=()=>JSON.stringify([tracked.map(t=>[t.agent.group.position,t.agent.rig.root.userData.seatBlend,
        t.agent.rig.root.userData.counterBlend,t.agent.routePlayback]),coffee&&[coffee.progress,coffee.phase,
        coffee.cup.position,coffee.cup.visible,coffee.cup.userData.holder]]);
      const handoff=new Set();
      const world=object=>object.getWorldPosition(cam.camTarget.clone());
      function contact(visit){
        const {guest,host,cup,route,phase}=visit;
        const t=guest.rig.root.userData.cafeGesture?.progress;
        if(!["handoff","sip"].includes(phase)||!(t>=.41&&t<=.59))return false;
        if(!cup.visible||cam.propsGroup.getObjectsByProperty("name","aurelia-cafe-cup").length!==1)throw Error("Expected one shared cup");
        const centre=world(cup);
        for(const actor of phase==="handoff"?[guest,host]:[guest]){
          const inst=cam.staffGlb.instances.get(actor.id);
          if(!inst?.root.parent||inst.root.position.distanceTo(actor.group.position)>.001||
            inst.clone.getObjectByName("seat-cup")?.visible)throw Error("Wrong GLB or duplicate cup "+actor.id);
          const bone=id=>world(inst.skeleton.getBoneByName(id));
          const hand=Math.min(bone("FingersL").distanceTo(centre),bone("FingersR").distanceTo(centre));
          if(phase==="handoff"){
            const holder=t<.5?"barista":"guest";
            if(cup.userData.holder!==holder)throw Error("Wrong cup owner "+holder);
            handoff.add(holder);
            const socket=actor===guest?route.order:route.hand;
            if(actor.group.position.distanceTo(socket)>.015)throw Error("Missed handover mark "+actor.id);
            grips.pass=Math.max(grips.pass??0,hand);
          }else{
            const u=guest.rig.root.userData;
            if(cup.userData.holder!=="guest"||!route.chair||u.seatKind!=="poltrona"||u.seatBlend<.999||
                guest.group.position.distanceTo(route.chair)>.015||Math.cos(guest.group.rotation.y-route.angle)<.99){
              throw Error("Missed bistro seat "+actor.id);
            }
            const lip=cup.worldToLocal(bone("Mouth"));
            const rim=Math.hypot(Math.hypot(lip.x,lip.z)-.072,lip.y-.067);
            grips.rim=Math.min(grips.rim??Infinity,rim);
            grips.drink=Math.max(grips.drink??0,hand);
          }
        }
        return phase==="sip"&&t>=.47;
      }
      cam.setPlayback(true,1);
      let present,elapsed=0;
      for(;elapsed<ticks;){
        // Sample the cup closely on both sides of the transfer. Away from
        // it use the normal 100 ms regression step, clipping at each cut.
        const stride=Math.min(ticks-elapsed,coffee&&["deliver","handoff","sip"].includes(coffee.phase)?1:4);
        window.step(stride/40);
        elapsed+=stride;
        present=new Set();
        const sip=coffee&&contact(coffee);
        for(const {agent,id,root,x,z,yaw,kind,seat} of tracked){
          const u=agent.rig.root.userData;
          if(u.pose==="walking")walking.add(id);
          if(agent.seatApproach&&!agent.seatApproach.route)throw Error("Blocked approach "+id+" "+kind);
          if(kind==="banco-rapido"&&coffee){
            if(coffee.guest!==agent||!coffee.route.exchange)throw Error("Wrong quick break occupant");
            if(sip){present.add(id);seen.add(id);}
            continue;
          }
          // By the time the guest drinks, the barista has put the cup
          // down and returned to the espresso machine. The active brewing
          // pose is checked independently in the normal counter branch.
          if(kind==="espresso"&&sip){
            const brewer=cam.staffGlb.instances.get(id);
            if(agent!==coffee.host||!brewer?.root.parent||
              brewer.root.position.distanceTo(coffee.route.service[0])>.015){
              throw Error("Barista did not return to the espresso machine");
            }
            present.add(id);
            continue;
          }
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
        if(untilSip&&(coffee?sip:elapsed===128))break;
      }
      cam.setPlayback(false,1);
      const paused=snapshot();
      window.step();
      if(snapshot()!==paused)throw Error("Visit changed while paused");
      return {seen:[...seen],walking:[...walking],pairs:[...pairs],present:[...present],grips,
        elapsed,handoff:[...handoff],coffee:!!coffee};
    },{ticks,targets,untilSip});
  }

  const maximum={};
  for(const turn of [null,1,2,3]){
    const start=turn===null?ready:rearrange(campus(turn),turn);
    if(turn!==null)start.name+=" · rotation "+turn;
    const week=turn===null?active:model.tick(start);
    await scene(start,"idle");
    await scene(week,"working");
    const targets=reservations(week);
    const seen=new Set(),walking=new Set(),pairs=new Set();
    // Display each service at the peak of its own reservation. All three
    // captures belong to the same simulated week and the same GLB instances.
    let elapsed=0;
    const moments=turn===null?[[185,"cafe"],[188,"arcade"],[300,"wellness"],[468,null]]
      :[[300,"cafe"],[468,null]];
    for(const [end,type] of moments){
      const result=await replay(end-elapsed,targets,type==="cafe");
      elapsed+=result.elapsed;
      if(type==="cafe"&&result.coffee){
        console.log("B10 coffee",turn,elapsed/40,result.handoff,result.grips);
        assert.deepEqual(result.handoff,["barista","guest"]);
        assert.ok(result.grips.pass<.13&&result.grips.drink<.13&&result.grips.rim<.035);
      }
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
    assert.deepEqual(pairs,new Set(["cabinato","tavolo-gioco"]),"Simultaneous players, turn "+turn);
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
