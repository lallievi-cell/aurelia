import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {campus,office,rooms,variants} from "./b9-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {welfareSeat} from "../src/tycoon/art/staffSeat.ts";
const model=load("src/tycoon/model.ts");
const ready=campus(),active=model.tick(ready);
const out=process.argv[2]||"test-results/b9-campus";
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

  async function capture(types,variant){
    // View the optional classroom desks from the side clear of the power room.
    const reverse=variant&&types.includes("classroom");
    const views=variant?[[390,reverse?3:0]]:[[1280,0],[390,0],[390,1],[390,2],[390,3]];
    for(const [width,turn] of views){
      if(turn)await page.evaluate(direction=>{
        const cam=window.probe;
        cam.rotateView(direction);
        cam.advanceCameraMotion(performance.now()+2000);
      },reverse?-1:1);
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
          const large=type!=="lounge";
          cam.setZoomSpan(mobile?(large?16:14):(large?7.4:6.7));
          cam.updateCameraPosition();
          return cam.renderedFrames;
        },{mobile,type});
        await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
        const label=variant?type+"-"+variant:type;
        await page.screenshot({path:out+"/"+width+"-"+turn+"-"+label+".png",animations:"disabled"});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
    }
    if(!variant||reverse)await page.evaluate(()=>{
      const cam=window.probe;
      cam.rotateView(1);
      cam.advanceCameraMotion(performance.now()+2000);
    });
  }
  async function scene(game,state){
    return page.evaluate(({game,state,rooms})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      cam.setPlayback(state==="working",1);
      cam.update(game,null,null);
      const items=[];
      for(const type of rooms){
        const room=game.rooms.find(r=>r.type===type);
        const shell=cam.buildingsGroup.children.find(o=>o.userData.roomId===room.id);
        for(const [index,slot] of room.slots.entries()){
          if(!slot.item)continue;
          const id=slot.item.defId;
          const station=cam.starterArt.find(a=>a.id===id&&a.asset.root.parent===shell);
          if(station?.asset.root.userData.equipmentSlot!==index)throw Error("Missing model "+id);
          const passive=type!=="classroom"&&index===(type==="canteen"?1:0);
          const expected=passive&&state==="working"?"idle":state;
          if(station.activity!==expected)throw Error(id+" "+station.activity+" instead of "+expected);
          items.push(id);
        }
      }
      cam.setPlayback(false,1);
      return items;
    },{game,state,rooms});
  }

  async function replay(frames,targets){
    return page.evaluate(({frames,targets})=>{
      const cam=window.probe;
      const seen=new Set(),props=new Set(),walking=new Set();
      const tracked=targets.map(t=>{
        const agent=cam.staffAgents.find(a=>a.id===t.id);
        const room=cam.buildingsGroup.children.find(o=>o.userData.roomId===t.roomId);
        const root=room.children.find(c=>c.userData.equipmentSlot===t.stationIndex);
        if(!root||!agent)throw Error("Missing station or participant "+t.id);
        return {...t,agent,root};
      });
      cam.setPlayback(true,1);
      for(let frame=0;frame<frames;frame++){
        window.step();
        for(const {agent,id,root,x,z,yaw,kind,seat} of tracked){
          const u=agent.rig.root.userData;
          if(u.pose==="walking")walking.add(id);
          if(agent.seatApproach&&!agent.seatApproach.route)throw Error("Blocked approach "+id+" "+kind);
          if(!(u.seatBlend>=.999))continue;
          if(kind!==u.seatKind||!u.seatedActivity)throw Error("Unexpected activity "+kind+" "+id);
          const local=root.worldToLocal(agent.group.getWorldPosition(cam.camTarget.clone()));
          let actualZ=z;
          if(kind==="tavolo-mensa"){
            // During the final slide the hips already carry full weight.
            // Compare against the actual rendered instance, then require
            // the actor and chair to return to the table before counting it.
            const chairs=root.children.find(c=>c.isInstancedMesh&&c.count===4);
            if(!chairs||!Number.isInteger(seat))throw Error("Missing dining chair "+id);
            const matrix=root.matrix.clone();
            chairs.getMatrixAt(seat,matrix);
            actualZ=matrix.elements[14];
            if(Math.abs(matrix.elements[12]-x)>.001||Math.sign(actualZ)!==Math.sign(z)||
               Math.abs(actualZ)<Math.abs(z)-.001||Math.abs(actualZ)>Math.abs(z)+.321)
              throw Error("Dining chair outside rail "+id);
          }
          if(Math.hypot(local.x-x,local.z-actualZ)>.015||Math.cos(agent.group.rotation.y-root.rotation.y-yaw)<.99){
            throw Error("Seat alignment "+kind+" "+id+" "+local.toArray());
          }
          if(Math.abs(actualZ-z)>.001)continue;
          const clone=cam.staffGlb.instances.get(id).clone;
          const prop=({drink:"cup",eat:"snack",study:"pencil",read:"book"})[u.seatedActivity];
          if(prop){
            const held=clone.getObjectByName("seat-"+prop);
            if(!held?.visible)throw Error("Missing "+prop+" for "+id);
            props.add(prop);
          }
          seen.add(id);
        }
      }
      cam.setPlayback(false,1);
      const seated=tracked.filter(t=>t.agent.rig.root.userData.seatBlend>=.999).map(t=>t.id);
      const snapshot=()=>JSON.stringify(tracked.map(t=>[t.agent.group.position,t.agent.rig.root.userData.seatedActivity,t.agent.routePlayback]));
      const paused=snapshot();
      window.step();
      if(snapshot()!==paused)throw Error("Visit changed while paused");
      return {seen:[...seen],walking:[...walking],props:[...props],seated};
    },{frames,targets});
  }

  const models=new Set(),observedProps=new Set();
  for(const [index,variant] of variants.entries()){
    const start=index?campus(...variant,index):ready;
    const week=index?model.tick(start):active;
    await scene(start,"idle");
    const items=await scene(week,"working");
    for(const id of items)models.add(id);
    const targets=[];
    for(const [id,visit] of Object.entries(week.productionReport.staffLoungeVisits)){
      const kind=week.rooms.find(r=>r.id===visit.roomId).slots[visit.stationIndex].item.defId;
      targets.push({id,...visit,kind,...welfareSeat(kind,visit.seat)});
    }
    for(const s of week.staff.filter(s=>s.course?.mode)){
      targets.push({id:s.id,roomId:s.roomId,stationIndex:2,kind:"lesson",x:s.course.second ? .4 : -.4,z:.48,yaw:Math.PI});
    }
    const seen=new Set(),walking=new Set();
    // Different departments have different travel times. Pause each view
    // during the overlap of its real reservations, never reposition a person.
    for(const [frames,types] of [[36,["lounge"]],[18,["canteen"]],[12,["classroom"]],[50,[]]]){
      const result=await replay(frames,targets);
      for(const id of result.seen)seen.add(id);
      for(const id of result.walking)walking.add(id);
      for(const prop of result.props)observedProps.add(prop);
      if(types.length&&!index){
        for(const t of targets.filter(t=>types.some(type=>office(week,type).id===t.roomId)))assert.ok(result.seated.includes(t.id),t.id);
        await capture(types);
      }else if(types.includes("lounge")&&variant[1]!=="divano")await capture(["lounge"],variant[1]);
      else if(types.includes("classroom"))await capture(["classroom"],variant[0]);
    }
    assert.deepEqual(seen,new Set(targets.map(t=>t.id)));
    assert.deepEqual(walking,seen);
    const home=model.tick(model.tick(week));
    await page.evaluate(({home,ids})=>{
      const cam=window.probe;
      cam.setPlayback(true,1);
      cam.update(home,null,null);
      for(let i=0;i<116;i++)window.step();
      cam.setPlayback(false,1);
      for(const id of ids){
        const agent=cam.staffAgents.find(a=>a.id===id);
        const clone=cam.staffGlb.instances.get(id).clone;
        const motion=agent.routePlayback;
        if(motion.pending.length||agent.rig.root.userData.seatBlend||clone.children.some(c=>c.name.startsWith("seat-"))){
          throw Error("Incomplete return or leftover prop on "+id);
        }
        if(agent.roomId!==home.staff.find(s=>s.id===id).roomId)throw Error("Wrong department "+id);
      }
    },{home,ids:[...seen]});
    console.log("B9",variant,seen.size,"seated and returned");
  }
  assert.equal(models.size,12);
  assert.deepEqual(observedProps,new Set(["cup","snack","pencil","book"]));
  const stopped=structuredClone(active);
  for(const type of rooms)office(stopped,type).fault=1;
  await scene(stopped,"offline");
  await scene(ready,"idle");
  const point=await page.evaluate(()=>{
    const cam=window.probe;
    const root=cam.starterArt.find(a=>a.id==="banco-coppie").asset.root;
    const target=root.getWorldPosition(cam.camTarget.clone());
    target.y+=.55;
    cam.camTarget.copy(target);
    cam.updateCameraPosition();
    target.project(cam.camera);
    const r=cam.renderer.domElement.getBoundingClientRect();
    return [r.left+(1+target.x)*.5*r.width,r.top+(1-target.y)*.5*r.height];
  });
  await page.touchscreen.tap(...point);
  await page.waitForFunction(id=>window.probe.selectedRoomId===id,office(ready,"classroom").id,{timeout:45000});
  console.log("B9 mobile tap · classroom selected");
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
