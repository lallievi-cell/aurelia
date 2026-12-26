// Disposable visual fixture. Three copies in one room are only for visual comparison.
// No game rules, save or public bundle are changed by this test.
import {accessCampus} from "./aurelia-access-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir,readdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const gmp=process.argv.includes("--gmp");
const assetId=gmp?"reattore-gmp":"bioreattore";
const out=process.argv.slice(2).find(arg=>arg!=="--gmp")||(gmp?"test-results/reattore-gmp":"test-results/bioreactor");
await mkdir(out,{recursive:true});
const model=load("src/tycoon/model.ts");
const game=model.placeRoom(model.newGame("Nuova Pharma","sintesi",2),"qc",4,3,{w:4,h:3});
const room=game.rooms.at(-1);
room.type=gmp?"plant":"sterile";
game.tech.push("gmp",gmp?"classeC":"asettico");
room.slots=Array.from({length:6},(_,i)=>({item:i<3?{
  defId:assetId,level:i+1,floorPose:{x:3.3+1.5*i,z:5.1-1.5*i,turn:0}
}:null}));
// Single installed unit, progressed through the same simulation as a normal save.
function singleUnit(){
  const {g}=accessCampus();
  const signed=model.acceptOffer(g,g.offers.find(o=>o.intro).id);
  assert.equal(typeof signed,"object");
  return model.tick(signed);
}
const saved=gmp?singleUnit():null;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const width of [1280,390]){
  const mobile=width===390;
  const p=await b.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  await p.route("https://fonts.**/*",route=>route.abort());
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await p.addInitScript(game=>{
    if(!sessionStorage.singleUnit)localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  await p.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/",{waitUntil:"domcontentloaded"});
  const canvas=p.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor();
  await p.waitForFunction(()=>window.probe?.renderedFrames>=3);
  const levels=await p.evaluate(id=>window.probe.starterArt.filter(a=>a.id===id).map(a=>a.level),assetId);
  assert.deepEqual(levels,[1,2,3]);
  for(const state of ["idle","working","offline","reverse"]){
    const frame=await p.evaluate(({state,mobile,assetId})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      // The unstaffed comparison fixture would otherwise hide the centre prop.
      if(assetId==="reattore-gmp")for(const {sprite} of cam.roomLabels)sprite.removeFromParent();
      const items=cam.starterArt.filter(a=>a.id===assetId);
      const pos=items[1].asset.root.getWorldPosition(cam.camTarget.clone());
      const angle=Math.PI/4+(state==="reverse"?Math.PI:0);
      cam.cameraAngle=angle;
      const r=Math.hypot(26,26);
      cam.camOffset.set(Math.sin(angle)*r,32,Math.cos(angle)*r);
      cam.camTarget.set(pos.x,.83,pos.z);
      cam.setZoomSpan(mobile?14.7:4);
      cam.updateCameraPosition();
      for(const row of items)row.asset.pose(state==="reverse"?"working":state,1.18);
      cam.frameDirty=true;
      return cam.renderedFrames;
    },{state,mobile,assetId});
    await p.waitForFunction(f=>window.probe.renderedFrames>f,frame);
    const stats=JSON.parse(await canvas.getAttribute("data-render-stats"));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
    await p.screenshot({path:out+"/"+width+"-"+state+".png"});
    console.log(width,state,stats.tier,stats.triangles,stats.calls);
  }
  if(gmp){
    // Touch the second drum from the rear and observe the actual slot callback.
    const position=await p.evaluate(id=>{
      const cam=window.probe;
      const root=cam.starterArt.filter(a=>a.id===id)[1].asset.root;
      const point=(root.getObjectByName("gmp-shell")??root).localToWorld(cam.camTarget.clone().set(0,.82,0)).project(cam.camera);
      const el=cam.renderer.domElement;
      const select=cam.options.onSelectSlot;
      cam.options.onSelectSlot=(roomId,index)=>{
        window.picked={roomId,index};
        select(roomId,index);
      };
      return {x:(1+point.x)*el.clientWidth/2,y:(1-point.y)*el.clientHeight/2};
    },assetId);
    if(mobile)await canvas.tap({position});
    else await canvas.click({position});
    await p.waitForFunction(()=>window.picked,null,{timeout:10000});
    assert.deepEqual(await p.evaluate(()=>window.picked),{roomId:room.id,index:1});
    console.log(width,"slot 2 selected");
    if(!mobile){
      const files=(await readdir("dist-pages/assets")).filter(name=>/^catalogPreviews-.*\.js$/.test(name));
      assert.equal(files.length,1);
      const ids=["reattore",assetId,"bioreattore"];
      const urls=await p.evaluate(async({chunk,ids})=>{
        const mod=await import(new URL("assets/"+chunk,document.baseURI).href);
        return Promise.all(ids.map(id=>mod.catalogPreview(id)));
      },{chunk:files[0],ids});
      assert.equal(new Set(urls).size,ids.length);
      for(const [i,url] of urls.entries()){
        assert.match(url,/^data:image\/png;base64,/);
        const png=Buffer.from(url.split(",")[1],"base64");
        assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[240,180]);
        await writeFile(out+"/"+ids[i]+".png",png);
      }
    }
    await p.evaluate(game=>{
      sessionStorage.singleUnit="1";
      localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    },saved);
    await p.reload({waitUntil:"domcontentloaded"});
    await p.waitForFunction(()=>window.probe?.renderedFrames>=3);
    const units=await p.evaluate(id=>window.probe.starterArt.filter(a=>a.id===id).map(a=>({
      level:a.level,activity:a.activity,mark:a.asset.root.getObjectByName("gmp-working")?.visible
    })),assetId);
    assert.deepEqual(units,[{level:1,activity:"working",mark:true}]);
    console.log(width,"working state restored");
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}
