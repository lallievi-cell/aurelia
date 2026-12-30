// Compare the previous game checkout (G25_ROOT) at identical camera, staffing and pose.
import assert from "node:assert/strict";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";
const output = process.argv[2] ?? "test-results/g26-seats";
const before = resolve(process.env.G25_ROOT ?? "../g25");
const glb = await readFile("public/models/staff_character.glb");
assert.ok(glb.equals(await readFile(resolve(before,"public/models/staff_character.glb"))));
const entry = resolve("scripts/g26-seats-studio-virtual.mjs");
function imports(root, key) {
  const path = file => JSON.stringify(root + "/src/tycoon/" + file + ".ts");
  return `
    import * as production${key} from ${path("art/productionAssets")};
    import {batchEquipment as batch${key}} from ${path("art/equipmentBatch")};
    import {createStaffRig as actor${key}} from ${path("art/staffRig")};
    import {StaffGlbLayer as Layer${key}} from ${path("art/staffGlb")};
    import * as leisure${key} from ${path("art/staffLeisure")};
    import {EQUIPMENT_WORLD_SCALE as scale${key}} from ${path("engine/interiorGeometry")};
    const ${key} = {
      actor:actor${key}, Layer:Layer${key}, leisure:leisure${key}, scale:scale${key},
      create:id=>batch${key}(production${key}.createProductionAsset(id)).asset,
    };
  `;
}
const source = `
import * as T from "three";
import {ContactShadows} from "../src/tycoon/art/campusLighting.ts";
${imports(before,"Old")}
${imports("..","New")}
window.setup = () => (${studio.toString()})(T,[Old,New],
  productionNew.PRODUCTION_ASSETS,ContactShadows);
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
  window.shot=({id,yaw,pitch,occupied})=>{
    const station=catalog[id];
    ctx.fillStyle=navy;
    ctx.fillRect(0,0,width,board.height);
    label("AURELIA   /   SPAZI COMUNI",27,39,22,"#77ded1");
    label(occupied?"In uso":"Arredi",692,39,24,"#ffdc80","right");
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
    const pair=versions.map(v=>{
      const {stage,layer,leisure}=v;
      layer.update([],0,false,0);
      if(v.asset){
        v.asset.root.removeFromParent();
        v.asset.dispose();
      }
      const asset=v.asset=v.create(id), machine=asset.root;
      machine.scale.setScalar(v.scale);
      stage.add(machine);
      asset.pose("working",1.3);
      const {min,max}=new T.Box3().setFromObject(machine);
      const block={minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z};
      const footprint={x:0,z:0,y:.003,width:1.7*(max.x-min.x),depth:1.75*(max.z-min.z)};
      const spots=occupied ? leisure.leisureSpots(id,machine,block) : [];
      if(occupied&&!spots.length)throw Error(id);
      const people=spots.map((spot,i)=>{
        const id="g26-seat-"+i,role=["scientist","commercial","operator","qa"][i];
        const rig=v.actor(role,id,"campus"),group=new T.Group();
        group.add(rig.root);
        leisure.poseLeisure(rig,group,spot,1,1.3,.36+.084*i);
        return {id,role,rig,group};
      });
      layer.update(people,0,false,1);
      const figures=people.map(p=>layer.instances.get(p.id));
      for(const actor of figures)actor.marker.visible=false;
      stage.quaternion.copy(inverse);
      stage.updateMatrixWorld(true);
      bounds.expandByObject(machine,true);
      for(const actor of figures)actor.root.traverseVisible(n=>{
        if(n.isMesh)bounds.expandByObject(n,true);
      });
      stage.quaternion.identity();
      stage.updateMatrixWorld(true);
      return {stage,figures,footprint,people,spots,layer,leisure,asset};
    });
    const center=bounds.getCenter(new T.Vector3()).applyQuaternion(camera.quaternion);
    const size=bounds.getSize(new T.Vector3());
    const half=.56*Math.max(size.y,size.x*height/width);
    camera.position.add(center);
    Object.assign(camera,{top:half,bottom:-half,left:-half*width/height,right:half*width/height});
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Optional side-by-side video frames use the real seated rig and a
    // fixed framing volume, so that a gesture cannot change the zoom.
    window.drawFrame=(frame,frames)=>{
      const u=frames>1?frame/(frames-1):.5;
      const t=frame/20;
      const view=yaw+(u-.5)*.48;
      camera.position.set(10*Math.sin(view),10*Math.tan(pitch),10*Math.cos(view)).setLength(10.24).add(center);
      camera.lookAt(center);
      camera.zoom=frames>1?.93:1;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      pair.forEach(({stage,figures,footprint,people,spots,layer,leisure,asset},index)=>{
      if(frames>1){
        asset.pose("working",1.3+t);
        people.forEach((p,i)=>leisure.poseLeisure(p.rig,p.group,spots[i],1,1.3+t,.20+i*.075+u*.44));
        layer.update(people,frame===0?0:1/20,false,1);
        stage.updateMatrixWorld(true);
      }
      const feet=[];
      for(const actor of figures)for(const side of ["L","R"]){
        const p=actor.skeleton.getBoneByName("Foot"+side).getWorldPosition(point);
        feet.push({x:p.x,y:.004,z:p.z,width:.33,depth:.36});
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
      label(index?"G2.6":"G2.5",71,y+49,28,"white","center");
    });
      return board.toDataURL("image/webp",.96).split(",")[1];
    };
    return window.drawFrame(0,1);
  };
}
const {output:chunks} = await build({
  configFile:false, publicDir:false, logLevel:"error", resolve:{dedupe:["three"]},
  plugins:[{
    name:"g26-seats-studio", enforce:"pre",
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
  const sequence=process.argv.includes("--sequence");
  for(const [id,yaw,pitch,occupied=false] of [
    ["angolo-lettura",.59,.48],["angolo-lettura",.78,.41,true],
    ["divano",.57,.48],["tavolo-mensa",.69,.75],["tavolo-mensa",1.12,.5,true],
    ["bancone-mensa",.65,.58],["cabinato",.67,.66],["espresso",.72,.44],
    ["tavolo-gioco",.71,.78],["tavolo-gioco",1.19,.47,true],["banco-rapido",.62,.47],
    ["caffe",.92,.47],["poltrona",-.57,.49],["divano",.42,.34,true],
  ]){
    if(process.env.MODEL&&id!==process.env.MODEL)continue;
    if(sequence&&!occupied)continue;
    const shot={id,yaw,pitch,occupied};
    const data=await page.evaluate(shot=>window.shot(shot),shot);
    if(sequence){
      for(let f=0;f<48;f++){
        const frame=await page.evaluate(n=>window.drawFrame(n,48),f);
        await writeFile(resolve(output,id+"-"+String(f).padStart(3,"0")+".webp"),Buffer.from(frame,"base64"));
      }
      console.log("sequence",id);
      continue;
    }
    const file=resolve(output,id+(occupied?"-staff":"")+".webp");
    await writeFile(file,Buffer.from(data,"base64"));
    console.log(file);
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
