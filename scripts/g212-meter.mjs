// Opt-in UI, redraw scheduling and cache lifetime on a served Pages build.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { references } from "./g20-fixture.mjs";

const output=process.argv[2]||"test-results/g212/meter";
const {game}=references().find(s=>s.id==="start");
const url=new URL(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/");
url.searchParams.set("prestazioni","1");
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const [width,height] of [[390,844],[1280,800]]){
    const mobile=width<600,errors=[];
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
    page.setDefaultTimeout(150000);
    page.on("pageerror",err=>errors.push(String(err)));
    await page.route("https://**",r=>r.abort());
    await page.route("**/assets/index-*.js",async route=>{
      const response=await route.fetch();
      const p="this.camera.lookAt(this.camTarget)";
      const body=(await response.text()).replace(p,"window.probe=this,"+p);
      assert.ok(body.includes("window.probe=this"));
      await route.fulfill({response,body});
    });
    await page.addInitScript(game=>{
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },game);
    const idle=()=>page.waitForFunction(()=>window.probe?.animFrameId===null&&window.probe.sleeping&&!window.probe.frameDirty);
    const shot=async label=>page.screenshot({path:output+"/"+width+"-"+label+".png",animations:"disabled",timeout:120000});
    const tap=target=>mobile?target.tap():target.click();
    await page.goto(url.href,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.probe?.staffGlb.isReady()&&window.probe.staffGlb.stats().instances===3);
    await idle();
    const ui=page.getByTestId("campus-meter"),start=ui.locator("#start");
    await start.waitFor();
    await shot("start");
    await tap(start);
    await tap(start);
    await ui.getByText(/Avvia il tempo/).waitFor();
    await tap(ui.locator("#restart"));
    const before=await page.evaluate(()=>{
      const c=window.probe;
      window.wallRoots=c.roomEnvelopes.map(e=>e.root);
      c.setPlayback(true,1);
      return c.renderedFrames;
    });
    await page.waitForFunction(n=>window.probe.renderedFrames>=n+7,before);
    await page.evaluate(()=>window.probe.setPlayback(false,1));
    await idle();
    await tap(start);
    const text=await ui.locator("output").innerText();
    assert.match(text,/FPS.*intervalli/);
    assert.match(text,/p95/);
    assert.match(text,/triangoli/);
    assert.ok(!text.includes(game.name)&&!/NaN|Infinity/.test(text));
    assert.ok(await ui.locator("section").evaluate(el=>{
      const box=el.getBoundingClientRect();
      return el.scrollWidth<=el.clientWidth+1&&box.left>=0&&box.right<=innerWidth+1&&box.top>=0&&box.bottom<=innerHeight+1;
    }));
    await shot("result");
    await tap(ui.locator("#close"));
    for(const mode of ["power","staff","normal"]){
      const built=await page.evaluate(mode=>{
        const c=window.probe,prev=c.renderedFrames;
        c.setOverlayMode(mode);
        return prev;
      },mode);
      await idle();
      assert.ok(await page.evaluate(built=>window.probe.renderedFrames>built&&window.probe.roomEnvelopes
        .every((e,i)=>e.root===window.wallRoots[i]),built),"overlay discarded the walls");
    }
    await page.evaluate(()=>window.probe.rotateView(1));
    await idle();
    const result=await page.evaluate(()=>{
      const c=window.probe;
      return {angle:c.cameraAngle,week:c.currentGame.week,errors:c.renderer.domElement.dataset.renderError,
        images:c.renderer.info.memory,frames:c.renderedFrames};
    });
    assert.equal(result.week,game.week);assert.ok(!result.errors);
    assert.deepEqual(errors,[]);
    await shot("rotated");
    await writeFile(output+"/"+width+".json",JSON.stringify({result,text,errors},null,2));
    console.log("OK",width,text);
    await page.close();
  }
}finally{await browser.close()}
