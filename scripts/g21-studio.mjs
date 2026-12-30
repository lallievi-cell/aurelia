// Standalone 24 fps inspection of the production GLB, real portraits and gestures.
// With --film, also save each frame. Render the actors, never tween screenshots.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "vite";
import { chromium } from "playwright";

const output = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? "test-results/g21";
const film = process.argv.includes("--film");
const glb = await readFile("public/models/staff_character.glb");
const entry = resolve("scripts/g21-virtual.mjs");
const source = `
import * as T from "three";
import { StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { ContactShadows } from "../src/tycoon/art/campusLighting.ts";
import { staffPortrait } from "../src/tycoon/art/catalogPreviews.ts";

const shots = [
  [["g20-2","qa","campus"], ["g20-16","qa","campus"]],
  [["g20-1","scientist","lab"], ["g20-11","operator","gmp"]],
  [["g20-46","commercial","campus"], ["g20-16","qa","lab"]],
];
const faces = ["u17622","u13177","u11732","u13761","u10215","u47643","u7588","u79133"];
window.cards = async () => {
  const people = [...shots.flat(), ...faces.map(id => [id, "qa", "lab"])];
  const cards = [];
  const canvas=document.createElement("canvas");
  canvas.width=192; canvas.height=192;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  for(const [id,role,attire] of people){
    const src=await staffPortrait(id,role,attire);
    const img=new Image();
    img.src=src;
    await img.decode();
    ctx.drawImage(img,0,0);
    const pixels=ctx.getImageData(0,0,192,192).data;
    let top=192;
    for(let i=0;i<pixels.length;i+=4){
      if(Math.abs(pixels[i]-pixels[0])+Math.abs(pixels[i+1]-pixels[1])+Math.abs(pixels[i+2]-pixels[2])>14){
        top=Math.floor(i/768); break;
      }
    }
    if(top<5 || top>58)throw Error(id+" portrait headroom "+top);
    cards.push(src);
  }
  return cards;
};
window.setup = async () => {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(960,960,false);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.98;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const sun = new T.DirectionalLight(0xffefd9,2.52);
  sun.position.set(-4,8,5);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-1.6,right:1.6,top:1.6,bottom:-1.6,near:1,far:25});
  sun.shadow.normalBias=.002;
  sun.shadow.intensity=.66;
  const fill = new T.DirectionalLight(0xd0e6ff,.82);
  fill.position.set(6,3,3);
  const rim = new T.DirectionalLight(0xfffffa,1.55);
  rim.position.set(1,3,-4);
  const floor = new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({color:0xbacacc,roughness:1}));
  floor.receiveShadow=true;
  scene.add(sun,fill,rim,floor,new T.HemisphereLight(0xe4f0ff,0xffe6d1,1.15));
  const shadows = new ContactShadows(scene,{opacity:.43,falloff:1.75,color:"#263844"});
  const camera = new T.OrthographicCamera(-.83,.83,.83,-.83,.1,80);
  camera.position.set(0,1.92,10);
  camera.lookAt(0,.66,0);
  const layer = new StaffGlbLayer(scene);
  if(!await layer.load())throw Error("GLB failed");
  let actors;
  window.draw = (shot,frame,save) => {
    if(!frame){
      layer.update([],0,false,0);
      actors=shots[shot].map(([id,role,attire],i)=>{
        const rig=createStaffRig(role,id,attire);
        const group=new T.Group();
        group.position.x=i?.388:-.388;
        group.add(rig.root);
        return {id,role,group,rig,gait:1};
      });
    }
    const progress=.5-.5*Math.cos(Math.PI*frame/71);
    for(const [i,a] of actors.entries()){
      a.group.rotation.y=shot===0?progress*Math.PI*.51:(i? -1:1)*(.18+.28*progress);
      poseStaffRig(a.rig,"idle",frame/24,0);
      if(shot===1 && frame>5 && frame<57) a.rig.root.userData.socialGesture=i?"greet":"listen";
      if(shot===2 && frame>4 && frame<64){
        a.rig.root.userData.socialGesture=i?"listen":"speak";
        a.rig.root.userData.socialSpeech=i?0:.45+.37*Math.sin(frame*.84);
      }
    }
    layer.update(actors,frame?1/24:0,false,1);
    scene.updateMatrixWorld(true);
    const feet=[],clips=[];
    for(const inst of layer.instances.values()){
      inst.marker.visible=false;
      clips.push(inst.currentClip);
      for(const name of ["FootL","FootR"]){
        const p=inst.skeleton.getBoneByName(name).getWorldPosition(new T.Vector3());
        feet.push({x:p.x,y:.003,z:p.z,width:.31,depth:.38});
      }
    }
    if(!save)return {clips};
    shadows.update(feet);
    renderer.render(scene,camera);
    if(renderer.getContext().isContextLost())throw Error("Lost WebGL");
    return {clips, data:renderer.domElement.toDataURL("image/webp",.96).split(",")[1]};
  };
};
`;
const { output: chunks } = await build({
  configFile: false,
  publicDir: false,
  logLevel: "error",
  resolve: { alias: { "@": resolve("src") } },
  plugins: [
    {
      name: "g21-studio",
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
  await mkdir(output, { recursive: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.setDefaultTimeout(120000);
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/models/staff_character.glb")
      return route.fulfill({ contentType: "model/gltf-binary", body: glb });
    if (url.pathname === "/scene.js")
      return route.fulfill({
        contentType: "text/javascript",
        body: chunks.find((c) => c.isEntry).code,
      });
    if (url.pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: '<script defer src="/scene.js"></script>',
      });
    return route.abort();
  });
  await page.goto("http://studio.test/");
  await page.evaluate(() => window.setup());
  const cards = await page.evaluate(() => window.cards());
  assert.equal(cards.length, 14);
  for (const [i, img] of cards.entries()) {
    assert.match(img, /^data:image\/png;base64,/);
    await writeFile(output + "/card-" + i + ".png", Buffer.from(img.split(",")[1], "base64"));
  }
  for (const shot of process.argv.includes("--cards") ? [] : [0, 1, 2]) {
    const seen = new Set();
    for (let i = 0; i < 72; i++) {
      const save = film || [0, 16, 36, 71].includes(i);
      const { clips, data } = await page.evaluate((args) => window.draw(...args), [shot, i, save]);
      assert.equal(clips.length, 2);
      for (const clip of clips) seen.add(clip);
      if (save)
        await writeFile(
          output + "/" + String(shot * 72 + i).padStart(3, "0") + ".webp",
          Buffer.from(data, "base64"),
        );
    }
    for (const clip of [["Idle"], ["Wave", "Listen"], ["Talk", "Listen"]][shot])
      assert.ok(seen.has(clip), clip);
    console.log(shot, [...seen]);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
