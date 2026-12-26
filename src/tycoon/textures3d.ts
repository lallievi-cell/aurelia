import * as THREE from "three";
import { floorMarks, type FloorFinish } from "@/tycoon/art/floorCharacter";

/**
 * Procedural, seamless canvas textures generated once at runtime and cached.
 * No image downloads, tiny VRAM footprint (256–512px), safe on mobile GPUs.
 */

type Painter = (ctx: CanvasRenderingContext2D, size: number, rand: () => number) => void;

const cache = new Map<string, THREE.CanvasTexture>();

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draws a shape at (x,y) and at its wrapped copies so the texture tiles seamlessly. */
function wrapDraw(size: number, x: number, y: number, r: number, draw: (x: number, y: number) => void) {
  for (const ox of [-size, 0, size]) {
    for (const oy of [-size, 0, size]) {
      const px = x + ox;
      const py = y + oy;
      if (px + r < 0 || py + r < 0 || px - r > size || py - r > size) continue;
      draw(px, py);
    }
  }
}

function speckle(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
  colors: string[],
  minR: number,
  maxR: number,
  alpha = 1,
) {
  ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = minR + rand() * (maxR - minR);
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)]!;
    wrapDraw(size, x, y, r, (px, py) => {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.globalAlpha = 1;
}

function make(key: string, size: number, seed: number, paint: Painter, srgb = true): THREE.CanvasTexture {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  paint(ctx, size, mulberry32(seed));
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** Returns a texture sharing the cached image but with its own repeat. */
export function withRepeat(tex: THREE.Texture, rx: number, ry: number): THREE.Texture {
  const key = `${tex.uuid}:${rx}:${ry}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const clone = tex.clone() as THREE.CanvasTexture;
  clone.repeat.set(rx, ry);
  clone.needsUpdate = true;
  cache.set(key, clone);
  return clone;
}

/** Lush lawn: layered Two Point emerald greens, sunlit patches and fine blade strokes. */
export function grassTexture(): THREE.CanvasTexture {
  return make("grass", 512, 11, (ctx, s, rand) => {
    ctx.fillStyle = "#78b469";
    ctx.fillRect(0, 0, s, s);
    // Large soft sunlit tonal mowing/clover patches
    speckle(ctx, s, rand, 68, ["#55983E", "#397029", "#64AA48", "#3E782D"], 30, 74, 0.16);
    // Mid clumps
    speckle(ctx, s, rand, 960, ["#62A946", "#326424", "#74BA54", "#4B8B36", "#2A561E"], 1.2, 3.2, 0.32);
    // Broad alternating mower passes, continuous across repeats.
    ctx.fillStyle = "rgba(255,244,170,.088)";
    for (let x=0;x<s;x+=s/2) ctx.fillRect(x,0,s/4,s);
    // Fine blades
    for (let i = 0; i < 5400; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const len = 2 + rand() * 5.2;
      const ang = -Math.PI / 2 + (rand() - 0.5) * 0.9;
      const shade = rand();
      ctx.strokeStyle = shade > 0.6 ? "#84C65E" : shade > 0.3 ? "#50923A" : "#2D5D22";
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 1;
      wrapDraw(s, x, y, len, (px, py) => {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
        ctx.stroke();
      });
    }
    ctx.globalAlpha = 1;
  });
}

/** Warm sunlit campus courtyard limestone pavers with subtle architectural accents — owned building lots. */
export function paverTexture(): THREE.CanvasTexture {
  return make("paver", 256, 23, (ctx, s, rand) => {
    ctx.fillStyle = "#ECE5D6";
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rand, 1450, ["#D8D0BC", "#F7F3EA", "#CEC5B0", "#E4DCCB"], 0.6, 1.8, 0.66);
    speckle(ctx, s, rand, 32, ["#E1D9C8", "#F5F0E5"], 12, 28, 0.28);
    // 2x2 limestone paver grid with recessed grout + crisp top-left bevel highlight
    const half = s / 2;
    ctx.fillStyle = "#B6AD9A";
    for (const p of [0, half]) {
      ctx.fillRect(p, 0, 3, s);
      ctx.fillRect(0, p, s, 3);
    }
    ctx.fillStyle = "rgba(255,255,255,0.76)";
    for (const p of [0, half]) {
      ctx.fillRect(p + 3, 0, 1.5, s);
      ctx.fillRect(0, p + 3, s, 1.5);
    }
    // Subtle center courtyard diamond inlay at slab intersection
    ctx.fillStyle = "#D4CBB6";
    ctx.beginPath();
    ctx.moveTo(half, half - 7);
    ctx.lineTo(half + 7, half);
    ctx.lineTo(half, half + 7);
    ctx.lineTo(half - 7, half);
    ctx.closePath();
    ctx.fill();
  });
}

/** Crisp slate-charcoal asphalt with fine aggregate grain. */
export function asphaltTexture(): THREE.CanvasTexture {
  return make("asphalt", 256, 37, (ctx, s, rand) => {
    ctx.fillStyle = "#424B54";
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rand, 44, ["#3A434C", "#4B555F"], 14, 34, 0.35);
    speckle(ctx, s, rand, 2600, ["#313940", "#55606A", "#68737D", "#384149"], 0.5, 1.4, 0.78);
  });
}

/** Glossy cleanroom epoxy with fine satin flake — near-white so the room theme colour tints it. */
export function epoxyTexture(): THREE.CanvasTexture {
  return make("epoxy", 256, 41, (ctx, s, rand) => {
    ctx.fillStyle = "#F6F8F9";
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rand, 32, ["#ECF0F3", "#FFFFFF"], 16, 40, 0.36);
    speckle(ctx, s, rand, 960, ["#D2DADF", "#FFFFFF", "#C6CFD6", "#E5EAEF"], 0.5, 1.4, 0.62);
  });
}

/** One repeat per pilot tile. Fine welded panels and paired alignment marks. */
export function pilotResinTexture(): THREE.CanvasTexture {
  return make("pilot-resin",256,41,(ctx,s,rand)=>{
    ctx.fillStyle="#F8FAFC";
    ctx.fillRect(0,0,s,s);
    for(const x of [0,s/2]){
      for(const y of [0,s/2]){
        ctx.fillStyle=x===y?"#EDF4F7":"#FBFBF9";
        ctx.fillRect(x,y,s/2,s/2);
        ctx.fillStyle="#C9DAD9";
        ctx.fillRect(x,y,1.7,s/2);
        ctx.fillRect(x,y,s/2,1.7);
      }
    }
    speckle(ctx,s,rand,850,["#D2DADF","#FFFFFF","#C6CFD6"],.5,1.5,.42);
    ctx.fillStyle="#94B8B8";
    for(const x of [0,s-9])for(const y of [0,s-9]){
      ctx.fillRect(x,y===0?0:s-2,9,2);
      ctx.fillRect(x===0?0:s-2,y,2,9);
    }
  });
}

/** Sanitary vinyl corridor sheet with welded seams. */
export function vinylTexture(): THREE.CanvasTexture {
  return make("vinyl", 256, 53, (ctx, s, rand) => {
    ctx.fillStyle = "#f2f5f7";
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rand, 700, ["#e2e7eb", "#fafbfc", "#d8dee3"], 0.5, 1.6, 0.6);
    ctx.fillStyle = "#cbd3d9";
    ctx.fillRect(0, 0, s, 2);
    ctx.fillRect(0, 0, 2, s);
  });
}

/** Utility-yard concrete. */
export function concreteTexture(): THREE.CanvasTexture {
  return make("concrete", 256, 67, (ctx, s, rand) => {
    ctx.fillStyle = "#c3c9ce";
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rand, 40, ["#b8bfc5", "#ccd2d6"], 14, 36, 0.35);
    speckle(ctx, s, rand, 1800, ["#a9b1b8", "#d6dbdf", "#9aa3ab"], 0.5, 1.5, 0.6);
  });
}

/** Vertical sky gradient used as scene background. */
export function skyTexture(): THREE.CanvasTexture {
  const hit = cache.get("sky");
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#75B9E8");
  g.addColorStop(0.55, "#C7E6F2");
  g.addColorStop(1, "#ECF3E4");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set("sky", tex);
  return tex;
}

/** Neutral-valued, seamless floor material. Actual hue is supplied by room art. */
export function roomFinishTexture(finish:FloorFinish):THREE.CanvasTexture{
  if(finish==="resin")return epoxyTexture();
  return make("room-finish-"+finish,256,101+["timber","industrial","terrazzo","rubber","vinyl"].indexOf(finish),(ctx,s,rand)=>{
    ctx.fillStyle="#F6F6F5";ctx.fillRect(0,0,s,s);
    for(const m of floorMarks(finish)){
      ctx.fillStyle="rgb("+m.gray+","+m.gray+","+m.gray+")";
      ctx.fillRect(m.x*s,m.y*s,m.w*s,m.h*s);
    }
    if(finish==="timber"){
      // Warm fine plank variation & wood grain streaks
      for(let row=0;row<8;row++){
        ctx.fillStyle=row%2?"rgba(195,180,160,.11)":"rgba(255,252,244,.14)";
        ctx.fillRect(0,(row/8)*s,s,s/8-1.5);
      }
      for(let i=0;i<240;i++){
        const x=rand()*s,y=rand()*s,w=16+rand()*72;
        ctx.fillStyle=i%2?"rgba(135,120,105,.12)":"rgba(255,255,255,.22)";
        const h=.6+rand()*.5;
        wrapDraw(s,x,y,w,(px,py)=>ctx.fillRect(px,py,w,h));
      }
    }else if(finish==="terrazzo"){
      speckle(ctx,s,rand,760,["#B2B8B8","#CFD4D4","#FFFFFF","#9DA5A8"],.7,2.4,.54);
      speckle(ctx,s,rand,180,["#E8E6DF","#8D989D"],1.2,3.0,.35);
    }else if(finish==="industrial"){
      speckle(ctx,s,rand,1250,["#C8C9C6","#FFFFFF","#DEDFDB"],.5,1.9,.45);
      speckle(ctx,s,rand,26,["#D8D9D5","#FBFBF9"],14,32,.25);
    }else if(finish==="vinyl"){
      speckle(ctx,s,rand,520,["#CFD6DA","#FFFFFF","#E2E7EA"],.6,1.4,.42);
    }
  });
}

/** Baked room-floor perimeter AO texture: bright center, soft darkening near all 4 walls and corners. */
export function roomPerimeterAoTexture(): THREE.CanvasTexture {
  const key = "room-perimeter-ao";
  const hit = cache.get(key);
  if (hit) return hit;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const margin = 0.18;
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    const dv = Math.min(v, 1 - v);
    const ov = dv < margin ? 1 - 0.62 * Math.pow(1 - dv / margin, 1.8) : 1;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const du = Math.min(u, 1 - u);
      const ou = du < margin ? 1 - 0.62 * Math.pow(1 - du / margin, 1.8) : 1;
      const val = Math.max(72, Math.min(255, Math.round(255 * ou * ov)));
      const i = (y * size + x) * 4;
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.channel = 0;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}
