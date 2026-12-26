// Detail views on a disposable page. No camera hooks ship with the game.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/fitted";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
  for(const kind of ["hq","pilot","qc"]){
    const game=m.newGame("Nuova Pharma","sintesi",2);
    const save=kind==="hq"?game:m.placeRoom(game,kind,4,3);
    assert.notEqual(typeof save,"string");
    const page=await browser.newPage({viewport:{width:960,height:720}});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("https://**",route=>route.abort());
    await page.route("**/assets/index-*.js",async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)",
        "window.fittedView=this,this.camera.lookAt(this.camTarget)");
      await route.fulfill({response,body});
    });
    await page.addInitScript(game=>{
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },save);
    await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/");
    await page.waitForFunction(()=>window.fittedView?.renderedFrames>=3,null,{timeout:75000});
    const frame=await page.evaluate(kind=>{
      const cam=window.fittedView;
      const station=cam.buildingsGroup.getObjectByName("aurelia-interior-"+kind).children[0];
      cam.stopCameraMotion();
      // The detail camera exceeds normal zoom. Exclude floating task labels only here.
      for(const {sprite} of cam.roomLabels)sprite.removeFromParent();
      cam.cameraAngle=station.rotation.y+.58;
      cam.camOffset.set(Math.sin(cam.cameraAngle)*37,27,Math.cos(cam.cameraAngle)*37);
      station.getWorldPosition(cam.camTarget);
      cam.camTarget.y=.76;
      cam.setZoomSpan(7);
      cam.camera.zoom=3.85;
      cam.camera.updateProjectionMatrix();
      cam.updateCameraPosition();
      return cam.renderedFrames;
    },kind);
    await page.waitForFunction(n=>window.fittedView.renderedFrames>n,frame);
    await page.screenshot({path:out+"/"+kind+".png"});
    if(!process.env.BASELINE){
      const checks=await page.evaluate(kind=>{
        const cam=window.fittedView;
        const floor=()=>cam.buildingsGroup.getObjectByName("aurelia-interior-"+kind)
          .parent.children.find(n=>n.userData.finish).material;
        const light=floor().lightMap;
        let releases=0;
        light.addEventListener("dispose",()=>releases++);
        const states=[Boolean(light)];
        for(const mode of ["power","quality","staff","normal"]){
          cam.setOverlayMode(mode);
          states.push(Boolean(floor().lightMap));
        }
        return {states,releases};
      },kind);
      assert.deepEqual(checks,{states:[true,false,false,false,true],releases:1});
    }
    assert.deepEqual(errors,[]);
    console.log("Captured",kind);
    await page.close();
  }
} finally { await browser.close(); }
