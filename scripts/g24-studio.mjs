// G23_ROOT points at the previous checkout. --all adds the other five stills.
// --film writes 4 × 2 s at 12 fps. MODEL=reattore isolates one model for QA.
// --states adds four G2.4 stills in one comparison board per instrument.
// --resume skips existing film frames except the still used for metrics.
// --sample produces three keyframes per selected model instead of the full film.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

const output = process.argv.slice(2).find(a => !a.startsWith("--")) ?? "test-results/g24";
const before = resolve(process.env.G23_ROOT ?? "../g23");
const film = process.argv.includes("--film");
const resume = film && process.argv.includes("--resume");
const sample = process.argv.includes("--sample");
const featured = ["reattore", "bilancia", "hplc", "console-rete"];
const extras = ["filtro-pilota", "cappa", "portacampioni", "ripartitore", "terminale-manutenzioni"];
const models = process.env.MODEL ? [process.env.MODEL]
  : process.argv.includes("--all") ? [...featured, ...extras] : featured;
const fps = 12;
const entry = resolve("scripts/g24-studio-virtual.mjs");
function imports(root, key) {
  const path = file => JSON.stringify(root + "/src/tycoon/art/" + file + ".ts");
  return `
    import * as starter${key} from ${path("starterAssets")};
    import * as production${key} from ${path("productionAssets")};
    import {batchEquipment as batch${key}} from ${path("equipmentBatch")};
    const ${key} = id => batch${key}(starter${key}.hasStarterAsset(id)
      ? starter${key}.createStarterAsset(id) : production${key}.createProductionAsset(id));
  `;
}
const source = `
import * as T from "three";
import {createCampusLighting, ContactShadows} from "../src/tycoon/art/campusLighting.ts";
${imports(before,"Old")}
${imports("..","New")}
window.setup = () => (${studio.toString()})(T,[Old,New],
  {...starterNew.STARTER_ASSETS,...productionNew.PRODUCTION_ASSETS},createCampusLighting,ContactShadows);
`;

async function studio(T, create, catalog, lighting, Shadows) {
  document.fonts.add(await new FontFace("Nunito","url(/font.woff2)",{weight:"200 1000"}).load());
  const width = 720, height = 576;
  const board = document.createElement("canvas");
  board.width = width;
  board.height = 1280;
  const ctx = board.getContext("2d");
  const renderer = new T.WebGLRenderer({antialias:true, alpha:true});
  renderer.setSize(width,height,false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,100);
  const scene = new T.Scene();
  const light = lighting(scene);
  light.configure(renderer,"low");
  const contact = new Shadows(scene,{base:true,color:"#28445a",opacity:.54});
  const navy = "#10354d";
  function label(text,x,y,size,color,align="left",max=width) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = "900 " + size + "px Nunito";
    ctx.fillText(text,x,y,max);
  }
  let pair = [];
  window.shot = id => {
    for (const {asset} of pair) asset.dispose();
    pair = create.map(make => make(id));
    ctx.fillStyle = navy;
    ctx.fillRect(0,0,width,board.height);
    label("AURELIA   /   STRUMENTI",27,39,22,"#77ded1");
    label("In funzione",692,39,24,"#ffdc80","right");
    label(catalog[id].name,25,95,46,"white","left",668);

    // Share a single scale across revisions and through the entire motion.
    const yaw = .37, pitch = id === "bilancia" ? .51 : .39;
    camera.position.set(10*Math.sin(yaw),10*Math.tan(pitch),10*Math.cos(yaw));
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    const bounds = new T.Box3();
    const footprints = pair.map(({asset}) => {
      const root = asset.root;
      asset.pose("working",1);
      const size = new T.Box3().setFromObject(root,true).getSize(new T.Vector3());
      // Measure the on-screen profile instead of including the empty corners of a box.
      const pivot = new T.Group();
      pivot.quaternion.copy(camera.quaternion).invert();
      pivot.add(root);
      bounds.expandByObject(pivot,true);
      pivot.remove(root);
      return {x:0,z:0,y:-.002,width:1.8*size.x,depth:1.88*size.z};
    });
    const center = bounds.getCenter(new T.Vector3()).applyQuaternion(camera.quaternion);
    const size = bounds.getSize(new T.Vector3());
    const half = .575*Math.max(size.y,size.x*height/width);
    camera.position.add(center);
    Object.assign(camera,{top:half,bottom:-half,left:-half*width/height,right:half*width/height});
    camera.updateProjectionMatrix();

    function render(index,seconds) {
      const {asset,stats} = pair[index];
      contact.update([footprints[index]]);
      if (typeof seconds==="number") asset.pose("working",seconds);
      else asset.pose(...seconds);
      scene.add(asset.root);
      renderer.render(scene,camera);
      asset.root.removeFromParent();
      if (renderer.getContext().isContextLost()) throw Error("Lost WebGL context");
      const {calls,triangles} = renderer.info.render;
      if (calls < 2 || triangles < 100) throw Error("Missing geometry " + id);

      const y = 122 + (height+6)*index;
      const bg = ctx.createLinearGradient(0,y,0,y+height);
      bg.addColorStop(0,"#ecf8fa");
      bg.addColorStop(1,"#b5d3d9");
      ctx.fillStyle = bg;
      ctx.fillRect(0,y,width,height);
      ctx.drawImage(renderer.domElement,0,y);
      ctx.fillStyle = index ? "#00776e" : navy;
      ctx.beginPath();
      ctx.roundRect(16,y+16,110,47,24);
      ctx.fill();
      label(index ? "G2.4" : "G2.3",71,y+49,28,"white","center");
      // Exclude the contact decal (one quad) from model costs.
      return {...stats,calls:calls-1,triangles:triangles-2};
    }
    window.states = () => {
      const current = pair[1].asset;
      const panel = document.createElement("canvas");
      panel.width=width*2;
      panel.height=board.height;
      const view=panel.getContext("2d");
      view.fillStyle=navy;
      view.fillRect(0,0,panel.width,panel.height);
      view.fillStyle="#77ded1";
      view.font="900 24px Nunito";
      view.fillText("AURELIA     /     G2.4     •     STATI DELLO STRUMENTO",30,39);
      view.fillStyle="white";
      view.font="900 46px Nunito";
      view.fillText(catalog[id].name,28,95,panel.width-60);
      const phases=[
        ["Spento","offline",0,"unpowered","#374b59"],
        ["Pronto","idle",0,undefined,"#245d90"],
        ["Attivo","working",1,undefined,"#00776e"],
        ["Bloccato","offline",1,"blocked","#a54424"],
      ];
      for (const [i,[name,activity,seconds,reason,tint]] of phases.entries()){
        render(1,[activity,seconds,reason]);
        if (reason && current.root.userData.equipmentState!==reason) throw Error(id+" "+name);
        const x=i%2*width, y=122+Math.floor(i/2)*(height+6);
        const bg=view.createLinearGradient(0,y,0,y+height);
        bg.addColorStop(0,"#ecf8fa");
        bg.addColorStop(1,"#b5d3d9");
        view.fillStyle=bg;
        view.fillRect(x,y,width,height);
        view.drawImage(renderer.domElement,x,y);
        view.font="900 28px Nunito";
        view.fillStyle=tint;
        view.beginPath();
        view.roundRect(x+16,y+16,view.measureText(name).width+44,49,24);
        view.fill();
        view.fillStyle="white";
        view.fillText(name,x+38,y+50);
      }
      view.fillStyle=navy;
      view.fillRect(width-3,122,6,panel.height-122);
      return panel.toDataURL("image/webp",.92).split(",")[1];
    };
    window.draw = seconds => {
      const before = render(0,seconds);
      const after = render(1,seconds);
      return {before,after,data:board.toDataURL("image/webp",.93).split(",")[1]};
    };
  };
}

