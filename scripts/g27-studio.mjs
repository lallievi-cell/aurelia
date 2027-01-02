// Compare all three purchased room levels at a fixed footprint and angle.
// --before compares L3 against G26_ROOT. --film writes a rotating contact sheet.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";
import { load } from "./aurelia-test-loader.mjs";

const output = process.argv.slice(2).find(a => !a.startsWith("--")) ?? "test-results/g27";
const before = resolve(process.env.G26_ROOT ?? "../g26");
const compare = process.argv.includes("--before");
const film = process.argv.includes("--film");
const all = process.argv.includes("--all");
const frames = Number(process.env.FRAMES_PER_VIEW ?? 40);
assert.ok(Number.isInteger(frames) && frames >= 2);
const { ROOMS } = load("src/tycoon/model.ts");
const first = ["pilot", "qc", "hq", "warehouse", "lounge", "cafe"];
const rooms = (all ? ROOMS : first.map(type => ROOMS.find(def => def.type === type)))
  .filter(room => room.type!=="energycenter"&&room.type!=="automation"&&(!process.env.ROOM || process.env.ROOM.split(",").includes(room.type)));
assert.ok(rooms.length, "No matching rooms");
const entry = resolve("scripts/g27-studio-virtual.mjs");
const source = `
import * as T from "three";
${compare ? "import {createRoomPreviewAsset as previous} from " + JSON.stringify(before + "/src/tycoon/art/roomPreviewAsset.ts") + ";" : ""}
import {createRoomPreviewAsset as current} from "../src/tycoon/art/roomPreviewAsset.ts";
import {createCampusLighting} from "../src/tycoon/art/campusLighting.ts";
import {ART_SCALE} from "../src/tycoon/art/direction.ts";
window.setup = () => (${studio.toString()})(T,${compare?"[[previous,3],[current,3]]":"[[current,1],[current,2],[current,3]]"},createCampusLighting,ART_SCALE.tileReference);
`;

async function studio(T, create, lighting, tile) {
  document.fonts.add(await new FontFace("Nunito", "url(/font.woff2)", {weight:"200 1000"}).load());
  const board = document.createElement("canvas");
  board.width = 720;
  board.height = 1280;
  const ctx = board.getContext("2d");
  const width = 720, height = create.length===2?576:382;
  const renderer = new T.WebGLRenderer({antialias:true});
  renderer.setSize(width, height, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  const versions = create.map(([make,level]) => {
    const scene = new T.Scene(), light = lighting(scene);
    light.configure(renderer, "balanced");
    const floor = new T.Mesh(new T.PlaneGeometry(90, 90).rotateX(-Math.PI/2),
      new T.MeshStandardMaterial({color:0xc2dcdf}));
    floor.position.y = -.01;
    floor.receiveShadow = true;
    scene.add(floor);
    return {scene, light, make,level};
  });
  const navy = "#10354d";
  function label(text, x, y, size, color, align = "left", max = width) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = "900 " + size + "px Nunito";
    ctx.fillText(text, x, y, max);
  }

  window.shot = (room, furnished) => {
    const {w,h,name} = room;
    const reach = Math.hypot(w,h) * tile / 2;
    for (const v of versions) {
      v.asset?.root.removeFromParent();
      v.asset?.dispose();
      v.asset = v.make(room, furnished,{level:v.level});
      v.scene.add(v.asset.root);
      v.asset.pose("idle", 0);
      v.light.setRegion({minX:-reach, maxX:reach, minZ:-reach, maxZ:reach});
      v.light.invalidate();
    }
    ctx.fillStyle = navy;
    ctx.fillRect(0,0,board.width,board.height);
    label("AURELIA   /   LIVELLI STANZA", 27, 38, 22, "#77ded1");
    label(name, 26, 94, 44, "white", "left", 460);
    label(w + " × " + h, 690, 38, 23, "#b8d2df", "right");
    label(furnished ? "Allestimento" : "Struttura", 690, 91, 31, "#ffdc80", "right", 186);
    window.draw = t => {
      const yaw = .55 + .35 * t * t * (3 - 2*t);
      const pitch = .615, look = .91;
      const span = Math.max((2*reach+.5) * height/width,
        (2*reach+.3) * Math.sin(pitch) + 2.3 * Math.cos(pitch)) * 1.025;
      const dx = span * width / height / 2;
      Object.assign(camera,{left:-dx,right:dx,bottom:-span/2,top:span/2});
      camera.position.set(12*Math.sin(yaw),look+12*Math.tan(pitch),12*Math.cos(yaw));
      camera.lookAt(0,look,0);
      camera.updateProjectionMatrix();
      const stats = [];
      for (const [i,v] of versions.entries()) {
        v.asset.setViewAngle?.(yaw);
        v.light.beforeRender(renderer, performance.now(), false);
        renderer.render(v.scene,camera);
        if (renderer.getContext().isContextLost()) throw Error("Lost WebGL context");
        const {calls,triangles} = renderer.info.render;
        if (calls < 2 || triangles < 100) throw Error("Missing geometry " + name);
        stats.push({level:v.level,calls,triangles});
        const y = 122 + (height+6)*i;
        ctx.drawImage(renderer.domElement,0,y);
        ctx.fillStyle = i===2?"#98550f":i ? "#00776e" : navy;
        ctx.beginPath();
        ctx.roundRect(16,y+16,110,47,24);
        ctx.fill();
        label(versions.length===2?(i?"G2.7":"G2.6"):"Liv. "+v.level,71,y+49,28,"white","center");
      }
      return {stats, data:board.toDataURL("image/webp",.94).split(",")[1]};
    };
  };
}

const {output:chunks} = await build({
  configFile:false, publicDir:false, logLevel:"error", resolve:{dedupe:["three"]},
  plugins:[{
    name:"g27-studio", enforce:"pre",
    resolveId(id, importer) {
      if (id === entry) return entry;
      // Preserve each revision's textures and other path-aliased imports.
      if (id.startsWith("@/")) return this.resolve(resolve(importer?.startsWith(before+"/") ? before : ".", "src", id.slice(2)), importer);
    },
    load:id => id === entry ? source : null,
  }],
  build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}},
});
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try {
  await mkdir(output,{recursive:true});
  const page = await browser.newPage(), errors = [];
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
  for (const room of rooms) {
    for (const furnished of process.argv.includes("--furnished")?[true]:process.argv.includes("--empty")?[false]:[false,true]) {
      await page.evaluate(v => window.shot(...v), [room,furnished]);
      const name = room.type + (furnished ? "-room" : "-empty");
      const count = film ? frames : 1;
      for (let i=0; i<count; i++) {
        const t = count === 1 ? .5 : i/(count-1);
        const {stats,data} = await page.evaluate(x => window.draw(x),t);
        const image = Buffer.from(data,"base64");
        assert.deepEqual(errors,[]);
        if (i === Math.floor(count/2)) {
          await writeFile(output+"/"+name+".webp",image);
          metrics.push({name,stats});
        }
        if (count > 1) await writeFile(output+"/"+String(frame++).padStart(3,"0")+".webp",image);
      }
      console.log(name, frame, metrics.at(-1));
    }
  }
  assert.deepEqual(errors,[]);
  await writeFile(output+"/studio.json",JSON.stringify(metrics,null,2));
} finally {
  await browser.close();
}
