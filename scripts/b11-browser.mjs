import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {campus as b9} from "./b9-campus.mjs";
import {campus as b10} from "./b10-campus.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/b11-campus";
const baseline=process.argv.includes("--baseline");
const blocked=[],errors=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});

// Keep all instrumentation on the local test page. This is the game's actual
// orthographic camera, skeleton and batched geometry, including the corner caps.
async function open(ready){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(180000);
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("https://fonts.**/*",route=>route.abort());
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
  await page.evaluate(()=>{
    const cam=window.probe;
    const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vector=()=>cam.camTarget.clone();
    const cast=new cam.raycaster.constructor();
    const round=p=>p.toArray().map(n=>Number(n.toFixed(3)));
    window.advance=(frames,state)=>{
      cam.stopCameraMotion();
      cam.setPlayback(true,1);
      if(state)cam.update(state,null,null);
      const names=new Map(cam.currentGame.staff.map(s=>[s.id,s.name]));
      for(let i=0;i<frames;i++){
        cam.updateAnimations(.1,cam.workTime+.1);
        cam.staffGlb.update(cam.staffAgents.map(a=>({
          id:a.id,role:a.role,name:names.get(a.id),group:a.group,rig:a.rig,gait:a.gait
        })),.1,reduced(),cam.playbackRate);
      }
      cam.setPlayback(false,1);
    };
    window.view=({type,turn})=>{
      if(turn){
        cam.rotateView(1);
        if(reduced()&&cam.cameraMotion)throw Error("Animated rotation with reduced motion");
        cam.advanceCameraMotion(performance.now()+2000);
      }
      cam.stopCameraMotion();
      const room=cam.currentGame.rooms.find(r=>r.type===type);
      cam.camTarget.copy(cam.staffWorld({c:room.c+(room.w-1)/2,r:room.r+(room.h-1)/2}));
      cam.camTarget.y=.8;
      const small=type==="cafe"||type==="lounge";
      cam.setZoomSpan(innerWidth===390?(small?14:16):(small?6.7:7.4));
      cam.updateCameraPosition();
      return cam.renderedFrames;
    };
    window.visibility=ids=>{
      if(document.documentElement.scrollWidth>innerWidth+1)throw Error("Viewport overflow");
      const walls=[],clear=[],open=[];
      const people=cam.staffAgents.map(a=>a.group.getWorldPosition(vector()));
      for(const {root} of cam.roomEnvelopes){
        root.updateWorldMatrix(true,true);
        const r=cam.currentGame.rooms.find(item=>item.id===root.userData.roomId);
        for(const wall of root.children){
          if(!wall.name.startsWith("envelope-"))continue;
          const side=wall.name.slice(-1),horizontal=side==="N"||side==="S";
          const sign=side==="N"||side==="W"?-1:1;
          const label=r.type+"("+r.c+","+r.r+")/"+side;
          const upper=wall.getObjectByName("upper");
          if(!wall.getObjectByName("cutaway").visible)throw Error("Missing plinth "+label);
          const near=sign*(horizontal?Math.cos(cam.cameraAngle):Math.sin(cam.cameraAngle))>0;
          if(near){
            if(upper.visible)throw Error("Near wall standing "+label);
            continue;
          }
          // No possible occluder when everyone lies inside this plane or
          // well beyond the reach of its projection, even allowing a margin.
          const center=wall.getWorldPosition(vector());
          const far=people.every(p=>{
            const d=sign*(horizontal?p.z-center.z:p.x-center.x);
            const along=Math.abs(horizontal?p.x-center.x:p.z-center.z);
            return d<-.45||d>3.2||along>(horizontal?r.w:r.h)*1.2+3.2;
          });
          if(far){
            if(!upper.visible)throw Error("Unrelated wall hidden "+label);
            clear.push(label);
          }
          if(!upper.visible)open.push(label);
          walls.push({upper,label});
        }
      }
      if(walls.length!==2*cam.roomEnvelopes.length||!clear.length)throw Error("Missing wall controls");
      const hits=[],poses=[];
      for(const id of ids){
        const a=cam.staffAgents.find(s=>s.id===id);
        const u=a.rig.root.userData;
        if(!(u.seatBlend>=.999||u.counterBlend>=.999))throw Error("Inactive occupant "+id);
        const clone=cam.staffGlb.instances.get(id).clone;
        // Jaw is inside the head. Chest and hips catch partial obstructions
        // which a single ray to the face would miss on a low chair.
        for(const bone of ["Jaw","Chest","Hips"]){
          const p=clone.getObjectByName(bone).getWorldPosition(vector());
          poses.push(round(p));
          const ndc=p.clone().project(cam.camera);
          if(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))>1)throw Error("Occupant not in frame "+id);
          cast.setFromCamera(ndc,cam.camera);
          cast.far=cast.ray.origin.distanceTo(p)-.001;
          for(const {upper,label} of walls){
            // Three raycasts deliberately ignore Object3D.visible. Retain the
            // hidden intersections as positive controls for this test.
            const hit=cast.intersectObject(upper,true).find(({object})=>{
              for(let node=object;node!==upper;node=node.parent)if(!node.visible)return false;
              return true;
            });
            if(hit)hits.push({id,bone,point:round(p),wall:label,at:round(hit.point),visible:upper.visible});
          }
        }
      }
      return {hits,open,clear:clear.length,poses};
    };
  });
  return page;
}

