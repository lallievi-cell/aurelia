// Exercise a real tap while the GLB is still in flight, then tap the same
// employee's batched diamond after it loads. No probe code is shipped.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { references } from "./g20-fixture.mjs";

const { game } = references().find(s => s.id === "start");
const id = game.staff.find(s => s.role === "operator").id;
const output = process.argv[2] ?? "test-results/g212/pick";
await mkdir(output, {recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});

async function run(width,height) {
  const mobile = width<600, errors = [], checks = [];
  const page = await browser.newPage({viewport:{width,height}, deviceScaleFactor:1,
    isMobile:mobile, hasTouch:mobile, reducedMotion:"reduce"});
  page.setDefaultTimeout(120000);
  page.on("pageerror", e=>errors.push(String(e)));
  const gate = Promise.withResolvers();
  let requests=0;
  try {
    await page.route("https://**", r=>r.abort());
    await page.route("**/models/staff_character.glb*", async route=>{
      requests++;
      await gate.promise;
      await route.continue();
    });
    await page.route("**/assets/index-*.js", async route=>{
      const response=await route.fetch();
      const src=await response.text(), key="this.camera.lookAt(this.camTarget)";
      assert.ok(src.includes(key),"static build camera hook");
      await route.fulfill({response,body:src.replace(key,"window.pickProbe=this,"+key)});
    });
    await page.addInitScript(game=>{
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },game);
    await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
    const map=page.getByTestId("campus-scene").locator("canvas");
    const sheet=page.getByTestId("staff-inspector");
    await map.waitFor();
    for(const mode of ["fallback","glb"]) {
      if(mode==="glb")gate.resolve();
      await page.waitForFunction(({id,mode})=>{
        const c=window.pickProbe;
        return c?.renderedFrames>0 && c.staffAgents.some(a=>a.id===id) &&
          (mode==="glb"?c.staffGlb.isReady()&&c.staffGlb.markerPosition(id):c.staffBatchGroup.visible);
      },{id,mode});
      // Centre the employee without selecting them. The real pointer event
      // below must resolve the ID from the same world pose as the renderer.
      const last=await page.evaluate(id=>{
        const c=window.pickProbe;
        const a=c.staffAgents.find(a=>a.id===id);
        c.stopCameraMotion();
        c.camTarget.copy(a.group.position);
        c.camTarget.y=.8;
        c.setZoomSpan(8);
        c.updateCameraPosition();
        c.lastEvidenceMs=-Infinity;
        c.invalidate();
        return c.renderedFrames;
      },id);
      await page.waitForFunction(last=>window.pickProbe.renderedFrames>last,last);
      const sample=await map.evaluate((map,id)=>{
        const c=window.pickProbe;
        const point=JSON.parse(map.dataset.staffTargets).find(p=>p.id===id&&p.kind==="marker");
        const batch=c.staffMarkerGroup.getObjectByName("aurelia-staff-diamonds");
        const rect=map.getBoundingClientRect();
        const available=document.elementFromPoint(rect.left+point.x,rect.top+point.y)===map;
        delete map.dataset.lastStaffPick;
        return {point,available,count:batch?.count??0,skin:c.staffGlb.isReady(),
          fallback:c.staffBatchGroup.visible,error:map.dataset.renderError};
      },id);
      assert.equal(sample.error,undefined);
      assert.equal(sample.available,true,JSON.stringify(sample));
      assert.equal(sample.skin,mode==="glb");
      assert.equal(sample.fallback,mode==="fallback");
      assert.equal(sample.count>0,mode==="glb");
      await page.screenshot({path:output+"/"+width+"-"+mode+".png",animations:"disabled"});
      const {x,y}=sample.point;
      if(mobile)await map.tap({position:{x,y}});
      else await map.click({position:{x,y}});
      const hit=JSON.parse(await map.getAttribute("data-last-staff-pick")||"{}");
      assert.equal(hit.direct,id,JSON.stringify({mode,sample,hit}));
      await sheet.waitFor();
      assert.equal(await sheet.getAttribute("data-staff-id"),id);
      checks.push({mode,sample,hit});
      console.log(width,mode,"picked",hit.direct,"batched",sample.count);
      if(mode==="glb")await page.screenshot({path:output+"/"+width+"-selection.png",animations:"disabled"});
      await page.getByRole("button",{name:"Chiudi scheda",exact:true}).click();
      await sheet.waitFor({state:"hidden"});
    }
    assert.equal(requests,1);
    assert.deepEqual(errors,[]);
  } finally {
    gate.resolve();
    await writeFile(output+"/"+width+".json", JSON.stringify({checks,errors},null,2));
    await page.close();
  }
}

try {
  for(const [w,h] of [[390,844],[1280,800]]) {
    if(!process.argv[3]||Number(process.argv[3])===w)await run(w,h);
  }
} finally { await browser.close(); }
