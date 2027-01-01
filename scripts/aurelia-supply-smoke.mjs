import { revealTools } from "./campus-tools.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const {setupPilot} = load("src/tycoon/engine/simulator.ts");
const base = setupPilot(model.newGame("Officina", "sintesi", 2));
assert.deepEqual(base.errors, []);
base.game.tech.push("acquisti");
const g = model.acceptOffer(base.game,base.game.offers.find(o => !o.intro).id);
const pilot = g.rooms.find(r=>r.type==="pilot").id;
const depot = g.rooms.find(r=>r.type==="warehouse").id;
const url = process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/";
const dir = "test-results/aurelia-supply";
await mkdir(dir,{recursive:true});
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try {
  for (const [width,height] of [[390,844],[1366,768]]) {
    const mobile = width === 390;
    const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
    const errors = [];
    page.on("pageerror",err=>errors.push(err.message));
    const id = name=>page.getByTestId(name);
    const button = name=>page.getByRole("button",{name,exact:true});
    const supply = id("room-supply");
    const analysis = id("jump-room-info-section");
    await page.addInitScript(game=>{
      if(!sessionStorage.started){
        localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
        sessionStorage.started="yes";
      }
    },g);
    try {
      await page.goto(url);
      await id("menu-continue").click();
      await button("Avanza di una settimana").click();
      await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null")?.productionEffects?.transfers>0);
      const played=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
      assert.equal(played.productionReport.supplies.length,1);
      assert.equal(played.productionReport.supplies[0].fromRoomId,depot);
      assert.equal(played.api,g.api-g.jobs[0].api);
      await button("Contratti").click();
      await id("board-lines").click();
      await page.locator('[data-testid="dispatch-line"][data-room-id="'+pilot+'"]').getByRole("button",{name:"Vai alla stanza"}).click();
      const card=id("line-routes");
      const canvas=id("campus-scene").locator("canvas");
      const ready=async(kind,prev=null)=>{
        await page.waitForFunction(({kind,prev})=>{
          const el=document.querySelector('[data-testid="campus-scene"] canvas');
          const camera=JSON.parse(el?.dataset.renderStats||"null")?.camera;
          return JSON.parse(el?.dataset.lineRoute||"[]")[0]===kind && camera && !camera.moving &&
            (prev===null||Math.abs(camera.angle-prev)>1);
        },{kind,prev});
      };
      await id("show-line-routes").click();
      await ready("qc");
      assert.match(await card.innerText(),/Verso/);
      await page.screenshot({path:dir+"/"+width+"-qc.png"});
      await button("Percorso successivo").click();
      await ready("supply");
      const [,source,cells]=JSON.parse(await canvas.getAttribute("data-line-route"));
      assert.equal(source,depot);
      assert.equal(cells.length-1,played.productionReport.supplies[0].steps);
      assert.match(await card.innerText(),/Da Magazzino · 4 passi/);
      assert.match(await card.innerText(),/Usato questa settimana/);
      assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
      await page.screenshot({path:dir+"/"+width+"-route.png"});
      const camera=JSON.parse(await canvas.getAttribute("data-render-stats")).camera;
      await revealTools(page);
      await button("Ruota 3D a destra").click();
      await ready("supply",camera.angle);
      await page.screenshot({path:dir+"/"+width+"-rotated.png"});
      await button("Torna alla linea").click();
      await id("room-management").waitFor();
      await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas').dataset.lineRoute);
      await analysis.click();
      await supply.scrollIntoViewIfNeeded();
      assert.match(await supply.innerText(),/Magazzino · 4 passi/);
      assert.match(await supply.innerText(),/Prima fase/);
      assert.ok(await supply.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await page.screenshot({path:dir+"/"+width+".png"});
      await supply.getByRole("button",{name:/Magazzino/}).click();
      await analysis.click();
      await supply.getByRole("button",{name:/Locale pilota/}).click();
      await id("show-line-routes").click();
      await button("Percorso successivo").click();
      await id("line-route-visit").click();
      await id("room-management").waitFor();
      assert.equal(await card.count(),0);
      await page.reload();
      await id("campus-scene").locator("canvas").waitFor();
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
      assert.equal(saved.api,played.api);
      assert.deepEqual(errors,[]);
      console.log(width,"warehouse transfer, inspector round trip and reload passed");
    } catch (error) {
      console.error(errors,(await page.locator("body").innerText()).slice(0,800));
      await page.screenshot({path:dir+"/error.png"});
      throw error;
    } finally {await page.close();}
  }
} finally {await browser.close();}
