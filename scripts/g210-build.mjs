// Exercise touch editing against the static Pages build. Use --before to record the G2.9 defects.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const output=process.argv[2]??"test-results/g210-build";
const before=process.argv.includes("--before");
const portrait={width:390,height:844},landscape={width:844,height:390};
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const errors=[],shots=[],defects=[];
try{
  const page=await browser.newPage({viewport:portrait,isMobile:true,hasTouch:true,reducedMotion:"no-preference"});
  page.setDefaultTimeout(120000);
  page.on("pageerror",err=>errors.push(err.message));
  page.on("console",msg=>{
    if(msg.type()==="error"&&/WebGL|ThreeCampus|THREE|shader/i.test(msg.text()))errors.push(msg.text().slice(0,350));
  });
  await page.route("https://**",r=>r.abort());
  // Expose only in this test, for frame synchronisation and one concurrent event fixture.
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    assert.match(body,/window\.probe=this/);
    await route.fulfill({response,body});
  });
  const id=name=>page.getByTestId(name);
  const tap=name=>id(name).tap();
  const button=name=>page.getByRole("button",{name,exact:true}).tap();
  const canvas=id("campus-scene").locator("canvas");
  const read=()=>page.evaluate(()=>{
    const {cash,rooms,week}=JSON.parse(localStorage.getItem("aurelia-cdmo-v1"));
    return {cash,week,rooms:rooms.map(({id,type,c,r,w,h})=>({id,type,c,r,w,h}))};
  });
  const settle=async()=>{
    // Allow the inspector and camera tray to finish changing size before inspecting the final render.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.waitForFunction(()=>{
      const c=window.probe;
      return c?.renderedFrames>0&&!c.cameraMotion&&!c.frameDirty&&
        !document.querySelector('[data-testid="campus-inspector"]')?.getAnimations().some(a=>a.playState==="running");
    });
  };
  const camera=()=>canvas.evaluate(el=>JSON.parse(el.dataset.renderStats).camera);
  const displaced=(a,b)=>["x","y","z","angle","zoom"].some(k=>Math.abs(a[k]-b[k])>.001);
  const tool=async name=>{
    const from=await camera();
    await tap("camera-toggle");
    await settle();
    if(displaced(from,await camera()))defects.push(shots.at(-1).name+": opening camera controls moved the draft");
    await button(name);
    if(await id("camera-toggle").getAttribute("aria-expanded")==="true")await tap("camera-toggle");
  };
  const shot=async(name,mode)=>{
    await settle();
    const data=await canvas.evaluate((el,mode)=>{
      const {camera}=JSON.parse(el.dataset.renderStats),box=el.getBoundingClientRect();
      const resize=mode==="resize";
      const draft=JSON.parse((resize?el.dataset.roomResizePreview:el.dataset.buildPreview)||"null");
      const handles=JSON.parse((resize?el.dataset.roomResizeHandles:el.dataset.buildHandles)||"[]").map(h=>{
        const x=box.x+h.x,y=box.y+h.y;
        return {edge:h.edge,x:Math.round(x),y:Math.round(y),reachable:document.elementFromPoint(x,y)===el};
      });
      return {viewport:[innerWidth,innerHeight],camera,draft,handles,construction:JSON.parse(el.dataset.constructionEvent||"null")};
    },mode);
    const covered=data.handles.filter(h=>!h.reachable).map(h=>h.edge);
    const centerX=data.handles.reduce((n,h)=>n+h.x,0)/4;
    console.log(name,data.camera.zoom.toFixed(2),centerX,covered);
    shots.push({name,...data});
    await page.screenshot({path:output+"/"+name+".png",animations:"disabled"});
    if(mode){
      assert.ok(data.draft?.valid,name);
      assert.deepEqual(data.handles.map(h=>h.edge).sort(),["E","N","S","W"]);
      if(covered.length)defects.push(name+": hidden handles "+covered.join(", "));
    }
    assert.equal(await canvas.getAttribute("data-render-error"),null);
    assert.deepEqual(errors,[]);
    return data;
  };

  await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await tap("menu-new-game");
  await id("foundation-customize").click();
  await tap("foundation-start");
  await canvas.waitFor();
  await settle();
  const start=await read();
  await tap("campus-next-action");
  await id("confirm-room-build").waitFor();
  const initial=await shot("01-build","build");
  assert.equal(initial.draft.type,"pilot");
  await page.keyboard.press("e");
  const rotated=await shot("02-rotate","build");
  assert.ok(Math.abs(Math.sin(rotated.camera.angle-initial.camera.angle)+1)<.001);
  assert.deepEqual(rotated.draft,initial.draft);
  const center=(frame,axis)=>frame.handles.reduce((n,h)=>n+h[axis],0)/4;
  const drift=Math.hypot(center(rotated,"x")-center(initial,"x"),center(rotated,"y")-center(initial,"y"));
  if(drift>3)defects.push("rotating moved the draft by "+drift.toFixed(1)+" px");
  await tool("Zoom avanti 3D");
  const zoomed=await shot("03-zoom","build");
  assert.deepEqual(zoomed.draft,initial.draft);
  if(zoomed.camera.zoom>=rotated.camera.zoom-.01)defects.push("closing camera tray undid manual zoom");

  // A second construction animation outside the viewport must not steal control.
  // Inject the presentation event alone. No Game, camera or editor state is written.
  const interrupted=await page.evaluate(()=>{
    const c=window.probe;
    c.startConstruction({...c.currentGame.rooms[0],id:"distant",c:c.cols-3,r:c.rows-3});
    return !!c.cameraMotion;
  });
  const event=await shot("04-concurrent-event","build");
  assert.equal(event.construction?.roomId,"distant");
  assert.deepEqual(event.draft,initial.draft);
  if(interrupted||displaced(event.camera,zoomed.camera))
    defects.push("remote event hijacked build camera");

  await page.setViewportSize(landscape);
  const wide=await shot("05-landscape","build");
  assert.deepEqual(wide.draft,initial.draft);
  assert.deepEqual(await read(),start);
  await tap("confirm-room-build");
  await id("confirm-room-build").waitFor({state:"hidden"});
  await id("room-primary-action").waitFor();
  const built=await read(),pilot=built.rooms.find(r=>r.type==="pilot");
  assert.equal(built.rooms.length,start.rooms.length+1);
  assert.ok(built.cash<start.cash);
  for(const key of ["c","r","w","h"])assert.equal(pilot[key],initial.draft[key]);
  const placed=await shot("06-built");
  assert.equal(placed.construction?.roomId,pilot.id);
  if(!await id("jump-room-layout-section").isVisible())await tap("room-primary-action");
  await tap("jump-room-layout-section");
  await button("Ridimensiona perimetro");
  await tap("resize-E-plus");
  const grown=await shot("07-expand","resize");
  assert.equal(grown.draft.roomId,pilot.id);
  assert.equal(grown.draft.w,pilot.w+1);
  assert.ok(grown.draft.cost>0);
  await page.setViewportSize(portrait);
  const tall=await shot("08-portrait","resize");
  assert.deepEqual(tall.draft,grown.draft);
  await tool("Zoom avanti 3D");
  const detail=await shot("09-expand-zoom","resize");
  assert.deepEqual(detail.draft,grown.draft);
  if(detail.camera.zoom>=tall.camera.zoom-.01)defects.push("resize zoom lost");
  await page.setViewportSize(landscape);
  const turned=await shot("10-expand-landscape","resize");
  assert.deepEqual(turned.draft,grown.draft);
  await tool("Zoom avanti 3D");
  await settle();
  const free=await camera();
  assert.equal(free.focusedRoomId,null);
  await tool("Inquadra stanza 3D");
  const focused=await shot("11-refocus","resize");
  assert.deepEqual(focused.draft,grown.draft);
  assert.equal(focused.camera.focusedRoomId,pilot.id);
  if(Math.abs(focused.camera.zoom-turned.camera.zoom)>.01)
    defects.push("focus framed the old room instead of the expansion");
  assert.deepEqual(await read(),built);
  await tap("confirm-room-resize");
  await id("confirm-room-resize").waitFor({state:"hidden"});
  const end=await read(),expanded=end.rooms.find(r=>r.id===pilot.id);
  assert.equal(end.rooms.length,built.rooms.length);
  assert.equal(end.cash,built.cash-grown.draft.cost);
  for(const key of ["c","r","w","h"])assert.equal(expanded[key],grown.draft[key]);
  await shot("12-expanded");
  console.log("Defects",defects);
  if(!before)assert.deepEqual(defects,[]);
}finally{
  await browser.close();
  await writeFile(output+"/report.json",JSON.stringify({shots,defects,errors},null,2));
}
