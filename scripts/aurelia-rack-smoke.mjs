import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
import {peakCampus} from "./aurelia-rack-fixture.mjs";

const {g,lab,plant,pilot}=peakCampus();
const dir="test-results/aurelia-rack";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const [width,height] of [[390,844],[1366,768]]){
    const p=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
    const errors=[];
    p.setDefaultTimeout(16000);
    p.on("pageerror",err=>errors.push(err.message));
    const id=name=>p.getByTestId(name);
    const button=name=>p.getByRole("button",{name,exact:true});
    const snap=name=>p.screenshot({path:dir+"/"+width+"-"+name+".png",animations:"disabled"});
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    const visit=async line=>{
      await button("Contratti").click();
      await id("board-lines").click();
      await p.locator('[data-testid="dispatch-line"][data-room-id="'+line+'"]').getByRole("button",{name:"Vai alla stanza"}).click();
      await id("show-line-routes").click();
      await id("line-route-visit").click();
      await id("room-management").waitFor();
    };
    await p.addInitScript(game=>{
      if(!sessionStorage.started){
        localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
        sessionStorage.started="yes";
      }
    },g);
    try{
      await p.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/");
      await visit(plant);
      await id("gear-slot-1").click();
      const entry=id("install-gear-portacampioni");
      await entry.scrollIntoViewIfNeeded();
      await entry.locator("img").waitFor();
      await snap("catalog");
      await entry.click();
      await id("confirm-gear-install").click();
      await id("installed-gear-1").waitFor();
      await id("room-analysis-toggle").locator("summary").click();
      const panel=id("qc-rack");
      await panel.scrollIntoViewIfNeeded();
      assert.match(await panel.innerText(),/0\/1/);
      await button("Avanza di una settimana").click();
      await p.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.starterAssets??"[]").some(x=>x.id==="portacampioni"&&x.activity==="working"));
      await panel.scrollIntoViewIfNeeded();
      assert.match(await panel.innerText(),/1\/1/);
      assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      assert.match(await panel.innerText(),/Riviera · Lotto 1/);
      await snap("busy");
      const saved=await read();
      assert.equal(saved.productionReport.qcUsed,1.4);
      await p.reload();
      await visit(pilot);
      await id("room-analysis-toggle").locator("summary").click();
      assert.match(await panel.innerText(),/1\/1/);
      await button("Avanza di una settimana").click();
      await panel.getByText(/Tempo di linea recuperato/).waitFor();
      await panel.scrollIntoViewIfNeeded();
      assert.ok((await read()).productionReport.rackSavings[lab]>0);
      assert.match(await panel.innerText(),/0\/1/);
      await snap("recovered");
      assert.deepEqual(errors,[]);
      console.log(width,"catalogue, install, 3D status, reload and recovery OK");
    }catch(err){
      await snap("failure");console.error(errors,await p.locator("body").innerText().then(s=>s.slice(-600)));throw err;
    }finally{await p.close()}
  }
}finally{await browser.close()}