const {output:chunks} = await build({
  configFile:false, publicDir:false, logLevel:"error", resolve:{dedupe:["three"]},
  plugins:[{
    name:"g24-studio", enforce:"pre",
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
    "/font.woff2":["font/woff2", await readFile("src/components/atelier/nunito-latin-wght-normal.woff2")],
  };
  await page.route("**/*",route => {
    const file = files[new URL(route.request().url()).pathname];
    return file ? route.fulfill({contentType:file[0],body:file[1]}) : route.abort();
  });
  await page.goto("http://studio.test/");
  await page.evaluate(() => window.setup());
  const metrics = [];
  let frame = 0;
  for (const id of models) {
    await page.evaluate(id => window.shot(id),id);
    const timeline = sample ? [0,fps,2*fps-1] : film && featured.includes(id)
      ? Array.from({length:fps*2},(_,i) => i) : [fps];
    const start = Date.now();
    for (const i of timeline) {
      const seconds = i/fps;
      const file=output+"/"+String(frame).padStart(3,"0")+".webp";
      if(resume && timeline.length>1 && seconds!==1 && existsSync(file)){
        frame++;
        continue;
      }
      const {before,after,data} = await page.evaluate(t => window.draw(t),seconds);
      const image = Buffer.from(data,"base64");
      assert.deepEqual(errors,[]);
      if (seconds === 1) {
        await writeFile(output+"/"+id+".webp",image);
        metrics.push({id,before,after});
      }
      if (timeline.length > 1) { await writeFile(file,image); frame++; }
    }
    if(process.argv.includes("--states")){
      const states=await page.evaluate(()=>window.states());
      assert.deepEqual(errors,[]);
      await writeFile(output+"/"+id+"-states.webp",Buffer.from(states,"base64"));
    }
    console.log(id,frame,(Date.now()-start)/1000 + " s",metrics.at(-1));
  }
  assert.deepEqual(errors,[]);
  await writeFile(output+"/studio.json",JSON.stringify(metrics,null,2));
} finally {
  await browser.close();
}
