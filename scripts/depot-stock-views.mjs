// G6c · inspect the actual Pages bundle via Playwright. No probe shipped to players.
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const model=load("src/tycoon/model.ts");
const out=process.argv[2]||"test-results/depot-stock";
await mkdir(out,{recursive:true});
const ok=x=>{assert.equal(typeof x,"object",String(x));return x};
let dock=model.newGame("Portico","sintesi",2);
dock.guideHidden=true;dock.cash=1e7;
dock.tech.push("acquisti","movimentazione","ricevimento");
dock=ok(model.placeRoom(dock,"warehouse",5,2));
const id=dock.rooms.at(-1).id;
const ids=["scaffale","accettazione","pianificatore","transpallet","carrello-compatto"];
for(const [i,d] of ids.slice(0,3).entries())dock=ok(model.installGear(dock,id,i,d,i?undefined:"api"));
dock=ok(model.buyRoomDecor(dock,id,"tabella-finestre"));
const soon=model.tick(ok(model.bookReceipt(dock,id,"api",4,2)));
const received=model.tick(soon);
assert.equal(received.api,soon.api+4);
const again=model.tick(ok(model.bookReceipt(received,id,"api",2,1)));
assert.equal(again.api,received.api+2);
const other=ok(model.bookReceipt(dock,id,"solvent",1,1));
const otherReceived=model.tick(other);
assert.equal(otherReceived.solvent,other.solvent+1);
const failed=model.tick({...soon,api:model.capOf(soon,"api")});
assert.ok(failed.rooms.at(-1).receipt.issue);
let expanded=ok(model.expandRoom(dock,id));
for(const [i,d] of ids.slice(3).entries())expanded=ok(model.installGear(expanded,id,i+3,d));
for(let i=0;i<2;i++){
  expanded=ok(model.upgradeRoom(expanded,id));
  expanded=ok(model.upgradeGear(expanded,id,0));
}
const movedRack=ok(model.moveEquipment(expanded,id,0,{x:3.6,z:6,turn:1}));
const large=ok(model.bookReceipt(movedRack,id,"api",2,1));
const largeReceived=model.tick(large);
const cap=model.capOf(expanded,"api")-12;
const states={empty:{...expanded,api:0},half:{...expanded,api:Math.floor(cap*.50)},full:{...expanded,api:cap}};
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/";
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const width of [390,1280]){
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
  },dock);
  await p.goto(url,{waitUntil:"domcontentloaded"});
  const canvas=p.getByTestId("campus-scene").locator("canvas");
  await canvas.waitFor();
  await p.waitForFunction(()=>window.probe?.renderedFrames>=3);
  const update=game=>p.evaluate(game=>{
    const cam=window.probe;
    cam.stopCameraMotion();
    cam.update(game,null,null);
    const moves=cam.activityMotions.filter(m=>m.kind==="unload");
    for(const m of moves)m.duration=1e6;
    return {moves:moves.length,target:moves[0]?.object.userData.rackSlot,bays:cam.starterArt.find(a=>a.id==="scaffale").asset.root.userData.filledBays,
      entry:cam.roomEnvelopes.find(e=>e.root.userData.roomId===game.rooms.at(-1).id)?.root.userData.entranceClearance};
  },game);
  async function view(name,t,index=0){
    const frame=await p.evaluate(({mobile,t,id})=>{
      const cam=window.probe;
      cam.stopCameraMotion();
      const angle=t===null?Math.PI/4:-Math.PI/4;
      cam.cameraAngle=angle;
      const r=Math.hypot(26,26);
      cam.camOffset.set(Math.sin(angle)*r,32,Math.cos(angle)*r);
      const root=cam.starterArt.find(a=>a.id===id).asset.root;
      const pos=root.getWorldPosition(cam.camTarget.clone());
      pos.y=.85;
      if(t!==null){
        const m=cam.activityMotions.find(m=>m.kind==="unload");
        m.age=t*m.duration;
        m.pose(t);
        const vehicle=m.object.getObjectByName("carrier");
        const load=m.object.getObjectByName("loaded-pallet");
        const pallet=load.getWorldPosition(pos.clone());
        const entrance=m.object.position;
        // Hold one framing from entry through withdrawal.
        pos.lerp(entrance,.45);
        pos.y=.58;
        if(t===.63){
          const rack=cam.staffStationBounds.get(m.object.userData.dock+":0");
          const gap=Math.hypot(Math.max(0,rack.minX-pallet.x,pallet.x-rack.maxX),Math.max(0,rack.minZ-pallet.z,pallet.z-rack.maxZ));
          if(Math.abs(gap-.446)>.01||load.position.y!==0)throw Error("Missed rack "+gap);
        }
        if(t>.75&&vehicle.position.distanceTo(load.position)<1)throw Error("Forks still loaded");
      }
      cam.camTarget.copy(pos);
      cam.setZoomSpan(t!==null?(mobile?18:7.1):mobile?11:3.45);
      cam.updateCameraPosition();
      cam.frameDirty=true;
      return cam.renderedFrames;
    },{mobile,t,id:ids[index]});
    await p.waitForFunction(frame=>window.probe.renderedFrames>frame,frame);
    if(t!==null){
      const label=await p.evaluate(id=>{
        const cam=window.probe;
        const badges=cam.roomLabels.filter(b=>b.id===id&&b.sprite.visible);
        const rewards=cam.activityMotions.filter(m=>m.kind==="reward");
        return [badges.length,rewards.length];
      },id);
      assert.deepEqual(label,[1,0],"One receipt badge, no duplicate amount");
    }
    if(name)await p.screenshot({path:out+"/"+width+"-"+name+".png"});
  }
  for(const [state,game] of Object.entries(states)){
    const info=await update(game);
    console.log(width,state,info.bays);
    assert.equal(info.bays,{empty:0,half:5,full:9}[state]);
    await view(state,null);
  }
  assert.equal((await update(soon)).moves,0);
  assert.equal((await update(failed)).moves,0);
  await update(soon);
  const event=await update(received);
  console.log(width,"receipt",event);
  assert.equal(event.moves,1);
  assert.equal(event.target,0);
  assert.equal((await update(received)).moves,1);
  for(const [name,t] of [["in",.073],["turn",.254],["drop",.63],["out",.86]])await view(name,t);
  assert.equal((await update(again)).moves,1);
  await update(other);
  const fallback=await update(otherReceived);
  assert.equal(fallback.moves,1);
  assert.equal(fallback.target,null);
  await update(large);
  assert.equal((await update(largeReceived)).target,0);
  await view("moved",.63);
  const shifted=ok(model.moveEquipment(largeReceived,id,0,{x:3.6,z:6,turn:0}));
  await update(shifted);
  await p.waitForFunction(()=>!window.probe.activityMotions.some(m=>m.kind==="unload"),null,{timeout:10000});
  await p.emulateMedia({reducedMotion:"reduce"});
  await update(soon);
  assert.equal((await update(received)).moves,0);
  await p.emulateMedia({reducedMotion:"no-preference"});
  for(const [index,gear] of ids.entries()){
    const moved=ok(model.moveEquipment(expanded,id,index,{x:3.6,z:6,turn:index%4}));
    await update(model.normalize(JSON.parse(JSON.stringify(moved))));
    await view(null,null,index);
    const position=await p.evaluate(gear=>{
      const cam=window.probe;
      const root=cam.starterArt.find(a=>a.id===gear).asset.root;
      const point=root.localToWorld(cam.camTarget.clone().set(0,.46,0)).project(cam.camera);
      const el=cam.renderer.domElement;
      window.picked=null;
      cam.options.onSelectSlot=(roomId,index)=>{window.picked={roomId,index}};
      return {x:(1+point.x)*el.clientWidth/2,y:(1-point.y)*el.clientHeight/2};
    },gear);
    if(mobile)await canvas.tap({position});
    else await canvas.click({position});
    await p.waitForFunction(()=>window.picked,null,{timeout:5000});
    assert.deepEqual(await p.evaluate(()=>window.picked),{roomId:id,index});
    console.log(width,gear,"selected");
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}
