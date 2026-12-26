// Add --research for both Discovery layouts. Add --full to cover all six slots. --walls also checks rotations,
// upgrades and the projected activity label. --baseline records old conflicts.
// Point the preview at a matching Pages build. Camera probes exist only here.
import {accessCampus} from "./aurelia-access-fixture.mjs";
import {load} from "./aurelia-test-loader.mjs";
import {chromium} from "playwright";
import {mkdir,readdir,readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const research=process.argv.includes("--research");
const walls=research||process.argv.includes("--walls");
const full=walls||process.argv.includes("--full");
const out=process.argv.slice(2).find(a=>!a.startsWith("--"))||(research?"test-results/research":full?"test-results/plant-full":"test-results/plant");
await mkdir(out,{recursive:true});
const model=load("src/tycoon/model.ts");
const ok=value=>{assert.equal(typeof value,"object",String(value));return value};
function productionScene(){
  const ids=["reattore-gmp","filtro","cip"];
  if(full)ids.push("riempimento","hvac","ipc");
  const {g,plant}=accessCampus();
  if(full)g.tech.push("packaging","analitica");
  let offline=g;
  for(let i=1;i<ids.length;i++)offline=ok(model.installGear(offline,plant,i,ids[i]));
  const center=full?4:1;
  for(let i=center-1;i<=center+1;i++)offline=ok(model.moveEquipment(offline,plant,i,{
    x:5.1+1.5*(i-center),z:(full?3.9:3.6)-1.5*(i-center),turn:0
  }));
  const powered=structuredClone(offline);
  powered.tech.push("utilities");
  const grid=ok(model.placeRoom(powered,"power",1,9));
  const gridId=grid.rooms.at(-1).id;
  let idle=ok(model.installGear(grid,gridId,0,"trasformatore"));
  if(full)idle=ok(model.installGear(idle,gridId,1,"generatore"));
  const working=model.tick(ok(model.acceptOffer(idle,idle.offers.find(o=>o.intro).id)));
  return {ids,room:plant,center,saves:{working,idle,offline},catalog:full?[...ids,"fill-sterile","hvacb","banco"]:ids};
}
// Three seats. Compare both sets of research equipment in the same room.
function researchScene(){
  const {g}=accessCampus();
  g.tech.push("scoperta","scaleup","ideazione","memoria","utilities");
  const grid=ok(model.placeRoom(g,"power",1,9));
  const power=ok(model.installGear(grid,grid.rooms.at(-1).id,0,"trasformatore"));
  const base=ok(model.placeRoom(power,"discovery",4,13));
  const lab=base.rooms.at(-1).id;
  const staff=base.staff.find(s=>s.role==="scientist");
  const staffed=ok(model.assign(base,staff.id,lab));
  const ids=["banco","lcms","sintetizzatore"],extra=["banco","lavagna-idee","archivio-ricerca"];
  function outfit(list){
   let game=staffed;
   for(const [i,id] of list.entries())game=ok(model.installGear(game,lab,i,id));
   return model.tick(game);
  }
  const working=outfit(ids),study=outfit(extra);
  return {ids,room:lab,center:1,saves:{working,study},catalog:[...ids,...extra.slice(1),"micro","saggi"]};
}
const {ids,room,center,saves,catalog}=research?researchScene():productionScene();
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
    if(!sessionStorage.seeded)localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.seeded="1";
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },saves.working);
  const canvas=p.getByTestId("campus-scene").locator("canvas");

  if(walls&&!research){
    saves.level2=ok(model.upgradeRoom(saves.idle,room));
    saves.level3=ok(model.upgradeRoom(saves.level2,room));
  }
  for(const [state,game] of Object.entries(saves)){
    if(state==="working")await p.goto(url,{waitUntil:"domcontentloaded"});
    else{
      await p.evaluate(g=>localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(g)),game);
      await p.reload({waitUntil:"domcontentloaded"});
    }
    await canvas.waitFor();
    await p.waitForFunction(()=>window.probe?.renderedFrames>=3);
    const present=research&&state==="study"?["banco","lavagna-idee","archivio-ricerca"]:ids;
    const activities=await p.evaluate(ids=>ids.map(id=>window.probe.starterArt.find(a=>a.id===id)?.activity),present);
    if(research){
      assert.deepEqual(activities,state==="working"?["working","working","working"]:["working","idle","idle"]);
    }else assert.deepEqual(activities,ids.map((_,i)=>i===0?"idle":i===1&&state==="working"?"working":state==="offline"?"offline":"idle"));
    if(walls&&state==="working"&&!process.argv.includes("--baseline")){
      const counter=await p.evaluate(name=>window.probe.buildingsGroup.getObjectByName(name)?.position.toArray(),research?"discovery-counter":"plant-counter");
      console.log(width,"counter",counter);
      assert.ok(counter,"missing optional counter in the default test layout");
    }
    const views=walls&&state==="working"?["wide","east","back","west","working"]:
      state==="idle"?["reverse","idle"]:[state];
    for(const view of views){
      const frame=await p.evaluate(({mobile,view,focus})=>{
        const cam=window.probe;
        cam.stopCameraMotion();
        const pos=cam.starterArt.find(a=>a.id===focus).asset.root.getWorldPosition(cam.camTarget.clone());
        const turn={east:1,back:2,reverse:2,west:3}[view]??0;
        const angle=Math.PI/4+turn*Math.PI/2;
        cam.cameraAngle=angle;
        const r=Math.hypot(26,26);
        cam.camOffset.set(Math.sin(angle)*r,32,Math.cos(angle)*r);
        cam.camTarget.set(pos.x,.83,pos.z);
        const wide=["wide","east","back","west","level2","level3"].includes(view);
        cam.setZoomSpan(wide?(mobile?25:14):(mobile?14.7:4));
        cam.updateCameraPosition();
        cam.frameDirty=true;
        return cam.renderedFrames;
      },{mobile,view,focus:present[center]});
      await p.waitForFunction(f=>window.probe.renderedFrames>f,frame);
      const stats=JSON.parse(await canvas.getAttribute("data-render-stats"));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
      if(walls&&(state==="working"||state==="study")){
        const badge=await p.evaluate(({room,ids})=>{
          const cam=window.probe,el=cam.renderer.domElement;
          const sprite=cam.roomLabels.find(l=>l.id===room).sprite;
          const center=sprite.getWorldPosition(cam.camTarget.clone()).project(cam.camera);
          const unit=el.clientHeight/cam.currentZoom;
          const w=sprite.scale.x*unit,h=sprite.scale.y*unit;
          const x=(1+center.x)*el.clientWidth/2+(.5-sprite.center.x)*w;
          const y=(1-center.y)*el.clientHeight/2+(sprite.center.y-.5)*h;
          const conflicts=[];
          for(const row of cam.starterArt.filter(a=>ids.includes(a.id))){
            row.asset.root.traverseVisible(node=>{
              if(!node.isMesh)return;
              if(!node.boundingBox&&!node.geometry.boundingBox)node.geometry.computeBoundingBox();
              const bounds=(node.boundingBox||node.geometry.boundingBox).clone().applyMatrix4(node.matrixWorld)
                .applyMatrix4(cam.camera.matrixWorldInverse.clone().premultiply(cam.camera.projectionMatrix));
              if((bounds.min.x+1)*el.clientWidth/2<x+w/2&&(bounds.max.x+1)*el.clientWidth/2>x-w/2&&
                (1-bounds.max.y)*el.clientHeight/2<y+h/2&&(1-bounds.min.y)*el.clientHeight/2>y-h/2)conflicts.push(row.id);
            });
          }
          for(const a of cam.staffAgents){
            const head=a.rig.head.getWorldPosition(cam.camTarget.clone()).project(cam.camera);
            if(Math.abs((1+head.x)*el.clientWidth/2-x)<w/2+unit*.25&&Math.abs((1-head.y)*el.clientHeight/2-y)<h/2+unit*.25)conflicts.push(a.id);
          }
          const safe=cam.visibleRoomRect();
          const fits=x-w/2>=safe.left*el.clientWidth&&x+w/2<=safe.right*el.clientWidth&&
            y-h/2>=safe.top*el.clientHeight&&y+h/2<=safe.bottom*el.clientHeight;
          return {visible:sprite.visible,fits,x:Math.round(x),y:Math.round(y),conflicts:[...new Set(conflicts)]};
        },{room,ids:present});
        console.log(width,view,badge);
        if(!process.argv.includes("--baseline")){
          assert.ok(badge.visible,view+" activity must remain visible");
          assert.ok(badge.fits,view+" activity under the HUD");
          assert.deepEqual(badge.conflicts,[],view+" activity obscures equipment or staff");
        }
      }
      await p.screenshot({path:out+"/"+width+"-"+view+".png"});
      console.log(width,view,stats.tier,stats.triangles,stats.calls);
    }
    if(!state.startsWith("level")&&(full||state!=="offline")){
      const index=research?1:full?{working:3,idle:4,offline:5}[state]:state==="working"?1:2;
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
      },present[index]);
      if(mobile)await canvas.tap({position});
      else await canvas.click({position});
      await p.waitForFunction(()=>window.picked,null,{timeout:10000});
      assert.deepEqual(await p.evaluate(()=>window.picked),{roomId:room,index});
      console.log(width,present[index],"selected");
    }
  }
  if(!mobile){
    const files=(await readdir((process.env.PAGES_DIST||"dist-pages")+"/assets")).filter(name=>/^catalogPreviews-.*\.js$/.test(name));
    assert.equal(files.length,1);

    const urls=await p.evaluate(async({chunk,ids})=>{
      const mod=await import(new URL("assets/"+chunk,document.baseURI).href);
      return Promise.all(ids.map(id=>mod.catalogPreview(id)));
    },{chunk:files[0],ids:catalog});
    assert.equal(new Set(urls).size,catalog.length);
    for(const [i,url] of urls.entries()){
      assert.match(url,/^data:image\/png;base64,/);
      const png=Buffer.from(url.split(",")[1],"base64");
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[240,180]);
      const filename=catalog[i]+".png";
      if(!research&&full&&process.env.PLANT_REFERENCE){
        const original=await readFile(process.env.PLANT_REFERENCE+"/"+filename);
        const changed=ids.slice(3).includes(catalog[i]);
        assert.equal(!png.equals(original),changed,filename+" unexpected preview comparison");
      }
      await writeFile(out+"/"+filename,png);
    }
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}
