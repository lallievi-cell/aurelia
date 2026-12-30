// Exercise upgrades with the real inspector, save and reload on the Pages bundle.
// The test-only hook frames the same room and selects it through the normal scene callback.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {setupPilot}=load("src/tycoon/engine/simulator.ts");
const {game,errors}=setupPilot(model.newGame("Riviera","sintesi",2));
assert.deepEqual(errors,[]);
game.cash=4_000_000;
game.tech.push("gmp","reattore50","scaleup","turni");
game.guideHidden=true;
const id=game.rooms.find(r=>r.type==="pilot").id;
const room=g=>g.rooms.find(r=>r.id===id);
const valid=g=>{assert.equal(typeof g,"object",String(g));return g;};
const hood=valid(model.installGear(model.tick(game),id,1,"cappa"));
const equipped=valid(model.installGear(hood,id,2,"tabellone-turni"));
const initial=valid(model.moveEquipment(equipped,id,0,{x:4.2,z:3.3,turn:0}));
const out=process.argv[2]??"test-results/g27-campus";
const evidence=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:1120,height:960},deviceScaleFactor:1});
  page.setDefaultTimeout(150000);
  const failures=[];
  await page.emulateMedia({reducedMotion:"reduce"});
  page.on("pageerror",error=>failures.push(error.message));
  page.on("console",msg=>{
    if(msg.type()==="error"&&/WebGL|ThreeCampus|shader error/i.test(msg.text()))failures.push(msg.text().slice(0,320));
  });
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    assert.match(body,/window\.probe=this/);
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    // A real reload must use what the UI saved, never the seed again.
    if(!sessionStorage.started){
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
      sessionStorage.started="yes";
    }
  },initial);
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const inspector=page.getByTestId("campus-inspector");
  const ready=async()=>{
    await page.waitForFunction(()=>window.probe?.renderedFrames>0&&window.probe.staffGlb.isReady()&&
      window.probe.staffGlb.stats().instances===window.probe.staffAgents.length);
  };
  const select=async()=>{
    await page.evaluate(id=>window.probe.options.onSelectRoom(id),id);
    await inspector.getByTestId("room-management").waitFor();
  };
  const close=async()=>{
    await inspector.getByRole("button",{name:/^Chiudi( scheda)?$/}).click();
    await inspector.waitFor({state:"hidden"});
  };
  const capture=async (label,expected,frame=true)=>{
    const target=room(expected);
    await page.getByTestId("campus-feedback").waitFor({state:"hidden"});
    const previous=await page.evaluate(({id,frame})=>{
      const c=window.probe;
      if(frame){
        const root=c.buildingsGroup.children.find(r=>r.userData.roomId===id);
        c.stopCameraMotion();
        c.camTarget.copy(root.position);
        c.camTarget.y=window.probe.currentGame.rooms.find(r=>r.id===id).w===4?1.15:.83;
        c.setZoomSpan(9.25);
        c.updateCameraPosition();
      }
      return c.renderedFrames;
    },{id,frame});
    await page.waitForFunction(({id,previous,frame,level})=>{
      const c=window.probe;
      return (!frame||c.renderedFrames>previous)&&!c.equipmentMotion&&!c.construction&&!c.cameraMotion&&
        c.roomEnvelopes.some(w=>w.root.userData.roomId===id&&w.root.userData.level===level);
    },{id,previous,frame,level:target.level});
    const state=await page.evaluate(id=>{
      const c=window.probe;
      const shell=c.roomEnvelopes.find(w=>w.root.userData.roomId===id).root;
      const {level,cutaways}=shell.userData;
      const machines=c.starterArt.filter(a=>a.asset.root.parent?.userData.roomId===id)
        .map(a=>({type:a.id,level:a.level,visible:a.asset.root.visible,at:a.asset.root.getWorldPosition(c.camTarget.clone()).toArray()}));
      const reactor=c.starterArt.find(a=>a.asset.root.parent?.userData.roomId===id&&a.id==="reattore");
      const drive=reactor.asset.root.getObjectByName("starter-impeller").getWorldPosition(c.camTarget.clone()).y;
      const floor=shell.parent.children.find(n=>n.userData.finish);
      const finish=floor.material.customProgramCacheKey();
      const camera={target:c.camTarget.toArray(),angle:c.cameraAngle,zoom:c.currentZoom};
      const current=c.currentGame.rooms.find(r=>r.id===id);
      // Check the actual shell meshes above a 3×3 grid of interior points.
      // Ignore furniture, wall cutaways and the low trim around the floor.
      const meshes=[];
      shell.traverseVisible(node=>{if(node.isMesh)meshes.push(node);});
      const ray=new c.raycaster.constructor();
      const direction=c.camTarget.clone().set(0,-1,0);
      const center=shell.getWorldPosition(c.camTarget.clone());
      let covered=0;
      for(const dx of [-.25,0,.25])for(const dz of [-.25,0,.25]){
        const origin=center.clone().set(center.x+2.4*current.w*dx,8,center.z+2.4*current.h*dz);
        ray.set(origin,direction);
        if(ray.intersectObjects(meshes,false).some(hit=>hit.point.y>.65))covered++;
      }
      return {level,cutaways,covered,drive,finish,machines,camera,dimensions:[current.w,current.h],sceneBuilds:c.sceneBuilds};
    },id);
    if(!process.argv.includes("--baseline"))assert.equal(state.finish,target.level===1?"aurelia-room-inlay-1":"aurelia-room-border-1");
    assert.equal(state.covered,0,"upper shell obstructs the room interior");
    assert.deepEqual(state.dimensions,[target.w,target.h]);
    assert.deepEqual(state.machines.map(m=>[m.type,m.level,m.visible]),[["reattore",target.level,true],["cappa",1,true],["tabellone-turni",1,true]]);
    assert.ok(state.cutaways.length>=2&&state.cutaways.length<=4);
    if(frame){
      const saved=await read();
      assert.equal(saved.cash,expected.cash);
      assert.equal(saved.week,initial.week);
      assert.equal(room(saved).level,target.level);
      assert.deepEqual(room(saved).slots,JSON.parse(JSON.stringify(target.slots)));
    }
    const shot=await page.screenshot({path:out+"/"+label+".png",animations:"disabled",timeout:150000});
    evidence.push({label,...state});
    console.log(label,state.dimensions,state.level,state.cutaways,state.camera.angle,shot.length);
    return state;
  };
  try{
    await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
    await ready();
    console.log("Scene ready");
    let expected=initial;
    const first=await capture("01-pilot",expected);
    for(const level of [2,3]){
      await select();
      await inspector.getByTestId("jump-room-development-section").click();
      console.log("Development",level);
      if(!process.argv.includes("--baseline")){
        const strip=inspector.getByTestId("room-level-strip");
        await strip.scrollIntoViewIfNeeded();
        const images=strip.locator("img");
        await images.nth(2).waitFor({state:"visible"});
        assert.equal(await images.count(),3);
        assert.equal(await strip.locator('[aria-current="step"]').textContent(),"Liv. "+(level-1));
        await images.evaluateAll(nodes=>Promise.all(nodes.map(n=>n.decode())));
        const previews=await images.evaluateAll(nodes=>nodes.map(el=>({src:el.currentSrc,w:el.naturalWidth,h:el.naturalHeight})));
        assert.ok(previews.every(p=>p.w>0&&p.h>0));
        assert.equal(new Set(previews.map(p=>p.src)).size,3);
        assert.ok(await strip.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        if(level===2)await page.screenshot({path:out+"/07-upgrades.png",animations:"disabled",timeout:120000});
      }
      await inspector.getByRole("button",{name:new RegExp("^Livello stanza "+level)}).click();
      expected=valid(model.upgradeRoom(expected,id));
      assert.equal(room(await read()).level,level);
      console.log("Room upgraded",level);
      await inspector.getByTestId("jump-room-equipment-section").click();
      if(!process.argv.includes("--baseline")){
        const installed=inspector.getByTestId("installed-gear-0");
        const slot=installed.getByTestId("gear-slot-0");
        if(await slot.getAttribute("aria-pressed")!=="true")await slot.click();
        const upgrade=installed.getByTestId("gear-upgrade-preview");
        await upgrade.scrollIntoViewIfNeeded();
        await upgrade.locator("img").waitFor({state:"visible"});
        await upgrade.locator("img").evaluate(img=>img.decode());
        assert.equal(await upgrade.getAttribute("data-level"),String(level));
        assert.equal(await upgrade.getAttribute("data-state"),"ready");
        assert.equal(await installed.getByTestId("installed-gear-thumb-0").getAttribute("data-level"),String(level-1));
        console.log("Upgrade preview",level);
        if(level===2)await page.screenshot({path:out+"/08-equipment.png",animations:"disabled",timeout:120000});
      }
      await inspector.getByTestId("installed-gear-0").getByRole("button",{name:/^Potenzia/}).click();
      expected=valid(model.upgradeGear(expected,id,0));
      console.log("Equipment upgraded",level);
      await close();
      const state=await capture("0"+level+"-pilot",expected);
      assert.deepEqual(state.camera,first.camera);
      assert.ok(state.drive>evidence.at(-2).drive,"the larger reactor must lift its drive");
    }
    const highest=evidence.at(-1);
    for(let i=1;i<=4;i++){
      const angle=evidence.at(-1).camera.angle;
      await page.keyboard.press("e");
      await page.waitForFunction(old=>!window.probe.cameraMotion&&Math.abs(window.probe.cameraAngle-old)>1,angle);
      const turn=await capture("04-turn-"+i,expected,false);
      assert.equal(turn.sceneBuilds,highest.sceneBuilds);
    }
    assert.ok(Math.abs(evidence.at(-1).camera.angle-first.camera.angle)<1e-6);
    await select();
    await inspector.getByTestId("jump-room-layout-section").click();
    await inspector.getByRole("button",{name:"Ridimensiona perimetro"}).click();
    await page.getByTestId("resize-E-plus").click();
    assert.equal((await read()).cash,expected.cash);
    const {c,r,w,h}=room(expected);
    expected=valid(model.resizeRoom(expected,id,{c,r,w:w+1,h}));
    await page.getByTestId("confirm-room-resize").click();
    await page.getByTestId("confirm-room-resize").waitFor({state:"hidden"});
    if(await inspector.isVisible())await close();
    const grown=await capture("05-expanded",expected);
    assert.deepEqual(grown.dimensions,[4,2]);
    for(const [i,m] of grown.machines.entries()){
      assert.ok(m.at.every((x,j)=>Math.abs(x-highest.machines[i].at[j])<.001),"furnished expansion moved a machine");
    }
    const saved=await read();
    await page.reload({waitUntil:"domcontentloaded"});
    await ready();
    const restored=await capture("06-reload",expected);
    assert.deepEqual(room(await read()),room(saved));
    assert.deepEqual(restored.machines,grown.machines);
    assert.deepEqual(restored.camera.target,grown.camera.target);
    assert.equal(restored.camera.zoom,grown.camera.zoom);
    assert.ok(Math.abs(restored.camera.angle-grown.camera.angle)<1e-6);
    assert.equal(restored.drive,highest.drive);
    assert.deepEqual(failures,[]);
    await writeFile(out+"/report.json",JSON.stringify(evidence,null,2));
  }catch(err){
    console.error(failures,(await page.locator("body").innerText()).slice(0,1600));
    await page.screenshot({path:out+"/failure.png",timeout:90000});
    throw err;
  }
}finally{await browser.close();}
