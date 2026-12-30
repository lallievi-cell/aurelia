// Display the real north wall on its own. A fixed camera shows every level
// including the plinth that remains visible when this wall is cut away.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";
import {load} from "./aurelia-test-loader.mjs";

const output = process.argv[2] ?? "test-results/g27/doors";
const {ROOMS} = load("src/tycoon/model.ts");
const entry = resolve("scripts/g27-door-virtual.mjs");
async function setup(T,createRoomEnvelope,styles){
  document.fonts.add(await new FontFace("Nunito","url(/font.woff2)",{weight:"200 1000"}).load());
  const width=960,header=130,row=542;
  const board=document.createElement("canvas");
  board.width=width; board.height=3*row+header;
  const ctx=board.getContext("2d");
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setSize(width*1.25,650,false);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
  const sun=new T.DirectionalLight(0xffefd7,2.1);
  sun.position.set(-4,8,2.5);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:.1,far:22});
  sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0002;sun.shadow.normalBias=.012;
  const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.21}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  const rim=new T.DirectionalLight(0xa6e1ff,1.3);
  rim.position.set(1,4,-3);
  scene.add(sun,rim,new T.HemisphereLight(0xe5faff,0xffddb4,1.85),floor);
  window.draw=({type,name,w,h})=>{
    ctx.fillStyle="#10354d";ctx.fillRect(0,0,width,header);
    ctx.fillStyle="#88e8db";ctx.font="900 22px Nunito";ctx.fillText("AURELIA     /     ARCHITETTURA",35,44);
    ctx.fillStyle="#fff9ee";ctx.font="900 54px Nunito";ctx.fillText(name,33,103);
    ctx.fillStyle="#ffdc80";ctx.font="900 27px Nunito";ctx.fillText("G2.7",846,44);
    const metrics=[];
    for(const level of [1,2,3]){
      const y=header+(level-1)*row;
      const gradient=ctx.createLinearGradient(0,y,width,y+row);
      gradient.addColorStop(0,"#eff8ee");gradient.addColorStop(1,"#b6d5dc");
      ctx.fillStyle=gradient;ctx.fillRect(0,y,width,row);
      const shell=createRoomEnvelope({
        width:w*2.4,depth:h*2.4,height:1.65+.32*(level-1),level,online:true,
        windows:true,accent:styles[type].trim,roomType:type,door:{side:"N",offset:w%2?0:1.2},
      });
      const root=shell.root;
      const wall=root.getObjectByName("envelope-N");
      for(const side of root.children)side.visible=side===wall;
      root.position.set(0,-wall.position.y,-wall.position.z);
      scene.add(root);
      function view(cut){
        const x=cut?0:.235,z=1,aim=cut?.17:1.17;
        const spanX=Math.max(w*1.31,cut?2.75:3.60);
        const spanY=spanX*520/width;
        camera.position.set(x*14,aim+(cut?18:5.1),z*14);
        camera.lookAt(0,aim,0);
        Object.assign(camera,{top:spanY,bottom:-spanY,left:-spanX,right:spanX});
        camera.updateProjectionMatrix();camera.updateMatrixWorld();
        shell.setViewAngle(cut?Math.PI:Math.atan2(x,z));
        if(wall.getObjectByName("upper").visible===cut)throw Error("cutaway");
        renderer.render(scene,camera);
        const stats=renderer.info.render;
        if(renderer.getContext().isContextLost()||stats.triangles<100)throw Error("Missing geometry");
        metrics.push({level,cut,triangles:stats.triangles,calls:stats.calls});
        const start=cut?196:0,depth=cut?125:520;
        ctx.drawImage(renderer.domElement,0,start*1.25,width*1.25,depth*1.25,0,y+(cut?414:8),width,depth);
      }
      view(false);view(true);
      ctx.beginPath();ctx.roundRect(24,y+22,158,56,28);
      ctx.fillStyle=["#285568","#00746b","#754929"][level-1];ctx.fill();
      ctx.fillStyle="white";ctx.font="900 29px Nunito";ctx.fillText("Livello "+level,46,y+60);
      ctx.fillStyle="#10354d";ctx.fillRect(0,y,width,3);
      root.traverse(m=>{if(!m.isMesh)return;m.geometry.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose();});
      root.removeFromParent();
    }
    return {metrics,data:board.toDataURL("image/webp",.96).split(",")[1]};
  };
}
const source=`
  import * as T from "three";
  import {createRoomEnvelope} from "../src/tycoon/art/roomEnvelope.ts";
  import {ROOM_ART} from "../src/tycoon/art/direction.ts";
  window.setup=()=>(${setup.toString()})(T,createRoomEnvelope,ROOM_ART);`;
const {output:chunks}=await build({
  configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"]},
  plugins:[{name:"g27-doors",enforce:"pre",resolveId:id=>id===entry?entry:null,load:id=>id===entry?source:null}],
  build:{write:false,minify:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try {
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  const files={
    "/":["text/html",'<meta charset="utf-8"><script defer src="/scene.js"></script>'],
    "/scene.js":["text/javascript", chunks.find(c=>c.isEntry).code],
    "/favicon.ico":["image/x-icon",Buffer.alloc(0)],
    "/font.woff2":["font/woff2",await readFile("src/components/atelier/nunito-latin-wght-normal.woff2")],
  };
  await page.route("**/*",route=>{
    const f=files[new URL(route.request().url()).pathname];
    return f?route.fulfill({contentType:f[0],body:f[1]}):route.abort();
  });
  await page.goto("http://studio.test/");
  await page.evaluate(()=>window.setup());
  await mkdir(output,{recursive:true});
  for(const id of ["pilot","hq","warehouse","qc","water","gown"]){
    const room=ROOMS.find(r=>r.type===id);
    const {metrics,data}=await page.evaluate(def=>window.draw(def),room);
    assert.deepEqual(errors,[]);
    assert.equal(new Set(metrics.map(r=>r.calls)).size,2);
    console.log(id,metrics.map(r=>[r.triangles,r.calls]));
    await writeFile(resolve(output,id+".webp"),Buffer.from(data,"base64"));
  }
} finally { await browser.close(); }
