// Orthographic comparison of the same Idle samples measured by g20-cast.mjs.
// Bundle only the studio in memory. All HTTP requests stay inside Playwright.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { build } from "vite";
import { chromium } from "playwright";

const output = process.argv[2] ?? "test-results/g20/lineup.webp";
const glb = await readFile("public/models/staff_character.glb");
const entry = resolve("scripts/g20-virtual-studio.mjs");
const source = `
import * as T from "three";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { ContactShadows } from "../src/tycoon/art/campusLighting.ts";

window.lineup=async()=>{
  const width=2100, height=700;
  const renderer=new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
  renderer.setSize(width,2*height,false);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.95;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const floor=new T.Mesh(new T.PlaneGeometry(80,80).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({color:0xbacacc, roughness:1}));
  floor.receiveShadow=true;
  scene.add(floor,new T.HemisphereLight(0xe4f0ff,0xffe6d1,1.14));
  const key=new T.DirectionalLight(0xffefd9,2.52);
  key.position.set(-4,8,5);
  key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:1,far:25});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.002;
  key.shadow.radius=4;
  key.shadow.intensity=.68;
  const fill=new T.DirectionalLight(0xd0e6ff,.82);
  fill.position.set(6,3,3);
  const rim=new T.DirectionalLight(0xfffffa,1.5);
  rim.position.set(1,3,-4);
  scene.add(key,fill,rim);

  const camera=new T.OrthographicCamera(-2.31,2.31,.77,-.77,.1,80);
  camera.position.set(0,1.86,10);
  camera.lookAt(0,.66,0);
  camera.updateMatrixWorld(true);
  const cast=[
    ["g20-2","qa","campus"],["g20-16","qa","campus"],
    ["g20-1","scientist","lab"],["g20-11","operator","gmp"],
    ["g20-46","commercial","campus"]
  ].map(([id,role,attire],i)=>{
    const rig=createStaffRig(role,id,attire);
    poseStaffRig(rig,"idle",0,0);
    const group=new T.Group();
    group.position.x=(i-2)*.915;
    return {id,role,group,rig,gait:1};
  });
  const stage=new T.Group();
  scene.add(stage);
  const layer=new StaffGlbLayer(stage);
  if(!await layer.load())throw Error("Staff GLB unavailable");
  const shadows=new ContactShadows(scene,{opacity:.43,falloff:1.75,color:"#263844"});
  renderer.setScissorTest(true);
  for(const row of [0,1]){
    for(const a of cast)a.group.rotation.y=row*Math.PI/2;
    layer.update(cast,0,false,1);
    stage.updateMatrixWorld(true);
    const feet=[];
    for(const inst of layer.instances.values()){
      if(inst.currentClip!=="Idle")throw Error("Expected idle pose");
      inst.marker.visible=false;
      for(const id of ["FootR","FootL"]){
        const p=inst.skeleton.getBoneByName(id).getWorldPosition(new T.Vector3());
        feet.push({x:p.x,y:.003,z:p.z,width:row?.40:.29,depth:row?.29:.4});
      }
    }
    shadows.update(feet);
    renderer.setViewport(0,(1-row)*height,width,height);
    renderer.setScissor(0,(1-row)*height,width,height);
    renderer.render(scene,camera);
  }
  if(renderer.getContext().isContextLost() || layer.stats().instances!==cast.length)
    throw Error("Incomplete lineup");
  return renderer.domElement.toDataURL("image/webp",.94);
};
`;

const { output: chunks } = await build({
  configFile: false,
  publicDir: false,
  logLevel: "error",
  resolve: { alias: { "@": resolve("src") } },
  plugins: [
    {
      name: "g20-studio",
      resolveId(id) {
        if (id === entry) return entry;
      },
      load(id) {
        if (id === entry) return source;
      },
    },
  ],
  build: { write: false, rollupOptions: { input: entry, output: { format: "iife" } } },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  const base = "http://127.0.0.1:8506";
  await page.route("**/*", (route) => {
    const { pathname, origin } = new URL(route.request().url());
    if (origin !== base) return route.abort();
    if (pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: '<script defer src="/studio.js"></script>',
      });
    if (pathname === "/studio.js")
      return route.fulfill({ contentType: "text/javascript", body: chunks.find((c) => c.isEntry).code });
    if (pathname === "/models/staff_character.glb")
      return route.fulfill({ contentType: "model/gltf-binary", body: glb });
    return route.fulfill({ status: 404 });
  });
  await page.goto(base);
  const url = await page.evaluate(() => window.lineup());
  assert.deepEqual(errors, []);
  assert.match(url, /^data:image\/webp;base64,/);
  const data = Buffer.from(url.split(",")[1], "base64");
  assert.ok(data.length < 400000 && data.length > 20000);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, data);
  console.log(output, data.length);
} finally {
  await browser.close();
}
