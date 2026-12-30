import {chromium} from "playwright";
import {createServer} from "node:http";
import {mkdir,readdir,readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {extname,resolve} from "node:path";
import {load} from "./aurelia-test-loader.mjs";

const m=load("src/tycoon/model.ts");
let g=m.newGame("Aurelia","sintesi",2);
g.guideHidden=true;
g.tech.push("utilities","rinnovi","gmp","classeC","scoperta","acquisti","analitica","ideazione");
g.cash=1e7;
g.stats.batches=3;
function ok(v){assert.equal(typeof v,"object",String(v));return v;}

const plan=[
  ["hq",1,1,["scrivania","agenda"]],
  ["pilot",4,0,["reattore","cappa","filtro-pilota"]],
  ["qc",1,3,["bilancia","hplc"]],
  ["plant",4,3,["reattore-gmp","filtro","cip","hvac"]],
  ["discovery",4,8,["banco","lcms","lavagna-idee"]],
  ["warehouse",0,6,["scaffale","transpallet","accettazione"]]
];
g=ok(m.placeCorridors(g,[{c:3,r:6},{c:3,r:7},{c:3,r:8}]));
for(const [type,c,r,ids] of plan){
 if(type!=="hq")g=ok(m.placeRoom(g,type,c,r));
 const room=g.rooms.find(item=>item.type===type);
 for(const [i,id] of ids.entries())if(!room.slots[i].item)g=ok(m.installGear(g,room.id,i,id,id==="scaffale"?"api":undefined));
}

// The supplied saved campus includes a dedicated substation.
g=ok(m.placeRoom(g,"power",4,6));
g=ok(m.installGear(g,g.rooms.at(-1).id,0,"trasformatore"));
g.rooms.at(-1).slots[0].item.level=2;
assert.deepEqual(m.powerReport(g).off,[]);

const office=(g,type)=>g.rooms.find(r=>r.type===type);
const root=resolve(process.env.PAGES_DIST||"dist-pages")+"/";
const out=process.argv[2]||"test-results/b12-campus";
await mkdir(out,{recursive:true});
const chunk=(await readdir(root+"assets")).find(name=>/^catalogPreviews-.*\.js$/.test(name));
assert.ok(chunk,"catalogPreviews bundle");
const seen=new Map(),previews=new Set();
const types={".html":"text/html", ".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".glb":"model/gltf-binary",".woff2":"font/woff2",".json":"application/json"};
const serve=createServer(async (req,res)=>{
 try{
   const url=new URL(req.url,"http://127.0.0.1");
   const rel=url.pathname.replace(/^\/aurelia\//,"")||"index.html";
   const path=resolve(root,rel);if(!path.startsWith(root))throw Error();
   let data=await readFile(path);
   if(/^assets\/index-.*\.js$/.test(rel)){
      const js=data.toString();
      if(js.includes("this.camera.lookAt(this.camTarget)"))data=js.replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
   }
   res.writeHead(200,{"content-type":types[extname(rel)]||"application/octet-stream"});
   res.end(data);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>serve.listen(0,"127.0.0.1",r));
const base="http://127.0.0.1:"+serve.address().port+"/aurelia/";
console.log(base,chunk);
let browser,page;
const errors=[];
const id=key=>page.getByTestId(key);
const capture=name=>page.screenshot({path:out+"/"+name+".png",animations:"disabled",timeout:60000});
async function view(type,rotate=false){
  const frame=await page.evaluate(({type,rotate})=>{
    const c=window.probe;
    c.stopCameraMotion();
    if(rotate){
      c.rotateView(1);
      c.advanceCameraMotion(performance.now()+2000);
    }
    const room=c.currentGame.rooms.find(r=>r.type===type);
    const center=room?{c:room.c+(room.w-1)/2,r:room.r+(room.h-1)/2}:{c:3.5,r:4.5};
    c.camTarget.copy(c.staffWorld(center));
    c.camTarget.y=.82;
    c.setZoomSpan(room?(room.w+room.h)*3.1:56);
    c.updateCameraPosition();
    return c.renderedFrames;
  },{type,rotate});
  await page.waitForFunction(f=>window.probe.renderedFrames>f,frame);
}

// Read the live cutaway and equipment geometry at both zoom scales. This
// page-local probe has no production counterpart, and all selections use taps.
async function inspect(types){
  return page.evaluate(types=>{
    const c=window.probe,results={};
    const visible=o=>!o||o.visible&&visible(o.parent);
    for(const type of types){
      const room=c.currentGame.rooms.find(r=>r.type===type);
      const shell=c.buildingsGroup.children.find(o=>o.userData.roomId===room.id);
      if(!shell||!visible(shell))throw Error("Hidden "+type);
      const walls=["N","E","S","W"].filter(side=>{
        const top=shell.getObjectByName("envelope-"+side)?.getObjectByName("upper");
        if(!top)throw Error(type+" missing "+side);
        return visible(top);
      });
      if(walls.length!==2)throw Error(type+" cutaway "+walls);
      for(const [index,slot] of room.slots.entries()){
        if(!slot.item)continue;
        const id=slot.item.defId;
        const obj=c.starterArt.find(a=>a.id===id&&a.asset.root.parent===shell)?.asset.root;
        if(!obj||obj.userData.equipmentSlot!==index)throw Error("Wrong model "+id);
        let faces=0;
        obj.traverseVisible(o=>{if(o.isMesh)faces+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
        const point=obj.getWorldPosition(c.camTarget.clone());
        point.y+=.53;point.project(c.camera);
        if(!visible(obj)||faces<100||Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))>=1)throw Error("Invisible "+id);
      }
      results[type]=walls.join("");
    }
    return results;
  },types);
}

async function check(game,roomType){
 const room=office(game,roomType);
 const slots=room.slots.map(({item},i)=>item&&({...item,i})).filter(Boolean);
 const pick=slots[0].defId;
 console.log("checking",roomType,slots.map(s=>s.defId).join("/"));
 await view(roomType);
 await inspect([roomType]);
 await capture(roomType+"-map");
 const target=await page.evaluate(pick=>{
   const c=window.probe;
   const obj=c.starterArt.find(a=>a.id===pick);
   if(!obj)throw Error("missing "+pick+" "+c.starterArt.map(a=>a.id).join('/'));
   const point=obj.asset.root.getWorldPosition(c.camTarget.clone());
   point.y+=.53;point.project(c.camera);
   const r=c.renderer.domElement.getBoundingClientRect();
   return [r.left+(1+point.x)*.5*r.width,r.top+(1-point.y)*.5*r.height];
 },pick);
 console.log("tap",target);
 await page.touchscreen.tap(...target);
 await page.waitForFunction(id=>window.probe.selectedRoomId===id,room.id,{timeout:45000});
 const handle=id("sheet-resize-handle");
 if(await handle.getAttribute("aria-expanded")!=="true")await handle.tap();
 await page.waitForFunction(()=>document.querySelector('[data-testid="sheet-resize-handle"]')?.getAttribute("aria-expanded")==="true");
 for(const {defId,i,mat} of slots){
   assert.ok(!seen.has(defId),defId);
   const thumb=id("installed-gear-thumb-"+i),slot=id("installed-gear-"+i);
   await thumb.waitFor({state:"attached"});
   await thumb.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
   await thumb.locator("img").waitFor();
   assert.equal(await thumb.getAttribute("data-gear"),defId);
   assert.equal(await thumb.getAttribute("data-state"),"ready");
   assert.equal(await thumb.getAttribute("data-level"),"1");
   assert.equal(await slot.locator('.aurelia-gear-pips [data-filled="true"]').count(),1);
   const check=await thumb.locator("img").evaluate(async(el,{defId,chunk,mat})=>{
      await el.decode();
      const mod=await import(new URL("assets/"+chunk+"?verify-catalog",document.baseURI).href);
      const ref=await mod.catalogPreview(defId,1,mat);
      return {eq:ref===el.src,png:el.src.startsWith("data:image/png;base64,"),w:el.naturalWidth,h:el.naturalHeight,alt:el.alt,n:el.src.length};
   },{defId,chunk,mat});
   console.log(defId,check);
   assert.ok(check.eq&&check.png&&check.w===240&&check.h===180,defId);
   const src=await thumb.locator("img").getAttribute("src");
   assert.ok(!previews.has(src),defId+" duplicate preview");
   previews.add(src);
   seen.set(defId,check);
 }
 await id("installed-gear-0").evaluate(e=>e.scrollIntoView({block:"start",behavior:"instant"}));
 await capture(roomType+"-gear");
 const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-gear-head-btn,.aurelia-gear-slot,.aurelia-gear-thumb")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
 assert.deepEqual(issues,[]);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 for(const {defId,i,mat} of slots){
   const savedItem=office(saved,roomType).slots[i].item;
   assert.equal(savedItem.level,1);
   assert.equal(savedItem.defId,defId);
   assert.equal(savedItem.mat,mat);
 }
 assert.deepEqual(errors,[]);
 await writeFile(out+"/verified-final.json",JSON.stringify(Object.fromEntries(seen),null,2));
 await page.locator('[title="Chiudi pannello"]').first().tap();
 await handle.waitFor({state:"detached"});
}
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const game=g;
 page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 page.setDefaultTimeout(90000);
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://**",route=>route.abort());
 await page.addInitScript(game=>{
   localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
   sessionStorage.setItem("pharma-campus-session-slot","slot-1");
 },game);
 await page.goto(base,{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.probe?.renderedFrames>1);
 const rooms=plan.map(([type])=>type);
 const expected=plan.flatMap(([, , ,ids])=>ids);
 const views=[];
 for(let turn=0;turn<4;turn++){
   await view(null,turn>0);
   views.push(await inspect(rooms));
   if(turn===0||turn===2)await capture("campus-"+turn);
 }
 for(const type of rooms)assert.equal(new Set(views.map(v=>v[type])).size,4,type+" cutaway");
 console.log("far",views);
 await view(null,true);
 for(const room of rooms)await check(game,room);
 assert.deepEqual(new Set(seen.keys()),new Set(expected));
 console.log(seen.size,"unique models checked",[...seen.keys()]);
}catch(err){
 console.error(errors,(await page?.locator("body").innerText())?.slice(-640));
 await page?.screenshot({path:out+"/failure.png"});
 throw err;
}finally{await browser?.close();serve.close()}
