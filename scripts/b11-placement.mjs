import {chromium} from "playwright";
import {preview} from "vite";
import {mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";

const model=load("src/tycoon/model.ts");
const {DECOR_CATALOG}=load("src/tycoon/engine/roomComfort.ts");
const ids=DECOR_CATALOG.map(d=>d.id);
assert.equal(ids.length,54);
const out=process.argv[2]||"test-results/b11-placement";
await mkdir(out,{recursive:true});

function fixture(){
  let g=model.newGame("Riviera","sintesi",2);
  g.guideHidden=true;
  g.stats.batches=4;
  g.tech.push("socialita");
  for(const [id,pose] of [["neon-dadi",{side:"S",x:0}],["pianta-ulivo",{x:3.3,z:3.3,turn:0}]]){
    g=model.buyRoomDecor(g,"hq",id,pose);
    assert.equal(typeof g,"object",String(g));
  }
  return g;
}

let server,browser;
const game=fixture();
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:8424/aurelia/";
async function check(width,height){
  const mobile=width===390,errors=[];
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:"reduce"});
  page.setDefaultTimeout(45000);
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("https://fonts.**/*",route=>route.abort());
  // Expose the local renderer on this page only. All placements use the public UI.
  await page.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await page.addInitScript(seed=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(seed));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  const id=key=>page.getByTestId(key);
  const press=el=>mobile?el.tap():el.click();
  const tap=key=>press(id(key));
  const capture=async name=>{
    const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-placement-hud,.aurelia-placement-actions,.decor-shelf,.decor-installed-row")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className));
    await page.screenshot({path:out+"/"+width+"-"+name+".png",animations:"disabled",timeout:60000});
    console.log(width,name);
    assert.deepEqual(issues,[]);
    assert.deepEqual(errors,[]);
  };
  const expand=async()=>{
    await id("room-management").waitFor();
    if(mobile&&await id("sheet-resize-handle").getAttribute("aria-expanded")==="false")await tap("sheet-resize-handle");
  };
  const center=el=>el.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
  const aim=async(x,z,level)=>{
    const frame=await page.evaluate(level=>{
      const c=window.probe;
      c.stopCameraMotion();
      c.camTarget.copy(c.staffWorld({c:1.5,r:1.5}));
      c.camTarget.y=.4;
      c.setZoomSpan(level);
      c.updateCameraPosition();
      return c.renderedFrames;
    },level);
    await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
    const point=await page.evaluate(({x,z})=>{
      const c=window.probe;
      const p=c.staffWorld({c:1.5,r:1.5});
      p.x+=x-2.4;p.z+=z-2.4;p.y=.16;
      p.project(c.camera);
      const canvas=c.renderer.domElement,r=canvas.getBoundingClientRect();
      const u=r.left+(1+p.x)*.5*r.width,v=r.top+(1-p.y)*.5*r.height;
      if(document.elementFromPoint(u,v)!==canvas)throw Error("Map target obscured at "+[u,v]);
      return [u,v];
    },{x,z});
    if(mobile)await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
  };
  const verifySprite=async(loc,expected)=>{
    await loc.first().waitFor({state:"attached"});
    const count=await loc.evaluateAll(async(nodes,{ids,expected})=>{
      const wanted=new Set(expected),seen=new Set();
      const sheet=new Image();
      const url=getComputedStyle(nodes[0]).backgroundImage;
      sheet.src=url.slice(5,-2);
      await sheet.decode();
      if(sheet.naturalWidth!==1728||sheet.naturalHeight!==1152)throw Error("Unexpected 9x6 sprite dimensions");
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=192;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      const artwork=new Set();
      for(const node of nodes){
        const key=node.dataset.decor,style=getComputedStyle(node),index=ids.indexOf(key);
        if(!wanted.has(key)||index<0||seen.has(key))throw Error("Unexpected decor "+key);
        if(style.backgroundImage!==url||style.backgroundSize!=="900% 600%"||node.clientWidth<24||node.clientHeight<24)throw Error("Wrong style "+key);
        const x=index%9,y=Math.floor(index/9);
        if(Math.abs(parseFloat(style.backgroundPositionX)-x*12.5)>.01||Math.abs(parseFloat(style.backgroundPositionY)-y*20)>.01)throw Error("Wrong crop "+key);
        if(node.closest(".decor-buy-btn")?.dataset.testid&&node.closest(".decor-buy-btn").dataset.testid!=="buy-decor-"+key)throw Error("Wrong card "+key);
        ctx.clearRect(0,0,192,192);
        ctx.drawImage(sheet,x*192,y*192,192,192,0,0,192,192);
        const rgba=ctx.getImageData(0,0,192,192).data;
        let pixels=0;
        for(let i=3;i<rgba.length;i+=4)if(rgba[i]>127)pixels++;
        if(pixels<100)throw Error("Empty artwork "+key);
        artwork.add(canvas.toDataURL());
        seen.add(key);
      }
      if(artwork.size!==wanted.size||seen.size!==wanted.size)throw Error("Missing or repeated tiles");
      return seen.size;
    },{ids,expected});
    assert.equal(count,expected.length);
  };

  try{
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.probe?.renderedFrames>1);
    console.log(width,"campus");
    await aim(2.4,2.4,mobile?17:10);
    await expand();
    await tap("jump-room-decor-toggle");
    const shelf=id("room-decor-section").locator(".decor-shelf");
    await verifySprite(shelf.locator(".decor-portrait"),ids);
    // Compare the actual foreground and background of every enabled comfort label.
    const contrast=await shelf.locator(".decor-buy-btn:enabled .decor-action").evaluateAll(nodes=>{
      const luminance=color=>{
        const [r,g,b]=color.match(/[0-9.]+/g).slice(0,3).map(Number).map(n=>n/255)
          .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
        return .2126*r+.7152*g+.0722*b;
      };
      return nodes.filter(n=>n.textContent.includes("comfort")).map(n=>{
        const style=getComputedStyle(n),a=luminance(style.color),b=luminance(style.backgroundColor);
        return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      });
    });
    assert.ok(contrast.length>0&&Math.min(...contrast)>=4.5,"Insufficient comfort label contrast");
    console.log(width,"decor",ids.length,"comfort contrast",Math.min(...contrast).toFixed(2));
    await verifySprite(id("room-decor-section").locator(".decor-installed-thumb .decor-portrait"),["neon-dadi","pianta-ulivo"]);
    await center(shelf.locator(".decor-card").first());
    await capture("catalog");
    for(const [index,key,kind] of [[0,"neon-dadi","neonDice"],[1,"pianta-ulivo","plant"]]){
      await center(id("move-decor-"+index));
      await tap("move-decor-"+index);
      const hud=id("decor-layout-editor");
      await verifySprite(hud.locator(".decor-portrait"),[key]);
      await page.waitForFunction(key=>window.probe.decorMoveDraft?.decorId===key,key);
      const wall=index===0;
      if(wall)await aim(2.4,.3,mobile?12:8);
      else await aim(2.9,2.1,mobile?12:8);
      await page.waitForFunction(wall=>{
        const pose=window.probe.decorMoveDraft?.pose;
        return wall?pose?.side==="N":pose?.x===2.9&&pose.z===2.1;
      },wall);
      const draft=await page.evaluate(kind=>{
        const c=window.probe,g=c.decorMoveGhost?.root;
        const inset=g?.getObjectByName("atelier-"+kind);
        if(!g||!inset?.geometry.getAttribute("color")||!inset.material.transparent||inset.material.opacity>=1)throw Error("Missing tinted 3D model "+kind);
        if(g.parent!==c.decorMoveGroup||!g.visible)throw Error("Detached preview");
        const draft=c.decorMoveDraft,room=c.buildingsGroup.children.find(node=>node.userData.roomId===draft.roomId);
        room.traverse(node=>{
          if(node.visible&&node.userData.ownedIndex===draft.index)throw Error("Duplicate source prop "+kind);
        });
        if(draft.pose.side){
          const bay=room.getObjectByName("envelope-"+draft.pose.side).getObjectByName("upper");
          if(bay.children.some(n=>n.visible&&n.name.startsWith("aurelia-wall-")&&Math.abs(n.position.x-draft.pose.x)<.02))throw Error("Original board eclipses the preview");
        }
        return JSON.parse(c.renderer.domElement.dataset.decorMovePreview);
      },kind);
      assert.equal(draft.decorId,key);
      assert.ok(draft.valid,draft.block);
      await capture(wall?"wall":"floor");
      await tap("confirm-decor-move");
      await page.waitForFunction(({index,pose})=>{
        const save=JSON.parse(localStorage.getItem("aurelia-cdmo-v1"));
        const saved=save.rooms.find(r=>r.type==="hq").decorPoses[index];
        return !window.probe.decorMoveGhost&&Object.entries(pose).every(([k,v])=>saved[k]===v);
      },{index,pose:draft.pose});
      await expand();
      await id("move-decor-"+index).waitFor();
    }
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    assert.equal(saved.cash,game.cash);
    if(mobile){
      await press(page.locator('[title="Chiudi pannello"]').first());
      await press(id("campus-command-dock").getByRole("button",{name:"Tecnologie",exact:true}));
      await tap("tech-node-socialita");
      await tap("tech-map-open-detail");
      const unlocks=id("tech-socialita").getByTestId("tech-unlocks");
      if(!await unlocks.evaluate(d=>d.open))await press(unlocks.locator("summary"));
      const card=unlocks.getByTestId("tech-unlock-decor-neon-dadi");
      await center(card);
      const decor=DECOR_CATALOG.filter(d=>d.tech==="socialita").map(d=>d.id);
      await verifySprite(unlocks.locator(".aurelia-tech-unlock-grid .decor-portrait"),decor);
      assert.equal(await card.locator(".decor-portrait").getAttribute("data-decor"),"neon-dadi");
      await capture("tech");
    }
    assert.deepEqual(errors,[]);
  }catch(error){
    console.error(width,errors,(await page.locator("body").innerText()).slice(-400));
    await page.screenshot({path:out+"/"+width+"-failure.png"});
    throw error;
  }finally{await page.close()}
}

try{
  if(!process.env.AURELIA_TEST_URL)server=await preview({configFile:"vite.pages.config.ts",build:{outDir:resolve(process.env.PAGES_DIST||"dist-pages")},preview:{host:"127.0.0.1",port:8424,strictPort:true}});
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  await check(390,844);
  await check(1366,800);
}finally{await browser?.close();await server?.close()}
