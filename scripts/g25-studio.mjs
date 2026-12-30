// Compare the previous game checkout (G24_ROOT) to this one, at the same tick.
// --film writes %03d.webp at 12 fps. --resume replays skipped ticks to restore
// the mixers and is safe only for an interrupted render of the same revisions.
// MODEL=hplc isolates a station for QA, including the original contact rigs.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";
import { shots, fps } from "./g25-scenes.mjs";

const output = process.argv.slice(2).find(a => !a.startsWith("--")) ?? "test-results/g25";
const before = resolve(process.env.G24_ROOT ?? "../g24");
const film = process.argv.includes("--film");
const resume = film && process.argv.includes("--resume");
const glb = await readFile("public/models/staff_character.glb");
assert.ok(glb.equals(await readFile(resolve(before,"public/models/staff_character.glb"))));
const entry = resolve("scripts/g25-studio-virtual.mjs");
function imports(root, key) {
  const path = file => JSON.stringify(root + "/src/tycoon/" + file + ".ts");
  return `
    import * as starter${key} from ${path("art/starterAssets")};
    import * as production${key} from ${path("art/productionAssets")};
    import {batchEquipment as batch${key}} from ${path("art/equipmentBatch")};
    import * as rig${key} from ${path("art/staffRig")};
    import * as contact${key} from ${path("art/staffWorkContact")};
    import {StaffGlbLayer as Layer${key}} from ${path("art/staffGlb")};
    import {staffAttire as attire${key}} from ${path("art/staffAttire")};
    import {staffWorkMotion as motion${key}} from ${path("art/staffWorkMotion")};
    import {planStaffStance as plan${key}} from ${path("art/staffStance")};
    import {EQUIPMENT_WORLD_SCALE as scale${key}} from ${path("engine/interiorGeometry")};
    const ${key} = {
      rig:rig${key}, contact:contact${key}, Layer:Layer${key}, plan:plan${key}, scale:scale${key},
      motion:motion${key}, attire:attire${key},
      create:id=>batch${key}(starter${key}.hasStarterAsset(id)
        ? starter${key}.createStarterAsset(id) : production${key}.createProductionAsset(id)).asset,
    };
  `;
}
const source = `
import * as T from "three";
import {ContactShadows} from "../src/tycoon/art/campusLighting.ts";
${imports(before,"Old")}
${imports("..","New")}
window.setup = () => (${studio.toString()})(T,[Old,New],
  {...starterNew.STARTER_ASSETS,...productionNew.PRODUCTION_ASSETS},ContactShadows);
`;

