// Run against a served Pages build. Exercise the real drawer and the 3D camera together.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { revealTools } from "./campus-tools.mjs";

const model=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const {game,errors}=sim.setupPilot(model.newGame("Riviera","sintesi",2));
assert.deepEqual(errors,[]);
game.guideHidden=true;
const worker=game.staff.find(s=>s.role==="operator").id;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const [width,height] of [[390,844],[1280,800]]){
    const mobile=width<1000;
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:"reduce"});
    const failures=[];
    page.on("pageerror",error=>failures.push(error.message));
    page.setDefaultTimeout(90000);
    await page.addInitScript(saved=>{
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(saved));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },game);
    await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
    const id=name=>page.getByTestId(name);
    const button=name=>page.getByRole("button",{name,exact:true});
    const toggle=id("camera-toggle"),focus=button("Inquadra dipendente 3D");
    const inspect=async following=>{
      await page.waitForFunction(({worker,following})=>{
        const canvas=document.querySelector('[data-testid="campus-scene"] canvas');
        const camera=JSON.parse(canvas?.dataset.renderStats||"{}").camera;
        const current=document.querySelector('[data-testid="campus-camera-controls"] [aria-current="true"]');
        return canvas?.dataset.selectedStaff===worker&&camera?.moving===false&&
          (camera.focusedStaffId??null)===(following?worker:null)&&!!current===following;
      },{worker,following});
      assert.equal(await toggle.getAttribute("data-focused"),String(following));
      assert.equal(await id("staff-inspector").getAttribute("data-staff-id"),worker);
    };

    await button("Staff").click();
    const roster=id("staff-console");
    await roster.waitFor();
    if(await roster.getAttribute("data-view")==="management")await button("Torna alla squadra").click();
    await id("personnel-token-"+worker).click();
    await button("Inquadra nel campus").click();
    await inspect(true);
    await revealTools(page);
    assert.equal(await focus.getAttribute("aria-current"),"true");
    await button("Ruota 3D a destra").click();
    await inspect(true);
    await button("Zoom avanti 3D").click();
    await inspect(false);
    await focus.press("Enter");
    await inspect(true);
    if(mobile){
      assert.equal(await toggle.getAttribute("aria-expanded"),"false");
      assert.ok(await toggle.evaluate(el=>document.activeElement===el));
    }
    await revealTools(page);
    await focus.click();
    await inspect(true);
    await revealTools(page);
    await button("Ricentra vista 3D").click();
    await inspect(false);
    const zoom=await id("campus-scene").locator("canvas").evaluate(el=>JSON.parse(el.dataset.renderStats).camera.zoom);
    await revealTools(page);
    await button("Zoom indietro 3D").click();
    await page.waitForFunction(span=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera.zoom>span,zoom);
    await page.keyboard.press("+");
    await page.waitForFunction(span=>Math.abs(JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera.zoom-span)<.001,zoom);
    assert.deepEqual(failures,[]);
    console.log("G2.10",width,height,"focus · rotazione · zoom libero · ripresa · ricentra");
    await page.close();
  }
}finally{await browser.close();}
