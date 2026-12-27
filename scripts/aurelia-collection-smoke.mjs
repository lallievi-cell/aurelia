import { revealTools } from "./campus-tools.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const dir="test-results/aurelia-collection";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try{
  for(const [width,height] of [[390,844],[1366,768]]){
    const mobile=width<500;
    const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
    const errors=[];
    p.on("pageerror",err=>errors.push(err.message));
    const game=model.newGame("Riviera","sintesi",2);
    game.science=12;
    game.week=28;game.stats.batches=4;game.guideHidden=true;
    const id=name=>p.getByTestId(name);
    const button=name=>p.getByRole("button",{name,exact:true});
    const dock=name=>id("campus-command-dock").getByRole("button",{name,exact:true});
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    const snap=name=>p.screenshot({path:dir+"/"+width+"-"+name+".png",animations:"disabled"});
    const open=async()=>{
      await p.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null");return s&&!s.camera.moving;});
      await id("campus-scene").locator("canvas").click();
      await id("jump-room-decor-toggle").click();
    };
    await p.addInitScript(game=>{
      if(!sessionStorage.started){
        localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
        sessionStorage.setItem("pharma-campus-session-slot","slot-1");
        sessionStorage.started="yes";
      }
    },game);
    try{
      await p.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/");
      await open();
      const jukebox=id("buy-decor-jukebox-riviera");
      assert.ok(await jukebox.isDisabled());
      await dock("Tecnologie").click();
      await id("technology-console").getByRole("button",{name:"Catalogo",exact:true}).click();
      const areas=p.getByRole("group",{name:"Rami tecnologici"});
      assert.equal(await areas.getByRole("button").count(),7);
      await areas.scrollIntoViewIfNeeded();
      await snap("areas");
      const search=id("technology-console").getByRole("searchbox");
      await search.fill("Jukebox");
      const card=id("tech-formazione"),unlock=id("tech-unlock-decor-jukebox-riviera");
      await unlock.scrollIntoViewIfNeeded();
      assert.equal(await p.locator("[data-tech-state]").count(),1);
      assert.ok(await unlock.isVisible());
      await snap("unlock");
      await card.getByRole("button",{name:/^Sblocca ·/}).click();
      await dock("Campus").click();
      if(!(await id("room-management").isVisible()))await open();
      else if(!(await jukebox.isVisible()))await id("jump-room-decor-toggle").click();
      const before=await read();
      assert.ok(before.tech.includes("formazione"));
      await button("Parete").click();
      assert.equal(await jukebox.count(),0);
      assert.equal(await id("buy-decor-mappa-campus").count(),1);
      await button("Pavimento").click();
      assert.ok(await jukebox.isEnabled());
      await jukebox.scrollIntoViewIfNeeded();
      assert.ok(await id("room-decor-section").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await snap("collection");
      await jukebox.click();
      await id("sell-decor-0").waitFor();
      const saved=await read();
      assert.equal(saved.cash,before.cash-5600);
      assert.deepEqual(saved.rooms[0].decor,["jukebox-riviera"]);
      await p.reload();
      await p.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats||"null")?.roomEnvelopes[0].placedDecor?.length===1);
      await open();
      await revealTools(p);
      await button("Inquadra stanza 3D").click();
      await p.waitForFunction(()=>{const s=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats);return s.camera.focusedRoomId&&!s.camera.moving;});
      await snap("room");
      await id("sell-decor-0").click();
      await id("confirm-campus-action").click();
      await id("sell-decor-0").waitFor({state:"detached"});
      assert.equal((await read()).cash,before.cash-2800);
      assert.deepEqual(errors,[]);
      console.log(width,"areas, unlock by search, purchase, reload and sell OK");
    }catch(error){
      console.error(errors,(await p.locator("body").innerText()).slice(-600));
      await snap("failure");
      throw error;
    }finally{await p.close();}
  }
}finally{await browser.close();}
