// Fixed camera probes in the local Pages bundle. No runtime test hooks.
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {accessCampus} from "./aurelia-access-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
const m=load("src/tycoon/model.ts");
const ok=x=>{assert.equal(typeof x,"object",String(x));return x};
const out=process.argv[2]||"test-results/lighting";
const baseline=process.argv.includes("--baseline");
await mkdir(out,{recursive:true});
let {g,plant}=accessCampus();
g.guideHidden=true;
g.tech.push("utilities","ricevimento","movimentazione","acquisti","analitica","packaging");
for(const [kind,x,z,items] of [["power",1,9,["trasformatore","generatore"]],["warehouse",5,2,["scaffale","accettazione","pianificatore"]]]){
  g=ok(m.placeRoom(g,kind,x,z));
  for(const [i,d]of items.entries())g=ok(m.installGear(g,g.rooms.at(-1).id,i,d,d==="scaffale"?"api":undefined));
}
for(const [i,d]of ["filtro","cip","riempimento","hvac","ipc"].entries())g=ok(m.installGear(g,plant,i+1,d));
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const width of [1280,390]){
  const mobile=width===390;
  const p=await b.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on("pageerror",err=>{errors.push(err.message);console.error(err.message)});
  p.on("console",msg=>{if(msg.type()==="error"&&/WebGL|shader|THREE/i.test(msg.text()))errors.push(msg.text())});
  await p.route("https://fonts.**/*",route=>route.abort());
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await p.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },g);
  await p.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/",{waitUntil:"domcontentloaded"});
  const canvas=p.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor();
  await p.waitForFunction(()=>window.probe?.renderedFrames>=3&&window.probe.staffGlb.isReady());
  const scenes=[
    ["plant","balanced",0,10,23],["hq","balanced",0,6.6,15],
    ["warehouse","low",3,7.8,19],["overview","balanced",0,21,35],
    ["gate","balanced",0,8,18],["qc","balanced",1,6.5,14],
    ["plant","high",2,8.5,20],
  ];
  for(const [kind,tier,turn,w,h] of scenes){
    const frame=await p.evaluate(({kind,tier,turn,zoom})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      cam.renderBudget.tier=tier;
      cam.applyPixelRatio();
      const angle=Math.PI/4+turn*Math.PI/2;
      cam.cameraAngle=angle;
      cam.camOffset.set(Math.sin(angle)*37,32,Math.cos(angle)*37);
      const room=cam.currentGame.rooms.find(r=>r.type===(kind==="overview"?"qc":kind));
      if(kind==="gate")cam.camTarget.set(-5.8,0,29.5);
      else{
        const bounds=cam.roomStaffBounds(room);
        cam.camTarget.set((bounds.minX+bounds.maxX)/2,.52,(bounds.minZ+bounds.maxZ)/2);
      }
      cam.setZoomSpan(zoom);
      cam.updateCameraPosition();
      return cam.renderedFrames;
    },{kind,tier,turn,zoom:mobile?h:w});
    await p.waitForFunction(frame=>window.probe.renderedFrames>frame,frame);
    const s=JSON.parse(await canvas.getAttribute("data-render-stats"));
    assert.equal(s.tier,tier);
    assert.equal(s.shadowMap,tier!=="low");
    if(!baseline){
      const reflect=await p.evaluate(()=>{
        const cam=window.probe;
        const maps=new Set();
        for(const row of cam.starterArt)row.asset.root.traverse(n=>{
          if(n.material?.envMap)maps.add(n.material.envMap);
        });
        return {maps:maps.size,supported:cam.renderer.extensions.has("EXT_color_buffer_float"),
          contacts:cam.scene.getObjectByName("aurelia-contact-shadows").count};
      });
      assert.equal(reflect.maps,tier==="low"||!reflect.supported?0:1);
      assert.equal(s.contactShadows,g.rooms.flatMap(r=>r.slots).filter(s=>s.item).length);
      assert.ok(s.furnitureShadows>0);
      assert.equal(reflect.contacts,s.contactShadows+s.furnitureShadows);
    }
    console.log(width,kind,tier,s.dpr,s.calls,s.triangles,s.textures,s.geometries);
    await p.screenshot({path:out+"/"+width+"-"+kind+"-"+tier+".png",scale:"css"});
  }
  if(!baseline){
    for(const mode of ["power","quality","staff","normal"]){
      const check=await p.evaluate(mode=>{
        const cam=window.probe;
        cam.setOverlayMode(mode);
        const floors=cam.buildingsGroup.children.flatMap(r=>r.children.filter(n=>n.userData.finish));
        return {frame:cam.renderedFrames,count:floors.length,lit:floors.filter(n=>n.material.lightMap||n.material.aoMap).length};
      },mode);
      assert.equal(check.count,g.rooms.length);
      assert.equal(check.lit,mode==="normal"?g.rooms.length:0);
      await p.waitForFunction(f=>window.probe.renderedFrames>f,check.frame);
    }
    const restored=await p.evaluate(()=>{
      const cam=window.probe;
      window.lossTest=cam.renderer.getContext().getExtension("WEBGL_lose_context");
      if(!window.lossTest)return false;
      window.lossTest.loseContext();
      return cam.renderedFrames;
    });
    if(restored!==false){
      // Acknowledge the cancelled loss event before requesting restoration.
      await p.waitForFunction(()=>window.probe.isContextLost);
      await p.evaluate(()=>window.lossTest.restoreContext());
      await p.waitForFunction(f=>window.probe.renderedFrames>f&&!window.probe.isContextLost,restored);
      assert.equal(await canvas.getAttribute("data-render-error"),null);
    }
    console.log(width,"overlays ok, context restored",restored!==false);
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}
