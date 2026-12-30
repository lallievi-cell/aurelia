// Compare identical room layouts on two Pages bundles, without adding test APIs to the game.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { accessCampus } from "./aurelia-access-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";

const output = process.argv[2] ?? "test-results/g29";
const phone = process.argv.includes("--phone"), empty = process.argv.includes("--empty");
const before = process.argv.includes("--before");
const url = process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/";
const m = load("src/tycoon/model.ts");
const accept = value => { assert.equal(typeof value, "object", String(value)); return value; };
let {g, plant} = accessCampus();
g.guideHidden = true;
g.tech.push("utilities","ricevimento","movimentazione","acquisti","analitica","packaging");
for (const [type,x,z,items] of [
  ["power",1,9,["trasformatore","generatore"]],
  ["warehouse",5,2,["scaffale","accettazione","pianificatore"]],
]) {
  g = accept(m.placeRoom(g,type,x,z));
  if (!empty) for (const [i,id] of items.entries())
    g = accept(m.installGear(g,g.rooms.at(-1).id,i,id,id==="scaffale"?"api":undefined));
}
if (!empty) for (const [i,id] of ["filtro","cip","riempimento","hvac","ipc"].entries())
  g = accept(m.installGear(g,plant,i+1,id));
const frames = [], errors = [];
await mkdir(output,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:800},
    deviceScaleFactor:1, isMobile:phone, hasTouch:phone, reducedMotion:"reduce"});
  page.setDefaultTimeout(180000);
  page.on("pageerror",err=>errors.push(err.message));
  page.on("console",msg=>{
    if(msg.type()==="error" && /WebGL|shader|THREE|ThreeCampus/i.test(msg.text()))errors.push(msg.text().slice(0,350));
  });
  await page.route("https://**",r=>r.abort());
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    assert.match(body,/window\.probe=this/);
    await route.fulfill({response,body});
  });
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },g);
  await page.goto(url,{waitUntil:"domcontentloaded"});
  const canvas=page.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor();
  await page.waitForFunction(()=>window.probe?.renderedFrames>0 && window.probe.staffGlb.isReady());
  const scenes = empty ? [
    ["warehouse","balanced",3,6.6],["warehouse","low",3,6.6],["power","high",0,6.7],
  ] : phone ? [
    ["plant","balanced",0,20],["plant","low",0,20],["hq","balanced",0,11],["qc","balanced",1,11],
    ["warehouse","low",3,16],["overview","balanced",0,40],
  ] : [
    ["plant","balanced",0,8.8],["plant","low",0,8.8],["plant","high",0,8.8],["plant","balanced",2,8.8],
    ["hq","balanced",0,5.9],["hq","low",0,5.9],["qc","balanced",1,5.8],
    ["warehouse","balanced",3,6.6],["warehouse","low",3,6.6],["power","high",0,6.7],
    ["overview","balanced",0,20],["overview","low",0,20],["gown","balanced",0,6],
  ];
  for (const [kind,tier,turn,zoom] of scenes) {
    const name=kind+"-"+tier+"-"+turn;
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))continue;
    const prev=await page.evaluate(({kind,tier,turn,zoom})=>{
      const c=window.probe; c.stopCameraMotion();
      c.renderBudget.tier=tier;c.applyPixelRatio();
      const angle=Math.PI/4+turn*Math.PI/2;
      c.cameraAngle=angle;
      c.camOffset.set(Math.sin(angle)*37,32,Math.cos(angle)*37);
      const room=c.currentGame.rooms.find(r=>r.type===(kind==="overview"?"qc":kind));
      const b=c.roomStaffBounds(room);
      c.camTarget.set((b.minX+b.maxX)/2,.52,(b.minZ+b.maxZ)/2);
      c.setZoomSpan(zoom);c.updateCameraPosition();
      return c.renderedFrames;
    },{kind,tier,turn,zoom});
    await page.waitForFunction(n=>window.probe.renderedFrames>n&&!window.probe.frameDirty,prev);
    const s=JSON.parse(await canvas.getAttribute("data-render-stats"));
    const measure=await page.evaluate(()=>{
      const c=window.probe, maps=new Set(), glass=new Set(), metal=new Set();
      for(const row of c.starterArt)row.asset.root.traverse(n=>{
        for(const m of [n.material].flat())if(m?.envMap){
          maps.add(m.envMap);(m.transparent?glass:metal).add(m);
        }
      });
      return {maps:maps.size,metal:metal.size,glass:glass.size,
        supported:c.renderer.extensions.has("EXT_color_buffer_float"),
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        people:c.staffAgents.length,
        contact:c.scene.getObjectByName("aurelia-staff-contact-shadows")?.count};
    });
    assert.equal(s.tier,tier);
    assert.equal(s.shadowMap,tier!=="low");
    assert.equal(measure.overflow,false);
    assert.ok(s.calls>0&&s.triangles>1000);
    assert.equal(s.contactShadows,g.rooms.flatMap(r=>r.slots).filter(s=>s.item).length);
    assert.equal(measure.people,measure.contact);
    if (!before) {
      assert.equal(measure.maps,tier==="low"||!measure.supported?0:1);
      if (measure.maps&&!empty)assert.ok(measure.metal>0&&measure.glass>0);
    }
    assert.equal(await canvas.getAttribute("data-render-error"),null);
    assert.deepEqual(errors,[]);
    const stats={name,calls:s.calls,triangles:s.triangles,textures:s.textures,geometries:s.geometries,
      dpr:s.dpr,zoom:s.camera.zoom,stations:s.contactShadows,...measure};
    console.log(JSON.stringify(stats));
    frames.push(stats);
    await page.screenshot({path:output+"/"+name+".png",animations:"disabled",timeout:120000});
    await writeFile(output+"/report.json",JSON.stringify(frames,null,2));
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