async function studio(T, versions, catalog, Shadows) {
  document.fonts.add(await new FontFace("Nunito","url(/font.woff2)",{weight:"200 1000"}).load());
  const width=720, height=576;
  const board=document.createElement("canvas");
  board.width=width;
  board.height=1280;
  const ctx=board.getContext("2d");
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(width,height,false);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.98;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
  const scene=new T.Scene();
  scene.background=new T.Color(0xe4f3f5);
  scene.fog=new T.Fog(0xe4f3f5,11.8,15.2);
  const key=new T.DirectionalLight(0xffefd9,2.4);
  key.position.set(4,8,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-1.55,right:1.55,top:1.55,bottom:-1.55,near:1,far:25});
  key.shadow.normalBias=.002;
  key.shadow.intensity=.59;
  const fill=new T.DirectionalLight(0xd0e6ff,.82);
  fill.position.set(-4,3,4);
  const rim=new T.DirectionalLight(0xfffffa,1.52);
  rim.position.set(1,3,-4);
  scene.add(key,fill,rim,new T.HemisphereLight(0xe4f0ff,0xffe6d1,1.13));
  const contact=new Shadows(scene,{opacity:.44,falloff:1.68,color:"#263844"});
  const floor=new T.Mesh(new T.PlaneGeometry(80,80).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({color:0xbad5d9,roughness:1}));
  floor.receiveShadow=true;
  scene.add(floor);
  const navy="#10354d";
  function label(text,x,y,size,color,align="left"){
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.font="900 "+size+"px Nunito";
    if(ctx.measureText(text).width>width-50)throw Error(text);
    ctx.fillText(text,x,y);
  }
  for(const v of versions){
    v.stage=new T.Group();
    v.layer=new v.Layer(v.stage);
    if(!await v.layer.load())throw Error("GLB not loaded");
  }
  window.shot=({id,actor,role,yaw,pitch})=>{
    const station=catalog[id];
    ctx.fillStyle=navy;
    ctx.fillRect(0,0,width,board.height);
    label("AURELIA   /   PERSONALE",27,39,22,"#77ded1");
    label("Al lavoro",692,39,24,"#ffdc80","right");
    label(station.name,25,95,46,"white");
    const angle=Math.sign(yaw);
    key.position.x=angle*4;
    fill.position.x=-angle*4;
    camera.position.set(10*Math.sin(yaw),10*Math.tan(pitch),10*Math.cos(yaw)).setLength(10.24);
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    const inverse=camera.quaternion.clone().invert();
    const bounds=new T.Box3();
    const point=new T.Vector3();
    const pair=versions.map((v,index)=>{
      const {stage,layer,rig,contact,plan,motion}=v;
      layer.update([],0,false,0);
      if(v.asset){
        v.asset.root.removeFromParent();
        v.asset.dispose();
      }
      const person={id:actor,role,group:new T.Group(),
        rig:rig.createStaffRig(role,actor,v.attire(station.room),"",station.room==="workshop")};
      person.group.add(person.rig.root);
      const asset=v.asset=v.create(id), machine=asset.root;
      machine.scale.setScalar(v.scale);
      stage.add(machine);
      asset.pose("working",0);
      const {min,max}=new T.Box3().setFromObject(machine);
      const block={minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z};
      const footprint={x:0,z:0,y:.003,width:1.7*(max.x-min.x),depth:1.75*(max.z-min.z)};
      // The unblocked front in an empty studio matches the campus planner.
      const front=contact.workContactApproach(id,machine);
      const stand=front??plan({minX:-3,minZ:-3,maxX:3,maxZ:3},{x:0,z:1},[block],[],block);
      if(!stand||(!front&&index===1))throw Error("No contact defined for "+id);
      const home=new T.Vector3(stand.x,0,stand.z);
      person.group.position.copy(home);
      person.group.rotation.y=Math.PI;
      function pose(t,dt){
        asset.pose("working",t);
        if(front){
          if(!contact.poseWorkContact(person.rig,person.group,home,machine,id,t,false))throw Error(id+" rejected");
        }else{
          rig.poseStaffRig(person.rig,"working",t,0,{gesture:"rest",strength:0,work:motion("working",id)});
        }
        layer.update([person],dt,false,1);
        const inst=layer.instances.get(actor);
        inst.marker.visible=false;
        return inst;
      }
      // Measure one common camera in view space and lock it for the whole shot.
      const inst=pose(0,0);
      stage.quaternion.copy(inverse);
      stage.updateMatrixWorld(true);
      bounds.expandByObject(machine,true);
      inst.root.traverseVisible(n=>{
        if(n.isMesh)bounds.expandByObject(n,true);
      });
      stage.quaternion.identity();
      stage.updateMatrixWorld(true);
      return {pose,stage,front,person,footprint};
    });
    const center=bounds.getCenter(new T.Vector3()).applyQuaternion(camera.quaternion);
    const size=bounds.getSize(new T.Vector3());
    const half=.56*Math.max(size.y,size.x*height/width);
    camera.position.add(center);
    Object.assign(camera,{top:half,bottom:-half,left:-half*width/height,right:half*width/height});
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    let tick=0;
    window.draw=(end,save)=>{
      const report=pair.map(({pose,stage,person,front,footprint},index)=>{
        let inst;
        for(let i=tick;i<=end;i++) inst=pose(i/60,i?1/60:0);
        if(!save)return;
        stage.updateMatrixWorld(true);
        const feet=[],hands=[];
        const c=person.rig.root.userData.workContact;
        for(const side of ["L","R"]){
          const bone=name=>inst.skeleton.getBoneByName(name+side).getWorldPosition(point);
          const p=bone("Foot");
          feet.push({x:p.x,y:.004,z:p.z,width:.33,depth:.36});
          const tip=bone("Fingers");
          if(c){
            const target=person.group.localToWorld((side==="L"?c.left:c.right).clone());
            hands.push(tip.distanceTo(target));
          }
          if(Math.max(...tip.project(camera).toArray().map(Math.abs))>.99)throw Error("Hand clipped "+id);
        }
        contact.update([footprint,...feet]);
        scene.add(stage);
        renderer.render(scene,camera);
        stage.removeFromParent();
        if(renderer.getContext().isContextLost()||renderer.info.render.triangles<1000)throw Error("Incomplete scene");
        const y=122+(height+6)*index;
        ctx.drawImage(renderer.domElement,0,y);
        ctx.fillStyle=index?"#00776e":navy;
        ctx.beginPath();
        ctx.roundRect(16,y+16,110,47,24);
        ctx.fill();
        label(index?"G2.5":"G2.4",71,y+49,28,"white","center");
        return {clip:inst.currentClip,contact:!!front,handError:c?Math.max(...hands):null};
      });
      tick=end+1;
      if(save)return {report,data:board.toDataURL("image/webp",.94).split(",")[1]};
    };
  };
}
const {output:chunks} = await build({
  configFile:false, publicDir:false, logLevel:"error", resolve:{dedupe:["three"]},
  plugins:[{
    name:"g25-studio", enforce:"pre",
    resolveId(id, importer) {
      if (id === entry) return entry;
      // Preserve each revision's textures and other path-aliased imports.
      if (id.startsWith("@/")) return this.resolve(resolve(importer?.startsWith(before+"/") ? before : ".", "src", id.slice(2)), importer);
    },
    load:id => id === entry ? source : null,
  }],
  build:{write:false,minify:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try {
  await mkdir(output,{recursive:true});
  const page = await browser.newPage(), errors = [];
  page.setDefaultTimeout(90000);
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const files = {
    "/":["text/html",'<meta charset="utf-8"><script defer src="/scene.js"></script>'],
    "/scene.js":["text/javascript", chunks.find(c=>c.isEntry).code],
    "/favicon.ico":["image/x-icon",Buffer.alloc(0)],
    "/models/staff_character.glb":["model/gltf-binary",glb],
    "/font.woff2":["font/woff2", await readFile("src/components/atelier/nunito-latin-wght-normal.woff2")],
  };
  await page.route("**/*",route => {
    const file = files[new URL(route.request().url()).pathname];
    return file ? route.fulfill({contentType:file[0],body:file[1]}) : route.abort();
  });
  await page.goto("http://studio.test/");
  await page.evaluate(() => window.setup());
  const metrics = [];
  const selection=[...shots,
    {id:"hplc",actor:"p8",role:"qa",yaw:1.1,pitch:.41},
    {id:"reattore",actor:"b10-op",role:"operator",yaw:1.13,pitch:.34},
  ];
  let frame=0;
  for(const [index,shot] of selection.entries()){
    if(process.env.MODEL ? shot.id!==process.env.MODEL : index>=shots.length)continue;
    await page.evaluate(shot=>window.shot(shot),shot);
    const sequence=film&&index<4;
    const timeline=sequence ? Array.from({length:fps*2},(_,i)=>i) : [fps];
    const start=Date.now();
    const maxError=[null,null];
    for(const i of timeline){
      const file=output+"/"+String(frame).padStart(3,"0")+".webp";
      const save=!(resume&&sequence&&i!==fps&&existsSync(file));
      const result=await page.evaluate(([tick,save])=>window.draw(tick,save),[i*60/fps,save]);
      assert.deepEqual(errors,[]);
      if(save){
        const {report,data}=result;
        for(const [j,m] of report.entries()) if(m.contact)maxError[j]=Math.max(maxError[j],m.handError);
        const image=Buffer.from(data,"base64");
        if(sequence)await writeFile(file,image);
        if(i===fps){
          await writeFile(output+"/"+shot.id+".webp",image);
          metrics.push({...shot,before:report[0],after:report[1]});
        }
      }
      if(sequence)frame++;
    }
    console.log(shot.id,frame,(Date.now()-start)/1000+" s",maxError);
  }
  assert.ok(metrics.length>0);
  assert.deepEqual(errors,[]);
  await writeFile(output+"/studio.json",JSON.stringify(metrics,null,2));
}finally{
  await browser.close();
}
