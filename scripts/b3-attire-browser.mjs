import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {accessCampus} from "./aurelia-access-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const ok=x=>{assert.equal(typeof x,"object",String(x));return x};
const {g,station,plant}=accessCampus();
let campus=ok(model.placeRoom(g,"sterile",4,13));
const suite=campus.rooms.at(-1).id;
campus=ok(model.installGear(campus,station,1,"badge"));
for(const [i,id] of ["bioreattore","isolatore","fill-sterile","hvacb","vestizione"].entries()){
  campus=ok(model.installGear(campus,suite,i,id));
}
const id="zz";
campus=ok(model.assign(campus,id,suite));
campus=ok(model.setControlledAccess(ok(model.setControlledAccess(campus,suite,true)),plant,true));
campus.guideHidden=true;
const waiting=model.tick(campus);
assert.equal(waiting.staffMotion[id].access.phase,"queue");
const destination=model.tick(model.normalize(JSON.parse(JSON.stringify(waiting))));
assert.equal(destination.staffMotion[id].access.phase,"cleared");

const out=process.argv[2]||"test-results/b3-attire";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.setDefaultTimeout(150000);
 await page.route("https://fonts.**/*",route=>route.abort());
 // Local browser only. Step the live renderer with the engine's next weekly path.
 await page.route("**/assets/index-*.js",async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
   await route.fulfill({response,body});
 });
 await page.addInitScript(game=>{
   localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
   sessionStorage.setItem("pharma-campus-session-slot","slot-1");
 },waiting);
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.probe?.staffGlb?.stats().instances===window.probe?.staffAgents?.length&&window.probe?.renderedFrames>1);
 const expected=["hall/campus","gown/gmp","hall/gmp","sterile/gmp"];
 const group=await page.evaluate(({id,destination})=>{
   const cam=window.probe;
   cam.stopCameraMotion();
   cam.setPlayback(true,1);
   cam.update(destination,null,null);
   cam.setPlayback(false,1);
   cam.setZoomSpan(6.5);
   const person=cam.staffAgents.find(a=>a.id===id);
   if(!person.routePlayback.pending.length)throw Error("Missing walk");
   return person.group.uuid;
 },{id,destination});
 const markers=[];
 for(const [i,distance] of [0,2,4,Infinity].entries()){
   const result=await page.evaluate(({id,distance,group})=>{
     const cam=window.probe,game=cam.currentGame;
     const person=cam.staffAgents.find(a=>a.id===id);
     const route=game.staffMotion[id].traversed;
     const tile=cam.staffWorld({c:1,r:0}).x-cam.staffWorld({c:0,r:0}).x;
     const samples=[];
     const read=()=>{
       const p=person.group.position;
       const c=Math.floor(p.x/tile+cam.cols/2),r=Math.floor(p.z/tile+cam.rows/2);
       const room=game.rooms.find(q=>q.id===game.tiles[r][c].roomId);
       const glb=cam.staffGlb.instances.get(id);
       if(person.group.uuid!==group||glb.key.split("|")[1]!==person.rig.root.userData.attire)throw Error("Identity or suit mismatch");
       samples.push((room?.type??"hall")+"/"+person.rig.root.userData.attire);
     };
     read();
     cam.setPlayback(true,1);
     for(let step=0;step<220&&person.routePlayback.pending.length&&route.length-1-person.routePlayback.pending.length<distance;step++){
       const start=person.group.position.clone(),previous=cam.staffGlb.instances.get(id).walkPhase;
       cam.updateAnimations(.05,cam.workTime+.05);
       cam.staffGlb.update(cam.staffAgents.map(a=>({id:a.id,role:a.role,name:game.staff.find(s=>s.id===a.id).name,group:a.group,rig:a.rig,gait:a.gait})),.05,false,1);
       const phase=cam.staffGlb.instances.get(id).walkPhase;
       if(start.distanceTo(person.group.position)>.13*tile||((phase-previous+1)%1)>.24)throw Error("Discontinuous gait");
       read();
     }
     cam.setPlayback(false,1);
     cam.camTarget.copy(person.group.position);
     cam.camTarget.y+=.77;
     cam.updateCameraPosition();
     return {frame:cam.renderedFrames,samples,pending:person.routePlayback.pending.length};
   },{id,distance,group});
   for(const key of result.samples)if(markers.at(-1)!==key)markers.push(key);
   if(i===3)assert.equal(result.pending,0);
   await page.waitForFunction(frame=>window.probe.renderedFrames>frame,result.frame);
   await page.screenshot({path:out+"/"+i+"-"+expected[i].split("/")[0]+".png",animations:"disabled"});
 }
 console.log("B3",markers);
 assert.deepEqual(markers,expected);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
