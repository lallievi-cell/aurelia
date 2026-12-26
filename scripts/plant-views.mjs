// G4d. One furnished plant, two assigned operators, real simulation states.
// Point the preview at a matching Pages build. Camera probes exist only here.
import {accessCampus} from "./aurelia-access-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir,readdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const out=process.argv[2]||"test-results/plant";
await mkdir(out,{recursive:true});
const model=load("src/tycoon/model.ts");
const ids=["reattore-gmp","filtro","cip"];
const {g,plant}=accessCampus();
const ok=value=>{assert.equal(typeof value,"object",String(value));return value};
let offline=g;
for(const i of [1,2])offline=ok(model.installGear(offline,plant,i,ids[i]));
for(const i of [0,1,2])offline=ok(model.moveEquipment(offline,plant,i,{x:5.1+1.5*(i-1),z:3.6-1.5*(i-1),turn:0}));
const powered=structuredClone(offline);
powered.tech.push("utilities");
const grid=ok(model.placeRoom(powered,"power",1,9));
const idle=ok(model.installGear(grid,grid.rooms.at(-1).id,0,"trasformatore"));
const working=model.tick(ok(model.acceptOffer(idle,idle.offers.find(o=>o.intro).id)));
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/";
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
    if(!sessionStorage.seeded)localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.seeded="1";
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },working);
  const canvas=p.getByTestId("campus-scene").locator("canvas");
  for(const [state,game] of Object.entries({working,idle,offline})){
    if(state==="working")await p.goto(url,{waitUntil:"domcontentloaded"});
    else{
      await p.evaluate(g=>localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(g)),game);
      await p.reload({waitUntil:"domcontentloaded"});
    }
    await canvas.waitFor();
    await p.waitForFunction(()=>window.probe?.renderedFrames>=3);
    const activities=await p.evaluate(ids=>ids.map(id=>window.probe.starterArt.find(a=>a.id===id)?.activity),ids);
    assert.deepEqual(activities,["idle",state,state==="offline"?"offline":"idle"]);
    for(const view of state==="idle"?["reverse","idle"]:[state]){
      const frame=await p.evaluate(({mobile,view})=>{
        const cam=window.probe;
        cam.stopCameraMotion();
        const pos=cam.starterArt.find(a=>a.id==="filtro").asset.root.getWorldPosition(cam.camTarget.clone());
        const angle=Math.PI/4+(view==="reverse"?Math.PI:0);
        cam.cameraAngle=angle;
        const r=Math.hypot(26,26);
        cam.camOffset.set(Math.sin(angle)*r,32,Math.cos(angle)*r);
        cam.camTarget.set(pos.x,.83,pos.z);
        cam.setZoomSpan(mobile?14.7:4);
        cam.updateCameraPosition();
        cam.frameDirty=true;
        return cam.renderedFrames;
      },{mobile,view});
      await p.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      const stats=JSON.parse(await canvas.getAttribute("data-render-stats"));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
      await p.screenshot({path:out+"/"+width+"-"+view+".png"});
      console.log(width,view,stats.tier,stats.triangles,stats.calls);
    }
    if(state!=="offline"){
      const index=state==="working"?1:2;
      const position=await p.evaluate(id=>{
        const cam=window.probe;
        const root=cam.starterArt.find(a=>a.id===id).asset.root;
        const point=root.localToWorld(cam.camTarget.clone().set(-.12,.83,0)).project(cam.camera);
        const el=cam.renderer.domElement;
        const select=cam.options.onSelectSlot;
        cam.options.onSelectSlot=(roomId,index)=>{
          window.picked={roomId,index};
          select(roomId,index);
        };
        return {x:(1+point.x)*el.clientWidth/2,y:(1-point.y)*el.clientHeight/2};
      },ids[index]);
      if(mobile)await canvas.tap({position});
      else await canvas.click({position});
      await p.waitForFunction(()=>window.picked,null,{timeout:10000});
      assert.deepEqual(await p.evaluate(()=>window.picked),{roomId:plant,index});
      console.log(width,ids[index],"selected");
    }
  }
  if(!mobile){
    const files=(await readdir((process.env.PAGES_DIST||"dist-pages")+"/assets")).filter(name=>/^catalogPreviews-.*\.js$/.test(name));
    assert.equal(files.length,1);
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
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}
