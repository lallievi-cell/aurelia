import { revealTools } from "./campus-tools.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const dir = "test-results/aurelia-levels";
const url = process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/";
await mkdir(dir, {recursive:true});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [width,height] of [[390,844],[1366,768]]) {
    const mobile=width<500;
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
    const errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    const game=model.newGame("Officina","sintesi",mobile?2:1);
    game.week=28;
    game.stats.batches=4;
    const hq=game.rooms[0].id;
    const canvas=page.getByTestId("campus-scene").locator("canvas");
    const stats=async()=>JSON.parse(await canvas.getAttribute("data-render-stats"));
    const button=name=>page.getByRole("button",{name,exact:true});
    const ready=async(level,previousAngle=null)=>{
      await page.waitForFunction(({hq,level,previousAngle})=>{
        const state=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null");
        return state&&!state.camera.moving&&state.roomEnvelopes.some(r=>r.roomId===hq&&r.level===level)&&
          (previousAngle===null||Math.abs(state.camera.angle-previousAngle)>1);
      },{hq,level,previousAngle});
    };
    await page.addInitScript(game=>{
      if(!sessionStorage.started){
        localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
        sessionStorage.started="yes";
      }
    },game);
    try {
      await page.goto(url);
      await ready(1);
      await canvas.click();
      await page.getByTestId("room-development-toggle").locator("summary").click();
      for(const level of [2,3]){
        await page.getByRole("button",{name:new RegExp("^Livello stanza "+level)}).click();
        await ready(level);
        if(level===3)await page.getByText("Livello massimo raggiunto",{exact:true}).waitFor();
        await revealTools(page);
        await button("Inquadra stanza 3D").click();
        await page.waitForFunction(id=>{
          const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats);
          return s.camera.focusedRoomId===id&&!s.camera.moving;
        },hq);
        const first=await stats();
        for(let angle=0;angle<4;angle++){
          const state=await stats();
          assert.equal(state.selectionRoomId,hq);
          assert.equal(state.sceneBuilds,first.sceneBuilds);
          assert.equal(state.roomEnvelopes[0].cutaways.length,2);
          await page.screenshot({path:dir+"/"+width+"-"+level+"-"+angle+".png"});
          await revealTools(page);
          await button("Ruota 3D a destra").click();
          await ready(level,state.camera.angle);
        }
      }
      await page.reload();
      await ready(3);
      assert.deepEqual(errors,[]);
      console.log(width,"HQ upgraded twice, all camera quadrants and reload passed");
    }catch(error){
      console.error(errors,(await page.locator("body").innerText()).slice(0,600));
      await page.screenshot({path:dir+"/error.png"});
      throw error;
    }finally{await page.close();}
  }
}finally{await browser.close();}
