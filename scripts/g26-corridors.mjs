// Optional, offline visual QA. G25_ROOT is an unmodified G2.5 checkout.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

const output = process.argv[2] ?? "test-results/g26";
const before = resolve(process.env.G25_ROOT ?? "../g25","src/tycoon/art/corridorArchitecture.ts");
const entry = resolve("scripts/g26-corridors-virtual.mjs");
async function draw(T,versions) {
  const font=await new FontFace("Nunito","url(/font.woff2)",{weight:"200 1000"}).load();
  document.fonts.add(font);
  const W=1000,H=775,header=134;
  const board=document.createElement("canvas");
  board.width=W; board.height=2*H+header;
  const ctx=board.getContext("2d");
  ctx.fillStyle="#0d3647";ctx.fillRect(0,0,W,board.height);
  ctx.fillStyle="#88e8db";ctx.font="900 22px Nunito";ctx.fillText("AURELIA     /     CAMPUS",35,44);
  ctx.fillStyle="#fff9ee";ctx.font="900 54px Nunito";ctx.fillText("Incroci e ingressi",33,103);

  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setSize(W*1.5,H*1.5);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const corridors=new Set(["0,0","1,0","0,1","1,1","2,1","1,2","2,2"]);
  const doors=new Map(),tints=new Map();
  for(const [c,r,x,z,color] of [[1,0,0,-1,"#e97245"],[0,1,-1,0,"#168aa9"],[2,1,1,0,"#9374cc"],[1,2,0,1,"#089072"]]){
    doors.set(color,{outside:{c,r},inside:{c:c+x,r:r+z}});tints.set(color,color);
  }
  const metrics=[];
  for(const [i,V] of versions.entries()){
    const root=V.createCorridorArchitecture(V.corridorModules({corridors,reachable:corridors,doors},tints),3,3);
    const y=header+i*H;
    const scene=new T.Scene(), size=5.52;
    const camera=new T.OrthographicCamera(-size,size,size*H/W,-size*H/W,.1,80);
    camera.position.set(6,14,10);camera.lookAt(0,.15,0);
    const sun=new T.DirectionalLight(0xffefd7,1.66);
    sun.position.set(-4,8,-2.5);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.1,far:22});
    sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0002;sun.shadow.normalBias=.012;
    sun.shadow.radius=3;
    const ground=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.2}));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.06;ground.receiveShadow=true;
    root.getObjectByName("corridor-foundation").castShadow=true;
    scene.add(sun,new T.HemisphereLight(0xe5faff,0xffddb4,1.88),ground,root);
    renderer.render(scene,camera);
    metrics.push({triangles:renderer.info.render.triangles-2,calls:renderer.info.render.calls-1,batches:root.children.length});
    const gradient=ctx.createLinearGradient(0,y,W,y+H);
    gradient.addColorStop(0,"#eff8ee");gradient.addColorStop(1,"#b6d5dc");
    ctx.fillStyle=gradient;ctx.fillRect(0,y,W,H);ctx.drawImage(renderer.domElement,0,y,W,H);
    ctx.beginPath();ctx.roundRect(32,y+30,135,58,29);
    ctx.fillStyle=i?"#00746b":"#285568";ctx.fill();
    ctx.fillStyle="white";ctx.font="900 32px Nunito";ctx.fillText(i?"G2.6":"G2.5",62,y+70);
    ctx.fillStyle="#0d3647";ctx.fillRect(0,y,W,3);
    root.children.forEach(m=>{m.geometry.dispose();m.material.dispose();m.dispose();});
    ground.geometry.dispose();ground.material.dispose();sun.dispose();
  }
  renderer.dispose();
  return {metrics,data:board.toDataURL("image/webp",.96).split(",")[1]};
}
const source=`
  import * as T from "three";
  import * as Old from ${JSON.stringify(before)};
  import * as Next from "../src/tycoon/art/corridorArchitecture.ts";
  window.draw=()=>(${draw.toString()})(T,[Old,Next]);`;
const {output:chunks}=await build({
  configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"]},
  plugins:[{name:"g26-corridors",enforce:"pre",resolveId:id=>id===entry?entry:null,load:id=>id===entry?source:null}],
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
  const {metrics,data}=await page.evaluate(()=>window.draw());
  assert.deepEqual(errors,[]);
  console.log(metrics);
  assert.ok(metrics[1].batches<=7&&metrics[1].calls<=metrics[0].calls&&metrics[1].triangles<=metrics[0].triangles);
  await mkdir(output,{recursive:true});
  await writeFile(resolve(output,"corridoi.webp"),Buffer.from(data,"base64"));
} finally { await browser.close(); }
