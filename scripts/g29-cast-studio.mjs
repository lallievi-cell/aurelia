// Capture the same animated GLB and walk with either renderer, including
// the tier without dynamic shadow maps. ART_ROOT can be a G2.8 checkout.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

const out=process.argv[2]??"test-results/g29/cast";
const art=resolve(process.env.ART_ROOT??".","src/tycoon/art");
const entry=resolve("scripts/g29-cast-entry.mjs");
const source=`
import * as T from "three";
import { StaffGlbLayer } from "${art}/staffGlb.ts";
import { createStaffRig,poseStaffRig } from "${art}/staffRig.ts";
import { gaitEnvelope,staffWalkPhase } from "${art}/staffLocomotion.ts";
import { createCampusLighting,ContactShadows } from "${art}/campusLighting.ts";
window.prepare=(tier)=>(${studio.toString()})(T,StaffGlbLayer,createStaffRig,poseStaffRig,gaitEnvelope,staffWalkPhase,createCampusLighting,ContactShadows,tier);
`;

async function studio(T,Layer,createRig,pose,gait,walkPhase,lighting,Shadows,tier) {
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(960,600,false);
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene(),rig=lighting(scene),layer=new Layer(scene);
  if(!await layer.load())throw Error("GLB unavailable");
  rig.configure(renderer,tier);
  rig.setRegion({minX:-2,maxX:2,minZ:-1,maxZ:3});
  const shoes=typeof layer.soleContact==="function";
  const contact=new Shadows(scene,{shoes,opacity:shoes?.72:.62,falloff:1.3,color:"#243148"});
  const tile=document.createElement("canvas");
  tile.width=tile.height=256;
  const ctx=tile.getContext("2d");
  ctx.fillStyle="#91b9bd";ctx.fillRect(0,0,256,256);
  ctx.fillStyle="#d3e6e5";ctx.fillRect(1,1,254,254);
  ctx.fillStyle="#bed6d6";ctx.fillRect(3,3,251,251);
  const texture=new T.CanvasTexture(tile);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(50,50);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const floor=new T.Mesh(new T.PlaneGeometry(30,30).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map:texture,roughness:.7}));
  floor.receiveShadow=true;
  scene.add(floor);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
  const team=[["g20-16","qa","lab"],["g20-2","operator","campus"],["g20-10","qa","campus"]]
    .map(([id,role,attire],i)=>{
      const group=new T.Group();
      group.position.set((i-1)*.86,0,-.8+(i===1?.18:0));
      return {id,role,group,rig:createRig(role,id,attire),cycle:i/3,gait:1};
    });
  const dir=new T.Vector3(-.34,.31,1).normalize();
  let tick=0;
  window.draw=(frame,detail)=>{
    while(tick<=frame*3+12){
      const dt=tick?1/60:0;
      for(const [i,actor] of team.entries()){
        const travel=dt*(.53+i*.036);
        actor.group.position.z+=travel;
        actor.gait=gait(actor.gait,travel,dt);
        actor.cycle+=walkPhase(travel,actor.rig.motionStyle,actor.gait);
        pose(actor.rig,"walking",tick/60,actor.cycle,{gesture:"walk",strength:0,gait:actor.gait});
      }
      layer.update(team,dt,false,1);
      tick++;
    }
    const marks=[];
    for(const a of team){
      const inst=layer.instances.get(a.id);
      inst.marker.visible=false;
      const p=a.group.position;
      marks.push({x:p.x,z:p.z,y:.004,width:shoes?.96:.6,depth:shoes?.96:.49,soles:layer.soleContact?.(a.id,0)});
    }
    contact.update(marks);
    const center=team[detail?0:1].group.position.clone();
    center.y=detail?.28:.65;
    const h=detail?.38:.88;
    Object.assign(camera,{top:h,bottom:-h,left:-1.6*h,right:1.6*h});
    camera.updateProjectionMatrix();
    camera.position.copy(center).addScaledVector(dir,8);
    camera.lookAt(center);
    rig.beforeRender(renderer,frame*50,true);
    renderer.render(scene,camera);
    return {image:renderer.domElement.toDataURL("image/webp",.96).split(",")[1],
      calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      strokes:marks.filter(m=>m.soles).length,contacts:contact.count,shoes};
  };
}

const {output:chunks}=await build({
  configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"]},
  plugins:[{name:"g29-cast",enforce:"pre",resolveId:id=>id===entry?entry:null,load:id=>id===entry?source:null}],
  build:{write:false,minify:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const files={
    "/":["text/html",'<meta charset="utf-8"><script defer src="/scene.js"></script>'],
    "/models/staff_character.glb":["model/gltf-binary",await readFile("public/models/staff_character.glb")],
    "/scene.js":["text/javascript",chunks.find(c=>c.isEntry).code],
  };
  await mkdir(out,{recursive:true});
  const frames=Number(process.env.FRAMES??1);
  assert.ok(Number.isInteger(frames)&&frames>=1&&frames<=180);
  for(const tier of (process.env.TIERS??"low,balanced").split(",")){
    const errors=[],page=await browser.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    await page.route("**/*",route=>{
      const file=files[new URL(route.request().url()).pathname];
      return file?route.fulfill({contentType:file[0],body:file[1]}):route.abort();
    });
    await page.goto("http://studio.test/");
    await page.evaluate(t=>window.prepare(t),tier);
    for(let i=0;i<frames;i++){
      const {image,...stats}=await page.evaluate(([i,detail])=>window.draw(i,detail),[i,tier==="low"]);
      assert.deepEqual(errors,[]);
      assert.equal(stats.contacts,3);
      if(stats.shoes)assert.equal(stats.strokes,3);
      if(i===0)console.log(tier,stats);
      await writeFile(out+"/"+tier+"-"+String(i).padStart(3,"0")+".webp",Buffer.from(image,"base64"));
    }
    await page.close();
  }
}finally{await browser.close()}
