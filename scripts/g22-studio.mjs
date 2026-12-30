// Same GLB, two revisions of the game renderer. G21_ROOT points to a checkout of 731128c.
// With --film, encode the resulting %03d.webp sequence at 30 fps (300 frames).
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "vite";
import { chromium } from "playwright";

const output = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? "test-results/g22";
const film = process.argv.includes("--film");
const before = resolve(process.env.G21_ROOT ?? "../g21");
const glb = await readFile("public/models/staff_character.glb");
assert.ok(glb.equals(await readFile(resolve(before, "public/models/staff_character.glb"))));
const font = await readFile("src/components/atelier/nunito-latin-wght-normal.woff2");

// Vite bundles both staff layers in memory. All drawing happens in Chromium.
const entry = resolve("scripts/g22-virtual.mjs");
const source = `
import * as T from "three";
import { StaffGlbLayer as Previous } from "@before/staffGlb.ts";
import { StaffGlbLayer as Current } from "../src/tycoon/art/staffGlb.ts";
import { createStaffRig, poseStaffRig } from "../src/tycoon/art/staffRig.ts";
import { turnStaff, gaitEnvelope, staffWalkPhase } from "../src/tycoon/art/staffLocomotion.ts";
import { ContactShadows } from "../src/tycoon/art/campusLighting.ts";
window.setup = () => (${studio.toString()})(T,Previous,Current,createStaffRig,poseStaffRig,ContactShadows,turnStaff,gaitEnvelope,staffWalkPhase);
`;
async function studio(T, Previous, Current, createStaffRig, poseStaffRig, ContactShadows, turnStaff, gaitEnvelope, staffWalkPhase) {
  document.fonts.add(await new FontFace("Nunito", "url(/font.woff2)", { weight: "200 1000" }).load());
  const board = document.createElement("canvas");
  board.width = board.height = 960;
  const ctx = board.getContext("2d");
  const scene = new T.Scene();
  scene.fog = new T.Fog(0xd7e9ed, 11, 14);
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setSize(960, 840, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const key = new T.DirectionalLight(0xffefd9, 2.5);
  key.position.set(-5, 8, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 25 });
  key.shadow.normalBias = 0.002;
  key.shadow.intensity = 0.64;
  const fill = new T.DirectionalLight(0xd0e6ff, 0.85);
  fill.position.set(-3, 3, -6);
  const rim = new T.DirectionalLight(0xfffffa, 1.54);
  rim.position.set(4, 3, 1);
  scene.add(key, fill, rim, new T.HemisphereLight(0xe4f0ff, 0xffe6d1, 1.13));
  const shadows = new ContactShadows(scene, { opacity: 0.44, falloff: 1.75, color: "#263844" });

  // Fixed grout lines let the viewer track the shoe relative to the floor.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 256;
  const brush = tile.getContext("2d");
  brush.fillStyle = "#90a8aa";
  brush.fillRect(0, 0, 256, 256);
  brush.fillStyle = "#c9dada";
  brush.fillRect(2, 2, 252, 252);
  brush.fillStyle = "#b8caca";
  brush.fillRect(4, 4, 250, 250);
  const map = new T.CanvasTexture(tile);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(100, 100);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, roughness: 1 }));
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new T.OrthographicCamera(-0.96, 0.96, 0.84, -0.84, 0.1, 80);
  const direction = new T.Vector3(-10, 0, 3.8).normalize();
  const right = new T.Vector3(direction.z, 0, -direction.x);
  const actors = [];
  for (const Layer of [Previous, Current]) {
    const layer = new Layer(scene);
    if (!await layer.load()) throw Error("Missing GLB");
    actors.push({ layer });
  }
  function lettering(text, x, y, size, color, align = "left") {
    ctx.fillStyle = color;
    ctx.font = "900 " + size + "px Nunito";
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  }
  // 60 Hz simulation. The second shot replays the first with the very same ticks.
  window.draw = (shot, frame, save) => {
    const turn = shot === 2;
    if (frame === 0) {
      const [id, role, attire] = turn ? ["g20-16", "qa", "lab"] : ["g20-2", "qa", "campus"];
      for (const actor of actors) {
        actor.layer.update([], 0, false, 0);
        actor.agent = { id, role, group: new T.Group(), rig: createStaffRig(role, id, attire), gait: 0, cycle: 0 };
      }
    }
    const tick = shot === 1 ? 20 + frame : frame * 2;
    for (let n = !frame ? 0 : tick - (shot === 1 ? 0 : 1); n <= tick; n++) {
      const walk = turn ? n < 101 || n >= 203 : n >= 16 && n < 116;
      const inspect = turn && n >= 121 && n < 190;
      const yaw = turn && n >= 58 ? -Math.PI / 2 : 0;
      const dt = n ? 1 / 60 : 0, distance = walk ? dt * (turn ? 0.8 : 5.76) : 0;
      for (const [i, { agent: a, layer }] of actors.entries()) {
        if (!n) a.group.position.copy(right).multiplyScalar(i ? 0.48 : -0.48);
        // As in the campus, movement follows the path even while the body turns.
        a.group.rotation.y = turnStaff(a.group.rotation.y, yaw, dt);
        a.group.position.x += Math.sin(yaw) * distance;
        a.group.position.z += Math.cos(yaw) * distance;
        a.gait = gaitEnvelope(a.gait, distance, dt);
        a.cycle += staffWalkPhase(distance, a.rig.motionStyle, a.gait);
        poseStaffRig(a.rig, walk ? "walking" : inspect ? "working" : "idle", n / 60, a.cycle,
          { gesture: walk ? "walk" : "rest", strength: 0, gait: a.gait });
        layer.update([a], dt, false, 1);
      }
    }
    if (!save) return;
    const center = actors[0].agent.group.position.clone().lerp(actors[1].agent.group.position, 0.5);
    camera.position.copy(center).addScaledVector(direction, 10).y = 2.65;
    camera.lookAt(center.x, 0.717, center.z);
    key.position.copy(center).add(new T.Vector3(-5, 8, 4));
    key.target.position.copy(center);
    key.target.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    const feet = [], clips = [];
    for (const { agent, layer } of actors) {
      const inst = layer.instances.get(agent.id);
      inst.marker.visible = false;
      clips.push(inst.currentClip);
      for (const name of ["FootL", "FootR"]) {
        const p = inst.skeleton.getBoneByName(name).getWorldPosition(new T.Vector3());
        feet.push({ x: p.x, y: 0.003, z: p.z, width: 0.33, depth: 0.36 });
      }
    }
    shadows.update(feet);
    renderer.render(scene, camera);
    if (renderer.getContext().isContextLost() || clips[0] !== clips[1]) throw Error("Inconsistent scene");
    ctx.drawImage(renderer.domElement, 0, 0);
    const navy = "#10354d";
    for (const i of [0, 1]) {
      const x = 240 + 480 * i;
      ctx.fillStyle = i ? "#00776e" : navy;
      ctx.beginPath();
      ctx.roundRect(x - 73, 24, 146, 52, 26);
      ctx.fill();
      lettering(i ? "G2.2" : "G2.1", x, 61, 31, "white", "center");
    }
    ctx.fillStyle = navy;
    ctx.fillRect(0, 840, 960, 120);
    const title = ["Partenza e arresto", "Appoggio del piede", "Curva, controllo e ripartenza"][shot];
    lettering("AURELIA   /   MOVIMENTO", 36, 883, 23, "#77ded1");
    lettering(title, 35, 930, 38, "white");
    lettering(turn ? "0,80 unità/s" : "5,76 unità/s", 924, 883, 23, "#b8d2df", "right");
    lettering(shot === 1 ? "Rallentato al 50%" : "Tempo reale", 924, 927, 29, "#ffdc80", "right");
    return { clip: clips[0], image: board.toDataURL("image/webp", 0.96).split(",")[1] };
  };
}
const { output: chunks } = await build({
  configFile: false, publicDir: false, logLevel: "error",
  resolve: { alias: { "@before": resolve(before, "src/tycoon/art") }, dedupe: ["three"] },
  plugins: [{
    name: "g22-studio",
    resolveId: (id) => id === entry ? entry : null,
    load: (id) => id === entry ? source : null,
  }],
  build: { write: false, rollupOptions: { input: entry, output: { format: "iife" } } },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  await mkdir(output, { recursive: true });
  const errors = [];
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const files = {
    "/": ["text/html", '<meta charset="utf-8"><script defer src="/scene.js"></script>'],
    "/models/staff_character.glb": ["model/gltf-binary", glb],
    "/font.woff2": ["font/woff2", font],
    "/scene.js": ["text/javascript", chunks.find((c) => c.isEntry).code],
  };
  await page.route("**/*", (route) => {
    const file = files[new URL(route.request().url()).pathname];
    return file ? route.fulfill({ contentType: file[0], body: file[1] }) : route.abort();
  });
  await page.goto("http://studio.test/");
  await page.evaluate(() => window.setup());
  const seen = new Set();
  let index = 0;
  for (const [shot, count] of [72, 96, 132].entries()) {
    for (let i = 0; i < count; i++, index++) {
      const save = film || i % 16 === 0;
      const result = await page.evaluate((args) => window.draw(...args), [shot, i, save]);
      if (!save) continue;
      seen.add(result.clip);
      await writeFile(output + "/" + String(index).padStart(3, "0") + ".webp", Buffer.from(result.image, "base64"));
    }
    console.log("Shot", shot + 1, "through frame", index - 1);
  }
  for (const clip of ["Idle", "Walk", "Work_Inspect"]) assert.ok(seen.has(clip));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
