// Fixed camera probes only in Playwright. No debug access in the shipped app.
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/park";
await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
 await Promise.all([1280,390].map(async width=>{
  const mobile=width===390;
  const p=await b.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  await p.route("https://fonts.**/*",route=>route.abort());
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.parkCamera=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await p.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/",{waitUntil:"domcontentloaded"});
  await p.getByTestId("menu-new-game").click();
  await p.getByRole("button",{name:"Inizia da L’officina",exact:true}).click();
  const c=p.getByTestId("campus-scene").locator("canvas");
  await c.waitFor();
  await p.waitForFunction(()=>window.parkCamera?.renderedFrames>=3);
  for(const [name,x,z,zoom] of [["gate",-5.8,29.5,mobile?17:7],["avenue",-30,-30,mobile?17:8],["hq",-33,-23,mobile?17:10]]){
    await p.evaluate(([x,z,zoom])=>{
      const cam=window.parkCamera;
      cam.stopCameraMotion();
      cam.camTarget.set(x,0,z);
      cam.setZoomSpan(zoom);
      cam.updateCameraPosition();
    },[x,z,zoom]);
    await p.waitForFunction(x=>JSON.parse(document.querySelector('[data-testid=campus-scene] canvas').dataset.renderStats).camera.x===x,x);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await p.screenshot({path:out+"/"+width+"-"+name+".png"});
    const {tier,triangles,calls}=JSON.parse(await c.getAttribute("data-render-stats"));
    console.log(width,name,tier,triangles,calls);
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }));
} finally {await b.close()}
