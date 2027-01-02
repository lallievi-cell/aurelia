import { revealTools } from "./campus-tools.mjs";
import assert from "node:assert/strict";
import { mkdir,writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const { TECH }=load("src/tycoon/model.ts");
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/";
const dir="test-results/aurelia-hud";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const profiles=[
 {name:"desktop",viewport:{width:1440,height:900},deviceScaleFactor:1,minShare:.65},
 {name:"portrait",viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,minShare:.60},
 {name:"landscape",viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true,minShare:.65},
 {name:"small-landscape",viewport:{width:667,height:375},deviceScaleFactor:2,isMobile:true,hasTouch:true,minShare:.60}
];
const shard=process.argv.find(arg=>arg.startsWith("--shard="))?.slice(8);
if(shard!==undefined)assert.ok(shard==="0"||shard==="1","Expected --shard=0 or --shard=1");
const selectedProfiles=shard===undefined?profiles:profiles.filter((_,index)=>index%2===Number(shard));
assert.ok(selectedProfiles.length>0);
const report=[];
async function metrics(page){
 return page.evaluate(()=>{
  const rect=s=>document.querySelector(s)?.getBoundingClientRect();
  const cv=rect('[data-testid="campus-scene"] canvas'),stage=rect('[data-testid="game-stage"]'),inspector=rect('[data-testid="campus-inspector"]'),dock=rect(".aurelia-dock"),header=rect(".aurelia-header"),objective=rect(".aurelia-objective");
  const area=r=>r?Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))*Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top)):0;
  const overlap=cv&&inspector?Math.max(0,Math.min(cv.right,inspector.right)-Math.max(cv.left,inspector.left))*Math.max(0,Math.min(cv.bottom,inspector.bottom)-Math.max(cv.top,inspector.top)):0;
  const box=r=>r?{x:r.x,y:r.y,w:r.width,h:r.height}:null;
  const workspace=document.querySelector('[data-testid="management-workspace"]');
  const content=workspace?.firstElementChild,heading=workspace?.querySelector("h2"),bar=rect('[data-testid="workspace-bar"]');
  const workspaceMetrics=workspace?{id:workspace.getAttribute("data-workspace"),scrollTop:workspace.scrollTop,scrollHeight:workspace.scrollHeight,clientHeight:workspace.clientHeight,scrollWidth:workspace.scrollWidth,clientWidth:workspace.clientWidth,bar:box(bar),lanes:[...workspace.querySelectorAll(".atelier-lane")].map(el=>box(el.getBoundingClientRect())),content:box(content?.getBoundingClientRect()),heading:box(heading?.getBoundingClientRect()),widthUtilization:content?content.getBoundingClientRect().width/Math.max(1,workspace.clientWidth):null}:null;
  return {workspace:workspaceMetrics,viewport:{w:innerWidth,h:innerHeight},canvas:box(cv),stage:box(stage),inspector:box(inspector),dock:box(dock),header:box(header),objective:box(objective),share:area(cv)/(innerWidth*innerHeight),uncovered:(area(cv)-overlap)/(innerWidth*innerHeight),overflow:{x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight},tabs:[...document.querySelectorAll(".aurelia-dock button")].map(b=>({label:b.innerText.trim(),box:box(b.getBoundingClientRect()),active:b.getAttribute("aria-current")}))};
 });
}
async function capture(page,p,label){
 await page.waitForTimeout(600);
 const m=await metrics(page);p.captures[label]=m;
 assert.ok(m.overflow.x<=2&&m.overflow.y<=2,"page overflow");
 assert.equal(m.tabs.length,6);
 for(const t of m.tabs){assert.ok(t.box.x>=-1&&t.box.y>=-1&&t.box.x+t.box.w<=m.viewport.w+1&&t.box.y+t.box.h<=m.viewport.h+1,"tab clipped "+t.label);assert.ok(t.box.w>=44&&t.box.h>=44,"tab touch size "+t.label);}
 await page.screenshot({path:dir+"/"+p.name+"-"+label+".png",animations:"disabled",timeout:60000});
 return m;
}
try{
 for(const profile of selectedProfiles){
  console.log("HUD start",profile.name);
  const {name,minShare,...options}=profile,p={name,captures:{},complete:false,errors:[]};report.push(p);
  const ctx=await browser.newContext(options),page=await ctx.newPage();page.setDefaultTimeout(30000);
  page.on("pageerror",e=>p.errors.push(e.message));
  try{
   await page.goto(url,{waitUntil:"domcontentloaded"});
   const menu=page.getByTestId("main-menu");
   await menu.waitFor({state:"visible"});
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="main-menu"] img')].every(img=>img.complete&&img.naturalWidth>0));
   const menuMetrics=await menu.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,scrollHeight:el.scrollHeight}));
   await page.screenshot({path:dir+"/"+p.name+"-main-menu.png",animations:"disabled",timeout:60000});
   assert.ok(menuMetrics.scrollWidth<=menuMetrics.width+2,"main menu horizontal overflow: "+JSON.stringify(menuMetrics));
   assert.ok(menuMetrics.scrollHeight<=menuMetrics.height+2,"main menu vertical overflow: "+JSON.stringify(menuMetrics));
   await menu.getByTestId("menu-new-game").click();
   const foundation=page.getByTestId("foundation-campaign");
   await foundation.waitFor({state:"visible"});
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="foundation-campaign"] img')].every(img=>img.complete&&img.naturalWidth>0));
   const quick=foundation.getByTestId("foundation-quick");
   const quickRect=await quick.boundingBox();
   assert.ok(quickRect.height>=44&&quickRect.y>=0&&quickRect.y+quickRect.height<=profile.viewport.height+1,"quick action clipped: "+JSON.stringify(quickRect));
   await page.screenshot({path:dir+"/"+p.name+"-quick.png",animations:"disabled",timeout:60000});
   await foundation.getByTestId("foundation-customize").click();
   await page.waitForFunction(()=>[...document.querySelectorAll(".aurelia-foundation-route img")].every(i=>i.complete&&i.naturalWidth>0));
   const synth=foundation.getByTestId("foundation-focus-sintesi"),bio=foundation.getByTestId("foundation-focus-biologici");
   assert.equal(await synth.getAttribute("aria-pressed"),"true");
   await bio.click();
   assert.equal(await bio.getAttribute("aria-pressed"),"true");
   assert.equal(await synth.getAttribute("aria-pressed"),"false");
   await synth.click();
   assert.equal(await synth.getAttribute("aria-pressed"),"true");
   for(const diff of ["sfida","sandbox","standard"]){
     const btn=foundation.getByTestId("foundation-difficulty-"+diff);
     await btn.click();
     assert.equal(await btn.getAttribute("aria-pressed"),"true");
   }
   const launch=foundation.getByRole("button",{name:"Apri il campus",exact:true});
   const founding=await foundation.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,scrollHeight:el.scrollHeight}));
   const launchRect=await launch.boundingBox();
   p.foundation={...founding,launch:launchRect};
   await page.screenshot({path:dir+"/"+p.name+"-foundation.png",animations:"disabled",timeout:60000});
   assert.ok(founding.scrollWidth<=founding.width+2,"foundation horizontal overflow: "+JSON.stringify(founding));
   assert.ok(founding.scrollHeight<=founding.height+2,"foundation must fit standard test viewport: "+JSON.stringify(founding));
   assert.ok(launchRect.height>=44&&launchRect.y>=0&&launchRect.y+launchRect.height<=profile.viewport.height+1,"founding action clipped: "+JSON.stringify(launchRect));
   await launch.click();
   await page.getByTestId("campus-scene").locator("canvas").waitFor({state:"visible"});
   const header=page.locator(".aurelia-header");
   const controls=header.locator(".aurelia-time button");
   assert.equal(await controls.count(),3);
   assert.equal(await header.getAttribute("data-running"),"false");
   assert.equal(await header.getAttribute("data-simulation"),"paused");
   const objectiveRail=page.getByTestId("objective-progress");
   assert.equal(await objectiveRail.getAttribute("aria-valuenow"),"0");
   assert.equal(await objectiveRail.locator("i").count(),8);
   assert.equal(await objectiveRail.locator('[data-current="true"]').count(),1);
   assert.ok(await objectiveRail.evaluate(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.height<=3&&r.top>=p.top&&r.bottom<=p.bottom+1;}));
   assert.equal(await header.locator('.atelier-transport [data-atelier="command"]').count(),3);
   const live=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")||"null"));
   const deck=page.getByTestId("deck-resources");
   assert.equal(await deck.locator("[data-resource]").count(),3);
   assert.equal(await deck.locator('[data-resource="science"] strong').textContent(),String(Math.floor(live.science)));
   assert.ok((await deck.locator('[data-resource="api"] strong').textContent()).startsWith(String(live.api)+"/"));
   assert.equal(await deck.isVisible(),name==="desktop");
   const resourceToggle=page.getByTestId("deck-resource-toggle");
   if(name!=="desktop"){
    const stageBefore=await page.getByTestId("game-stage").boundingBox();
    await resourceToggle.click();
    assert.equal(await resourceToggle.getAttribute("aria-expanded"),"true");
    assert.ok(await deck.isVisible());
    const stageAfter=await page.getByTestId("game-stage").boundingBox();
    assert.deepEqual(stageAfter,stageBefore,"resource tray must not shrink campus viewport");
    const resourceBounds=await deck.boundingBox();
    assert.ok(resourceBounds.x>=0&&resourceBounds.x+resourceBounds.width<=profile.viewport.width+1);
    assert.ok(await deck.evaluate(el=>el.scrollWidth<=el.clientWidth+2),"resource tray overflow");
    await capture(page,p,"mobile-resource-console");
    await page.keyboard.press("Escape");
    assert.equal(await resourceToggle.getAttribute("aria-expanded"),"false");
    assert.equal(await deck.isVisible(),false);
    await resourceToggle.click();
    await page.getByTestId("simulation-speed").click();
    assert.equal(await deck.isVisible(),false);
    // Restore 1x without advancing the simulation.
    await page.getByTestId("simulation-speed").click();
    await page.getByTestId("simulation-speed").click();
   }else assert.equal(await resourceToggle.isVisible(),false);
   const speedButton=page.getByTestId("simulation-speed");
   for(const expected of [2,4,1]){
    await speedButton.click();
    assert.equal(await speedButton.getAttribute("aria-label"),"Velocità "+expected+"×");
   }
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week),live.week,"speed selection must not advance time while paused");

   const commandBounds=await header.evaluate(async h=>{
    const r=h.getBoundingClientRect();
    const controls=[...h.querySelectorAll(".aurelia-command button")].map(b=>{const bcr=b.getBoundingClientRect();return {w:bcr.width,h:bcr.height,left:bcr.left,right:bcr.right,top:bcr.top,bottom:bcr.bottom};});
    const crest=h.querySelector(".aurelia-crest img");
    await crest.decode();
    const style=getComputedStyle(crest);
    return {
      header:{left:r.left,right:r.right,top:r.top,bottom:r.bottom},controls,
      crestVisible:!!crest.getClientRects().length,
      crestLoaded:crest.complete&&crest.naturalWidth>0&&crest.naturalHeight>0,
      crestStyle:{fit:style.objectFit,radius:style.borderRadius,outline:style.outlineStyle},
    };
   });
   assert.ok(commandBounds.crestVisible,"crest retained at every viewport");
   assert.ok(commandBounds.crestLoaded,"HUD emblem must decode");
   assert.deepEqual(commandBounds.crestStyle,{fit:"contain",radius:"0px",outline:"none"},"preserve the flask silhouette and its single illustrated rim");
   for(const c of commandBounds.controls){assert.ok(c.w>=44&&c.h>=44,"command control target too small");assert.ok(c.left>=commandBounds.header.left-1&&c.right<=commandBounds.header.right+1,"command control clipped");}
   p.commandBounds=commandBounds;
   const starter=await capture(page,p,"starter");
   const sceneCanvas=page.getByTestId("campus-scene").locator("canvas");
   await page.waitForFunction(()=>!!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.guideSite);
   const site=JSON.parse(await sceneCanvas.getAttribute("data-guide-site"));
   assert.equal(site.type,"pilot");assert.equal(site.valid,true);
   assert.ok(site.w>0&&site.h>0);
   assert.equal(await sceneCanvas.getAttribute("data-build-preview"),null,"guidance is not a purchase preview");
   const mapTools=page.getByTestId("campus-tools"),cameraTools=page.getByTestId("campus-camera-controls");
   const overlays=mapTools.getByRole("group",{name:"Visualizzazioni campus"});
   await revealTools(page,"views");
   assert.equal(await overlays.getByRole("button").count(),4);
   await revealTools(page);
   assert.equal(await cameraTools.locator(".campus-lens").getByRole("button").count(),6);
   assert.equal(await cameraTools.getByRole("button",{name:"Panoramica terreni",exact:true}).count(),1);
   const fresh=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")||"null"));
   assert.equal(fresh.layoutVersion,2);assert.equal(fresh.tiles.length,24);assert.ok(fresh.tiles.every(r=>r.length===32));
   const rotateControl=cameraTools.getByRole("button",{name:"Ruota 3D a sinistra",exact:true});
   await rotateControl.focus();
   await page.keyboard.press("Tab");await page.keyboard.press("Shift+Tab");
   assert.ok(await rotateControl.evaluate(el=>el.matches(":focus-visible")&&getComputedStyle(el).outlineWidth==="2px"&&getComputedStyle(el).outlineOffset==="-3px"),"keyboard focus ring must remain inside instrument");
   await rotateControl.evaluate(el=>el.blur());
   const mapGeometry=async()=>{
    return page.evaluate(()=>{
     const stage=document.querySelector('[data-testid="game-stage"]').getBoundingClientRect();
     const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
     const tools=document.querySelector('[data-testid="campus-tools"]'),camera=document.querySelector('[data-testid="campus-camera-controls"]'),inspector=document.querySelector('[data-testid="campus-inspector"]');
     return {stage:{x:stage.x,y:stage.y,w:stage.width,h:stage.height},tools:rect(tools),camera:rect(camera),inspector:inspector?rect(inspector):null,buttons:[...tools.querySelectorAll("button"),...camera.querySelectorAll("button")].filter(el=>el.getClientRects().length).map(rect)};
    });
   };
   const checkMapGeometry=m=>{
    for(const b of m.buttons){assert.ok(b.w>=43.9&&b.h>=43.9,"map touch target "+JSON.stringify(b));assert.ok(b.x>=m.stage.x-1&&b.y>=m.stage.y-1&&b.x+b.w<=m.stage.x+m.stage.w+1&&b.y+b.h<=m.stage.y+m.stage.h+1,"map control outside stage");}
    if(m.inspector){const i=m.inspector;const overlap=(b)=>Math.min(b.x+b.w,i.x+i.w)-Math.max(b.x,i.x)>1&&Math.min(b.y+b.h,i.y+i.h)-Math.max(b.y,i.y)>1;assert.ok(!overlap(m.camera),"camera overlaps inspector");}
   };
   checkMapGeometry(await mapGeometry());
   for(const [label,mode,legend] of [["Rete kW","power","Non alimentata"],["Qualità","quality","Sterile / impianto GMP"],["Personale","staff","Ruolo non assegnato"]]){
    await revealTools(page,"views");
    checkMapGeometry(await mapGeometry());
    await overlays.getByRole("button",{name:label,exact:true}).click();
    assert.equal(await mapTools.getAttribute("data-overlay"),mode);
    await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.guideSite);
    await revealTools(page,"views");
    assert.equal(await overlays.getByRole("button",{name:label,exact:true}).getAttribute("aria-pressed"),"true");
    assert.equal(await overlays.locator('[aria-pressed="true"]').count(),1);
    assert.ok((await mapTools.getByTestId("campus-overlay-legend").innerText()).includes(legend));
    checkMapGeometry(await mapGeometry());
   }
   await capture(page,p,"map-overlay-staff");
   await overlays.getByRole("button",{name:"Normale",exact:true}).click();
   assert.equal(await mapTools.getByTestId("campus-overlay-legend").count(),0);
   await page.waitForFunction(()=>!!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.guideSite);
   await revealTools(page,"views");
   await mapTools.getByRole("button",{name:"Demolisci",exact:true}).click();
   assert.equal(await mapTools.getAttribute("data-mode"),"demolish");
   const modeNotice=mapTools.getByTestId("campus-mode-notice");
   assert.equal(await modeNotice.getAttribute("data-mode"),"demolish");
   await modeNotice.getByRole("button",{name:"Fine",exact:true}).click();
   assert.equal(await mapTools.getAttribute("data-mode"),"inspect");
   assert.equal(await modeNotice.count(),0);

   assert.ok(starter.share>=minShare,"map area "+starter.share+" below "+minShare);
   const guideToggle=page.locator(".aurelia-objective").getByRole("button",{name:"Guida e risorse",exact:true});
   await guideToggle.click();
   const guide=page.getByTestId("campus-guide");
   await guide.waitFor({state:"visible"});
   assert.equal(await guide.getByTestId("guide-resources").locator("> div").count(),4);
   assert.equal(await guide.locator('[data-atelier="readout"]').count(),4);
   assert.equal(await guide.getByRole("button",{name:"Chiudi guida",exact:true}).getAttribute("data-atelier"),"command");
   assert.equal(await page.locator('.aurelia-dock [data-atelier="navigation"] .atelier-icon').count(),6);
   const commandDock=page.getByTestId("campus-command-dock");
   assert.deepEqual(await commandDock.getByRole("button").evaluateAll(buttons=>buttons.map(b=>b.getAttribute("data-dock-group"))),["campus","operations","science","science","management","management"]);
   assert.equal(await commandDock.locator('[aria-current="page"]').count(),1);
   assert.equal(await commandDock.locator('[aria-current="page"]').getAttribute("aria-label"),"Campus");
   for(const button of await commandDock.getByRole("button").all()){
    const flagged=await button.getAttribute("data-attention")==="true";
    assert.equal(await button.locator(".atelier-dock-lamp").count(),Number(flagged));
    assert.equal(Boolean(await button.getAttribute("aria-description")),flagged);
   }
   const contrast=await guide.getByTestId("guide-visibility").evaluate(el=>{
    const luminance=rgb=>{const a=rgb.match(/[\d.]+/g).slice(0,3).map(v=>{const x=Number(v)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2];};
    const c=getComputedStyle(el),a=luminance(c.color),b=luminance(c.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
   });
   assert.ok(contrast>=4.5,"live Atelier command contrast "+contrast);

   const journey=guide.getByTestId("guide-journey");
   assert.equal(await journey.locator("span").count(),8);
   assert.equal(await journey.locator('[aria-current="step"]').count(),1);
   assert.equal(await journey.locator('[data-complete="true"]').count(),0);
   await capture(page,p,"guidance");
   const audio=guide.getByTestId("audio-settings");
   assert.equal(await audio.getByRole("button",{name:"Audio attivo",exact:true}).getAttribute("aria-pressed"),"true");
   await audio.getByRole("button",{name:"Audio attivo",exact:true}).click();
   assert.equal(await audio.getByRole("button",{name:"Audio disattivato",exact:true}).getAttribute("aria-pressed"),"false");
   await audio.getByRole("button",{name:"Ambiente attivo",exact:true}).click();
   assert.equal(await audio.getByRole("button",{name:"Ambiente disattivato",exact:true}).getAttribute("aria-pressed"),"false");
   await audio.getByRole("button",{name:"Musica attiva",exact:true}).click();
   assert.equal(await audio.getByRole("button",{name:"Musica disattivata",exact:true}).getAttribute("aria-pressed"),"false");
   const volume=audio.getByRole("slider",{name:"Volume audio"});
   await volume.fill("30");
   const savedAudio=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-audio-v1")));
   assert.deepEqual(savedAudio,{muted:true,volume:.3,ambient:false,music:false});
   await capture(page,p,"audio-settings");

   await guide.getByRole("button",{name:"Chiudi guida",exact:true}).click();
   const next=page.getByTestId("campus-next-action");
   await next.click();
   const inspector=page.getByTestId("campus-inspector");
   await inspector.waitFor({state:"visible"});
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.guideSite);
   assert.equal(await inspector.getByTestId("room-build-detail").getAttribute("data-compact"),"true");
   assert.equal(await inspector.getByTestId("first-room-quote").count(),1);
   await inspector.getByTestId("change-project").click();
   await inspector.getByTestId("preview-suggestion").waitFor();
   assert.equal(await inspector.locator('.aurelia-sheet-header [data-atelier="command"]').count(),2);
   const open=await capture(page,p,"inspector");
   if(name.includes("landscape")){assert.ok(open.inspector.w<open.stage.w*.45);assert.ok(open.uncovered>=.36,"map obscured by inspector");}
   if(name==="portrait")assert.ok(open.inspector.h<=open.stage.h*.43);
   await inspector.getByRole("button",{name:"Riduci scheda",exact:true}).click();
   const collapsed=await capture(page,p,"collapsed");
   assert.ok(collapsed.inspector.h<open.inspector.h,"collapse must recover scene space");
   await inspector.getByRole("button",{name:"Espandi scheda",exact:true}).click();
   await inspector.getByRole("button",{name:/^Chiudi/}).click();
   p.workspaceTransitions=[];
   // Leave the scrollable budget for another department before returning to
   // the map. The desktop staff roster may fit without scrolling.
   for(const [tab,id] of [["Contratti","deals"],["Ricerca","research"],["Tecnologie","tech"],["Bilancio","world"],["Staff","team"],["Campus","map"]]){
    const workspace=page.getByTestId("management-workspace");
    const previous=await workspace.count()?await workspace.evaluate(el=>{el.scrollTop=el.scrollHeight;return {id:el.getAttribute("data-workspace"),scrollTop:el.scrollTop};}):null;
    const button=page.getByRole("navigation",{name:"Gestione campus"}).getByRole("button",{name:tab,exact:true});
    if(id==="map"){
      await page.getByTestId("workspace-bar").getByRole("button",{name:"Torna al campus"}).focus();
      await page.keyboard.press("Escape");
    }else await button.click();
    assert.equal(await button.getAttribute("aria-current"),"page");
    assert.equal(await commandDock.locator('[aria-current="page"]').count(),1,"dock must identify exactly one current destination");
    if(id!=="map"){
      await workspace.waitFor({state:"visible"});
      assert.equal(await workspace.getAttribute("data-workspace"),id);
      const current=await workspace.evaluate(el=>({scrollTop:el.scrollTop,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight}));
      assert.equal(current.scrollTop,0,"new workspace inherits previous scroll: "+id);
      p.workspaceTransitions.push({previous,id,...current});
      const entry=await capture(page,p,"entry-"+id);
      assert.ok(entry.workspace.bar.h>=44&&entry.workspace.bar.y>=entry.stage.y-1,"workspace toolbar clipped");
      assert.ok(entry.workspace.clientHeight>0&&entry.workspace.scrollWidth<=entry.workspace.clientWidth+2,"workspace horizontal overflow "+id);
      if(id==="deals"){
        const board=workspace.getByTestId("contracts-console");
        assert.equal(await board.getAttribute("data-view"),"board");
        assert.equal(await board.locator("[data-station]").count(),4);
        for(const station of ["offers","queue","production","release"]){
          const art=board.getByTestId("contract-station-art-"+station);
          assert.equal(await art.count(),1,"station artwork slot missing: "+station);
          const size=await art.evaluate(el=>({w:el.clientWidth,h:el.clientHeight}));
          assert.ok(size.w>=26&&size.h>=26,"station artwork clipped: "+station);
        }
        assert.equal(entry.workspace.lanes.length,0);
        assert.ok(entry.workspace.scrollHeight<=entry.workspace.clientHeight+2,"contract board must not scroll vertically");
        const geometry=await board.getByTestId("contract-board-track").evaluate(el=>({width:el.clientWidth,height:el.clientHeight,scrollHeight:el.scrollHeight}));
        assert.ok(geometry.width>0&&geometry.height>=44,"contract board clipped");
        assert.ok(geometry.scrollHeight<=geometry.height+2,"contract board track overflows vertically");
      }
      if(id==="research"){
        const route=workspace.getByTestId("research-console");
        assert.equal(await route.getAttribute("data-view"),"map");
        assert.equal(entry.workspace.lanes.length,0,"default research route must not render planning lanes");
        assert.ok(entry.workspace.scrollHeight<=entry.workspace.clientHeight+2,"research route must not scroll vertically");
        const geometry=await route.getByTestId("research-map-scroll").evaluate(el=>({width:el.clientWidth,height:el.clientHeight,scrollWidth:el.scrollWidth,scrollHeight:el.scrollHeight}));
        assert.ok(geometry.width>0&&geometry.height>=44,"research route viewport clipped");
        assert.ok(geometry.scrollWidth>geometry.width,"all lifecycle stations must be reachable by horizontal navigation");
        assert.ok(geometry.scrollHeight<=geometry.height+2,"research track overflows vertically");
      }
      if(id==="team"){
        const deck=workspace.getByTestId("staff-console");
        assert.equal(await deck.getAttribute("data-view"),"deck");
        assert.equal(entry.workspace.lanes.length,0);
        assert.ok(entry.workspace.scrollHeight<=entry.workspace.clientHeight+2,"personnel deck outer scroll");
        const gallery=await deck.getByTestId("personnel-gallery").evaluate(el=>({w:el.clientWidth,h:el.clientHeight}));
        assert.ok(gallery.w>0&&gallery.h>=44,"personnel gallery clipped");
      }
      if(name==="desktop"){
        assert.ok(entry.workspace.widthUtilization>=.70,"desktop work surface too narrow "+id);
      }else if(entry.workspace.lanes.length===2){
        const [first,second]=entry.workspace.lanes;assert.ok(first.y+first.h<=second.y+1,"compact lanes overlap "+id);
      }
      // Bounded default views intentionally do not scroll the workspace body.
      // Keep the scroll-reset regression meaningful using the full staff
      // management view, which retains the original scrolling surface.
      if(id==="team"){
        await workspace.getByTestId("personnel-management").click();
        assert.equal(await workspace.getByTestId("staff-console").getAttribute("data-view"),"management");
        await workspace.getByTestId("staff-roster").waitFor({state:"visible"});
      }
      const toolbar=page.getByTestId("workspace-bar");
      const frame=page.getByTestId("workspace-frame");
      assert.equal(await frame.getAttribute("data-department"),id);
      const identity=await toolbar.evaluate(el=>{
        const title=el.querySelector(".atelier-workspace-identity strong"),emblem=el.querySelector(".atelier-department-emblem"),frame=el.closest('[data-testid="workspace-frame"]');
        const b=el.getBoundingClientRect(),r=emblem.getBoundingClientRect(),t=title.getBoundingClientRect();
        return {accent:getComputedStyle(frame).getPropertyValue("--department-metal").trim(),bar:getComputedStyle(el).backgroundImage,emblem:getComputedStyle(emblem).backgroundImage,titleFont:getComputedStyle(title).fontFamily,title:t.width,inside:r.top>=b.top-1&&r.bottom<=b.bottom+1,visible:r.width>0&&r.height>0};
      });
      const accents={deals:"#bd9a60",research:"#91b5a8",tech:"#91acc3",team:"#bba18f",world:"#c4b272"};
      assert.equal(identity.accent,accents[id]);
      assert.ok(identity.bar.includes("gradient")&&identity.emblem.includes("gradient")&&identity.titleFont.includes("NunitoCampus")&&identity.title>0&&identity.inside&&identity.visible,"department identity must render without clipping");
      const beforeBar=await toolbar.boundingBox();
      await workspace.evaluate(el=>{el.scrollTop=el.scrollHeight;});
      const afterBar=await toolbar.boundingBox();
      assert.ok(beforeBar&&afterBar&&Math.abs(beforeBar.y-afterBar.y)<1,"workspace toolbar scrolls with body");
      if(id==="deals"){
        await toolbar.getByRole("button",{name:"Torna al campus"}).click();
        assert.equal(await workspace.count(),0,"return command does not close workspace");
        await button.click();
        assert.equal(await workspace.getAttribute("data-workspace"),id);
      }
    }else assert.equal(await workspace.count(),0);
   }
   assert.ok(p.workspaceTransitions.some(t=>t.previous?.scrollTop>0),"exercise a transition from a scrolled workspace");
   await page.getByTestId("campus-scene").locator("canvas").waitFor({state:"visible"});
   const final=await capture(page,p,"returned");assert.ok(final.share>=minShare);
   // Exercise actual room management, not only the empty build sheet.
   await next.click();
   await inspector.getByTestId("change-project").click();
   await inspector.getByRole("button",{name:/^Stanza/}).click();
   const catalog=inspector.getByTestId("room-catalog");
   await catalog.waitFor({state:"visible"});
   const pilot=catalog.getByTestId("build-room-pilot");
   assert.equal(await pilot.getAttribute("data-availability"),"available");
   assert.equal(await pilot.getAttribute("data-recommended"),"true");
   assert.ok(await pilot.locator(".aurelia-footprint").count());
   for(const card of await catalog.locator("button.aurelia-catalog-card").all()){
     const blocked=await card.getAttribute("data-availability")==="blocked";
     assert.equal(await card.isDisabled(),blocked);
     assert.equal(await card.locator(blocked?".aurelia-catalog-block":".aurelia-catalog-ready").count(),1);
   }
   // A miniature is a real cached rendered image, not a decorative placeholder.
   await pilot.scrollIntoViewIfNeeded();
   const roomPreview=pilot.getByTestId("room-thumbnail-pilot");
   await page.waitForFunction(()=>document.querySelector('[data-testid="room-thumbnail-pilot"]')?.getAttribute("data-preview-state")==="ready",{},{timeout:30000});
   const pilotImage=await roomPreview.locator("img").getAttribute("src");
   assert.ok(pilotImage?.startsWith("data:image/png;base64,")&&pilotImage.length>2000);
   assert.ok(await roomPreview.locator("img").evaluate(img=>img.complete&&img.naturalWidth===240&&img.naturalHeight===180));
   const warehouse=catalog.getByTestId("build-room-warehouse");
   await warehouse.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelector('[data-testid="room-thumbnail-warehouse"]')?.getAttribute("data-preview-state")==="ready",{},{timeout:30000});
   assert.notEqual(await warehouse.locator("img").getAttribute("src"),pilotImage);
   await pilot.scrollIntoViewIfNeeded();
   await capture(page,p,"construction-catalog");
   const search=catalog.getByRole("searchbox",{name:"Cerca stanza"});
   await search.fill("nessuna stanza corrisponde xyz");
   assert.equal(await catalog.locator('[data-atelier="empty"]').count(),1);
   await catalog.getByRole("button",{name:"Azzera filtri",exact:true}).click();
   await catalog.getByRole("group",{name:"Categorie stanze"}).getByRole("button",{name:"Produzione",exact:true}).click();
   assert.equal(await pilot.count(),1);
   assert.equal(await catalog.getByTestId("build-room-warehouse").count(),0);
   const beforeBuild=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
   await pilot.click();
   const detail=catalog.getByTestId("room-build-detail");
   assert.equal(await detail.count(),1);
   const detailPreview=detail.getByTestId("room-thumbnail-pilot");
   await detailPreview.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelector('[data-testid="room-thumbnail-pilot"]')?.getAttribute("data-preview-state")==="ready",{},{timeout:30000});
   assert.equal(await detailPreview.getAttribute("data-furnished"),"false");
   assert.notEqual(await detailPreview.locator("img").getAttribute("src"),pilotImage);
   await detail.getByTestId("toggle-room-example").click();
   await page.waitForFunction(image=>document.querySelector('[data-testid="room-thumbnail-pilot"] img')?.getAttribute("src")===image,pilotImage);
   assert.equal(await detailPreview.locator("img").getAttribute("src"),pilotImage,"explicit example should reuse cached image");
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash),beforeBuild.cash);
   assert.match(await detail.innerText(),/Arredi esclusi/);
   assert.match(await detail.getByTestId("confirm-room-build").innerText(),/90[.]000/);
   assert.equal(Number(await detail.getByTestId("first-room-quote").getAttribute("data-balance")),beforeBuild.cash-90000+15000);
   const previewCanvas=page.getByTestId("campus-scene").locator("canvas");
   await page.waitForFunction(()=>!!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview);
   const ghost=JSON.parse(await previewCanvas.getAttribute("data-build-preview"));
   assert.equal(ghost.type,"pilot");assert.equal(ghost.valid,true);assert.ok(ghost.w>0&&ghost.h>0);
   const placement=detail.getByTestId("build-placement");
   assert.equal(await placement.getAttribute("data-valid"),"true");
   const sizing=detail.getByTestId("pilot-size-editor");
   await sizing.getByRole("button",{name:"Ruota stanza",exact:true}).click();
   await page.waitForFunction(()=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}");return p.w===2&&p.h===3;});
   await sizing.getByRole("button",{name:"Aumenta larghezza",exact:true}).click();
   await page.waitForFunction(()=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}");return p.w===3&&p.h===3;});
   assert.ok((await sizing.getByTestId("pilot-size-value").innerText()).includes("9 caselle"));
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash),beforeBuild.cash);
   await sizing.getByRole("button",{name:"Dimensioni iniziali",exact:true}).click();
   await page.waitForFunction(()=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}");return p.w===3&&p.h===2&&p.valid===true;});
   assert.equal(await page.getByTestId("campus-tools").getAttribute("data-mode"),"build");
   await revealTools(page,"views");
   const disabledDemolition=page.getByRole("button",{name:"Demolisci",exact:true});
   assert.ok(await disabledDemolition.isDisabled());
   const visualDisabled=await disabledDemolition.evaluate(el=>{const s=getComputedStyle(el);return {background:s.backgroundColor,cursor:s.cursor,shadow:s.boxShadow};});
   assert.equal(visualDisabled.background,"rgb(38, 60, 53)","disabled tool has matte face");
   assert.equal(visualDisabled.cursor,"not-allowed");
   assert.equal(visualDisabled.shadow,"none");
   await disabledDemolition.hover();
   assert.equal(await disabledDemolition.evaluate(el=>getComputedStyle(el).backgroundColor),visualDisabled.background,"disabled tool must not light up on hover");
   await placement.getByRole("button",{name:/Sposta a passi/}).click();
   const advance=placement.getByRole("button",{name:"Colonna successiva",exact:true});
   await advance.click();
   await page.waitForFunction(c=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}").c===c,ghost.c+1);
   for(let i=0;i<20&&await placement.getAttribute("data-valid")==="true";i++)await advance.click();
   assert.equal(await placement.getAttribute("data-valid"),"false");
   assert.ok(await detail.getByTestId("confirm-room-build").isDisabled());
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}").valid===false);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash),beforeBuild.cash);
   await placement.getByRole("button",{name:"Ripristina",exact:true}).click();
   await page.waitForFunction(c=>{const p=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview||"{}");return p.c===c&&p.valid===true;},ghost.c);
   assert.equal(await placement.getAttribute("data-valid"),"true");
   assert.ok(await detail.getByTestId("confirm-room-build").isEnabled());
   await capture(page,p,"construction-detail");
   await detail.getByRole("button",{name:"Torna al catalogo"}).click();
   assert.equal(await catalog.getAttribute("data-view"),"browse");
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview);
   await pilot.click();
   // Focus the actual close control as soon as the notice mounts. Waiting for
   // the 3D rebuild first can consume the whole 3.6 s reading window on CI.
   await page.getByTestId("game-stage").evaluate(stage=>{
     const focusNotice=new MutationObserver(()=>{
       const button=stage.querySelector('[data-testid="campus-feedback"][data-kind="construction"] button[aria-label="Chiudi notifica"]');
       if(!button)return;
       focusNotice.disconnect();
       button.focus();
     });
     focusNotice.observe(stage,{childList:true,subtree:true});
   });
   await catalog.getByTestId("confirm-room-build").click();
   const feedback=page.getByTestId("campus-feedback");
   await feedback.waitFor({state:"visible"});
   const closeNotice=feedback.getByRole("button",{name:"Chiudi notifica",exact:true});
   assert.ok(await closeNotice.evaluate(el=>document.activeElement===el));
   assert.equal(await feedback.getAttribute("data-paused"),"true");
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.buildPreview);
   assert.equal(await feedback.getAttribute("data-tone"),"success");
   assert.equal(await feedback.getAttribute("data-kind"),"construction");
   assert.equal(await feedback.locator(".aurelia-feedback-emblem svg").count(),1);
   assert.ok((await feedback.innerText()).includes("costruita"));
   assert.ok(await feedback.evaluate(el=>{const r=el.getBoundingClientRect(),s=el.closest('[data-testid="game-stage"]').getBoundingClientRect();return r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1;}));
   assert.equal(await feedback.getAttribute("data-paused"),"true");
   await closeNotice.click();
   const afterBuild=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
   const created=afterBuild.rooms.find(r=>!beforeBuild.rooms.some(p=>p.id===r.id));
   assert.ok(created&&created.type==="pilot");
   assert.equal(created.c,site.c);assert.equal(created.r,site.r);
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.guideSite);
   assert.equal(await objectiveRail.getAttribute("aria-valuenow"),"1");
   assert.equal(await objectiveRail.locator('i[data-complete="true"]').count(),1);
   await page.waitForFunction(id=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.constructionEvent||"{}").roomId===id,created.id);
   await page.waitForFunction(id=>{const e=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.constructionEvent||"{}");return e.roomId===id&&e.phase==="complete"&&e.active===false;},created.id);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash),afterBuild.cash,"presentation must not charge again");
   await capture(page,p,"construction-complete");

   await next.click();
   const panel=inspector.getByTestId("room-management");
   await panel.waitFor({state:"visible"});
   for(const section of ["room-status-summary","room-crew-section","room-equipment-section"])
     assert.equal(await panel.getByTestId(section).count(),1,"missing "+section);
   const overview=panel.getByTestId("room-status-summary");
   assert.equal(await overview.getAttribute("data-tone"),"warning");
   const condition=overview.getByTestId("room-condition-emblem");
   assert.equal(await condition.getAttribute("data-condition"),"attention");
   assert.equal(await condition.locator("svg").count(),1);
   const connectionState=overview.getByTestId("room-connection-state");
   assert.equal(await connectionState.getAttribute("data-connected"),"true");
   assert.equal(await connectionState.locator("svg").count(),1);
   assert.equal(await overview.locator(".aurelia-room-meter-label svg").count(),3);
   const roomVisual=await overview.evaluate(el=>{
     const action=el.querySelector('[data-testid="room-primary-action"]'),emblem=el.querySelector('[data-testid="room-condition-emblem"]');
     return {surface:getComputedStyle(el).backgroundImage,action:getComputedStyle(action).backgroundImage,emblem:emblem.getBoundingClientRect().width,actionHeight:action.getBoundingClientRect().height};
   });
   assert.ok(roomVisual.surface.includes("gradient")&&roomVisual.action.includes("gradient")&&roomVisual.emblem>=24&&roomVisual.actionHeight>=44,"room dossier must preserve readable primary action");
   assert.ok(await panel.evaluate(el=>el.firstElementChild?.getAttribute("data-testid")==="room-status-summary"),"room state must precede navigation");
   const shortcuts=panel.getByRole("tablist",{name:"Sezioni della stanza"});
   assert.equal(await shortcuts.getByRole("tab").count(),5);
   assert.equal(await shortcuts.getByTestId("jump-room-equipment-section").getAttribute("aria-selected"),"true");
   await shortcuts.getByTestId("jump-room-info-section").click();
   await panel.getByTestId("room-info-section").waitFor({state:"visible"});
   assert.equal(await panel.getByTestId("room-issue-missing-equipment").getAttribute("data-severity"),"blocked");
   const service=panel.getByTestId("room-context");
   assert.equal(await service.getAttribute("data-room-context"),"pilot");
   assert.ok((await service.innerText()).includes("Nessun ordine attivo"));
   assert.ok((await service.innerText()).includes("Non installato"));
   const performance=panel.getByTestId("room-performance");
   const perfText=(await performance.innerText()).toLocaleLowerCase("it-IT");
   assert.ok(perfText.includes("capacità nominale attuale"));
   assert.ok(perfText.includes("nessuna settimana registrata"));
   assert.ok(perfText.includes("costi fissi attuali / settimana"));
   assert.ok(perfText.includes("non rappresenta il margine"));
   assert.equal(await panel.getByTestId("room-about").isVisible(),true);
   await shortcuts.getByTestId("jump-room-decor-toggle").click();
   assert.equal(await panel.getByTestId("room-decor-section").isVisible(),true);
   assert.equal(await panel.getByTestId("room-decor-comfort").isVisible(),true);
   await shortcuts.getByTestId("jump-room-development-section").click();
   assert.equal(await panel.getByTestId("room-development-section").isVisible(),true);
   await shortcuts.getByTestId("jump-room-layout-section").click();
   assert.equal(await panel.getByTestId("room-layout-section").isVisible(),true);
   // The operating summary is only mounted in Operativa.
   await shortcuts.getByTestId("jump-room-equipment-section").click();
   await overview.waitFor({state:"visible"});
   const action=overview.getByTestId("room-primary-action");
   assert.equal((await action.innerText()).includes("Scegli attrezzatura"),true);
   assert.ok((await action.boundingBox()).height>=44);
   await action.click();
   await page.waitForFunction(()=>{const tab=document.querySelector('[data-testid="jump-room-equipment-section"]'),target=document.querySelector('[data-testid="room-equipment-section"]');return tab?.getAttribute("aria-selected")==="true"&&!!target;});
   assert.equal(await panel.getByTestId("room-equipment-section").isVisible(),true);
   assert.equal(await panel.locator(".aurelia-room-meter").count(),3);
   const slot=panel.getByTestId("gear-slot-0");
   await panel.getByTestId("gear-catalog").waitFor();
   assert.equal(await slot.getAttribute("aria-expanded"),"true");
   await slot.click();
   assert.equal(await slot.getAttribute("aria-expanded"),"false");
   const slotCanvas=page.getByTestId("campus-scene").locator("canvas");
   // Real raycast from the visible 3D marker on desktop. Other profiles cover
   // the accessible inspector fallback and synchronized physical highlight.
   if(name==="desktop"){
     await revealTools(page);
     await cameraTools.getByRole("button",{name:"Inquadra stanza 3D",exact:true}).click();
     await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');const s=JSON.parse(c?.dataset.renderStats||"{}");return !!s.camera?.focusedRoomId&&!s.camera.moving&&JSON.parse(c?.dataset.slotTargets||"[]").length>0;});
     const target=JSON.parse(await slotCanvas.getAttribute("data-slot-targets")).find(t=>t.index===0);
     assert.ok(target,"empty slot must project onto campus");
     await slotCanvas.click({position:{x:target.x,y:target.y}});
     await page.waitForFunction(()=>document.querySelector('[data-testid="gear-slot-0"]')?.getAttribute("aria-expanded")==="true");
     assert.equal(await panel.getByTestId("gear-catalog").count(),1);
   }else await slot.click();
   assert.equal(await slot.getAttribute("aria-expanded"),"true");
   await page.waitForFunction(()=>JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.selectedSlot||"{}").index===0);
   const gear=panel.getByTestId("gear-catalog");
   const reactor=gear.getByTestId("install-gear-reattore");
   assert.equal(await reactor.getAttribute("data-availability"),"available");
   assert.ok((await reactor.innerText()).includes("kW"));
   assert.ok((await reactor.innerText()).includes("/sett."));
   for(const card of await gear.locator("button.aurelia-catalog-card").all()){
     const blocked=await card.getAttribute("data-availability")==="blocked";
     assert.equal(await card.isDisabled(),blocked);
     assert.equal(await card.locator(blocked?".aurelia-catalog-block":".aurelia-catalog-ready").count(),1);
   }
   const preview=reactor.getByTestId("gear-preview-reattore");
   await preview.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelector('[data-testid="gear-preview-reattore"]')?.getAttribute("data-preview-state")==="ready",{},{timeout:30000});
   const image=preview.locator("img");
   assert.ok(await image.evaluate(img=>img.complete&&img.naturalWidth===240&&img.naturalHeight===180));
   const firstImage=await image.getAttribute("src");
   assert.ok(firstImage?.startsWith("data:image/png;base64,"));
   await slot.click();await slot.click();
   const cached=reactor.getByTestId("gear-preview-reattore");
   await cached.scrollIntoViewIfNeeded();
   await cached.locator("img").waitFor({state:"visible"});
   assert.equal(await cached.locator("img").getAttribute("src"),firstImage,"repeat catalog uses same cached preview");
   p.modelPreview={id:"reattore",width:240,height:180,cached:true};
   await capture(page,p,"equipment-catalog");
   const beforeInstall=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
   const gearSearch=gear.getByRole("searchbox",{name:"Cerca attrezzatura"});
   await gearSearch.fill("nessuna attrezzatura xyz");
   assert.equal(await gear.locator('[data-atelier="empty"]').count(),1);
   await gear.getByRole("button",{name:"Azzera filtri",exact:true}).click();
   await reactor.click();
   const installDetail=gear.getByTestId("gear-install-detail");
   assert.equal(await gear.getAttribute("data-view"),"detail");
   await page.waitForFunction(()=>{const e=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentPreview||"{}");return e.defId==="reattore"&&e.valid===true&&e.mode==="model"&&e.index===0;});
   const ghostEquipment=JSON.parse(await slotCanvas.getAttribute("data-equipment-preview"));
   const ghostSlot=JSON.parse(await slotCanvas.getAttribute("data-selected-slot"));
   assert.equal(ghostEquipment.roomId,ghostSlot.roomId);assert.equal(ghostEquipment.c,ghostSlot.c);assert.equal(ghostEquipment.r,ghostSlot.r);
   await revealTools(page,"views");
   assert.ok(await page.getByRole("button",{name:"Demolisci",exact:true}).isDisabled());
   assert.ok((await installDetail.innerText()).includes("Cassa senza premi"));
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash),beforeInstall.cash);
   await installDetail.getByRole("button",{name:"Torna alle attrezzature"}).click();
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentPreview);
   assert.equal(await gear.getAttribute("data-view"),"browse");
   await reactor.click();
   await page.waitForFunction(()=>!!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentPreview);
   await capture(page,p,"equipment-install-detail");
   await gear.getByTestId("confirm-gear-install").click();
   await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');return !c?.dataset.selectedSlot&&!c?.dataset.equipmentPreview;});
   await page.waitForFunction(()=>{const e=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentEvent||"{}");return e.kind==="install"&&e.defId==="reattore"&&e.index===0;});
   const installedCash=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash);
   await page.waitForFunction(()=>{const e=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.equipmentEvent||"{}");return e.kind==="install"&&e.active===false;});
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash),installedCash);
   await capture(page,p,"equipment-install-complete");
   await next.click();
   await panel.getByTestId("assign-operator").first().click();
   const g=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")||"null"));
   const room=g.rooms.find(r=>r.type==="pilot");
   assert.ok(room.slots.some(s=>s.item?.defId==="reattore"));
   assert.ok(g.staff.some(s=>s.roomId===room.id&&s.role==="operator"));
   const operator=g.staff.find(s=>s.roomId===room.id&&s.role==="operator");
   const state=panel.getByTestId("room-staff-state-"+operator.id);
   assert.ok(["walking","blocked","idle","waiting","ready","working","support"].includes(await state.getAttribute("data-pose")));
   if(g.staffMotion?.[operator.id]?.state==="walking")assert.equal(await state.innerText(),"In arrivo");
   assert.equal(await panel.locator(".aurelia-gear-slot.is-equipped .aurelia-gear-state").count(),1);
   const installed=panel.getByTestId("installed-gear-0");
   assert.equal(await installed.getByTestId("installed-gear-thumb-0").isVisible(),true);
   assert.equal(await installed.getByTestId("gear-upgrade-note").isVisible(),true);
   const installedHeading=installed.getByTestId("gear-slot-0");
   assert.equal(await installedHeading.getAttribute("aria-pressed"),"false");
   const beforeSelection=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash);
   if(name==="desktop"){
     await revealTools(page);
     await cameraTools.getByRole("button",{name:"Inquadra stanza 3D",exact:true}).click();
     await page.waitForFunction(()=>{const c=document.querySelector('[data-testid="campus-scene"] canvas');const s=JSON.parse(c?.dataset.renderStats||"{}");return !!s.camera?.focusedRoomId&&!s.camera.moving&&JSON.parse(c?.dataset.equipmentTargets||"[]").length>0;});
     const target=JSON.parse(await slotCanvas.getAttribute("data-equipment-targets")).find(t=>t.index===0);
     assert.ok(target,"installed model has a projected target");
     await slotCanvas.click({position:{x:target.x,y:target.y}});
     await page.waitForFunction(()=>document.querySelector('[data-testid="installed-gear-0"] [data-testid="gear-slot-0"]')?.getAttribute("aria-pressed")==="true");
   }else await installedHeading.click();
   assert.equal(await installedHeading.getAttribute("aria-pressed"),"true");
   await page.waitForFunction(()=>{const e=JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.selectedSlot||"{}");return e.index===0&&e.occupied===true;});
   assert.ok((await installed.getByTestId("installed-gear-details").innerText()).includes("Valore di vendita"));
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).cash),beforeSelection);
   await capture(page,p,"installed-equipment-selected");
   await installedHeading.click();
   await page.waitForFunction(()=>!document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.selectedSlot);


   assert.ok((await panel.getByTestId("room-status-summary").innerText()).includes("1/1"));
   checkMapGeometry(await mapGeometry());
   await revealTools(page);
   assert.equal(await cameraTools.getByRole("button",{name:"Inquadra stanza 3D",exact:true}).count(),1);
   const roomCapture=await capture(page,p,"room-management");
   assert.ok(roomCapture.inspector&&roomCapture.inspector.h>0);
   await inspector.getByRole("button",{name:/^Chiudi/}).click();
   await page.getByRole("navigation",{name:"Gestione campus"}).getByRole("button",{name:"Contratti",exact:true}).click();
   const consolePanel=page.getByTestId("contracts-console");
   await consolePanel.waitFor({state:"visible"});
   assert.equal(await consolePanel.getAttribute("data-view"),"board");
   assert.equal(await consolePanel.locator("[data-station]").count(),4);
   assert.equal(await consolePanel.getByTestId("contract-arrival").count(),0,"opening board must not fake a transfer");
   const contractTrack=consolePanel.getByTestId("contract-board-track");
   await contractTrack.focus();
   await page.keyboard.press("End");
   const endScroll=await contractTrack.evaluate(el=>({left:el.scrollLeft,max:el.scrollWidth-el.clientWidth}));
   assert.ok(Math.abs(endScroll.left-endScroll.max)<=2,"keyboard End must reach last station");
   await page.keyboard.press("Home");
   assert.ok(await contractTrack.evaluate(el=>el.scrollLeft<=2),"keyboard Home must return to first station");
   await consolePanel.getByTestId("board-lines").click();
   const dispatch=consolePanel.getByTestId("contract-dispatch");
   await dispatch.waitFor({state:"visible"});
   assert.ok(await dispatch.getByTestId("dispatch-line").count()>0,"built production lines must appear in dispatch");
   await page.keyboard.press("Escape");
   assert.equal(await dispatch.count(),0);
   await page.waitForFunction(()=>document.activeElement?.getAttribute("data-testid")==="board-lines");
   await consolePanel.getByTestId("board-materials").click();
   const materials=consolePanel.getByTestId("contract-materials");
   await materials.waitFor({state:"visible"});
   for(const key of ["api","solvent","eccipient","vials"]){
     const card=materials.getByTestId("material-stock-"+key);
     assert.equal(await card.count(),1,"material stock card missing");
     const gauge=Number(await card.getByRole("progressbar").getAttribute("aria-valuenow"));
     assert.ok(Number.isFinite(gauge)&&gauge>=0&&gauge<=100,"material gauge out of range");
   }
   await page.keyboard.press("Escape");
   assert.equal(await materials.count(),0);
   await page.waitForFunction(()=>document.activeElement?.getAttribute("data-testid")==="board-materials");
   await consolePanel.getByTestId("board-deliveries").click();
   const deliveryDeck=consolePanel.getByTestId("contract-deliveries");
   await deliveryDeck.waitFor({state:"visible"});
   assert.equal(await deliveryDeck.getByTestId("delivery-ticket").count(),0,"no deliveries before first lot");
   assert.equal(await deliveryDeck.getByTestId("delivery-cash").getAttribute("data-amount"),"0");
   assert.equal(await deliveryDeck.getByTestId("delivery-terms").getAttribute("data-amount"),"0");
   await page.keyboard.press("Escape");
   assert.equal(await deliveryDeck.count(),0);
   await page.waitForFunction(()=>document.activeElement?.getAttribute("data-testid")==="board-deliveries");
   const boardOffer=consolePanel.getByTestId("board-offer").first();
   await boardOffer.click();
   const boardDrawer=consolePanel.getByTestId("contract-board-drawer");
   assert.ok(await boardDrawer.isVisible());
   assert.equal(await boardDrawer.getByTestId("sign-offer").count(),1);
   await page.keyboard.press("Escape");
   assert.equal(await boardDrawer.count(),0);
   await page.waitForFunction(()=>document.activeElement?.getAttribute("data-testid")==="board-offer");
   await consolePanel.getByRole("navigation",{name:"Stazioni commesse"}).getByRole("button",{name:/^Controllo/}).click();
   await capture(page,p,"contracts-board");
   await consolePanel.getByRole("button",{name:"Gestione",exact:true}).click();
   assert.equal(await consolePanel.getAttribute("data-view"),"management");
   const contractPlanning=await metrics(page);
   const [contractLeft,contractRight]=contractPlanning.workspace.lanes;
   assert.ok(contractLeft&&contractRight,"contract management lanes missing");
   if(name==="desktop")assert.ok(contractLeft.x+contractLeft.w<=contractRight.x+1&&Math.abs(contractLeft.y-contractRight.y)<=2,"desktop contract lanes do not align");
   else assert.ok(contractLeft.y+contractLeft.h<=contractRight.y+1,"compact contract lanes overlap");
   assert.equal(await consolePanel.getByRole("navigation",{name:"Sezioni contratti"}).getByRole("button").count(),4);
   assert.equal(await consolePanel.locator(".aurelia-flow-metrics>div").count(),4);
   assert.equal(await consolePanel.getByTestId("production-late-count").innerText(),"0 in ritardo");
   await capture(page,p,"contracts-overview");
   await consolePanel.getByRole("button",{name:/^Offerte/}).click();
   const offer=consolePanel.locator('[data-intro="true"]').first();
   await offer.waitFor({state:"visible"});
   assert.ok(["ready","risk","blocked"].includes(await offer.getAttribute("data-readiness")));
   await offer.getByRole("button",{name:"Dettagli",exact:true}).click();
   assert.ok(await offer.getByTestId("decline-offer").isVisible());
   await capture(page,p,"contract-offer");
   await consolePanel.getByRole("button",{name:"Scorte",exact:true}).click();
   assert.equal(await consolePanel.locator(".aurelia-stock-meter").count(),4);
   await capture(page,p,"contract-stock");
   const dock=page.getByRole("navigation",{name:"Gestione campus"});
   await dock.getByRole("button",{name:"Ricerca",exact:true}).click();
   const research=page.getByTestId("research-console");
   await research.waitFor({state:"visible"});
   assert.equal(await research.getAttribute("data-view"),"map");
   assert.equal(await research.locator("[data-stage-node]").count(),11);
   assert.equal(await research.locator("[data-stage-node] [data-research-art]").count(),11);
   assert.ok(await research.locator('[data-research-art="discovery"]').isVisible());
   assert.equal(await research.getByTestId("research-program").count(),0);
   assert.equal(await page.getByTestId("management-workspace").evaluate(el=>el.scrollHeight>el.clientHeight+2),false);
   const mapViewport=research.getByTestId("research-map-scroll");
   assert.ok((await mapViewport.boundingBox()).height>=44);
   assert.equal(await research.evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
   await mapViewport.focus();
   await page.keyboard.press("End");
   assert.ok(await mapViewport.evaluate(el=>el.scrollLeft>0));
   await page.keyboard.press("Home");
   assert.equal(await mapViewport.evaluate(el=>el.scrollLeft),0);
   const route=research.getByRole("group",{name:"Fasi dei progetti"});
   await route.getByRole("button",{name:"Clinica",exact:true}).click();
   assert.ok(await research.getByTestId("research-map-scroll").evaluate(el=>el.scrollLeft>0));
   await research.getByRole("group",{name:"Azioni ricerca"}).getByRole("button",{name:"Nuovo progetto",exact:true}).click();
   assert.ok(await research.getByTestId("research-map-drawer").getByTestId("research-new").isVisible());
   assert.equal(await research.getByTestId("research-map-drawer").locator(".aurelia-research-modality [data-research-art]").count(),2);
   await page.keyboard.press("Escape");
   assert.equal(await research.getByTestId("research-map-drawer").count(),0);
   await page.waitForFunction(()=>document.activeElement?.textContent?.includes("Nuovo progetto"));
   await research.getByRole("group",{name:"Azioni ricerca"}).getByRole("button",{name:/^Laboratori/}).click();
   const labDeck=research.getByTestId("research-visual-labs");
   assert.ok(await labDeck.isVisible());
   assert.equal(await labDeck.getByRole("group",{name:"Priorità scientifica"}).getByRole("button").count(),2);
   await labDeck.getByTestId("research-priority-knowledge").click();
   assert.equal(await labDeck.getByTestId("research-priority-knowledge").getAttribute("aria-pressed"),"true");
   await labDeck.getByTestId("research-priority-projects").click();
   await research.getByRole("button",{name:"Chiudi pannello ricerca"}).click();
   await research.getByRole("group",{name:"Azioni ricerca"}).getByRole("button",{name:/^Esiti/}).click();
   assert.ok(await research.getByTestId("research-outcomes").isVisible());
   await research.getByRole("button",{name:"Chiudi pannello ricerca"}).click();
   await capture(page,p,"research-map");
   await research.getByRole("group",{name:"Vista ricerca"}).getByRole("button",{name:"Gestione",exact:true}).click();
   // The legacy two-lane contract belongs to planning mode, not the default illustrated map.
   const planning=await metrics(page);
   const [planningLeft,planningRight]=planning.workspace.lanes;
   assert.ok(planningLeft&&planningRight,"research planning lanes missing");
   if(name==="desktop"){
     assert.ok(planningLeft.x+planningLeft.w<=planningRight.x+1&&Math.abs(planningLeft.y-planningRight.y)<=2,"desktop planning lanes do not align research");
   }else{
     assert.ok(planningLeft.y+planningLeft.h<=planningRight.y+1,"compact research planning lanes overlap");
   }

   assert.equal(await research.getByTestId("research-metrics").locator("> div").count(),3);
   const researchStatus=research.getByTestId("research-status-summary");
   assert.equal(await researchStatus.locator(":scope > div").count(),4);
   const projectFilters=research.getByRole("group",{name:"Filtra progetti"});
   const actionFilter=projectFilters.getByRole("button",{name:"Da verificare",exact:true});
   await actionFilter.click();
   assert.equal(await actionFilter.getAttribute("aria-pressed"),"true");
   assert.ok((await actionFilter.boundingBox()).height>=44);
   await projectFilters.getByRole("button",{name:"Tutti",exact:true}).click();
   const labBoard=research.getByTestId("research-lab-board");
   const labSummary=labBoard.locator("summary");
   assert.equal(await labBoard.getAttribute("open"),null);
   await labSummary.click();
   assert.ok((await labSummary.boundingBox()).height>=44);
   assert.equal(await labBoard.getByTestId("research-lab-allocation").locator(":scope > div").count(),3);
   await labSummary.click();
   assert.equal(await labBoard.getAttribute("open"),null);
   const strategyPanel=research.getByTestId("research-strategy");
   assert.equal(await strategyPanel.getAttribute("open"),null);
   const strategySummary=strategyPanel.locator("summary");
   assert.ok((await strategySummary.boundingBox()).height>=44);
   await strategySummary.click();
   assert.equal(await strategyPanel.getAttribute("open"),"");
   assert.ok(await strategyPanel.getByTestId("strategy-empty").isVisible());
   await strategySummary.click();
   assert.equal(await strategyPanel.getAttribute("open"),null);
   const lifecycle=research.getByTestId("research-lifecycle");
   assert.equal(await lifecycle.locator("[data-testid^='pipeline-stage-']").count(),11);
   const clinicalStage=lifecycle.getByTestId("pipeline-stage-phase1");
   await clinicalStage.click();
   assert.equal(await clinicalStage.getAttribute("aria-pressed"),"true");
   assert.ok((await clinicalStage.boundingBox()).height>=44);
   assert.ok(await lifecycle.getByText("Fase selezionata:",{exact:false}).isVisible());
   await lifecycle.getByRole("button",{name:"Tutte le fasi",exact:true}).click();
   assert.equal(await clinicalStage.getAttribute("aria-pressed"),"false");
   const lifecycleSummary=lifecycle.locator("summary");
   assert.ok((await lifecycleSummary.boundingBox()).height>=44);
   await lifecycleSummary.click();
   assert.equal(await lifecycle.getAttribute("open"),null);
   assert.equal(await clinicalStage.isVisible(),false);
   await lifecycleSummary.click();
   assert.equal(await lifecycle.getAttribute("open"),"");
   assert.equal(await clinicalStage.isVisible(),true);
   assert.equal(await research.getByRole("group",{name:"Vista ricerca"}).getByRole("button",{name:"Gestione",exact:true}).getAttribute("aria-pressed"),"true");
   assert.ok(await research.getByTestId("research-pipeline").getByRole("heading",{name:"Progetti di ricerca",exact:true}).isVisible());
   const researchOverflow=await research.evaluate(el=>el.scrollWidth>el.clientWidth+2);
   assert.equal(researchOverflow,false,"research workspace must not overflow horizontally");
   await capture(page,p,"research-overview");
   await research.getByRole("button",{name:"Nuovo progetto",exact:true}).click();
   const project=research.getByTestId("research-new");
   await project.getByRole("button",{name:"Biologico",exact:true}).click();
   assert.equal(await project.getByRole("button",{name:"Biologico",exact:true}).getAttribute("aria-pressed"),"true");
   assert.ok(await project.getByRole("button",{name:/Avvia progetto/}).isDisabled());
   assert.ok(await project.getByTestId("research-start-block").isVisible());
   await capture(page,p,"research-new");
   await dock.getByRole("button",{name:"Tecnologie",exact:true}).click();
   const technologies=page.getByTestId("technology-console");
   assert.equal(await technologies.getAttribute("data-view"),"atlas");
   assert.equal(await technologies.locator("article[data-tech-state]").count(),0);
   const technologyViewport=technologies.getByTestId("technology-map-scroll");
   assert.ok((await technologyViewport.boundingBox()).height>44);
   assert.equal(await page.getByTestId("management-workspace").evaluate(el=>el.scrollHeight>el.clientHeight+2),false);
   assert.ok((await technologyViewport.boundingBox()).height>=45);
   await capture(page,p,"technology-atlas-default");

   const technologyMap=technologies.getByTestId("technology-map");
   assert.equal(await technologyMap.locator('[data-testid^="tech-node-"]').count(),TECH.length);
   assert.equal(await technologyMap.locator("[data-portrait]").count(),TECH.length);
   assert.equal(await technologyMap.locator("[data-portrait=reattore50]").count(),1);
   assert.equal(await technologyMap.locator("[data-portrait=scaleup]").count(),1);

   assert.equal(await technologyMap.locator("path[data-edge]").count(),TECH.reduce((n,t)=>n+t.need.length,0));
   for(const id of ["rete-campus","interventi-coordinati","automazione","flessibili","specialistiche","scenari-mercato"]){
    assert.equal(await technologyMap.getByTestId("tech-node-"+id).count(),1);
    assert.equal(await technologyMap.locator(`[data-portrait="${id}"]`).count(),1);
    for(const need of TECH.find(t=>t.id===id).need)
      assert.equal(await technologyMap.locator(`path[data-edge="${need}-${id}"]`).count(),1);
   }
   const zoomControls=technologyMap.getByRole("group",{name:"Navigazione albero"});
   assert.equal(await technologyMap.locator(".aurelia-atlas-lane").count(),7);
   const mini=technologyMap.getByTestId("technology-minimap");
   assert.ok(await mini.isVisible());
   await zoomControls.getByRole("button",{name:"Inquadra tutto"}).click();
   await page.waitForFunction(()=>{const el=document.querySelector('[data-testid="technology-map-scroll"]'),extent=el?.querySelector(".aurelia-tech-map-extent");if(!el||!extent)return false;const r=extent.getBoundingClientRect();return r.width<=el.clientWidth+2&&r.height<=el.clientHeight+2;}).catch(async e=>{const geometry=await technologyViewport.evaluate(el=>({width:el.clientWidth,height:el.clientHeight,extent:el.querySelector(".aurelia-tech-map-extent")?.getBoundingClientRect().toJSON(),zoom:el.querySelector(".aurelia-tech-map-canvas")?.style.transform}));throw new Error("Atlas fit failed: "+JSON.stringify(geometry),{cause:e});});

   assert.ok(Number((await zoomControls.getByRole("button",{name:"Ripristina zoom"}).innerText()).replace("%",""))<=100);
   await zoomControls.getByRole("button",{name:"Ripristina zoom"}).click();
   await mini.click();
   assert.equal(await technologies.locator("article[data-tech-state]").count(),0);

   await zoomControls.getByRole("button",{name:"Aumenta zoom"}).click();
   assert.equal(await zoomControls.getByRole("button",{name:"Ripristina zoom"}).innerText(),"125%");
   // Drag from a technology node. Measure before release to distinguish
   // a moving viewport from an inertial animation after the gesture.
   if(profile.hasTouch){
    const touch=await ctx.newCDPSession(page);
    const gesture=await technologyViewport.evaluate(el=>{
     const node=el.querySelector('[data-testid="tech-node-scaleup"]');
     if(!node)throw Error("missing pan test node");
     let r=el.getBoundingClientRect(),n=node.getBoundingClientRect();
     el.scrollTo({left:el.scrollLeft+n.left+n.width/2-r.left-r.width/2,top:el.scrollTop+n.top+n.height/2-r.top-r.height/2,behavior:"instant"});
     r=el.getBoundingClientRect();n=node.getBoundingClientRect();
     const x=n.left+n.width/2,y=n.top+n.height/2;
     const remaining=el.scrollWidth-el.clientWidth-el.scrollLeft;
     const delta=remaining>=90&&x-r.left>=90?-80:el.scrollLeft>=90&&r.right-x>=90?80:0;
     return {x,y,delta,left:el.scrollLeft,hit:document.elementFromPoint(x,y)?.closest('[data-testid^="tech-node-"]')?.getAttribute("data-testid")};
    });
    assert.equal(gesture.hit,"tech-node-scaleup","touch must start on a technology node");
    assert.ok(Math.abs(gesture.delta)>=80,"atlas needs room for a meaningful drag");
    try{
     await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:gesture.x,y:gesture.y,id:1}]});
     for(let step=1;step<=5;step++){
      const dx=gesture.delta*step/5;
      await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:gesture.x+dx,y:gesture.y,id:1}]});
      if(step===3||step===5){
       const minimum=step===3?15:45;
       await page.waitForFunction(({left,sign,minimum})=>{const el=document.querySelector('[data-testid="technology-map-scroll"]');return !!el&&(el.scrollLeft-left)*sign>=minimum;},{left:gesture.left,sign:Math.sign(-gesture.delta),minimum},{timeout:2000,polling:"raf"});
      }
     }
    }finally{
     await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
     await touch.detach();
    }
    assert.equal(await technologyMap.locator('[data-testid^="tech-node-"][aria-pressed="true"]').count(),0,"panning must not select a technology");
   }

   await zoomControls.getByRole("button",{name:"Ripristina zoom"}).click();
   assert.equal(await zoomControls.getByRole("button",{name:"Ripristina zoom"}).innerText(),"100%");
   const mapBranches=technologyMap.getByRole("group",{name:"Evidenzia ramo nell’albero"});
   for(const area of ["Produzione","Qualità","Ricerca e sviluppo","Logistica","Personale","Infrastrutture","Commerciale"]){
    const button=mapBranches.getByRole("button",{name:area,exact:true});
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    assert.ok(await technologyViewport.evaluate((el,area)=>{
     const r=el.getBoundingClientRect();
     return [...el.querySelectorAll('[data-related=true]')].some(n=>{
      const b=n.getBoundingClientRect();
      return n.querySelector("small")?.textContent===area&&b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top;
     });
    },area));
   }
   await mapBranches.getByRole("button",{name:"Tutti",exact:true}).click();
   const scaleupNode=technologyMap.getByTestId("tech-node-scaleup");
   await scaleupNode.click();
   assert.equal(await scaleupNode.getAttribute("aria-pressed"),"true");
   assert.ok((await scaleupNode.boundingBox()).height>=44);
   assert.equal(await technologyMap.locator('path[data-edge="analitica-scaleup"][data-cross="true"][data-highlight="true"]').count(),1);
   assert.equal(await technologyMap.locator('path[data-edge="reattore50-scaleup"][data-highlight="true"]').count(),1);
   assert.ok(await technologies.getByTestId("technology-atlas-selection").isVisible());
   assert.equal(await technologies.locator("article[data-tech-state]").count(),0);
   await technologies.getByTestId("tech-map-open-detail").click();
   assert.equal(await technologies.getByTestId("technology-atlas-inspector").locator("article[data-tech-state]").count(),1);
   assert.equal(await technologies.getByTestId("tech-scaleup").evaluate(el=>el===document.activeElement),true);
   assert.equal(await technologies.evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
   const scaleupCard=technologies.getByTestId("tech-scaleup");
   assert.equal(await scaleupCard.locator("[data-portrait=scaleup]").count(),1);
   await scaleupCard.locator("[data-portrait=scaleup]").waitFor({state:"visible"});

   const masteryPanel=scaleupCard.getByTestId("tech-mastery");
   await masteryPanel.locator("summary").click();
   assert.equal(await masteryPanel.getByTestId("mastery-cost").locator(":scope > div").count(),2);
   assert.equal(await masteryPanel.getAttribute("data-mastery-state"),"locked");
   assert.equal(await masteryPanel.getByRole("button",{name:/^Approfondisci/}).isDisabled(),true);
   await masteryPanel.locator("summary").click();

   assert.equal(await scaleupCard.getByTestId("tech-base-cost").locator(":scope > div").count(),2);
   const unlockDisclosure=scaleupCard.getByTestId("tech-unlocks");
   await unlockDisclosure.locator("summary").click();
   assert.ok(await unlockDisclosure.getByTestId("tech-unlock-upgrade-reattore-3").isVisible());
   await unlockDisclosure.locator("summary").click();
   const technologyRoute=scaleupCard.getByTestId("tech-route");
   await technologyRoute.locator("summary").click();
   assert.ok(await technologyRoute.getByTestId("tech-route-step-scaleup").isVisible());
   assert.equal(await technologyRoute.getByTestId("tech-route-total").locator(":scope > div").count(),2);
   await technologyRoute.locator("summary").click();
   await scaleupCard.getByRole("button",{name:/Analitica/}).click();
   assert.ok(await technologies.getByTestId("tech-analitica").isVisible());
   await page.keyboard.press("Escape");
   await page.waitForFunction(()=>document.activeElement?.getAttribute("data-testid")==="tech-node-analitica");

   assert.equal(await technologies.getByTestId("technology-atlas-inspector").count(),0);
   await technologies.getByRole("group",{name:"Vista tecnologie"}).getByRole("button",{name:"Catalogo",exact:true}).click();
   const branches=technologies.getByRole("group",{name:"Rami tecnologici"});
   assert.equal(await branches.getByRole("button").count(),7);
   for(const button of await branches.getByRole("button").all()){
     await button.click();
     assert.equal(await button.getAttribute("aria-pressed"),"true");
     assert.ok(await technologies.locator("[data-tech-state]").count()>0);
   }
   assert.equal(await technologies.getByTestId("technology-status-summary").locator(":scope > div").count(),4);
   const technologyFilters=technologies.getByRole("group",{name:"Filtra tecnologie"});
   const blockedTechnology=technologyFilters.getByRole("button",{name:"Bloccate",exact:true});
   await blockedTechnology.click();
   assert.equal(await blockedTechnology.getAttribute("aria-pressed"),"true");
   assert.ok((await blockedTechnology.boundingBox()).height>=44);
   assert.equal(await technologies.locator('[data-tech-state]:not([data-tech-state="blocked"])').count(),0);
   await technologyFilters.getByRole("button",{name:"Tutte",exact:true}).click();
   const masteryOverview=technologies.getByTestId("mastery-overview");
   await masteryOverview.locator("summary").click();
   assert.equal(await masteryOverview.getByTestId("mastery-summary").locator(":scope > div").count(),4);
   await masteryOverview.locator("summary").click();
   const technologySearch=technologies.getByRole("searchbox",{name:"Cerca in tutti i rami"});
   await technologySearch.fill("Jukebox");
   assert.equal(await technologies.locator("[data-tech-state]").count(),1);
   const unlock=technologies.getByTestId("tech-unlock-decor-jukebox-riviera");
   assert.ok(await unlock.isVisible());
   assert.ok(await unlock.locator(".decor-portrait").isVisible());
   for(const [term,id,items] of [
     ["Ripetitore di linea","automazione",["room-automation","gear-console-automatica","gear-ripetitore-linea","gear-banco-supervisione","decor-mappa-segnali"]],
     ["Proiettore comparativo","scenari-mercato",["gear-proiettore-comparativo","decor-archivio-ipotesi"]],
     ["Stazione specialistica","specialistiche",["room-verification","gear-stazione-specialistica","gear-banco-esiti","decor-vassoio-documenti"]],
     ["Selettore di linea","flessibili",["gear-selettore-linea","decor-portaordini"]],
     ["Ripartitore","rete-campus",["room-energycenter","gear-console-rete","gear-ripartitore","decor-planimetria-elettrica"]],
     ["Terminale manutenzioni","interventi-coordinati",["gear-terminale-manutenzioni","decor-portachiavi-interventi"]]
   ]){
    await technologySearch.fill(term);
    const card=technologies.getByTestId("tech-"+id);
    assert.ok(await card.isVisible());
    for(const item of items)assert.ok(await card.getByTestId("tech-unlock-"+item).isVisible(),item);
    if(id==="scenari-mercato"){
      const cost=await card.getByTestId("tech-market-study").innerText();
      assert.match(cost,/42 mila/);
      assert.match(cost,/298 mila/);
      assert.match(cost,/3 kW/);
      assert.equal(await card.getByTestId("tech-market-study-open").count(),0);
    }
    if(id==="specialistiche"){
      const cost=await card.getByTestId("tech-verification").innerText();
      assert.match(cost,/160 mila/);
      assert.match(cost,/290 mila/);
      assert.match(cost,/2 kW/);
      assert.equal(await card.getByTestId("tech-verification-open").count(),0);
    }
    assert.ok(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+2),term+" overflow");
   }
   await technologySearch.fill("Scale-up");
   assert.equal(await technologies.getByTestId("tech-scaleup").count(),1);
   await technologies.getByRole("button",{name:"Azzera",exact:true}).click();
   assert.equal(await technologySearch.inputValue(),"");
   assert.equal(await technologies.evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
   await capture(page,p,"technology-branch");
   await page.getByRole("navigation",{name:"Gestione campus"}).getByRole("button",{name:"Staff",exact:true}).click();
   const staff=page.getByTestId("staff-console");
   await staff.waitFor({state:"visible"});
   if(await staff.getAttribute("data-view")==="management")await staff.getByRole("button",{name:"Torna alla squadra",exact:true}).click();
   const token=staff.getByTestId("personnel-token-"+operator.id);
   await token.scrollIntoViewIfNeeded();
   const portrait=token.getByTestId("personnel-portrait-"+operator.id);
   await portrait.locator("img").waitFor({state:"visible",timeout:20000});
   assert.equal(await portrait.getAttribute("data-art-state"),"ready");
   assert.ok(["campus","lab","gmp"].includes(await portrait.getAttribute("data-attire")));
   assert.ok(await portrait.locator("img").evaluate(img=>img.complete&&img.naturalWidth===192&&img.naturalHeight===192),"character portrait did not decode");
   const identity=JSON.parse(await portrait.getAttribute("data-staff-identity"));
   assert.ok(identity.skin&&identity.hair&&identity.face&&identity.body&&identity.presentation);
   const portraitSrc=await portrait.locator("img").getAttribute("src");
   await token.click();
   const dossier=staff.getByTestId("personnel-dossier");
   await dossier.waitFor({state:"visible"});
   assert.equal(await dossier.getByTestId("staff-inspector").getAttribute("data-staff-id"),operator.id);
   const contextHero=dossier.getByTestId("staff-context-hero");
   const contextPortrait=contextHero.getByTestId("personnel-portrait-"+operator.id);
   await contextPortrait.locator("img").waitFor({state:"visible",timeout:20000});
   assert.equal(await contextPortrait.getAttribute("data-attire"),await portrait.getAttribute("data-attire"));
   assert.ok(await contextPortrait.locator("img").evaluate(img=>img.complete&&img.naturalWidth===192));
   assert.deepEqual(JSON.parse(await contextPortrait.getAttribute("data-staff-identity")),identity);
   assert.equal(await contextPortrait.locator("img").getAttribute("src"),portraitSrc,"same member and attire must use exactly the same portrait");
   assert.equal(await dossier.getByTestId("staff-context-location").evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
   assert.equal(await staff.getByTestId("personnel-promotion").count(),0,"opening personnel must not replay old promotions");
   const realSkill=await page.evaluate(id=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.find(s=>s.id===id).skill,operator.id);
   assert.match(await token.getByTestId("personnel-rank-"+operator.id).innerText(),new RegExp("Liv\\. "+realSkill));
   await dossier.getByRole("button",{name:"Carriera",exact:true}).click();
   const dossierCareer=dossier.getByTestId("staff-career-"+operator.id);
   assert.equal(await dossierCareer.getByRole("list",{name:"Livelli di abilità"}).getByRole("listitem").count(),6);
   assert.equal(await dossierCareer.getByTestId("career-level-"+realSkill).getAttribute("data-state"),"current");
   assert.equal(await dossierCareer.getByTestId("career-rank").getAttribute("data-skill"),String(realSkill));
   if(realSkill<6){
     assert.ok(await dossierCareer.getByTestId("career-training-cost").count());
     assert.ok(await dossierCareer.getByTestId("career-next-salary").count());
   }
   await capture(page,p,"personnel-career");
   await dossier.getByRole("button",{name:"Attività",exact:true}).click();
   await capture(page,p,"personnel-dossier");
   await page.keyboard.press("Escape");
   assert.equal(await dossier.count(),0);
   await page.waitForFunction(id=>document.activeElement?.getAttribute("data-testid")==="personnel-token-"+id,operator.id);
   await staff.getByRole("searchbox",{name:"Cerca nella squadra"}).fill("inesistente zzz");
   assert.equal(await staff.locator('[data-testid^="personnel-token-"]').count(),0);
   await staff.getByRole("button",{name:"Azzera filtri",exact:true}).click();
   await capture(page,p,"personnel-gallery");
   await staff.getByTestId("personnel-recruit").click();
   assert.equal(await staff.getAttribute("data-view"),"recruitment");
   const candidates=staff.getByTestId("recruit-gallery").locator('[data-testid^="recruit-token-"]');
   if(await candidates.count()>0){
     const candidate=candidates.first();
     const candidateId=(await candidate.getAttribute("data-testid")).slice("recruit-token-".length);
     const candidatePortrait=candidate.getByTestId("personnel-portrait-"+candidateId);
     await candidatePortrait.locator("img").waitFor({state:"visible",timeout:20000});
     const candidateImage=await candidatePortrait.locator("img").getAttribute("src");
     await candidate.click();
     const comparison=staff.getByTestId("recruit-comparison");
     await comparison.waitFor({state:"visible"});
     assert.equal(await comparison.locator('[data-testid^="recruit-profile-"]').count(),1);
     const comparisonPortrait=comparison.getByTestId("personnel-portrait-"+candidateId);
     await comparisonPortrait.locator("img").waitFor({state:"visible",timeout:20000});
     assert.equal(await comparisonPortrait.locator("img").getAttribute("src"),candidateImage);
     if(await candidates.count()>1){
       const next=await comparison.getByRole("combobox",{name:"Aggiungi candidato al confronto"}).locator("option").nth(1).getAttribute("value");
       assert.ok(next);
       await comparison.getByRole("combobox",{name:"Aggiungi candidato al confronto"}).selectOption(next);
       assert.equal(await comparison.locator('[data-testid^="recruit-profile-"]').count(),2);
       await capture(page,p,"recruitment-comparison");
     }
     await comparison.getByRole("button",{name:"Chiudi confronto"}).click();
   }
   await staff.getByRole("button",{name:"Squadra",exact:true}).click();
   await staff.getByTestId("personnel-welfare").click();
   assert.equal(await staff.getAttribute("data-view"),"welfare");
   assert.equal(await staff.getByTestId("welfare-deck-metrics").locator(":scope > *").count(),5);
   for(const type of ["lounge","canteen"]){
     assert.equal(await staff.getByTestId("welfare-station-"+type).count(),1);
     assert.equal(await staff.getByTestId("welfare-art-"+type).count(),1);
   }
   await capture(page,p,"personnel-welfare");
   for(const key of ["people","visits"]){
     await staff.getByTestId("welfare-"+key).click();
     await staff.getByTestId("welfare-deck-detail").waitFor({state:"visible"});
     await page.keyboard.press("Escape");
     assert.equal(await staff.getByTestId("welfare-deck-detail").count(),0);
   }
   await staff.getByRole("button",{name:"Squadra",exact:true}).click();
   await staff.getByTestId("personnel-management").click();
   assert.equal(await staff.getAttribute("data-view"),"management");
   assert.equal(await staff.getByTestId("staff-metrics").locator("> div").count(),4);
   const roleToggle=staff.getByTestId("crew-filter").locator("summary");
   await roleToggle.click();
   const filters=staff.getByRole("group",{name:"Filtra personale per ruolo"});
   assert.equal(await filters.getByRole("button").count(),7);
   const vacancyBoard=staff.getByTestId("staff-vacancies");
   assert.equal(await vacancyBoard.evaluate(el=>el.open),false);
   assert.ok((await vacancyBoard.locator("summary").boundingBox()).height>=44);
   await vacancyBoard.locator("summary").click();
   assert.equal(await vacancyBoard.evaluate(el=>el.open),true);
   assert.ok((await vacancyBoard.textContent()).includes("Posti disponibili"));
   await vacancyBoard.locator("summary").click();
   const roster=staff.getByTestId("staff-roster");
   // Exercise the real allocation action, not merely the disclosure.
   // Reuse the equipped, staffed pilot created earlier in this scenario.
   const pilotOperator=roster.locator('article[data-staff-id="'+operator.id+'"]');
   const rosterPortrait=pilotOperator.getByTestId("personnel-portrait-"+operator.id);
   await rosterPortrait.scrollIntoViewIfNeeded();
   await rosterPortrait.locator("img").waitFor({state:"visible",timeout:20000});
   assert.deepEqual(JSON.parse(await rosterPortrait.getAttribute("data-staff-identity")),identity);
   await pilotOperator.getByRole("button",{name:"Panchina",exact:true}).click();
   await page.waitForFunction(id=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.find(s=>s.id===id)?.roomId==null,operator.id);
   await vacancyBoard.locator("summary").click();
   const pilotVacancy=vacancyBoard.getByTestId("vacancy-"+room.id);
   await pilotVacancy.waitFor({state:"visible"});
   assert.ok(["empty","vacant"].includes(await pilotVacancy.getAttribute("data-status")));
   const allocate=pilotVacancy.getByTestId("vacancy-assign-"+operator.id+"-"+room.id);
   await allocate.scrollIntoViewIfNeeded();
   assert.ok((await allocate.boundingBox()).height>=44);
   await allocate.click();
   await page.waitForFunction(({id,roomId})=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.find(s=>s.id===id)?.roomId===roomId,{id:operator.id,roomId:room.id});
   assert.equal(await allocate.count(),0,"assigned employee must no longer be offered as free");
   await vacancyBoard.locator("summary").click();
   const operatorCard=roster.getByTestId("staff-operator").first();
   await operatorCard.waitFor({state:"visible"});
   const operatorId=await operatorCard.getAttribute("data-staff-id");
   assert.ok(operatorId);
   assert.ok(["walking","blocked","idle","waiting","ready","working","support"].includes(await operatorCard.getAttribute("data-pose")));
   assert.ok(await operatorCard.getByTestId("staff-assignment-"+operatorId).count());
   const welfarePanel=staff.getByTestId("staff-comfort");
   assert.equal(await welfarePanel.locator("summary").count(),1);
   await welfarePanel.locator("summary").click();
   assert.equal(await welfarePanel.getAttribute("open"),"");
   if(await welfarePanel.getByTestId("welfare-metrics").count()){
     assert.equal(await welfarePanel.getByTestId("welfare-metrics").locator(":scope > div").count(),4);
   }else{
     assert.match(await welfarePanel.innerText(),/prima consegna/i);
   }
   await welfarePanel.locator("summary").click();
   assert.equal(await welfarePanel.getAttribute("open"),null);
   await operatorCard.locator(".crew-career>summary").click();
   const careerPanel=operatorCard.getByTestId("staff-career-"+operatorId);
   assert.ok(await careerPanel.count());
   if(await careerPanel.getAttribute("data-training-state")!=="max"){
     const careerProgress=careerPanel.getByRole("progressbar",{name:"Esperienza verso il prossimo livello"});
     const value=Number(await careerProgress.getAttribute("aria-valuenow"));
     assert.ok(value>=0&&value<=100);
     await careerPanel.locator("summary").click();
     const trainingAction=careerPanel.getByTestId("train-"+operatorId);
     assert.equal(await trainingAction.isEnabled(),await careerPanel.getAttribute("data-training-state")==="available");
     await careerPanel.locator("summary").click();
   }
   const rosterSearch=roster.getByRole("searchbox",{name:"Cerca dipendente"});
   assert.ok((await rosterSearch.boundingBox()).height>=44);
   const nameText=await operatorCard.getByTestId("inspect-staff-"+operatorId).innerText();
   await rosterSearch.fill(nameText);
   assert.equal(await roster.locator("article[data-staff-id]").count(),1);
   await rosterSearch.fill("inesistente zzz");
   assert.equal(await roster.locator("article[data-staff-id]").count(),0);
   await roster.getByRole("button",{name:"Azzera filtri",exact:true}).click();
   assert.equal(await rosterSearch.inputValue(),"");
   const stateFilter=roster.getByRole("group",{name:"Filtra stato dipendente"});
   await stateFilter.getByRole("button",{name:"Da assegnare",exact:true}).click();
   assert.equal(await stateFilter.getByRole("button",{name:"Da assegnare",exact:true}).getAttribute("aria-pressed"),"true");
   await stateFilter.getByRole("button",{name:"Tutti",exact:true}).click();
   await capture(page,p,"staff-roster");
   const roleFilter=filters.getByRole("button").nth(1);
   await roleFilter.click();assert.equal(await roleFilter.getAttribute("aria-pressed"),"true");
   assert.ok(await roster.getByTestId("staff-operator").count()>0);
   await filters.getByRole("button",{name:"Tutti",exact:true}).click();
   await staff.getByRole("button",{name:"Assunzioni",exact:true}).click();
   const recruit=staff.getByTestId("staff-recruitment");
   await recruit.waitFor({state:"visible"});
   assert.ok(await recruit.getByTestId("recruitment-summary").count());
   const recruitOrder=recruit.getByRole("group",{name:"Ordina candidati"});
   await recruitOrder.getByRole("button",{name:"Stipendio",exact:true}).click();
   assert.equal(await recruitOrder.getByRole("button",{name:"Stipendio",exact:true}).getAttribute("aria-pressed"),"true");
   const salaries=await recruit.locator("[data-candidate-salary]").evaluateAll(els=>els.map(e=>Number(e.dataset.candidateSalary)));
   assert.deepEqual(salaries,[...salaries].sort((a,b)=>a-b));
   await recruitOrder.getByRole("button",{name:"Abilità",exact:true}).click();
   const skills=await recruit.locator("[data-candidate-skill]").evaluateAll(els=>els.map(e=>Number(e.dataset.candidateSkill)));
   assert.deepEqual(skills,[...skills].sort((a,b)=>b-a));
   await capture(page,p,"staff-recruitment");
   await page.getByRole("navigation",{name:"Gestione campus"}).getByRole("button",{name:"Bilancio",exact:true}).click();
   const finance=page.getByTestId("finance-console");
   await finance.waitFor({state:"visible"});
   assert.ok((await finance.getByTestId("finance-cash").innerText()).length>0);
   assert.equal(await finance.getByTestId("finance-capital-summary").locator("> div").count(),3);
   assert.equal(await finance.getByTestId("finance-week-summary").locator("> div").count(),3);
   assert.ok(await finance.getByTestId("finance-period-context").isVisible());
   assert.equal(await finance.evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
   const financialDashboard=finance.getByTestId("finance-dashboard");
   assert.equal(await financialDashboard.getByTestId("finance-operating-metrics").locator(":scope > div").count(),6);
   assert.equal(await financialDashboard.locator(".aurelia-finance-fixed-row").count(),3);
   const bankShortcut=financialDashboard.getByRole("button",{name:"Gestisci debito e credito"});
   assert.ok((await bankShortcut.boundingBox()).height>=44);
   await bankShortcut.click();
   assert.ok(await finance.getByTestId("finance-credit").isVisible());
   await finance.getByRole("group",{name:"Sezioni bilancio"}).getByRole("button",{name:"Bilancio",exact:true}).click();
   const historyPanel=finance.getByTestId("finance-history");
   const historyModes=historyPanel.getByRole("group",{name:"Tipo di grafico"});
   const historyPeriods=historyPanel.getByRole("group",{name:"Periodo storico"});
   await historyPeriods.getByRole("button",{name:"4 sett.",exact:true}).click();
   assert.equal(await historyPeriods.getByRole("button",{name:"4 sett.",exact:true}).getAttribute("aria-pressed"),"true");
   for(const name of ["Ricavi e costi","Flussi di cassa","Liquidità"]){
     const control=historyModes.getByRole("button",{name,exact:true});
     await control.click();
     assert.equal(await control.getAttribute("aria-pressed"),"true");
     assert.ok((await control.boundingBox()).height>=44);
   }
   await historyPeriods.getByRole("button",{name:"24 sett.",exact:true}).click();
   assert.equal(await finance.evaluate(el=>el.scrollWidth>el.clientWidth+2),false);
   const profitability=finance.getByTestId("finance-profitability");
   const profitabilityPeriod=profitability.getByRole("group",{name:"Periodo redditività"});
   await profitabilityPeriod.getByRole("button",{name:"12 sett.",exact:true}).click();
   assert.equal(await profitabilityPeriod.getByRole("button",{name:"12 sett.",exact:true}).getAttribute("aria-pressed"),"true");
   await profitabilityPeriod.getByRole("button",{name:"1 sett.",exact:true}).click();
   const financeQuicknav=finance.getByRole("navigation",{name:"Vai alla sezione finanziaria"});
   assert.equal(await financeQuicknav.getByRole("button").count(),4);
   await financeQuicknav.getByRole("button",{name:"Storico",exact:true}).click();
   assert.ok((await financeQuicknav.getByRole("button",{name:"Storico",exact:true}).boundingBox()).height>=44);
   await financeQuicknav.getByRole("button",{name:"Ultima settimana",exact:true}).click();
   await capture(page,p,"finance-overview");
   const sections=finance.getByRole("group",{name:"Sezioni bilancio"});
   await sections.getByRole("button",{name:"Prestiti",exact:true}).click();
   assert.equal(await sections.getByRole("button",{name:"Prestiti",exact:true}).getAttribute("aria-pressed"),"true");
   const credit=finance.getByRole("progressbar",{name:"Credito utilizzato"});
   assert.ok(Number(await credit.getAttribute("aria-valuenow"))>=0);
   await capture(page,p,"finance-credit");
   await finance.getByRole("button",{name:"Mostra finanza avanzata",exact:true}).click();
   await sections.getByRole("button",{name:"Investitori",exact:true}).click();
   await capture(page,p,"finance-investors");
   await finance.getByRole("button",{name:"Nascondi finanza avanzata",exact:true}).click();
   assert.equal(await sections.getByRole("button",{name:"Bilancio",exact:true}).getAttribute("aria-pressed"),"true");
   await page.locator(".aurelia-objective").getByRole("button",{name:"Guida e risorse",exact:true}).click();
   const guideMenu=page.getByTestId("campus-guide");
   await guideMenu.waitFor({state:"visible"});
   await guideMenu.getByTestId("return-to-menu").click();
   const backMenu=page.getByTestId("main-menu");
   await backMenu.waitFor({state:"visible"});
   await backMenu.getByTestId("menu-continue").waitFor({state:"visible"});
   await backMenu.getByTestId("menu-load-game").click();
   const slotsModal=page.getByTestId("save-slots-modal");
   await slotsModal.waitFor({state:"visible"});
   assert.ok(await slotsModal.getByTestId("load-slot-slot-1").isVisible());
   await slotsModal.getByRole("button",{name:"Chiudi salvataggi",exact:true}).click();
   await backMenu.getByTestId("menu-continue").click();
   await page.getByTestId("campus-scene").locator("canvas").waitFor({state:"visible"});
   assert.deepEqual(p.errors,[]);p.complete=true;
  }catch(e){p.failure=e?.stack??String(e);await page.screenshot({path:dir+"/"+name+"-failure.png",timeout:15000}).catch(()=>{});}
  finally{await ctx.close();console.log("HUD end",name,p.failure??"ok");}
 }
 await writeFile(dir+"/report.json",JSON.stringify(report,null,2));
 console.log("AURELIA_HUD",JSON.stringify(report));
 assert.ok(report.length===selectedProfiles.length&&report.every(p=>p.complete),"HUD acceptance failed");
}finally{await browser.close();}
