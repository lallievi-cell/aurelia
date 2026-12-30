// Local Pages build only. No instrumentation is shipped to the game.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { references } from "./g20-fixture.mjs";
import { cameraOffset } from "../src/tycoon/art/cameraMath.ts";

const output = process.argv[2] ?? "test-results/g20";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const scenes = references();
const formats = [["wide",1280,800],["phone",390,844]];
const distances = [["play",26],["near",6.5],["far",52]];
const turns = [45,-45,-135,135];
const matrix = [];
const errors = [];
await mkdir(output,{recursive:true});
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});

async function view({id,game,focus},[format,width,height]){
  const mobile = format==="phone";
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(90000);
  page.on("pageerror",error=>errors.push(String(error)));
  try {
    await page.route("https://fonts.**/*",route=>route.abort());
    await page.route("**/assets/index-*.js",async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.g20=this,this.camera.lookAt(this.camTarget)");
      await route.fulfill({response,body});
    });
    await page.addInitScript(game=>{
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot","slot-1");
    },game);
    console.log("load",id,format);
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.g20?.renderedFrames>1 && window.g20.staffGlb.isReady()
      && window.g20.staffGlb.stats().instances>=window.g20.staffAgents.length);
    console.log("ready",id,format);
    const loaded=await page.evaluate(async ()=>{
      await document.fonts.ready;
      const c=window.g20;
      c.setPlayback(false,1);
      cancelAnimationFrame(c.animFrameId);
      c.stopCameraMotion();
      return [c.currentGame.week,c.currentGame.rooms.length,c.staffAgents.length,document.documentElement.scrollWidth];
    });
    assert.deepEqual(loaded.slice(0,3),[game.week,game.rooms.length,game.staff.length]);
    assert.ok(loaded[3]<=width+1,"Horizontal scroll at "+format);

    async function frame(name,center,span,degrees,overlay="normal",hud=false){
      const angle=degrees*Math.PI/180;
      const offset=cameraOffset(angle);
      const filename=[id,format,name].join("-");
      const {pixels,...record}=await page.evaluate(({center,span,angle,offset,overlay})=>{
        const c=window.g20;
        c.setOverlayMode(overlay);
        c.stopCameraMotion();
        c.camTarget.copy(c.staffWorld(center));
        c.camTarget.y=.8;
        c.cameraAngle=angle;
        c.camOffset.set(offset.x,offset.y,offset.z);
        c.setZoomSpan(span);
        c.updateCameraPosition();
        const canvas=c.renderer.domElement;
        const before=c.renderedFrames;
        c.frameDirty=true;
        c.wasContinuous=false;
        c.renderLoop();
        cancelAnimationFrame(c.animFrameId);
        if(c.renderedFrames!==before+1||canvas.dataset.renderError||c.renderer.getContext().isContextLost())
          throw Error(canvas.dataset.renderError||"Missing frame");
        const stats=JSON.parse(canvas.dataset.renderStats);
        const {calls,triangles,geometries,textures,staffFrame,tier,dpr,network,roomLabels}=stats;
        const {clientWidth:w,clientHeight:h}=canvas;
        const project=pos=>{
          const p=pos.clone().project(c.camera);
          return [Math.round((1+p.x)*w/2),Math.round((1-p.y)*h/2)];
        };
        // Projection is not a visibility test. A wall, tool or panel may cover a point.
        const inFrame=([x,y])=>x>=0&&x<w&&y>=0&&y<h;
        const people=c.staffAgents.map(a=>{
          const feet=project(a.group.position);
          const eyes=c.staffGlb.instances.get(a.id)?.skeleton.getBoneByName("Eyes");
          const face=eyes&&project(eyes.getWorldPosition(c.camTarget.clone()));
          return {id:a.id,feet,face};
        }).filter(p=>inFrame(p.feet)&&p.face&&inFrame(p.face));
        const rooms=c.currentGame.rooms.filter(r=>inFrame(project(c.staffWorld({c:r.c+(r.w-1)/2,r:r.r+(r.h-1)/2}))))
          .map(r=>r.type);
        return {pixels:canvas.toDataURL("image/webp",.93).split(",")[1],w,h,calls,triangles,geometries,textures,tier,dpr,
          posed:staffFrame.posed,network,roomLabels,people,rooms,zoom:stats.camera.zoom};
      },{center,span,angle,offset,overlay});
      assert.equal(record.zoom,span);
      assert.ok(record.calls>0&&record.triangles>0);
      assert.ok(record.w>0 && record.h>0 && record.w<=width && record.h<=height);
      const file=output+"/"+filename;
      await writeFile(file+".webp",Buffer.from(pixels,"base64"));
      if(hud)await page.screenshot({path:file+"-hud.png",animations:"disabled",timeout:60000});
      matrix.push({filename,id,format,name,center,degrees,overlay,...record});
      console.log(filename,record.calls,record.triangles,record.people.length,record.network.paths);
    }
    for(const [label,span] of distances)for(const [i,degrees] of turns.entries())
      await frame(label+"-"+i,focus,span,degrees,"normal",label==="play"&&!i);
    if(id==="mid"){
      for(const type of ["energycenter","workshop"]){
        const r=game.rooms.find(r=>r.type===type);
        const center={c:r.c+(r.w-1)/2,r:r.r+(r.h-1)/2};
        for(const [i,degrees] of turns.entries())
          await frame(type+"-"+i,center,mobile?17:8,degrees);
      }
      // Compare the reloaded state with the same week before save normalization.
      await frame("reload",{c:3.5,r:4.5},mobile?54:28,45,"staff");
      await page.evaluate(game=>{
        const c=window.g20;
        c.setOverlayMode("normal");
        c.update(game,null,null);
      },game);
      for(const overlay of ["power","staff"]){
        for(const [i,degrees] of turns.entries()){
          await frame(overlay+"-"+i,{c:3.5,r:4.5},mobile?54:28,degrees,overlay);
          assert.ok(matrix.at(-1).network.paths>0,"No paths on "+overlay);
        }
      }
    }
    await writeFile(output+"/"+id+"-"+format+".json",JSON.stringify(matrix.filter(r=>r.id===id&&r.format===format),null,2));
  } finally { await page.close(); }
}

try {
  for(const scene of scenes)for(const format of formats){
    if(process.env.G20_CASE&&!process.env.G20_CASE.split(",").includes(scene.id+"-"+format[0]))continue;
    await view(scene,format);
  }
  assert.deepEqual(errors,[]);
  if(!process.env.G20_CASE){
    assert.equal(matrix.length,106);
    assert.equal(new Set(matrix.map(x=>x.filename)).size,matrix.length);
    await writeFile(output+"/index.json",JSON.stringify(matrix,null,2));
  }
} finally { await browser.close(); }
