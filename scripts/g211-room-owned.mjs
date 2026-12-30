// Check the room directory using a rotated hood, an upgraded pilot and an empty lab.
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {shift} from "./b13-shift.mjs";
import {load} from "./aurelia-test-loader.mjs";

const output=process.argv[2]??"test-results/g211/owned";
const before=process.argv.includes("--before");
await mkdir(output,{recursive:true});
const model=load("src/tycoon/model.ts");
const {rotated}=shift(),pilot=rotated.rooms.find(r=>r.type==="pilot").id;
rotated.tech.push("reattore50");
const upgraded=model.upgradeRoom(model.upgradeRoom(rotated,pilot),pilot);
const game=model.placeRoom(model.upgradeGear(upgraded,pilot,0),"discovery",0,5);
assert.equal(typeof game,"object",String(game));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  for(const [width,height] of [[390,844],[1280,800]]){
    const mobile=width<600,errors=[];
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:"reduce"});
    page.setDefaultTimeout(120000);
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("https://**",route=>route.abort());
    await page.addInitScript(game=>{
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },game);
    await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
    const id=name=>page.getByTestId(name);
    const press=name=>mobile?id(name).tap():id(name).click();
    await id("campus-scene").locator("canvas").waitFor();
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    const initial=await read();
    if(await id("views-toggle").isVisible())await press("views-toggle");
    await press("tools-rooms");
    const directory=id("campus-directory");
    await directory.waitFor();
    const images=new Set();
    for(const room of game.rooms){
      const host=directory.getByTestId("visit-"+room.id).getByTestId("room-thumbnail-"+room.type);
      await host.scrollIntoViewIfNeeded();
      const img=host.locator("img");
      await img.waitFor();
      await img.evaluate(el=>el.decode());
      const src=await img.getAttribute("src");
      if(!before){
        const {size,level,installedCount,furnished}=await host.evaluate(el=>({...el.dataset}));
        const count=room.slots.filter(s=>s.item).length;
        assert.equal(size,room.w+"x"+room.h);
        assert.equal(Number(level),room.level);
        assert.equal(Number(installedCount),count);
        assert.equal(furnished,String(count>0));
        assert.doesNotMatch(await img.getAttribute("alt"),/esempio/);
      }
      images.add(src);
      await writeFile(output+"/"+width+"-"+room.type+".png",Buffer.from(src.split(",")[1],"base64"));
    }
    assert.equal(images.size,game.rooms.length);
    assert.ok(await directory.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&
      [...el.querySelectorAll(".directory-list button")].every(b=>b.scrollHeight<=b.clientHeight+1)));
    await page.screenshot({path:output+"/"+width+"-directory.png",animations:"disabled"});
    const saved=await read();
    assert.equal(saved.cash,initial.cash);
    assert.equal(saved.week,initial.week);
    assert.deepEqual(saved.rooms,initial.rooms);
    assert.deepEqual(errors,[]);
    console.log(width,images.size,"rooms");
    await page.close();
  }
}finally{
  await browser.close();
}
