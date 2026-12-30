// Fixed camera and shared lights isolate room artwork. Set G28_ROOT to an
// earlier checkout for paired panels. Optional ROOM=pilot,qc TIER=low LEVEL=3.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";
import { load } from "./aurelia-test-loader.mjs";

const output=process.argv[2]??"test-results/g29/daylight";
const before=process.env.G28_ROOT&&resolve(process.env.G28_ROOT);
const tier=process.env.TIER??"balanced",level=Number(process.env.LEVEL??1);
assert.ok(["low","balanced","high"].includes(tier)&&[1,2,3].includes(level));
const {ROOMS}=load("src/tycoon/model.ts");
const rooms=(process.env.ROOM??"pilot,hq,qc,plant,cafe,discovery").split(",").map(type=>ROOMS.find(r=>r.type===type));
assert.ok(rooms.every(Boolean));
const entry=resolve("scripts/g29-daylight-virtual.mjs");
const source=`
import * as T from "three";
${before?'import {createRoomPreviewAsset as previous} from '+JSON.stringify(before+"/src/tycoon/art/roomPreviewAsset.ts")+';':""}
import {createRoomPreviewAsset as current} from "../src/tycoon/art/roomPreviewAsset.ts";
import {createCampusLighting} from "../src/tycoon/art/campusLighting.ts";
import {ART_SCALE} from "../src/tycoon/art/direction.ts";
window.setup=opts=>(${studio.toString()})(T,[${before?"previous,":""}current],createCampusLighting,ART_SCALE.tileReference,opts);`;

async function studio(T,versions,lighting,tile,{font,tier,level}){
  document.fonts.add(await new FontFace("Nunito","url(data:font/woff2;base64,"+font+")",{weight:"200 1000"}).load());
  const board=document.createElement("canvas"),ctx=board.getContext("2d");
  const width=720,height=576,navy="#10354d";
  board.width=width;board.height=116+(height+6)*versions.length;
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(width,height,false);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene(),light=lighting(scene),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  light.configure(renderer,tier);
  const base=new T.Mesh(new T.PlaneGeometry(90,90).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xc2dcdf}));
  base.position.y=-.01;base.receiveShadow=true;scene.add(base);
  function label(text,x,y,size,color,align="left",max=width){
    ctx.fillStyle=color;ctx.textAlign=align;ctx.font="900 "+size+"px Nunito";ctx.fillText(text,x,y,max);
  }
  window.shot=({room,furnished})=>{
    const {w,h,name}=room,reach=Math.hypot(w,h)*tile/2,yaw=.75,pitch=.82,look=.8;
    const span=Math.max((2*reach+.5)*height/width,(2*reach+.3)*Math.sin(pitch)+2.15*Math.cos(pitch))*1.07;
    const dx=span*width/height/2;
    Object.assign(camera,{left:-dx,right:dx,bottom:-span/2,top:span/2});
    camera.position.set(12*Math.sin(yaw),look+12*Math.tan(pitch),12*Math.cos(yaw));
    camera.lookAt(0,look,0);camera.updateProjectionMatrix();
    light.setRegion({minX:-reach,maxX:reach,minZ:-reach,maxZ:reach});
    ctx.fillStyle=navy;ctx.fillRect(0,0,width,board.height);
    label("AURELIA   /   LUCE E MATERIALI",27,38,22,"#77ded1");
    label(name,26,94,44,"white","left",460);
    label(w+" × "+h,690,38,23,"#b8d2df","right");
    label(furnished?"Allestimento":"Struttura",690,91,31,"#ffdc80","right",186);
    const stats=versions.map((make,i)=>{
      const asset=make(room,furnished,{level}),current=i===versions.length-1,y=122+(height+6)*i;
      scene.add(asset.root);asset.pose("idle",0);asset.setViewAngle(yaw);
      light.invalidate();light.beforeRender(renderer,performance.now(),false);
      renderer.render(scene,camera);
      const {calls,triangles}=renderer.info.render;
      if(renderer.getContext().isContextLost()||calls<2||triangles<100)throw Error("Missing geometry "+name);
      ctx.drawImage(renderer.domElement,0,y);ctx.fillStyle=current?"#00776e":navy;
      ctx.beginPath();ctx.roundRect(16,y+16,110,47,24);ctx.fill();
      label(current?"G2.9":"G2.8",71,y+49,28,"white","center");
      asset.root.removeFromParent();asset.dispose();
      return {calls,triangles};
    });
    return {stats,data:board.toDataURL("image/webp",.94).split(",")[1]};
  };
}

const {output:chunks}=await build({
  configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"]},
  plugins:[{name:"g29-daylight",enforce:"pre",
    resolveId(id,importer){
      if(id===entry)return entry;
      if(id.startsWith("@/"))return this.resolve(resolve(before&&importer?.startsWith(before+"/")?before:".","src",id.slice(2)),importer);
    },
    load:id=>id===entry?source:null}],
  build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  await mkdir(output,{recursive:true});
  const page=await browser.newPage(),errors=[],metrics=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text())});
  await page.addScriptTag({content:chunks.find(c=>c.isEntry).code});
  const font=await readFile("src/components/atelier/nunito-latin-wght-normal.woff2","base64");
  await page.evaluate(opts=>window.setup(opts),{font,tier,level});
  for(const room of rooms)for(const furnished of [false,true]){
    const name=room.type+(furnished?"-room":"-empty");
    const {stats,data}=await page.evaluate(opts=>window.shot(opts),{room,furnished});
    assert.deepEqual(errors,[]);
    if(before)assert.deepEqual(stats[0],stats[1],name+" geometry and draw budget");
    await writeFile(output+"/"+name+".webp",Buffer.from(data,"base64"));
    metrics.push({name,before:before?stats[0]:undefined,after:stats.at(-1)});
    console.log(name,stats);
  }
  await writeFile(output+"/studio.json",JSON.stringify(metrics,null,2));
}finally{await browser.close()}
