// G5b/G6a · same save actions against a matching Pages preview and bundle.
// Use --baseline only with the earlier build to document occluded signs.
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir,readdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const model=load("src/tycoon/model.ts");
const out=process.argv.slice(2).find(a=>!a.startsWith("--"))||"test-results/depot";
const baseline=process.argv.includes("--baseline");
await mkdir(out,{recursive:true});
const ok=x=>{assert.equal(typeof x,"object",String(x));return x};
function install(type,ids){
  const g=model.newGame("Portico","sintesi",2);
  g.guideHidden=true;g.cash=1e7;
  g.tech.push("scoperta","acquisti","movimentazione","ricevimento","ideazione","memoria");
  let game=ok(model.placeRoom(g,type,5,2));
  const id=game.rooms.at(-1).id;
  for(const [i,d] of ids.entries())game=ok(model.installGear(game,id,i,d,i?undefined:type==="warehouse"?"api":undefined));
  if(type==="discovery")game=ok(model.assign(game,g.staff.find(s=>s.role==="scientist").id,id));
  return ok(model.buyRoomDecor(game,id,type==="discovery"?"portaschede":"tabella-finestre"));
}
const empty=install("discovery",["banco","lavagna-idee","archivio-ricerca"]);
const pending=ok(model.prepareIdea(empty,empty.rooms.at(-1).id,"Infezioni","biologico"));
const ready=model.tick(pending);
const dock=install("warehouse",["scaffale","accettazione","pianificatore"]);
const id=dock.rooms.at(-1).id;
const booked=ok(model.bookReceipt(dock,id,"api",4,2));
const soon=model.tick(booked);
let expanded=ok(model.expandRoom(dock,id));
for(const [i,d] of ["transpallet","carrello-compatto"].entries())expanded=ok(model.installGear(expanded,id,i+3,d));
const states={empty,pending,ready,dock,booked,soon,expanded};
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/";
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const width of [1280,390]){
  const mobile=width===390;
  const p=await b.newPage({viewport:{width,height:mobile?844:800},isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on("pageerror",err=>{errors.push(err.message);console.error(err.message)});
  await p.route("https://fonts.**/*",route=>route.abort());
  await p.route("**/assets/index-*.js",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("this.camera.lookAt(this.camTarget)","window.probe=this,this.camera.lookAt(this.camTarget)");
    await route.fulfill({response,body});
  });
  await p.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },empty);
  await p.goto(url,{waitUntil:"domcontentloaded"});
  const canvas=p.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor();
  await p.waitForFunction(()=>window.probe?.renderedFrames>=3);
  for(const [state,game] of Object.entries(states)){
    const focus=game.rooms.at(-1);
    const signal=focus.type==="discovery"?"cards":"windows";
    for(const turn of state==="expanded"?[0,1,2,3]:[0]){
      const info=await p.evaluate(({game,turn,state,signal,mobile})=>{
        const cam=window.probe;
        cam.stopCameraMotion();
        if(turn===0)cam.update(game,null,null);
        const building=cam.buildingsGroup.children.find(obj=>obj.userData.roomId===game.rooms.at(-1).id);
        const indicator=building.getObjectByName("aurelia-wall-"+signal);
        const angle=Math.PI/4+turn*Math.PI/2;
        cam.cameraAngle=angle;
        const r=Math.hypot(26,26);
        cam.camOffset.set(Math.sin(angle)*r,32,Math.cos(angle)*r);
        const close=!mobile&&["empty","pending","ready","booked","soon"].includes(state);
        const pos=close?indicator.getWorldPosition(cam.camTarget.clone()):building.position;
        cam.camTarget.set(pos.x,close?1.12:.7,pos.z);
        cam.setZoomSpan(close?3:state==="expanded"?(mobile?25:10):(mobile?18:6.4));
        cam.updateCameraPosition();
        cam.frameDirty=true;
        return {frame:cam.renderedFrames,wall:indicator.parent.parent.name,owned:indicator.userData.ownedIndex,tag:indicator.userData.signal};
      },{game,turn,state,signal,mobile});
      await p.waitForFunction(frame=>window.probe.renderedFrames>frame,info.frame);
      const visible=await p.evaluate(signal=>window.probe.buildingsGroup.getObjectByName("aurelia-wall-"+signal).parent.visible,signal);
      assert.equal(info.owned,0);
      if(!baseline){
        if(!turn)assert.ok(visible,state);
        assert.equal(info.tag,({dock:"00",booked:"01",soon:"10",expanded:"00"})[state]??state);
      }
      const stats=JSON.parse(await canvas.getAttribute("data-render-stats"));
      console.log(width,state,turn,info.wall,visible,info.tag,stats.triangles,stats.calls);
      await p.screenshot({path:out+"/"+width+"-"+state+turn+".png"});
    }
  }
  if(!mobile){
    const files=await readdir((process.env.PAGES_DIST||"dist-pages")+"/assets");
    const chunk=files.find(s=>/^catalogPreviews-.*\.js$/.test(s));
    const ids=["scaffale","accettazione","pianificatore","transpallet","carrello-compatto","banco","ipc"];
    const urls=await p.evaluate(async({chunk,ids,room})=>{
      const mod=await import(new URL("assets/"+chunk,document.baseURI).href);
      return Promise.all([...ids.map(id=>mod.catalogPreview(id)),mod.roomCatalogPreview(room,true)]);
    },{chunk,ids,room:model.roomDef("warehouse")});
    assert.equal(new Set(urls).size,ids.length+1);
    for(const [i,url] of urls.entries()){
      assert.match(url,/^data:image\/png/);
      await writeFile(out+"/"+(ids[i]??"warehouse")+".png",Buffer.from(url.split(",")[1],"base64"));
    }
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}
