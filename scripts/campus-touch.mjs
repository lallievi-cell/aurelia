import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { revealTools } from "./campus-tools.mjs";

const out=process.argv[2]||"test-results/campus-touch";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
async function check(width,height){
  const mobile=width<1100;
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.setDefaultTimeout(45000);
  const cdp=await page.context().newCDPSession(page);
  const item=id=>page.getByTestId(id);
  const press=el=>mobile?el.tap():el.click();
  const button=name=>page.getByRole("button",{name,exact:true});
  async function swipe(el,dx,dy){
    const r=await el.boundingBox();
    const x=r.x+Math.min(28,r.width*.4), y=r.y+r.height*.5;
    for(let i=0;i<=6;i++){
      await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",
        touchPoints:[{x:x+dx*i/6,y:y+dy*i/6,id:1}]});
    }
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await page.waitForTimeout(360);
  }
  async function snap(name){
    await page.waitForTimeout(380);
    const m=await page.evaluate(()=>{
      const bad=[...document.querySelectorAll(".aurelia-dock button,.aurelia-command button,.aurelia-objective button,.atelier-workspace-bar button,.atelier-camera-tray button,.atelier-map-tool-row button")].filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width>0&&(r.width<43.9||r.height<43.9||r.x<-.5||r.right>innerWidth+.5||r.y<-.5||r.bottom>innerHeight+.5);
      }).map(b=>b.outerHTML.slice(0,100));
      const content=document.querySelector('[data-testid="management-workspace"]');
      const stage=document.querySelector('[data-testid="game-stage"]');
      return {bad,stage:stage.clientHeight,overflow:Math.max(document.documentElement.scrollWidth-innerWidth,
       document.documentElement.scrollHeight-innerHeight,content?content.scrollWidth-content.clientWidth:0)};
    });
    console.log(width,name,JSON.stringify(m));
    await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
    assert.deepEqual(m.bad,[]);
    assert.ok(m.overflow<=1);
  }
  await page.route("https://fonts.**/*",route=>route.abort());
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await press(item("menu-new-game"));
  await press(button("Inizia da L’officina"));
  const canvas=item("campus-scene").locator("canvas");
  await page.waitForFunction(()=>document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.guideSite);
  const saved=()=>page.evaluate(()=>{const g=JSON.parse(localStorage.getItem("aurelia-cdmo-v1"));return [g.week,g.cash,g.rooms.length]});
  const before=await saved();
  assert.equal(await page.locator(".aurelia-dock .campus-badge").count(),6);
  assert.equal(await page.locator(".atelier-map-tool-row button:visible,.atelier-camera-tray button:visible").count(),mobile?2:11);
  await snap("map");
  await revealTools(page,"views");
  await snap("views");
  await press(button("Rete kW"));
  assert.equal(await item("campus-tools").getAttribute("data-overlay"),"power");
  await revealTools(page,"views");
  await press(button("Normale"));
  await revealTools(page);
  await snap("camera");
  if(mobile){
    await page.keyboard.press("Escape");
    assert.equal(await item("camera-toggle").getAttribute("aria-expanded"),"false");
    await press(item("camera-toggle"));
    await press(item("views-toggle"));
    assert.equal(await item("camera-toggle").getAttribute("aria-expanded"),"false");
    await press(item("views-toggle"));
  }
  await press(item("campus-next-action"));
  await press(item("change-project"));
  await item("preview-suggestion").waitFor();
  await page.waitForFunction(()=>document.querySelector('[data-testid=preview-suggestion] img')?.naturalWidth>0);
  await snap("build");
  assert.ok(await page.locator(".campus-site button").evaluateAll(items=>items.length===3&&items.every(item=>{const r=item.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;})));
  const sheet=item("campus-inspector");
  if(mobile&&width<height){
    const handle=item("sheet-resize-handle");
    await swipe(handle,0,-103);
    assert.equal(await sheet.getAttribute("data-sheet-size"),"tall");
    await swipe(sheet.locator(".campus-sheet-title"),0,118);
    assert.equal(await sheet.getAttribute("data-sheet-size"),"half");
  }
  await press(item("preview-suggestion"));
  await item("room-build-detail").waitFor();
  await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}").type==="pilot");
  await snap("preview");
  assert.equal(await sheet.getAttribute("data-sheet-size"),"map");
  const dock=await sheet.boundingBox(),playArea=await item("game-stage").boundingBox();
  assert.ok(width<height?dock.height<playArea.height*.55:dock.width<playArea.width*.51,"Keep the map playable while building");
  if(width===320){
    const pose=await canvas.getAttribute("data-build-preview");
    const box=await canvas.boundingBox();
    const handles=JSON.parse(await canvas.getAttribute("data-build-handles"));
    const x=box.x+handles.reduce((sum,h)=>sum+h.x,0)/4,y=box.y+handles.reduce((sum,h)=>sum+h.y,0)/4;
    const zoom=await canvas.evaluate(el=>JSON.parse(el.dataset.renderStats).camera.zoom);
    for(let i=0;i<6;i++)await cdp.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",
      touchPoints:[{x:x-24-i*4,y,id:1},{x:x+24+i*4,y,id:2}]});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await page.waitForFunction(old=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas').dataset.renderStats).camera.zoom!==old,zoom);
    assert.equal(await canvas.getAttribute("data-build-preview"),pose);
  }
  await press(button("Riduci scheda"));
  await press(button("Espandi scheda"));
  assert.equal(await item("room-build-detail").isVisible(),true);
  assert.deepEqual(await saved(),before);
  await press(item("confirm-room-build"));
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).rooms.length===n+1,before[2]);
  assert.ok((await saved())[1]<before[1]);
  await page.reload({waitUntil:"domcontentloaded"});
  await canvas.waitFor();
  assert.equal((await saved())[2],before[2]+1);
  for(const [i,name] of ["Contratti","Ricerca","Tecnologie","Staff","Bilancio"].entries()){
    await press(item("campus-command-dock").getByRole("button",{name,exact:true}));
    await item("management-workspace").waitFor();
    await snap("tab"+(i+1));
  }
  if(mobile)await swipe(page.locator(".atelier-workspace-identity"),91,3);
  else await press(button("Torna al campus"));
  await canvas.waitFor();
  assert.deepEqual(errors,[]);
  console.log(width,"ok");
  await page.close();
}
try{
  for(const [w,h] of [[390,844],[320,640],[844,390],[667,375],[1366,768]]){
    if(!process.argv[3]||Number(process.argv[3])===w)await check(w,h);
  }
}finally{await browser.close()}
