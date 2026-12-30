// Exercise the actual purchase UI. --before records G2.10's fixed-size images.
import {mkdir, writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {chromium} from "playwright";

const output=process.argv[2]??"test-results/g211/rooms";
const before=process.argv.includes("--before");
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const errors=[],shots=[];
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  page.setDefaultTimeout(120000);
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("https://**",route=>route.abort());
  await page.goto(process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  const id=name=>page.getByTestId(name);
  const tap=name=>page.getByRole("button",{name,exact:true}).tap();
  const read=()=>page.evaluate(()=>{
    const {cash,rooms,week}=JSON.parse(localStorage.getItem("aurelia-cdmo-v1"));
    return {cash,rooms,week};
  });
  await id("menu-new-game").tap();
  await id("foundation-customize").click();
  await id("foundation-start").tap();
  await id("campus-scene").locator("canvas").waitFor();
  const initial=await read();
  await id("campus-next-action").tap();
  await id("room-build-detail").getByRole("button",{name:"Modifica",exact:true}).tap();
  const frames=new Set();
  async function capture(name,w,h,example){
    await page.waitForFunction(({w,h,example,before})=>{
      const host=document.querySelector('[data-testid="room-thumbnail-pilot"]'),img=host?.querySelector("img");
      const canvas=document.querySelector('[data-testid="campus-scene"] canvas');
      const draft=JSON.parse(canvas.dataset.buildPreview||"null");
      return draft?.w===w&&draft?.h===h&&host?.dataset.furnished===String(example)
        &&(before||host.dataset.size===w+"x"+h)&&host.dataset.previewState==="ready"&&img?.complete&&img.naturalWidth;
    },{w,h,example,before});
    const host=id("room-thumbnail-pilot"),src=await host.locator("img").getAttribute("src");
    const preview=JSON.parse(await id("campus-scene").locator("canvas").getAttribute("data-build-preview"));
    assert.equal(preview.example,example&&preview.valid);
    assert.ok((await id("pilot-size-value").innerText()).includes(w+" × "+h));
    assert.deepEqual(await read(),initial);
    await writeFile(output+"/"+name+".png",Buffer.from(src.split(",")[1],"base64"));
    await page.screenshot({path:output+"/"+name+"-screen.png",animations:"disabled"});
    frames.add(src);
    shots.push({name,w,h,example,preview,distinct:frames.size});
    console.log(name,w,h,preview.valid,frames.size);
    return src;
  }
  const empty=await capture("01-empty",3,2,false);
  await id("toggle-room-example").tap();
  const sample=await capture("02-sample",3,2,true);
  await tap("Ruota stanza");
  await capture("03-turned",2,3,true);
  await tap("Aumenta larghezza");
  await capture("04-square",3,3,true);
  await id("toggle-room-example").tap();
  await capture("05-shell",3,3,false);
  await tap("Dimensioni iniziali");
  assert.equal(await capture("06-reset",3,2,false),empty);
  await id("toggle-room-example").tap();
  assert.equal(await capture("07-restore",3,2,true),sample);
  if(!before)assert.equal(frames.size,5);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  await writeFile(output+"/draft.json",JSON.stringify({shots,errors},null,2));
}