const captures={cafe:[0],wellness:[2,3],arcade:[2,3],lounge:[0],canteen:[2,3],classroom:[0]};
async function scan(page,type,ids,phase){
  let first;
  for(let turn=0;turn<=4;turn++){
    const frame=await page.evaluate(opts=>window.view(opts),{type,turn});
    await page.waitForFunction(frame=>window.probe.renderedFrames>frame,frame);
    const result=await page.evaluate(ids=>window.visibility(ids),ids);
    if(turn===0)first=result;
    if(turn===4)assert.deepEqual(result,first,"Quarter turns failed to restore "+type);
    if(turn===4)continue;
    const width=page.viewportSize().width;
    if(result.hits.length){
      const label=[phase,width,turn,type].join("-");
      const faulty=result.hits.filter(h=>h.visible);
      if(faulty.length)blocked.push({label,hits:faulty});
      console.log(label,result.hits.length,"intersections,",faulty.length,"blocked,",result.clear,"clear controls",result.open);
    }
    if(phase==="active"&&captures[type].includes(turn)){
      await page.screenshot({path:out+"/"+width+"-"+turn+"-"+type+".png",animations:"disabled"});
    }
  }
}

async function check(make,types,stops){
  const ready=make(),week=model.tick(ready),next=model.tick(week),home=model.tick(next);
  const page=await open(ready);
  try{
    const byRoom=Object.fromEntries(types.map(type=>[type,[]]));
    for(const s of week.staff){
      const visit=week.productionReport.staffLoungeVisits[s.id];
      const room=week.rooms.find(r=>r.id===(visit?.roomId??s.roomId));
      if(room&&room.type in byRoom)byRoom[room.type].push(s.id);
    }
    for(const ids of Object.values(byRoom))assert.ok(ids.length);
    await scan(page,types[0],[],"idle");
    let started=false;
    for(const [frames,...areas] of stops){
      await page.evaluate(({frames,state})=>window.advance(frames,state),{frames,state:started?null:week});
      started=true;
      for(const [width,height] of [[390,844],[1280,800]]){
        await page.setViewportSize({width,height});
        for(const type of areas)await scan(page,type,byRoom[type],"active");
      }
      await page.setViewportSize({width:390,height:844});
      await page.emulateMedia({reducedMotion:"reduce"});
      for(const type of areas)await scan(page,type,byRoom[type],"reduced");
      await page.emulateMedia({reducedMotion:"no-preference"});
    }
    await page.evaluate(({next,home})=>{
      window.advance(90);
      window.advance(116,next);
      window.advance(116,home);
      for(const a of window.probe.staffAgents){
        const u=a.rig.root.userData;
        if(u.seatBlend||u.counterBlend)throw Error("Unfinished service "+a.id);
      }
    },{next,home});
    await scan(page,types[0],[],"returned");
    console.log("B11",types.join(", "),byRoom,"returned");
  }finally{await page.close()}
}

try{
  await check(b10,["arcade","cafe","wellness"],[[32,"cafe"],[13,"arcade"],[30,"wellness"]]);
  await check(b9,["classroom","canteen","lounge"],[[36,"lounge"],[14,"canteen","classroom"]]);
  assert.deepEqual(errors,[]);
  if(baseline)assert.ok(blocked.length>0,"Expected a known obstruction on the original build");
  else assert.deepEqual(blocked,[]);
}finally{await browser.close()}
