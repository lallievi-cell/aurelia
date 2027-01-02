import { scenarioArchive } from "./marketProjector.generated.ts";
import { documentTray } from "./verification.generated.ts";
import { orderBoard, signalMap } from "./automation.generated.ts";
import { networkMap, serviceKeys } from "./campusNetwork.generated.ts";
import { cards, windows } from "./depot.generated.ts";
import { floorInlays } from "./floorInlays.generated.ts";
import { hospitalityInlays } from "./hospitalityInlays.generated.ts";
import { operationsInlays } from "./operationsInlays.generated.ts";
import { wallInlays } from "./wallInlays.generated.ts";
import { atelierGeometry, type PaintedMesh } from "./atelierGeometry.ts";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batchStaticTree } from "./staticBatch.ts";
import { finishDecor, moulding } from "./decorFinish.ts";
import { wallBuilder, wallFinish } from "./wallBatch.ts";
import { WALL_THICKNESS, type RoomSide } from "../engine/wallPlan.ts";
import { planRoomDecor, planWallDecor, wallDecorDim, type RoomDecorOptions, type WallDecorKind, type WallDecorPlacement } from "../engine/decorPlan.ts";
import type { RoomDecorId } from "../engine/roomComfort.ts";
export * from "../engine/decorPlan.ts";

const FLOOR = 0.16;

// Woven fabric rugs strictly in office/hospitality; cleanroom/lab zones get
// authentic blue/teal adhesive tacky-mats at thresholds (no shedding fibers!).
const ROOM_MAT_COLOR: Partial<Record<string, { base: string; stripe: string; tacky?: true }>> = {
  hq: { base: "#5f7d6e", stripe: "#c8a363" },
  lounge: { base: "#165C68", stripe: "#FFDA77" },
  cafe: { base: "#9E2527", stripe: "#FFDD8C" },
  wellness: { base: "#126557", stripe: "#D6F4AF" },
  arcade: { base: "#372260", stripe: "#45F4F6" },
  meeting: { base: "#602547", stripe: "#F5C77C" },
  classroom: { base: "#204B73", stripe: "#FFBD4F" },
  canteen: { base: "#A43B2A", stripe: "#FFF1C9" },
  regulatory: { base: "#173D5D", stripe: "#FBC156" },
  hr: { base: "#14525A", stripe: "#FF967A" },
  pilot: { base: "#6fa6ba", stripe: "#dceef4", tacky: true },
  plant: { base: "#629bb0", stripe: "#d7ebf2", tacky: true },
  sterile: { base: "#254975", stripe: "#88e7f2", tacky: true },
  verification: { base: "#11485C", stripe: "#FFB63D", tacky: true },
  qc: { base: "#7098ad", stripe: "#e1edf2", tacky: true },
  discovery: { base: "#6f9f9c", stripe: "#e2f0ef", tacky: true },
  gown: { base: "#146863", stripe: "#ffce62", tacky: true },
  proto: { base: "#164A55", stripe: "#FFCA55", tacky: true },
  devstudio: { base: "#213B64", stripe: "#FFD4A0", tacky: true },
  automation: { base: "#402D67", stripe: "#8DF4D4", tacky: true },
  energycenter: { base: "#164461", stripe: "#73F0D8", tacky: true },
  power: { base: "#20314E", stripe: "#FFBD3C", tacky: true },
  water: { base: "#155768", stripe: "#76F3DB", tacky: true },
  workshop: { base: "#163D42", stripe: "#FF8634", tacky: true },
  phase1: { base: "#10586B", stripe: "#FFCE69", tacky: true },
  phase23: { base: "#413982", stripe: "#74F6D4", tacky: true },
  preclinical: { base: "#164C49", stripe: "#C9EA73", tacky: true },
  pack: { base: "#253e53", stripe: "#ff923f", tacky: true },
  stability: { base: "#59428a", stripe: "#e7d8ff", tacky: true },
};

const CLEANROOM_TYPES = new Set([
  "pilot", "plant", "sterile", "qc", "verification", "discovery", "stability", "preclinical", "gown",
]);

const wallParts={...wallInlays,...hospitalityInlays,...operationsInlays,scenarioArchive,documentTray,orderBoard,signalMap,networkMap,serviceKeys,cards,windows};

// Keep the inlay in its local group for selection, wall cutaway and move ghosts.
function addInlay(group: THREE.Group, kind: string, bank: Record<string, PaintedMesh>) {
  const part = bank[kind];
  if (!part) return;
  const mesh = new THREE.Mesh(atelierGeometry(part), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.62,
  }));
  mesh.name = "atelier-" + kind;
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}

function makeCache() {
  const geos = new Map<string, THREE.BufferGeometry>();
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  return {
    rbox(w: number, h: number, d: number, bevel = 0.02): THREE.BufferGeometry {
      const r = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
      const k = `rb:${w}:${h}:${d}:${r}`;
      let g = geos.get(k);
      if (!g) {
        g = new RoundedBoxGeometry(w, h, d, 1, r);
        geos.set(k, g);
      }
      return g;
    },
    cyl(rt: number, rb: number, h: number, seg = 12): THREE.BufferGeometry {
      const k = `cy:${rt}:${rb}:${h}:${seg}`;
      let g = geos.get(k);
      if (!g) {
        g = new THREE.CylinderGeometry(rt, rb, h, seg);
        geos.set(k, g);
      }
      return g;
    },
    // Lathed handles, feet and rims preserve a continuous silhouette on turns.
    turned(name: string, profile: [number, number][]): THREE.BufferGeometry {
      let g = geos.get(name);
      if (!g) {
        g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16);
        geos.set(name, g);
      }
      return g;
    },
    cone(r: number, h: number, seg = 12): THREE.BufferGeometry {
      const k = `cn:${r}:${h}:${seg}`;
      let g = geos.get(k);
      if (!g) {
        g = new THREE.ConeGeometry(r, h, seg);
        geos.set(k, g);
      }
      return g;
    },
    sphere(r: number, wSeg = 14, hSeg = 10): THREE.BufferGeometry {
      const k = `sp:${r}:${wSeg}:${hSeg}`;
      let g = geos.get(k);
      if (!g) {
        g = new THREE.SphereGeometry(r, wSeg, hSeg);
        geos.set(k, g);
      }
      return g;
    },
    torus(r: number, tube: number, rSeg = 8, tSeg = 20): THREE.BufferGeometry {
      const k = `tr:${r}:${tube}:${rSeg}:${tSeg}`;
      let g = geos.get(k);
      if (!g) {
        g = new THREE.TorusGeometry(r, tube, rSeg, tSeg);
        geos.set(k, g);
      }
      return g;
    },
    mat(color: string, roughness = 0.8, metalness = 0, opacity = 1): THREE.MeshStandardMaterial {
      const k = `${color}:${roughness}:${metalness}:${opacity}`;
      let m = mats.get(k);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          transparent: opacity < 1,
          opacity,
        });
        mats.set(k, m);
      }
      return m;
    },
    emissive(color: string, emissive: string, intensity = 0.55, roughness = 0.35, metalness = 0.05): THREE.MeshStandardMaterial {
      const k = `em:${color}:${emissive}:${intensity}:${roughness}:${metalness}`;
      let m = mats.get(k);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          color,
          emissive: new THREE.Color(emissive),
          emissiveIntensity: intensity,
          roughness,
          metalness,
        });
        mats.set(k, m);
      }
      return m;
    },
  };
}

/** Builds charming, low-poly, matte Atelier floor props and optional doorway mat.
 * Each floorProp is returned separately so the caller registers exact small AABBs
 * instead of unioning opposite corners across the room! */
export function createRoomDecor(o: RoomDecorOptions): {
  floorProps: THREE.Group[];
  mat: THREE.Group | null;
} {
  const placements = planRoomDecor(o);
  const c = makeCache();
  const floorProps: THREE.Group[] = [];

  for (const p of placements) {
    const g = new THREE.Group();
    g.name = `aurelia-decor-${p.kind}`;
    g.position.set(p.x, FLOOR, p.z);
    g.rotation.y = p.rotation;

    const add = (
      geo: THREE.BufferGeometry,
      mat: THREE.MeshStandardMaterial,
      x: number,
      y: number,
      z: number,
      rx = 0,
      rz = 0,
      sx = 1,
      sy = 1,
      sz = 1,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, 0, rz);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    if (p.kind === "ficus") {
      // Rimmed terracotta planter with dark soil and folded leaves.
      add(c.turned("ficus-pot", [[0,0],[.105,0],[.105,.035],[.11,.05],[.137,.128],[.132,.193],[.143,.24],[0,.24]]),
        c.mat("#b95639", .73), 0, 0, 0);
      add(c.turned("ficus-rim", [[.14,.216],[.154,.22],[.16,.232],[.16,.253],[.153,.265],[.133,.263],[.128,.25]]),
        c.mat("#ee9767", .48), 0, 0, 0);
      add(c.cyl(0.132, 0.132, 0.016, 14), c.mat("#4e3a2d", 0.96), 0, 0.256, 0);
      add(c.cyl(0.016, 0.023, 0.72, 8), c.mat("#7e4e2e", 0.9), 0, 0.59, 0);
    } else if (p.kind === "arc") {
      // Marble plinth with metallic brass sweeping stem and glowing warm dome diffuser.
      const brass = c.mat("#c99649", 0.32, 0.52);
      add(c.cyl(0.105, 0.112, 0.042, 20), c.mat("#ece5d5", 0.48), -0.17, 0.021, 0);
      add(c.cyl(0.055, 0.068, 0.028, 16), brass, -0.17, 0.054, 0);
      add(c.cyl(0.017, 0.018, 0.928, 10), brass, -0.17, 0.49, 0);
      for (let j = 0; j < 12; j++) {
        const a = ((j + 0.5) * Math.PI) / 12;
        add(c.cyl(0.017, 0.017, 0.046, 8), brass, -0.01 - 0.16 * Math.cos(a), 0.95 + 0.155 * Math.sin(a), 0, 0, -a);
      }
      add(c.turned("arc-hood", [[.138,.813],[.138,.836],[.126,.872],[.095,.931],[.062,.968],[0,.968]]),
        brass, .15, 0, 0);
      add(c.sphere(0.105, 16, 10), c.emissive("#fff2c2", "#ffcf6e", 0.56, 0.36), 0.15, 0.808, 0, 0, 0, 1.05, 0.5, 1.05);
    } else if (p.kind === "waves") {
      // Matte woven sand rug with raised turquoise wave tufts and side fringes.
      add(c.rbox(0.80, 0.016, 0.54, 0.008), c.mat("#eed8a6", 0.94), 0, 0.009, 0);
      for (const side of [-1, 1] as const) {
        add(c.rbox(0.02, 0.01, 0.50, 0.003), c.mat("#dcc38d", 0.96), side * 0.405, 0.006, 0);
      }
      for (let j = -1; j <= 1; j++) {
        for (let i = -6; i <= 6; i++) {
          const wave = add(
            c.rbox(0.069, 0.009, 0.046, 0.004),
            c.mat(j ? "#28798c" : "#4cb8a4", 0.92),
            i * 0.056,
            0.02,
            j * 0.135 + Math.sin(i * 0.8) * 0.04,
          );
          wave.rotation.y = -Math.atan(0.55 * Math.cos(i * 0.8));
        }
      }
    } else if (p.kind === "plant") {
      // Mediterranean terracotta pot with branching olive crown.
      add(c.turned("plant-pot", [[0,0],[.115,0],[.115,.025],[.147,.074],[.155,.109],[.144,.151],[.146,.212],[.152,.25],[0,.25]]),
        c.mat("#c25e40", .74), 0, 0, 0);
      add(c.turned("plant-rim", [[.145,.221],[.164,.227],[.175,.253],[.17,.271],[.157,.279],[.14,.277],[.138,.265]]),
        c.mat("#e8835c", .45), 0, 0, 0);
      add(c.cyl(0.147, 0.147, 0.018, 16), c.mat("#423128", 0.96), 0, 0.261, 0);
      add(c.cyl(0.022, 0.032, 0.36, 8), c.mat("#73563e", 0.9), 0, 0.42, 0, 0.06, -0.04);
    } else if (p.kind === "cooler") {
      // Crisp ivory water dispenser with aqua glass carboy & cup stack.
      add(c.rbox(0.32, 0.54, 0.29, 0.028), c.mat("#f2ede0", 0.72), 0, 0.27, 0);
      add(c.rbox(0.28, 0.03, 0.12, 0.008), c.mat("#35685f", 0.6), 0, 0.42, 0.115);
      add(c.rbox(0.20, 0.11, 0.02, 0.006), c.mat("#d8dfd6", 0.78), 0, 0.49, 0.145);
      add(c.rbox(0.035, 0.04, 0.035, 0.006), c.mat("#c7604c", 0.55), -0.055, 0.49, 0.16);
      add(c.rbox(0.035, 0.04, 0.035, 0.006), c.mat("#4b99b0", 0.55), 0.055, 0.49, 0.16);
      add(c.cyl(0.125, 0.125, 0.04, 12), c.mat("#d9d5c5", 0.7), 0, 0.56, 0);
      add(c.cyl(0.122, 0.122, 0.28, 12), c.mat("#8fd0dc", 0.25, 0.05, 0.76), 0, 0.72, 0);
      add(c.cyl(0.075, 0.122, 0.07, 12), c.mat("#8fd0dc", 0.25, 0.05, 0.76), 0, 0.895, 0);
      add(c.cyl(0.045, 0.045, 0.04, 10), c.mat("#3c84a8", 0.5), 0, 0.94, 0);
      add(c.cyl(0.032, 0.024, 0.09, 8), c.mat("#fbf8ef", 0.85), 0.165, 0.44, 0.02);
      add(c.cyl(0.034, 0.034, 0.015, 8), c.mat("#d9b974", 0.7), 0.165, 0.49, 0.02);
    } else if (p.kind === "abstractModel") {
      // Sculptural molecular abstract model on a satin stone pedestal (serie Sviluppo).
      const brass = c.mat("#c7a055", 0.34, 0.50);
      add(c.rbox(0.32, 0.62, 0.32, 0.02), c.mat("#e9e4d8", 0.72), 0, 0.31, 0);
      add(c.rbox(0.36, 0.05, 0.36, 0.01), c.mat("#284c52", 0.5), 0, 0.64, 0);
      add(c.turned("molecule-stem", [[.065,.665],[.049,.704],[.026,.742],[.018,.906],[0,.906]]),
        brass, 0, 0, 0);
      add(c.sphere(0.085, 12, 10), c.mat("#2d8f83", 0.35, 0.2), -0.07, 0.94, 0.04);
      add(c.sphere(0.068, 12, 10), c.mat("#e3ad4e", 0.32, 0.3), 0.09, 1.02, -0.04);
      add(c.sphere(0.058, 12, 10), c.mat("#6cb2dc", 0.34, 0.2), 0.02, 1.12, 0.05);
      add(c.cyl(0.012, 0.012, 0.19, 8), brass, 0.01, 0.98, 0.0, 0, 0, -1.05);
      add(c.cyl(0.012, 0.012, 0.16, 8), brass, 0.05, 1.07, 0.0, 0.4, 0, 0.55);
    } else if (p.kind === "checkerLamp") {
      // Checkered shade floor lamp with warm glowing diffuser and brass hardware.
      const brass = c.mat("#c7a055", 0.36, 0.48);
      add(c.turned("game-foot", [[0,0],[.16,0],[.16,.018],[.145,.036],[.115,.046],[0,.046]]),
        c.mat("#174756", .4), 0, 0, 0);
      add(c.cyl(0.045, 0.055, 0.032, 12), brass, 0, 0.052, 0);
      add(c.cyl(0.02, 0.024, 0.90, 10), brass, 0, 0.49, 0);
      add(c.rbox(0.28, 0.24, 0.28, 0.02), c.emissive("#faf4e6", "#f5d78e", 0.24, 0.72), 0, 1.00, 0);
      for (const [cx, cy, cz] of [
        [-0.07, 1.06, 0.142], [0.07, 0.94, 0.142],
        [0.07, 1.06, -0.142], [-0.07, 0.94, -0.142],
        [0.142, 1.06, 0.07], [0.142, 0.94, -0.07],
        [-0.142, 1.06, -0.07], [-0.142, 0.94, 0.07],
      ] as const) {
        const faceX = Math.abs(cx) > 0.1;
        add(c.rbox(faceX ? 0.012 : 0.12, 0.11, faceX ? 0.12 : 0.012, 0.002), c.mat("#263f43", 0.58), cx, cy, cz);
      }
      add(c.cyl(0.034, 0.04, 0.026, 12), brass, 0, 1.132, 0);
      add(c.sphere(0.022, 10, 8), c.mat("#e69c5d", 0.45, 0.15), 0, 1.158, 0);
    } else if (p.kind === "lamp") {
      // Warm brass floor lamp with cream linen drum shade.
      add(c.turned("lamp-foot", [[0,0],[.155,0],[.155,.021],[.14,.034],[.093,.049],[0,.049]]),
        c.mat("#d1a24d", .34, .42), 0, 0, 0);
      add(c.cyl(0.018, 0.022, 0.96, 10), c.mat("#c7a055", 0.36, 0.45), 0, 0.50, 0);
      const shadeMat = new THREE.MeshStandardMaterial({ color: "#faf1d6", emissive: "#f5d78e", emissiveIntensity: 0.24, roughness: 0.78 });
      const shade = new THREE.Mesh(c.turned("linen", [[0,-.12],[.175,-.12],[.166,-.077],[.149,.066],[.135,.12],[0,.12]]), shadeMat);
      shade.position.set(0, 1.02, 0);
      shade.castShadow = true;
      g.add(shade);
      add(c.cyl(0.032, 0.032, 0.025, 10), c.mat("#b8914b", 0.4, 0.4), 0, 1.15, 0);
    } else if (p.kind === "jukebox") {
      // Riviera: enamel arch, recessed vinyl disc and gilt speaker grille.
      const enamel = c.mat("#b83d36", 0.42), gold = c.mat("#e6b35a", 0.4, 0.28);
      const cream = c.mat("#fff0bc", 0.55), ink = c.mat("#183741", 0.6), aqua = c.mat("#48b9b0", 0.5);
      add(c.rbox(0.78, 0.89, 0.45, 0.065), enamel, 0, 0.49, 0);
      add(c.cyl(0.39, 0.39, 0.45, 32), enamel, 0, 0.9, 0, Math.PI / 2);
      add(c.rbox(0.82, 0.09, 0.50, 0.024), ink, 0, 0.05, 0);
      add(c.rbox(0.76, 0.035, 0.49, 0.01), gold, 0, 0.11, 0);
      for (const [r, z, mat] of [[0.352, 0.229, cream], [0.30, 0.237, gold], [0.273, 0.246, aqua], [0.206, 0.251, ink], [0.075, 0.26, cream], [0.027, 0.268, enamel]] as const)
        add(c.cyl(r, r, 0.012, 28), mat, 0, 0.9, z, Math.PI / 2);
      add(c.cyl(0.35, 0.35, 0.024, 28), gold, 0, 0.9, -0.226, Math.PI / 2);
      add(c.cyl(0.287, 0.287, 0.024, 28), aqua, 0, 0.9, -0.238, Math.PI / 2);
      add(c.cyl(0.21, 0.21, 0.014, 28), ink, 0, 0.9, -0.254, Math.PI / 2);
      add(c.cyl(0.075, 0.075, 0.015, 18), cream, 0, 0.9, -0.263, Math.PI / 2);
      add(c.rbox(0.58, 0.47, 0.026, 0.012), ink, 0, 0.391, -0.226);
      for (const y of [0.23, 0.31, 0.39, 0.47, 0.55]) add(c.rbox(0.505, 0.027, 0.02, 0.006), gold, 0, y, -0.248);
      for (const side of [-1, 1]) {
        add(c.rbox(0.063, 0.724, 0.045, 0.016), cream, 0.331 * side, 0.529, -0.224);
        add(c.rbox(0.03, 0.70, 0.096, 0.011), gold, 0.39 * side, 0.521, 0);
        add(c.rbox(0.077, 0.735, 0.046, 0.017), cream, 0.316 * side, 0.529, 0.228);
        add(c.rbox(0.081, 0.046, 0.052, 0.009), gold, 0.316 * side, 0.30, 0.23);
      }
      add(c.rbox(0.52, 0.46, 0.026, 0.012), ink, 0, 0.383, 0.226);
      for (const x of [-0.18, -0.09, 0, 0.09, 0.18])
        add(c.rbox(0.041, 0.38, 0.023, 0.009), gold, x, 0.377, 0.249);
      add(c.rbox(0.58, 0.095, 0.07, 0.02), enamel, 0, 0.612, 0.235);
      for (let i = -3; i <= 3; i++) add(c.rbox(0.049, 0.034, 0.024, 0.004), i === 0 ? aqua : cream, i * 0.065, 0.616, 0.266);
    } else if (p.kind === "prism") {
      const navy = c.mat("#22485c", 0.52), gilt = c.mat("#e1b45e", 0.38, 0.38);
      add(c.cyl(0.255, 0.255, 0.073, 16), navy, 0, 0.04, 0);
      add(c.turned("prism-plinth", [[0,.07],[.214,.07],[.214,.12],[.191,.148],[.157,.37],[.157,.55],[.191,.612],[0,.612]]),
        c.mat("#efebdb", .46), 0, 0, 0);
      add(c.cyl(0.222, 0.189, 0.064, 16), gilt, 0, 0.634, 0);
      add(c.cyl(0.20, 0.20, 0.035, 16), navy, 0, 0.683, 0);
      for (const [x, z, r, h, color] of [[-0.105, 0.045, 0.086, 0.37, "#1cb7b1"], [0.044, -0.058, 0.132, 0.60, "#2372a5"], [0.113, 0.09, 0.07, 0.26, "#ed9551"]] as const) {
        const mat = c.mat(color, 0.26, 0.12);
        add(c.cyl(r, r * 0.8, h * 0.68, 5), mat, x, 0.7 + h * 0.34, z);
        add(c.cyl(0, r, h * 0.32, 5), mat, x, 0.7 + h * 0.84, z);
      }
    } else if (p.kind === "bookshelf") {
      // Low oak bookcase with colorful spines (offices & common rooms only).
      add(c.rbox(0.68, 0.62, 0.26, 0.018), c.mat("#986741", 0.8), 0, 0.31, 0);
      for (const side of [-1, 1]) {
        const panel = moulding(.20, .52, .009, .018, c.mat("#bc8852", .69));
        panel.rotation.y = side * Math.PI / 2;
        panel.position.set(side * .339, .31, 0);
        g.add(panel);
      }
      add(c.rbox(0.72, 0.045, 0.29, 0.012), c.mat("#eae5d7", 0.74), 0, 0.642, 0);
      for (const y of [0.18, 0.43]) {
        add(c.rbox(0.60, 0.19, 0.02, 0.004), c.mat("#493023", 0.86), 0, y, 0.125);
        const books: readonly [number, string, number][] = [
          [-0.22, "#3c7a69", 0.14],
          [-0.14, "#c98b3f", 0.13],
          [-0.06, "#5d7fa0", 0.15],
          [0.03, "#b8624b", 0.13],
          [0.12, "#d8bc78", 0.145],
          [0.21, "#4f6d63", 0.135],
        ];
        for (const [bx, col, bh] of books) {
          add(c.rbox(0.065, bh, 0.18, 0.008), c.mat(col, 0.69), bx, y - 0.075 + bh / 2, 0.05);
        }
      }
    } else {
      // Paired rounded bins: wipeable stainless steel in GMP/lab rooms, warm ivory elsewhere.
      const sterileBin = CLEANROOM_TYPES.has(o.roomType);
      const bodyCol = sterileBin ? "#ced7d8" : "#efeadd";
      const bodyRough = sterileBin ? 0.36 : 0.78;
      const bodyMetal = sterileBin ? 0.42 : 0;
      const lids: readonly [number, string][] = sterileBin
        ? [[-0.135, "#3d7e94"], [0.135, "#c98b32"]]
        : [[-0.135, "#4d8f6e"], [0.135, "#d4a046"]];
      for (const [bx, lid] of lids) {
        add(c.rbox(0.22, 0.36, 0.24, 0.028), c.mat(bodyCol, bodyRough, bodyMetal), bx, 0.18, 0);
        add(c.rbox(0.235, 0.055, 0.255, 0.016), c.mat(lid, 0.56), bx, 0.382, 0);
        add(c.rbox(0.122, 0.02, 0.055, 0.006), c.mat("#2f4a44", 0.58), bx, 0.412, 0.06);
      }
    }
    addInlay(g, p.kind, floorInlays);
    batchStaticTree(g, "decor-batch");
    finishDecor(g);
    if (p.ownedIndex !== undefined) g.userData.ownedIndex = p.ownedIndex;
    floorProps.push(g);
  }

  // Flat doorway mat: woven rug in office/hospitality, peel-off blue tacky-mat in GMP/lab.
  let mat: THREE.Group | null = null;
  const matStyle = ROOM_MAT_COLOR[o.roomType];
  if (o.door && matStyle) {
    mat = new THREE.Group();
    mat.name = matStyle.tacky ? "aurelia-tacky-mat" : "aurelia-door-mat";
    const h = o.door.side === "N" || o.door.side === "S";
    const inset = WALL_THICKNESS + 0.25;
    const mx = h ? o.door.offset : (o.door.side === "W" ? -1 : 1) * (o.width / 2 - inset);
    const mz = h ? (o.door.side === "N" ? -1 : 1) * (o.depth / 2 - inset) : o.door.offset;
    mat.position.set(mx, FLOOR + 0.006, mz);
    mat.rotation.y = h ? 0 : Math.PI / 2;
    // Keep the landing flush, with a different edge for woven and resin
    // mats. All of the inlay shares one draw and stays below shoe height.
    const {box,flush}=wallBuilder();
    const base=wallFinish(matStyle.base),trim=wallFinish(matStyle.stripe);
    if(matStyle.tacky){
      box(mat,1.10,.009,.46,0,0,0,trim,0);
      box(mat,1.01,.003,.37,0,.006,0,base,0);
      for(const k of [-1,1])box(mat,.068,.002,.164,k*.41,.008,0,trim,0);
      if(o.roomType==="phase1"||o.roomType==="phase23"){
        const bars=o.roomType==="phase1"?[.06,.06,.12,.27,.12,.06,.06]:[.11,.20,.14,.26,.18];
        for(const [i,h] of bars.entries())box(mat,.054,.002,h,(i-(bars.length-1)/2)*.091,.008,0,trim,0);
      }
      if(o.roomType==="proto"||o.roomType==="devstudio"||o.roomType==="preclinical"){
        const ruler=o.roomType==="proto",shop=o.roomType==="devstudio";
        for(let i=-2;i<=2;i++){
          const length=ruler?(i%2?.1:.214):shop?.198:(.24-.07*Math.abs(i));
          box(mat,shop?.089:.043,.002,length,i*.126,.008,0,trim,0);
        }
      }
      if(o.roomType==="pack"||o.roomType==="stability"){
        const pack=o.roomType==="pack";
        for(let i=-2;i<=2;i++){
          const major=pack?Math.abs(i)===1:i===0;
          box(mat,pack?major?.082:.041:.039,.002,major?.218:.126,i*.127,.008,0,trim,0);
        }
      }
      if(o.roomType==="sterile"||o.roomType==="gown"){
        // Sole and heel stamps turn with the entrance. No additional hit target.
        const inward=o.door.side==="N"||o.door.side==="W"?1:-1;
        for(const k of [-1,1]){
          box(mat,.107,.002,.137,k*.104,.008,inward*.062,trim,0);
          box(mat,.087,.002,.068,k*.104,.008,-inward*.087,trim,0);
        }
      }
    }else{
      box(mat,1.08,.011,.448,0,0,0,base,0);
      if(o.roomType==="arcade"||o.roomType==="cafe"||o.roomType==="wellness"){
        for(let i=-2;i<=2;i++){
          const h=o.roomType==="arcade"?(i%2?.155:.069):o.roomType==="cafe"?.13:.178-Math.abs(i)*.055;
          box(mat,.043,.002,h,i*.089,.006,0,trim,0);
        }
      }
      if(o.roomType==="canteen"||o.roomType==="lounge"||o.roomType==="classroom"){
        for(let i=-2;i<=2;i++){
          const height=o.roomType==="classroom"?(i%2?.064:.168):o.roomType==="lounge"?.186-Math.abs(i)*.068:.078;
          box(mat,.052,.002,height,i*.088,.006,o.roomType==="canteen"?(i%2?.04:-.04):0,trim,0);
        }
      }
      if(o.roomType==="regulatory"||o.roomType==="hr"||o.roomType==="meeting"){
        // A woven arch, in the same colour as the room's carpet binding.
        for(let i=-2;i<=2;i++){
          const h=.163-Math.abs(i)*.041;
          box(mat,.043,.002,h,i*.061,.006,0,trim,0);
        }
      }
      for(const k of [-1,1]){
        box(mat,.963,.002,.038,0,.006,k*.151,trim,0);
        box(mat,.039,.002,.27,k*.461,.006,0,trim,0);
        box(mat,.096,.002,.096,k*.321,.006,0,trim,0);
      }
    }
    flush();
    for(const child of mat.children)child.castShadow=false;
  }

  return { floorProps, mat };
}

/** Attaches sculpted 3D wall decor, functional racks, clocks, sconces and plaques
 * directly into each envelope wall's cutaway `upper` group so props disappear
 * seamlessly with their wall when rotating the camera. */
export function attachWallDecor(envelopeRoot: THREE.Group, o: RoomDecorOptions): number {
  const placements = planWallDecor(o);
  if (!placements.length) return 0;
  const model = wallModelFactory(o);
  let count = 0;
  for (const p of placements) {
    const wall = envelopeRoot.getObjectByName(`envelope-${p.side}`);
    const upper = wall?.getObjectByName("upper");
    if (!upper) continue;
    upper.add(model(p));
    count++;
  }
  return count;
}

// Fitted cabinets face local +Z. In compact rooms the back of a tall cabinet
// can pass through a board or shelf. Recess only the back, preserving the front
// edge, height, floor reservation and all hand/approach targets. Run once on
// assembly, never when the wall is raised or lowered.
export function fitCabinetBehindDecor(envelope: THREE.Group, side: RoomSide, cabinet: THREE.Object3D) {
  const upper = envelope.getObjectByName(`envelope-${side}`)?.getObjectByName("upper");
  if (!upper) return;
  const mounts = upper.children.filter(child => child.name.startsWith("aurelia-wall-"));
  if (!mounts.length) return;
  const axis = side === "N" || side === "S" ? "z" : "x";
  const sign = side === "N" || side === "W" ? 1 : -1;
  cabinet.updateWorldMatrix(true, true);
  upper.updateWorldMatrix(true, false);
  const bounds = new THREE.Box3().setFromObject(cabinet, true);
  const depth = bounds.max[axis] - bounds.min[axis];
  if (depth <= 0) return;
  const front = sign === 1 ? bounds.max[axis] : bounds.min[axis];
  let trim = 0;
  const box = new THREE.Box3();
  for (const mount of mounts) {
    box.setFromObject(mount, true);
    if (!box.intersectsBox(bounds)) continue;
    const overlap = sign === 1 ? box.max[axis] - bounds.min[axis] : bounds.max[axis] - box.min[axis];
    trim = Math.max(trim, overlap + .012);
  }
  if (trim <= 0) return;
  const fraction = Math.min(.5, trim / depth);
  const centre = cabinet.getWorldPosition(new THREE.Vector3())[axis];
  cabinet.position[axis] += (front - centre) * fraction;
  cabinet.scale.z *= 1 - fraction;
}

// The move cursor must show the same mounted model and status as the live wall,
// even if its proposed bay is blocked or the parent wall is currently lowered.
function wallModelFactory(o: RoomDecorOptions) {
  const c = makeCache();

  // Shared Atelier materials
  const M = {
    ink: c.mat("#1c3743", 0.58),
    iron: c.mat("#28363c", 0.46, 0.52),
    steel: c.mat("#aebec2", 0.34, 0.54),
    chrome: c.mat("#d2dce0", 0.22, 0.72),
    brass: c.mat("#c99d4e", 0.32, 0.55),
    oak: c.mat("#a67c50", 0.72),
    walnut: c.mat("#6b4a33", 0.68),
    ivory: c.mat("#faf4e6", 0.78),
    linen: c.mat("#f2e8d2", 0.88),
    navy: c.mat("#162c3d", 0.62),
    teal: c.mat("#2d6f76", 0.46),
    mint: c.mat("#49a693", 0.42),
    sage: c.mat("#7ea594", 0.82),
    honey: c.mat("#e6a844", 0.48),
    red: c.mat("#c94e43", 0.42),
    coral: c.mat("#d96b52", 0.5),
    slate: c.mat("#495f68", 0.64),
    ceramicMint: c.mat("#58aa9c", 0.22),
    enamelRed: c.mat("#b8392e", 0.22),
    ledMint: c.emissive("#6ef0ce", "#3ad9b4", 0.62, 0.28),
    ledHoney: c.emissive("#ffcb66", "#f5a623", 0.62, 0.28),
    ledRed: c.emissive("#ff786b", "#e64539", 0.62, 0.28),
    neonCyan: c.emissive("#7cfce8", "#2ee8cc", 0.78, 0.2),
    neonGold: c.emissive("#ffe07d", "#ffae2b", 0.78, 0.2),
    bulbAmber: c.emissive("#ffd373", "#ffaa2b", 0.64, 0.25),
  };

  return (p: WallDecorPlacement) => {
    const g = new THREE.Group();
    g.name = `aurelia-wall-${p.kind}`;
    g.position.set(p.x, p.y, p.inside * (WALL_THICKNESS / 2 + 0.014));
    if (p.inside < 0) g.rotation.y = Math.PI;

    const add = (
      geo: THREE.BufferGeometry,
      mat: THREE.MeshStandardMaterial,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    const box = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.MeshStandardMaterial,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => add(c.rbox(w, h, d, Math.min(0.006, Math.min(w, h, d) * 0.2)), mat, x, y, z, rx, ry, rz);

    const cyl = (
      rt: number,
      rb: number,
      h: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.MeshStandardMaterial,
      rx = 0,
      ry = 0,
      rz = 0,
      seg = 18,
    ) => add(c.cyl(rt, rb, h, seg), mat, x, y, z, rx, ry, rz);

    const sph = (r: number, x: number, y: number, z: number, mat: THREE.MeshStandardMaterial) =>
      add(c.sphere(r, 14, 10), mat, x, y, z);

    // Recessed back panel with a single mitred frame.
    const frame = (
      w: number,
      h: number,
      d: number,
      border: number,
      backMat: THREE.MeshStandardMaterial,
      frameMat: THREE.MeshStandardMaterial,
    ) => {
      box(w - border * 1.4, h - border * 1.4, 0.012, 0, 0, 0.006, backMat);
      g.add(moulding(w, h, d, border, frameMat));
    };

    switch (p.kind) {
      // === M5a · R3 & R4 (6 wall items) ===
      case "modelDrawer": {
        // Wall-mounted prototype specimen drawer cabinet with state LED (idle/running/ready).
        frame(0.46, 0.36, 0.056, 0.022, M.ivory, M.teal);
        for (let r = 0; r < 2; r++) {
          for (let col = 0; col < 2; col++) {
            const dx = -0.095 + col * 0.19;
            const dy = -0.065 + r * 0.125;
            box(0.165, 0.10, 0.044, dx, dy, 0.030, M.linen);
            box(0.065, 0.016, 0.018, dx, dy, 0.056, M.brass);
          }
        }
        const led = o.protoState === "ready" ? M.ledMint : o.protoState === "running" ? M.ledHoney : M.slate;
        sph(0.024, 0.175, 0.13, 0.040, led);
        break;
      }
      case "profileBoard": {
        // Dual-track product profile board highlighting Mercato ampio (teal) or Nicchia (gold).
        frame(0.48, 0.36, 0.046, 0.022, M.navy, M.steel);
        const broadOn = o.devProfile === "broad";
        const nicheOn = o.devProfile === "niche";
        box(0.19, 0.24, 0.018, -0.105, -0.01, 0.028, broadOn ? M.mint : M.slate);
        box(0.19, 0.24, 0.018, 0.105, -0.01, 0.028, nicheOn ? M.honey : M.slate);
        box(0.13, 0.045, 0.016, -0.105, 0.06, 0.040, broadOn ? M.teal : M.ivory);
        box(0.13, 0.045, 0.016, 0.105, 0.06, 0.040, nicheOn ? M.brass : M.ivory);
        sph(0.020, -0.105, -0.075, 0.042, broadOn ? M.ledMint : M.slate);
        sph(0.020, 0.105, -0.075, 0.042, nicheOn ? M.ledHoney : M.slate);
        break;
      }
      case "layeredPrint": {
        // Stepped color-layered modernist print (serie Sviluppo).
        frame(0.42, 0.36, 0.040, 0.020, M.linen, M.walnut);
        box(0.32, 0.075, 0.016, 0, -0.09, 0.024, M.navy);
        box(0.27, 0.075, 0.022, -0.015, -0.02, 0.030, M.teal);
        box(0.22, 0.075, 0.028, 0.02, 0.05, 0.036, M.mint);
        box(0.14, 0.060, 0.032, -0.03, 0.11, 0.042, M.honey);
        break;
      }
      case "iridescentPanel": {
        // Satin angled-slat chromatic relief panel (cleanroom-safe, serie Sviluppo).
        frame(0.44, 0.32, 0.042, 0.018, M.ivory, M.steel);
        const slats = [M.teal, M.mint, M.sage, M.honey, M.teal, M.mint];
        slats.forEach((sm, i) => {
          box(0.052, 0.24, 0.026, -0.15 + i * 0.060, 0, 0.030, sm, 0, (i % 2 ? 0.28 : -0.28), 0);
        });
        break;
      }
      case "discClock": {
        // Layered offset disc wall clock with brass hands (serie Sviluppo).
        cyl(0.175, 0.175, 0.024, 0, 0, 0.016, M.teal, Math.PI / 2, 0, 0, 20);
        cyl(0.135, 0.135, 0.028, 0.014, 0.010, 0.030, M.ivory, Math.PI / 2, 0, 0, 20);
        cyl(0.088, 0.088, 0.024, -0.018, -0.010, 0.042, M.honey, Math.PI / 2, 0, 0, 18);
        box(0.018, 0.112, 0.014, 0.003, 0.062, 0.056, M.navy, 0, 0, 0.2);
        box(0.018, 0.084, 0.014, 0.046, 0.028, 0.058, M.navy, 0, 0, -1.05);
        sph(0.020, 0.014, 0.010, 0.067, M.brass);
        break;
      }
      case "mosaicStrip": {
        // Enamel geometric tile mosaic strip framed in brass (serie Sviluppo).
        frame(0.50, 0.24, 0.038, 0.016, M.ivory, M.brass);
        const palette = [M.teal, M.honey, M.mint, M.navy, M.sage, M.linen];
        for (let r = 0; r < 2; r++) {
          for (let col = 0; col < 6; col++) {
            const tx = -0.19 + col * 0.076;
            const ty = -0.046 + r * 0.092;
            box(0.062, 0.074, 0.020 + ((r + col) % 2) * 0.010, tx, ty, 0.026, palette[(col + r * 2) % palette.length]);
          }
        }
        break;
      }
      // === M4b.4 · C2 & I3 (2 items) ===
      case "dossierRack": {
        // Walnut & brass wall dossier rack with 3 angled colored folders highlighting active partnership.
        frame(0.46, 0.36, 0.044, 0.022, M.linen, M.walnut);
        box(0.40, 0.022, 0.092, 0, -0.10, 0.048, M.brass);
        box(0.40, 0.022, 0.072, 0, 0.04, 0.040, M.walnut);
        const folders: readonly [number, number, THREE.MeshStandardMaterial][] = [
          [-0.12, -0.02, o.partnershipActive ? M.honey : M.sage],
          [0.0, 0.09, o.partnershipActive ? M.teal : M.ivory],
          [0.12, -0.02, o.partnershipActive ? M.mint : M.slate],
        ];
        for (const [fx, fy, fmat] of folders) {
          box(0.10, 0.14, 0.026, fx, fy, 0.036, fmat, -0.08, 0, 0);
          box(0.06, 0.022, 0.010, fx, fy + 0.045, 0.052, M.ivory);
        }
        sph(0.022, 0.17, 0.13, 0.036, o.partnershipActive ? M.ledMint : M.ledHoney);
        break;
      }
      case "reserveGauge": {
        // Brushed steel battery telemetry wall panel with 5 segmented LED bars proportional to reserveRatio.
        frame(0.44, 0.38, 0.048, 0.024, M.navy, M.steel);
        box(0.36, 0.032, 0.016, 0, 0.135, 0.026, M.brass);
        const lit = Math.max(0, Math.min(5, Math.round((o.reserveRatio ?? 0) * 5)));
        for (let i = 0; i < 5; i++) {
          const y = -0.11 + i * 0.054;
          const active = i < lit;
          const mat = !active ? M.slate : lit <= 1 ? M.ledRed : lit <= 2 ? M.ledHoney : M.ledMint;
          box(0.26, 0.036, 0.018, -0.02, y, 0.028, mat);
        }
        for (const sy of [-0.08, 0.08]) cyl(0.022, 0.022, 0.020, 0.14, sy, 0.026, M.iron, Math.PI / 2, 0, 0, 12);
        break;
      }
      // === M4b.3 · S6 & S8 (6 items) ===
      case "privacyScreen": {
        // 3 hinged oak-framed sage acoustic panels angled in a real 3D zigzag.
        const pw = 0.148;
        const ph = 0.36;
        const panels: readonly [number, number, number][] = [
          [-0.142, 0.036, 0.28],
          [0, 0.056, -0.26],
          [0.142, 0.036, 0.28],
        ];
        for (const [idx, [px, pz, ry]] of panels.entries()) {
          const panel = new THREE.Group();
          panel.position.set(px, 0, pz);
          panel.rotation.y = ry;
          const pm = (geo: THREE.BufferGeometry, mat: THREE.MeshStandardMaterial, x: number, y: number, z: number) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = true;
            m.receiveShadow = true;
            panel.add(m);
          };
          // Acoustic fabric core
          pm(c.rbox(pw - 0.02, ph - 0.02, 0.02, 0.004), idx === 1 ? M.sage : M.ivory, 0, 0, 0);
          // Oak perimeter rails
          pm(c.rbox(pw, 0.022, 0.028, 0.005), M.oak, 0, ph / 2 - 0.011, 0);
          pm(c.rbox(pw, 0.022, 0.028, 0.005), M.oak, 0, -ph / 2 + 0.011, 0);
          pm(c.rbox(0.02, ph - 0.04, 0.028, 0.005), M.oak, -pw / 2 + 0.01, 0, 0);
          pm(c.rbox(0.02, ph - 0.04, 0.028, 0.005), M.oak, pw / 2 - 0.01, 0, 0);
          // Raised horizontal acoustic wood slats
          for (const sy of [-0.10, -0.033, 0.033, 0.10]) {
            pm(c.rbox(pw - 0.045, 0.015, 0.012, 0.003), idx === 1 ? M.oak : M.honey, 0, sy, 0.014);
          }
          g.add(panel);
        }
        // Brass hinge barrels joining adjacent panels
        for (const hx of [-0.072, 0.072]) {
          for (const hy of [-0.11, 0.11]) {
            cyl(0.011, 0.011, 0.044, hx, hy, 0.056, M.brass, 0, 0, 0, 12);
          }
        }
        // Top status indicator lamp when a guest has a booked recovery return week
        cyl(0.022, 0.024, 0.022, 0.142, 0.135, 0.068, M.brass, Math.PI / 2, 0, 0, 14);
        cyl(0.015, 0.015, 0.02, 0.142, 0.135, 0.076, o.recoveryReturnWeek !== undefined ? M.ledMint : M.slate, Math.PI / 2, 0, 0, 14);
        break;
      }

      case "scoreboard": {
        // Deep charcoal/walnut arcade scoreboard with brass header and 4 dual-LED pair rows.
        frame(0.46, 0.36, 0.048, 0.024, M.navy, M.walnut);
        box(0.39, 0.052, 0.022, 0, 0.125, 0.024, M.brass);
        box(0.24, 0.016, 0.012, 0, 0.125, 0.038, M.iron);
        const pairs = o.arcadePairs ?? 0;
        for (let i = 0; i < 4; i++) {
          const ry = 0.052 - i * 0.062;
          const active = i < pairs;
          box(0.38, 0.046, 0.016, 0, ry, 0.018, M.iron);
          // Bezeled left/right player LEDs
          cyl(0.018, 0.02, 0.016, -0.145, ry, 0.029, M.steel, Math.PI / 2, 0, 0, 14);
          cyl(0.012, 0.012, 0.014, -0.145, ry, 0.036, active ? M.ledMint : M.slate, Math.PI / 2, 0, 0, 14);
          cyl(0.018, 0.02, 0.016, 0.145, ry, 0.029, M.steel, Math.PI / 2, 0, 0, 14);
          cyl(0.012, 0.012, 0.014, 0.145, ry, 0.036, active ? M.ledRed : M.slate, Math.PI / 2, 0, 0, 14);
          // Raised center bar
          box(active ? 0.20 : 0.11, 0.014, 0.012, 0, ry, 0.03, active ? M.ivory : M.slate);
        }
        break;
      }

      case "neonDice": {
        // Dark steel wall mount with 4 brass standoffs and 2 glowing tilted 3D neon die tubes.
        box(0.44, 0.30, 0.018, 0, 0, 0.009, M.navy);
        for (const sx of [-0.195, 0.195]) {
          for (const sy of [-0.125, 0.125]) {
            cyl(0.01, 0.01, 0.028, sx, sy, 0.018, M.brass, Math.PI / 2, 0, 0, 10);
          }
        }
        // Subtle connecting cord behind the dice
        box(0.14, 0.01, 0.01, 0, 0.005, 0.028, M.iron);
        const buildDie = (cx: number, cy: number, rz: number, neon: THREE.MeshStandardMaterial, pips: readonly [number, number][]) => {
          const die = new THREE.Group();
          die.position.set(cx, cy, 0.044);
          die.rotation.z = rz;
          const s = 0.135;
          const t = 0.015;
          const tube = (w: number, h: number, x: number, y: number) => {
            const m = new THREE.Mesh(c.rbox(w, h, t, 0.006), neon);
            m.position.set(x, y, 0);
            die.add(m);
          };
          tube(s, t, 0, s / 2 - t / 2);
          tube(s, t, 0, -s / 2 + t / 2);
          tube(t, s - t * 2, -s / 2 + t / 2, 0);
          tube(t, s - t * 2, s / 2 - t / 2, 0);
          // Glass backing inset
          const back = new THREE.Mesh(c.rbox(s - t * 2, s - t * 2, 0.006, 0.002), M.iron);
          back.position.z = -0.012;
          die.add(back);
          for (const [px, py] of pips) {
            const pip = new THREE.Mesh(c.sphere(0.013, 10, 8), neon);
            pip.position.set(px, py, 0.004);
            die.add(pip);
          }
          g.add(die);
        };
        buildDie(-0.105, -0.012, 0.18, M.neonCyan, [[0, 0], [-0.032, 0.032], [0.032, -0.032]]);
        buildDie(0.105, 0.016, -0.15, M.neonGold, [[-0.03, 0.03], [0.03, 0.03], [-0.03, -0.03], [0.03, -0.03]]);
        break;
      }

      case "arcadePoster": {
        // Deep shadow-box frame with midnight canvas, crimson marquee and 3D retro starship.
        frame(0.35, 0.40, 0.044, 0.022, M.navy, M.walnut);
        box(0.29, 0.052, 0.016, 0, 0.14, 0.018, M.enamelRed);
        box(0.20, 0.014, 0.01, 0, 0.14, 0.028, M.neonGold);
        // 3D retro starship silhouette lifting out of the frame
        box(0.048, 0.105, 0.024, 0, -0.055, 0.026, M.ivory);
        cyl(0.004, 0.026, 0.042, 0, 0.016, 0.026, M.ivory, 0, 0, 0, 12);
        box(0.15, 0.036, 0.018, 0, -0.075, 0.022, M.mint);
        box(0.024, 0.032, 0.022, 0, -0.045, 0.038, M.neonCyan);
        cyl(0.018, 0.004, 0.044, 0, -0.125, 0.026, M.ledHoney, 0, 0, 0, 10);
        // Stepped enemy blocks and stars
        for (const [bx, by, mat] of [[-0.088, 0.045, M.ledHoney], [0, 0.072, M.coral], [0.088, 0.038, M.ledMint]] as const) {
          box(0.042, 0.038, 0.02, bx, by, 0.022, mat);
        }
        break;
      }

      case "pennants": {
        // Two brass wall hooks supporting a sagging 3D cord with 5 true triangular flags.
        const cordPts: readonly [number, number, number][] = [
          [-0.21, 0.095, 0.036],
          [-0.105, 0.064, 0.048],
          [0, 0.052, 0.052],
          [0.105, 0.064, 0.048],
          [0.21, 0.095, 0.036],
        ];
        for (const sx of [-0.21, 0.21]) {
          cyl(0.016, 0.018, 0.016, sx, 0.095, 0.01, M.brass, Math.PI / 2, 0, 0, 12);
          cyl(0.008, 0.008, 0.038, sx, 0.095, 0.024, M.brass, Math.PI / 2, 0, 0, 10);
        }
        // Cord segments connecting curve points
        for (let i = 0; i < cordPts.length - 1; i++) {
          const [x1, y1, z1] = cordPts[i]!;
          const [x2, y2, z2] = cordPts[i + 1]!;
          const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
          const len = Math.hypot(dx, dy, dz);
          const seg = cyl(0.006, 0.006, len, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, M.ink, 0, 0, -Math.PI / 2 + Math.atan2(dy, dx), 8);
          seg.rotation.y = -Math.atan2(dz, dx);
        }
        // 5 real 3D triangular fabric pennants hanging from the cord
        const flagMats = [M.red, M.honey, M.mint, M.teal, M.coral];
        const flagX = [-0.155, -0.078, 0, 0.078, 0.155];
        const flagY = [0.077, 0.058, 0.052, 0.058, 0.077];
        const flagZ = [0.042, 0.05, 0.052, 0.05, 0.042];
        for (let i = 0; i < 5; i++) {
          const cone = add(c.cone(0.044, 0.115, 3), flagMats[i]!, flagX[i]!, flagY[i]! - 0.055, flagZ[i]!, Math.PI, Math.PI / 6, 0);
          cone.scale.set(1, 1, 0.28);
        }
        break;
      }

      case "pixelArt": {
        // Oak gallery shadow-box with glossy ceramic cubes at staggered 3D Z-depths.
        frame(0.42, 0.34, 0.048, 0.024, M.linen, M.oak);
        const palette = [M.ceramicMint, M.honey, M.enamelRed, M.teal];
        const depths = [0.022, 0.036, 0.018, 0.042, 0.03, 0.02, 0.044, 0.024, 0.028, 0.018, 0.038, 0.032];
        for (let r = 0; r < 3; r++) {
          for (let col = 0; col < 4; col++) {
            const idx = r * 4 + col;
            const d = depths[idx]!;
            box(0.072, 0.072, d, (col - 1.5) * 0.084, (1 - r) * 0.084, 0.012 + d / 2, palette[(r * 2 + col) % 4]!);
          }
        }
        break;
      }

      // === Functional Wall Supports (14 items) ===
      case "rapidShelf": {
        // Brushed steel backplate + 2 projecting 3D shelves holding standing QC folders.
        box(0.44, 0.34, 0.014, 0, 0, 0.007, M.steel);
        box(0.44, 0.022, 0.02, 0, 0.16, 0.012, M.iron);
        box(0.18, 0.034, 0.014, -0.095, 0.11, 0.02, M.honey);
        cyl(0.02, 0.022, 0.018, 0.14, 0.11, 0.022, M.iron, Math.PI / 2, 0, 0, 14);
        cyl(0.014, 0.014, 0.016, 0.14, 0.11, 0.03, M.ledMint, Math.PI / 2, 0, 0, 14);
        for (const sy of [0.025, -0.105]) {
          box(0.41, 0.016, 0.082, 0, sy, 0.048, M.iron);
          for (const bx of [-0.16, 0.16]) box(0.014, 0.032, 0.056, bx, sy - 0.022, 0.036, M.steel);
        }
        const active = Math.min(4, o.rapidOrders ?? 0);
        for (let i = 0; i < 4; i++) {
          const x = (i - 1.5) * 0.088;
          box(0.064, 0.105, 0.058, x, -0.044, 0.044, i < active ? M.mint : M.ivory);
          box(0.046, 0.014, 0.01, x, -0.02, 0.074, M.brass);
        }
        break;
      }

      case "checkCalendar": {
        // Aluminum-framed magnetic QC board with brass top binder rail & 2×3 raised tiles.
        frame(0.44, 0.34, 0.042, 0.02, M.ivory, M.steel);
        box(0.38, 0.026, 0.024, 0, 0.135, 0.022, M.brass);
        const weeks = Math.max(0, o.selfCheckWeeks ?? 0);
        box(0.36, 0.048, 0.018, 0, 0.088, 0.02, o.selfCheckQueued ? M.ledHoney : weeks > 0 ? M.ledMint : M.iron);
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 3; col++) {
            const i = row * 3 + col;
            const x = (col - 1) * 0.114;
            const y = 0.008 - row * 0.092;
            const mat = i < weeks ? M.mint : o.selfCheckQueued && i === weeks ? M.honey : M.steel;
            box(0.092, 0.072, 0.02, x, y, 0.022, mat);
            box(0.052, 0.014, 0.012, x, y, 0.033, M.iron);
          }
        }
        break;
      }

      case "windows": {
        // Top = next week, bottom = following week. A bar means reserved, a tick means free.
        const flags=o.receiptSlots??[];
        g.userData.signal=[0,1].map(i=>flags[i]?"1":"0").join("");
        for(const [i,y] of [.078,-.078].entries()){
          if(flags[i]){
            box(.12,.042,.024,.077,y,.12,M.ledRed);
          }else{
            box(.054,.025,.02,.048,y-.012,.121,M.ledMint,0,0,-.78);
            box(.092,.025,.02,.093,y+.005,.122,M.ledMint,0,0,.79);
          }
        }
        break;
      }

      case "renewals": {
        // Oak spiral wall calendar with 7 brass binding rings & protruding red due pin.
        box(0.46, 0.32, 0.022, 0, -0.01, 0.011, M.oak);
        box(0.41, 0.25, 0.018, 0, -0.024, 0.026, M.ivory);
        for (let i = 0; i < 7; i++) {
          const x = (i - 3) * 0.058;
          const ring = add(c.torus(0.022, 0.0055, 8, 16), M.brass, x, 0.125, 0.028, 0, Math.PI / 2, 0);
          void ring;
          for (let j = 0; j < 3; j++) {
            const isDue = o.renewalDue !== undefined && o.renewalDue % 21 === i + 7 * j;
            const ty = 0.046 - j * 0.072;
            box(0.044, 0.05, 0.012, x, ty, 0.038, isDue ? M.red : M.mint);
            if (isDue) sph(0.014, x, ty, 0.052, M.brass);
          }
        }
        break;
      }

      case "vacancy": {
        // Oak-framed job board with brass clip and sculpted 3D candidate bust medallion.
        frame(0.46, 0.34, 0.042, 0.022, M.ivory, M.oak);
        box(0.095, 0.028, 0.026, 0, 0.155, 0.032, M.brass);
        cyl(0.076, 0.08, 0.022, -0.108, 0.01, 0.022, o.recruiting ? M.ledHoney : M.mint, Math.PI / 2, 0, 0, 20);
        cyl(0.06, 0.06, 0.02, -0.108, 0.01, 0.03, M.ivory, Math.PI / 2, 0, 0, 20);
        // Sculpted bust
        sph(0.024, -0.108, 0.032, 0.046, M.ink);
        box(0.064, 0.03, 0.02, -0.108, -0.016, 0.044, M.ink);
        for (const [y, w] of [[0.066, 0.155], [0.01, 0.175], [-0.046, 0.125]] as const) {
          box(w, 0.022, 0.016, 0.084, y, 0.024, M.ink);
        }
        break;
      }

      case "cups": {
        // Projecting oak shelf on 2 brass L-brackets supporting 3 genuine 3D ceramic mugs.
        box(0.46, 0.026, 0.115, 0, -0.068, 0.062, M.oak);
        for (const bx of [-0.165, 0.165]) {
          box(0.02, 0.072, 0.018, bx, -0.112, 0.014, M.brass);
          box(0.018, 0.018, 0.085, bx, -0.086, 0.048, M.brass);
        }
        for (let i = 0; i < 3; i++) {
          const mx = (i - 1) * 0.145;
          const missed = i < (o.missedCoffee ?? 0);
          cyl(0.044, 0.038, 0.098, mx, -0.006, 0.068, missed ? M.enamelRed : M.ivory, 0, 0, 0, 18);
          cyl(0.035, 0.035, 0.01, mx, 0.044, 0.068, M.walnut, 0, 0, 0, 16);
          add(c.torus(0.026, 0.007, 8, 14), missed ? M.enamelRed : M.ivory, mx + 0.046, -0.004, 0.068, 0, 0, 0);
        }
        break;
      }

      case "shiftClock": {
        // Dark steel station with protruding brass-rimmed clock & glowing booking beacon.
        box(0.46, 0.30, 0.024, 0, 0, 0.012, M.iron);
        cyl(0.115, 0.122, 0.044, -0.085, 0, 0.032, M.brass, Math.PI / 2, 0, 0, 22);
        cyl(0.096, 0.096, 0.016, -0.085, 0, 0.05, M.ivory, Math.PI / 2, 0, 0, 22);
        box(0.014, 0.068, 0.012, -0.085, 0.026, 0.062, M.ink);
        box(0.062, 0.014, 0.012, -0.062, 0, 0.064, M.red);
        cyl(0.014, 0.014, 0.016, -0.085, 0, 0.068, M.brass, Math.PI / 2, 0, 0, 10);
        // Shift indicator lamp + label plate
        cyl(0.048, 0.054, 0.03, 0.125, 0.05, 0.034, M.steel, Math.PI / 2, 0, 0, 16);
        cyl(0.036, 0.036, 0.02, 0.125, 0.05, 0.044, o.booked ? M.ledHoney : M.ledMint, Math.PI / 2, 0, 0, 16);
        box(0.125, 0.042, 0.018, 0.125, -0.06, 0.03, M.ivory);
        box(0.088, 0.014, 0.01, 0.125, -0.06, 0.042, M.ink);
        break;
      }

      case "register": {
        // Brass-rimmed walnut honor board with 3 protruding diploma plaques & faceted seals.
        frame(0.46, 0.34, 0.046, 0.022, M.navy, M.walnut);
        for (const [idx, x] of ([-0.132, 0, 0.132] as const).entries()) {
          box(0.114, 0.215, 0.022, x, 0, 0.022, M.ivory);
          box(0.114, 0.02, 0.026, x, 0.10, 0.024, M.brass);
          box(0.048, 0.048, 0.018, x, 0.036, 0.038, idx === 1 ? M.enamelRed : M.ceramicMint, 0, 0, Math.PI / 4);
          sph(0.011, x, 0.036, 0.048, M.brass);
          box(0.078, 0.014, 0.01, x, -0.046, 0.036, M.ink);
          box(0.06, 0.012, 0.01, x, -0.072, 0.036, M.brass);
        }
        break;
      }

      case "badges": {
        // Brushed steel wall rail with 2 brass hooks and 2 hanging 3D tutor ID cards.
        box(0.42, 0.034, 0.026, 0, 0.125, 0.016, M.steel);
        for (const x of [-0.105, 0.105]) {
          cyl(0.014, 0.014, 0.036, x, 0.125, 0.03, M.brass, Math.PI / 2, 0, 0, 12);
          box(0.018, 0.042, 0.014, x, 0.095, 0.038, M.ink);
          box(0.145, 0.195, 0.022, x, -0.018, 0.038, M.ivory);
          box(0.056, 0.034, 0.028, x, 0.078, 0.04, M.brass);
          cyl(0.032, 0.032, 0.014, x, 0.008, 0.05, M.mint, Math.PI / 2, 0, 0, 16);
          box(0.102, 0.02, 0.01, x, -0.062, 0.05, M.coral);
        }
        break;
      }

      case "handouts": {
        // 3-tier stepped projecting teal metal rack with ivory booklet stacks.
        box(0.40, 0.34, 0.016, 0, 0, 0.008, M.iron);
        for (let i = 0; i < 3; i++) {
          const y = 0.088 - i * 0.096;
          const z = 0.032 + i * 0.024;
          box(0.32, 0.092, 0.024, 0, y + 0.02, z - 0.004, M.ivory, -0.14);
          box(0.22, 0.016, 0.008, 0, y + 0.038, z + 0.01, M.ink, -0.14);
          box(0.36, 0.06, 0.028, 0, y - 0.024, z + 0.016, M.teal);
          box(0.12, 0.018, 0.012, 0, y - 0.006, z + 0.032, M.brass);
        }
        break;
      }

      case "scenarioArchive": {
        // Amber draft during study, a pair of sealed forecasts once archived.
        const count = o.marketStudying ? 1 : o.marketArchived ? 2 : 0;
        g.userData.signal = count;
        for (let i = 0; i < count; i++) {
          const x = i ? .096 : -.096;
          box(.141, .136, .012, x, .054, .085, M.ivory);
          box(.098, .014, .01, x, .066, .096, M.navy);
          box(.072, .012, .01, x - .014, .035, .096, M.slate);
          box(.116, .048, .032, x, .128, .091, count === 1 ? M.ledHoney : M.ledMint);
        }
        break;
      }
      case "documentTray": {
        // Each occupied pocket gains a sheet and a protruding mint tab.
        const count = Math.min(3, Math.max(0, Math.floor(o.verificationWaiting || 0)));
        g.userData.signal = count;
        for (let i = 0; i < count; i++) {
          const x = (i - 1) * .13;
          box(.106, .135, .017, x, .051, .083, M.ivory);
          box(.112, .055, .042, x, .121, .091, M.ledMint);
          box(.063, .015, .012, x, .051, .096, M.teal);
        }
        break;
      }
      case "orderBoard": {
        // One raised tab for a pending switch, both while the shuttle runs.
        const phase = o.lineSelector ?? 0;
        g.userData.signal = phase;
        for (const i of [0, 1]) {
          const live = phase > i;
          box(.103, live ? .061 : .021, live ? .047 : .017,
            i ? .098 : -.098, -.107, .097, live ? M.ledMint : M.slate);
        }
        break;
      }
      case "signalMap": {
        const target = o.automationSignal === 2 ? 2 : o.automationSignal === 1 ? 1 : 0;
        g.userData.signal = target;
        // The one-pin pilot socket and two-pin plant socket differ in relief.
        for (const [n,x] of [[1,-.11],[2,.11]] as const){
          for (let i=0;i<n;i++) {
            const live = n===target;
            box(.038, live ? .065 : .034, live ? .056 : .017,
              x + (i-(n-1)/2)*.053, -.08, .096, live ? M.ledMint : M.slate);
          }
        }
        break;
      }
      case "networkMap": {
        // A bank either side of the brass hub. Each delivered kW raises
        // one vane from its dark stop, preserving the count without colour.
        const kw = Math.max(0, Math.min(9, Math.round(o.networkKw ?? 0)));
        g.userData.signal = kw;
        for (let i = 0; i < 9; i++) {
          const x = i < 5 ? -.178 + i * .03 : .061 + (i - 5) * .039;
          const live = i < kw;
          const h = live ? .099 : .035;
          box(.026, h, .033, x, -.139 + h / 2, .077, live ? M.ledMint : M.slate);
        }
        break;
      }
      case "serviceKeys": {
        // One brass key leaves the rack for every actual call on this trip.
        const stops = Math.max(0, Math.min(2, Math.round(o.serviceStops ?? (o.toolsOut ? 1 : 0))));
        g.userData.signal = stops;
        for (const [i,x] of [-.093, .093].entries()) {
          const onTrip = i < stops;
          const material = onTrip ? M.slate : M.brass;
          const z = onTrip ? .069 : .11;
          cyl(.036, .036, .014, x, .01, z, material, Math.PI / 2, 0, 0, 12);
          cyl(.013, .013, .018, x, .016, z, M.ink, Math.PI / 2, 0, 0, 10);
          box(.022, .095, .015, x, -.058, z, material);
          box(.042, .018, .016, x+.011, -.09, z, material);
          box(.03, .014, .016, x+.007, -.064, z, material);
          // A broad illuminated tab above an empty hook remains visible
          // from above. Parked keys keep a small ivory label.
          if (onTrip) box(.135, .055, .052, x, .094, .092, M.ledMint);
          else box(.066, .018, .014, x, .095, .082, M.ivory);
        }
        break;
      }
      case "gridPanel": {
        // Industrial electrical mimic cabinet with raised busbars and glowing breaker LEDs.
        frame(0.46, 0.34, 0.052, 0.024, M.iron, M.steel);
        box(0.11, 0.064, 0.026, 0, 0.098, 0.026, M.brass);
        box(0.34, 0.016, 0.016, 0, 0.048, 0.022, M.chrome);
        for (const x of [-0.14, 0, 0.14]) {
          box(0.016, 0.12, 0.016, x, -0.01, 0.022, M.chrome);
          cyl(0.034, 0.038, 0.024, x, -0.088, 0.026, M.steel, Math.PI / 2, 0, 0, 16);
          cyl(0.024, 0.024, 0.02, x, -0.088, 0.036, o.shedding && x === 0.14 ? M.ledRed : M.ledMint, Math.PI / 2, 0, 0, 16);
        }
        break;
      }

      case "toolWall": {
        // Ochre pegboard with steel frame and 4 sculpted 3D wrenches (or dark silhouettes if toolsOut).
        frame(0.46, 0.34, 0.04, 0.02, M.honey, M.iron);
        for (const x of [-0.145, -0.048, 0.048, 0.145]) {
          const toolMat = o.toolsOut ? M.ink : M.chrome;
          const depth = o.toolsOut ? 0.008 : 0.026;
          const z = o.toolsOut ? 0.014 : 0.032;
          box(0.026, 0.175, depth, x, -0.018, z, toolMat);
          cyl(0.034, 0.034, depth, x, 0.072, z, toolMat, Math.PI / 2, 0, 0, 14);
          cyl(0.015, 0.015, depth + 0.006, x, 0.072, z + 0.002, M.honey, Math.PI / 2, 0, 0, 10);
          cyl(0.01, 0.01, 0.026, x, 0.112, 0.024, M.brass, Math.PI / 2, 0, 0, 10);
          if (!o.toolsOut) box(0.034, 0.034, 0.028, x, -0.095, z, M.enamelRed);
        }
        break;
      }

      case "magazines": {
        // Walnut wall magazine rack with brass front rail and 3 glossy tilted magazines.
        box(0.46, 0.024, 0.095, 0, -0.11, 0.052, M.walnut);
        box(0.46, 0.16, 0.016, 0, -0.03, 0.008, M.walnut);
        const magMats = [M.honey, M.ceramicMint, M.enamelRed];
        for (let i = 0; i < 3; i++) {
          const active = i === (o.readingIndex ?? 0);
          const x = (i - 1) * 0.142;
          const y = active ? 0.022 : -0.006;
          const z = active ? 0.062 : 0.044;
          box(0.122, 0.215, 0.022, x, y, z, magMats[i]!, active ? -0.14 : -0.08);
          box(0.094, 0.024, 0.008, x, y + 0.066, z + 0.012, M.ivory, active ? -0.14 : -0.08);
          cyl(0.028, 0.028, 0.01, x, y - 0.006, z + 0.014, M.ink, Math.PI / 2 - (active ? 0.14 : 0.08), 0, 0, 14);
        }
        box(0.48, 0.02, 0.016, 0, -0.042, 0.096, M.brass);
        for (const sx of [-0.228, 0.228]) box(0.022, 0.072, 0.095, sx, -0.068, 0.052, M.walnut);
        break;
      }

      case "cards": {
        // Both glyph and colour change with the actual board, including after reload.
        const state=o.ideaStatus??"empty";
        g.userData.signal=state;
        if(state==="ready"){
          box(.069,.032,.022,.059,-.012,.12,M.ledMint,0,0,-.82);
          box(.128,.032,.022,.11,.015,.122,M.ledMint,0,0,.92);
        }else if(state==="pending"){
          for(const y of [-.075,.075])box(.122,.023,.02,.093,y,.12,M.ledHoney);
          for(const angle of [-.61,.61])box(.019,.161,.019,.093,0,.12,M.ledHoney,0,0,angle);
        }else box(.103,.024,.017,.093,0,.12,M.steel);
        break;
      }

      // === Decorative Wall Art & Lights (12 items) ===
      case "insight": {
        // Gilt shadow-box with sculpted 3D glowing Edison bulb and brass rays.
        frame(0.36, 0.36, 0.048, 0.022, M.navy, M.brass);
        sph(0.068, 0, 0.032, 0.056, M.bulbAmber);
        cyl(0.034, 0.048, 0.052, 0, -0.034, 0.052, M.bulbAmber, 0, 0, 0, 14);
        for (const y of [-0.072, -0.094, -0.114]) {
          cyl(0.036, 0.036, 0.014, 0, y, 0.052, M.brass, 0, 0, 0, 14);
        }
        for (const a of [-1.45, -0.75, 0, 0.75, 1.45]) {
          box(0.014, 0.046, 0.016, Math.sin(a) * 0.108, 0.032 + Math.cos(a) * 0.108, 0.034, M.brass, 0, 0, -a);
        }
        break;
      }

      case "orbit": {
        // 3D brass-bezel astronomical clock with sun sphere, orbit ring & 3 glossy planets.
        cyl(0.178, 0.184, 0.04, 0, 0, 0.02, M.brass, Math.PI / 2, 0, 0, 28);
        cyl(0.152, 0.152, 0.016, 0, 0, 0.039, M.navy, Math.PI / 2, 0, 0, 28);
        add(c.torus(0.114, 0.006, 8, 28), M.brass, 0, 0, 0.052, 0, 0, 0);
        sph(0.03, 0, 0, 0.06, M.bulbAmber);
        for (const [a, col, r] of [[0.3, M.enamelRed, 0.022], [2.3, M.ivory, 0.018], [4.3, M.ceramicMint, 0.024]] as const) {
          sph(r, Math.sin(a) * 0.114, Math.cos(a) * 0.114, 0.058, col);
        }
        box(0.012, 0.098, 0.01, 0.026, 0.036, 0.054, M.brass, 0, 0, -0.62);
        box(0.072, 0.013, 0.01, -0.032, 0.016, 0.058, M.ivory, 0, 0, -0.35);
        break;
      }

      case "mobile": {
        // Sculpted 3D wall rosette, projecting brass arm, balance bar & floating spheres.
        cyl(0.036, 0.04, 0.02, 0, 0.135, 0.01, M.brass, Math.PI / 2, 0, 0, 16);
        box(0.018, 0.018, 0.115, 0, 0.135, 0.066, M.brass);
        cyl(0.012, 0.012, 0.032, 0, 0.122, 0.118, M.iron, 0, 0, 0, 10);
        box(0.38, 0.015, 0.015, 0, 0.095, 0.118, M.brass, 0, 0, 0.14);
        for (const [x, y, mat, r] of [[-0.142, -0.05, M.coral, 0.044], [0, -0.118, M.ceramicMint, 0.05], [0.142, -0.008, M.honey, 0.04]] as const) {
          const topY = 0.095 + Math.tan(0.14) * x;
          cyl(0.004, 0.004, topY - y, x, (topY + y) / 2, 0.118, M.iron, 0, 0, 0, 8);
          sph(r, x, y, 0.118, mat);
        }
        break;
      }

      case "geometry": {
        // Walnut shadow-box Bauhaus relief with stepped coral dome, emerald block & brass bar.
        frame(0.42, 0.34, 0.048, 0.022, M.linen, M.walnut);
        cyl(0.08, 0.086, 0.03, -0.082, 0.038, 0.026, M.enamelRed, Math.PI / 2, 0, 0, 22);
        box(0.145, 0.145, 0.038, 0.062, -0.024, 0.03, M.ceramicMint, 0, 0, Math.PI / 4);
        box(0.31, 0.018, 0.022, 0, -0.086, 0.05, M.brass);
        sph(0.036, 0.125, 0.092, 0.05, M.honey);
        break;
      }

      case "hourglass": {
        // Architectural wall sconce with projecting brass arm and glowing amber glass cones.
        box(0.11, 0.32, 0.022, 0, 0, 0.011, M.iron);
        box(0.024, 0.024, 0.085, 0, 0, 0.054, M.brass);
        cyl(0.052, 0.052, 0.028, 0, 0, 0.092, M.brass, 0, 0, 0, 18);
        for (const sign of [-1, 1] as const) {
          cyl(sign > 0 ? 0.092 : 0.028, sign > 0 ? 0.028 : 0.092, 0.132, 0, sign * 0.078, 0.092, M.bulbAmber, 0, 0, 0, 20);
          cyl(0.096, 0.096, 0.018, 0, sign * 0.148, 0.092, M.brass, 0, 0, 0, 20);
        }
        break;
      }

      case "moon": {
        // Brass shadow-box night sky with sculpted 3D crescent moon & emissive golden stars.
        frame(0.42, 0.34, 0.046, 0.022, M.navy, M.brass);
        cyl(0.105, 0.105, 0.028, -0.038, 0, 0.026, M.ivory, Math.PI / 2, 0, 0, 24);
        cyl(0.092, 0.092, 0.034, 0.008, 0.02, 0.029, M.navy, Math.PI / 2, 0, 0, 24);
        for (const [sx, sy, sr] of [[0.125, 0.085, 0.016], [0.095, -0.082, 0.012], [-0.142, 0.095, 0.014], [0.148, -0.015, 0.01]] as const) {
          sph(sr, sx, sy, 0.036, M.neonGold);
        }
        break;
      }

      case "bookends": {
        // Projecting oak shelf on brackets with glazed ceramic half-dome bookends & 3 thick books.
        box(0.46, 0.024, 0.115, 0, -0.11, 0.06, M.oak);
        for (const bx of [-0.165, 0.165]) {
          box(0.02, 0.066, 0.018, bx, -0.148, 0.014, M.brass);
          box(0.018, 0.018, 0.078, bx, -0.124, 0.046, M.brass);
        }
        for (const x of [-0.145, 0.145]) {
          cyl(0.072, 0.072, 0.048, x, -0.026, 0.062, M.ceramicMint, Math.PI / 2, 0, 0, 18);
          box(0.048, 0.08, 0.056, x > 0 ? x - 0.028 : x + 0.028, -0.062, 0.062, M.ceramicMint);
        }
        const books: readonly [number, number, number, THREE.MeshStandardMaterial][] = [
          [-0.06, 0.19, 0.048, M.enamelRed],
          [0, 0.225, 0.052, M.honey],
          [0.062, 0.205, 0.048, M.teal],
        ];
        for (const [bx, bh, bw, mat] of books) {
          box(bw, bh, 0.088, bx, -0.098 + bh / 2, 0.062, mat);
          box(bw + 0.002, 0.016, 0.09, bx, -0.098 + bh * 0.72, 0.062, M.brass);
        }
        break;
      }

      case "cog": {
        // Thick sculpted 3D brass gear with 12 extruded teeth, dark iron core & axle nut.
        const depth = 0.048;
        cyl(0.145, 0.145, depth, 0, 0, depth / 2, M.brass, Math.PI / 2, 0, 0, 24);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          box(0.046, 0.074, depth, 0.15 * Math.sin(a), 0.15 * Math.cos(a), depth / 2, M.brass, 0, 0, -a);
        }
        cyl(0.112, 0.112, 0.016, 0, 0, depth + 0.002, M.iron, Math.PI / 2, 0, 0, 20);
        cyl(0.058, 0.062, 0.032, 0, 0, depth + 0.014, M.brass, Math.PI / 2, 0, 0, 16);
        cyl(0.028, 0.028, 0.038, 0, 0, depth + 0.022, M.chrome, Math.PI / 2, 0, 0, 6);
        break;
      }

      case "enamel": {
        // Glossy vintage red porcelain enamel sign with rolled ivory lip & brass rivets.
        box(0.46, 0.24, 0.028, 0, 0, 0.014, M.ivory);
        box(0.43, 0.21, 0.018, 0, 0, 0.026, M.enamelRed);
        for (const rx of [-0.19, 0.19]) {
          for (const ry of [-0.08, 0.08]) cyl(0.012, 0.012, 0.016, rx, ry, 0.034, M.brass, Math.PI / 2, 0, 0, 10);
        }
        for (const x of [-0.095, 0, 0.095]) {
          for (const s of [-1, 1] as const) {
            box(0.034, 0.098, 0.014, x, s * 0.034, 0.038, M.ivory, 0, 0, s * 0.72);
          }
        }
        break;
      }

      case "patent": {
        // Slate metal frame with blueprint indigo sheet and raised 3D technical schematic.
        frame(0.35, 0.40, 0.042, 0.02, M.navy, M.steel);
        // Subtle blueprint grid rules
        box(0.26, 0.006, 0.008, 0, -0.068, 0.014, M.slate);
        box(0.26, 0.006, 0.008, 0, 0.125, 0.014, M.slate);
        // Twin clean technical gear/lens rings joined by a horizontal drafting bridge
        for (const x of [-0.074, 0.074]) {
          add(c.torus(0.046, 0.008, 8, 22), M.ivory, x, 0.038, 0.026, 0, 0, 0);
          cyl(0.012, 0.012, 0.014, x, 0.038, 0.026, M.brass, Math.PI / 2, 0, 0, 12);
          box(0.01, 0.056, 0.01, x, -0.032, 0.022, M.ivory);
        }
        box(0.058, 0.012, 0.012, 0, 0.038, 0.026, M.chrome);
        box(0.18, 0.012, 0.012, 0, -0.062, 0.022, M.chrome);
        box(0.24, 0.028, 0.014, 0, -0.118, 0.024, M.mint);
        break;
      }

      case "factoryClock": {
        // Heavy 3D cast-iron gear-bezel wall clock with brass pips & red second hand.
        cyl(0.155, 0.16, 0.056, 0, 0, 0.028, M.iron, Math.PI / 2, 0, 0, 24);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          box(0.042, 0.064, 0.048, 0.15 * Math.sin(a), 0.15 * Math.cos(a), 0.024, M.iron, 0, 0, -a);
        }
        cyl(0.128, 0.128, 0.018, 0, 0, 0.054, M.ivory, Math.PI / 2, 0, 0, 24);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          box(0.016, 0.026, 0.012, 0.105 * Math.sin(a), 0.105 * Math.cos(a), 0.062, M.brass, 0, 0, -a);
        }
        box(0.018, 0.11, 0.012, 0.022, 0.04, 0.066, M.red, 0, 0, -0.45);
        box(0.024, 0.088, 0.014, -0.028, 0.022, 0.07, M.ink, 0, 0, 0.96);
        cyl(0.018, 0.018, 0.022, 0, 0, 0.072, M.brass, Math.PI / 2, 0, 0, 12);
        break;
      }

      case "cageLight": {
        // Real 3D industrial bulkhead sconce with glowing amber glass dome & wire cage.
        cyl(0.105, 0.115, 0.028, 0, 0, 0.014, M.iron, Math.PI / 2, 0, 0, 20);
        box(0.18, 0.28, 0.026, 0, 0, 0.013, M.iron);
        // Projecting amber glass globe
        cyl(0.072, 0.072, 0.145, 0, 0, 0.06, M.bulbAmber, 0, 0, 0, 18);
        sph(0.072, 0, 0.072, 0.06, M.bulbAmber);
        sph(0.072, 0, -0.072, 0.06, M.bulbAmber);
        // Dark-iron protective wire guard cage wrapping outside the glass
        for (const gy of [-0.078, 0, 0.078]) {
          add(c.torus(0.082, 0.008, 8, 18), M.iron, 0, gy, 0.06, Math.PI / 2, 0, 0);
        }
        for (const gx of [-0.064, 0, 0.064]) {
          box(0.012, 0.255, 0.012, gx, 0, gx === 0 ? 0.142 : 0.115, M.iron);
        }
        break;
      }

      // === Classic Wall Items (6 items) ===
      case "map": {
        frame(p.width, p.height, 0.036, 0.02, M.ivory, M.teal);
        box(0.46, 0.03, 0.012, 0, 0.132, 0.02, M.teal);
        for (const [x, y, w, h, col] of [
          [-0.168, 0.044, 0.12, 0.08, M.mint],
          [0.125, 0.044, 0.20, 0.08, M.teal],
          [-0.142, -0.086, 0.17, 0.095, M.honey],
          [0.168, -0.086, 0.114, 0.098, M.mint],
        ] as const) {
          box(w, h, 0.012, x, y, 0.02, col);
        }
        box(0.026, 0.115, 0.014, -0.044, 0.048, 0.024, M.coral);
        box(0.14, 0.024, 0.014, 0.015, -0.021, 0.024, M.coral);
        box(0.026, 0.10, 0.014, 0.075, -0.058, 0.024, M.coral);
        sph(0.022, 0.075, -0.108, 0.034, M.enamelRed);
        break;
      }

      case "clock": {
        const sterileClock = CLEANROOM_TYPES.has(o.roomType);
        const rimMat = sterileClock ? M.steel : M.brass;
        cyl(0.14, 0.145, 0.034, 0, 0, 0.017, rimMat, Math.PI / 2, 0, 0, 20);
        cyl(0.118, 0.118, 0.018, 0, 0, 0.028, M.ivory, Math.PI / 2, 0, 0, 20);
        box(0.014, 0.068, 0.01, -0.02, 0.022, 0.04, M.ink, 0, 0, 0.85);
        box(0.011, 0.088, 0.01, 0.028, 0.026, 0.042, M.ink, 0, 0, -0.82);
        cyl(0.015, 0.015, 0.018, 0, 0, 0.044, M.coral, Math.PI / 2, 0, 0, 10);
        break;
      }

      case "board": {
        frame(p.width, p.height, 0.036, 0.028, c.mat("#c99d6e", 0.94), M.oak);
        const notes: readonly [number, number, string, number][] = [
          [-0.16, 0.06, "#f7dc88", -0.06],
          [-0.01, 0.07, "#9ed1be", 0.04],
          [0.16, 0.05, "#faf6ea", -0.03],
          [-0.09, -0.07, "#efa489", 0.07],
          [0.10, -0.07, "#f7dc88", -0.05],
        ];
        for (const [nx, ny, col, rot] of notes) {
          box(0.11, 0.112, 0.009, nx, ny, 0.019, c.mat(col, 0.85), 0, 0, rot);
        }
        break;
      }

      case "botanical": {
        frame(p.width, p.height, 0.034, 0.024, M.ivory, M.oak);
        box(0.016, 0.22, 0.01, 0, -0.02, 0.018, c.mat("#54724f", 0.8));
        break;
      }

      case "sop": {
        frame(p.width, p.height, 0.034, 0.022, c.mat("#f6faf9", 0.35), M.steel);
        box(p.width - 0.10, 0.048, 0.01, 0, 0.108, 0.018, M.teal);
        for (const [ly, col] of [[0.03, "#4f9a78"], [-0.035, "#8da4ab"], [-0.10, "#d4a046"]] as const) {
          box(p.width - 0.16, 0.022, 0.009, 0, ly, 0.018, c.mat(col, 0.55));
        }
        break;
      }

      case "poster": {
        frame(p.width, p.height, 0.032, 0.022, M.ivory, c.mat("#31544d", 0.65));
        box(p.width - 0.10, 0.052, 0.01, 0, 0.105, 0.018, c.mat("#3f8b72", 0.72));
        for (const [bx, bh, col] of [[-0.08, 0.08, "#e3b358"], [0, 0.125, "#4c969f"], [0.08, 0.095, "#cf7456"]] as const) {
          box(0.058, bh, 0.01, bx, -0.095 + bh / 2, 0.018, c.mat(col, 0.72));
        }
        break;
      }

      default: {
        const _exhaustive: never = p.kind;
        void _exhaustive;
      }
    }

    addInlay(g, p.kind, wallParts);
    // Some original frame widths exceed the slot reserved by the wall planner.
    // Fit the whole relief, including hooks, to keep adjacent purchases apart.
    if (Object.hasOwn(wallParts, p.kind)) {
      const bounds = new THREE.Box3().setFromObject(g, true);
      const halfWidth = Math.max(bounds.max.x - g.position.x, g.position.x - bounds.min.x);
      const halfHeight = Math.max(bounds.max.y - g.position.y, g.position.y - bounds.min.y);
      const fit = Math.min(1, p.width / (2 * halfWidth), p.height / (2 * halfHeight));
      g.scale.set(fit, fit, 1);
    }
    batchStaticTree(g, "wall-decor-batch");
    finishDecor(g);
    if (p.ownedIndex !== undefined) g.userData.ownedIndex = p.ownedIndex;
    return g;
  };
}

export function createWallDecorPreview(kind: WallDecorKind, o: RoomDecorOptions, valid: boolean) {
  const target = wallModelFactory(o)({
    kind, ...wallDecorDim(kind), side: "N", inside: 1, x: 0, y: 0,
  });
  target.position.set(0, 0, 0);
  return decorGhost(target, valid);
}

/** Build a translucent tinted 3D ghost preview for dragging floor decor in the scene. */
export function createFloorDecorPreview(
  decorId: RoomDecorId,
  roomType: string,
  valid: boolean,
): { root: THREE.Group; dispose(): void } | null {
  const { floorProps } = createRoomDecor({
    roomType,
    width: 4,
    depth: 4,
    height: 2,
    occupied: [],
    windows: false,
    extraDecor: [decorId],
    manualPoses: { 0: { x: 2, z: 2, turn: 0 } },
  });
  const target = floorProps.find((p) => p.userData.ownedIndex === 0);
  if (!target) return null;
  target.position.set(0, 0, 0);
  target.rotation.set(0, 0, 0);
  return decorGhost(target, valid);
}

// Preview models are created with their own cache, independent of the installed props.
function decorGhost(target: THREE.Group, valid: boolean) {
  const ownedGeos = new Set<THREE.BufferGeometry>();
  const ownedMats = new Set<THREE.Material>();
  const tint = new THREE.Color(valid ? 0x2f9869 : 0xc95e58);
  target.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.castShadow = false;
      node.receiveShadow = false;
      ownedGeos.add(node.geometry);
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
        ownedMats.add(mat);
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.transparent = true;
          mat.opacity = .82;
          mat.emissive.copy(tint);
          mat.emissiveIntensity = .25;
          mat.depthWrite = false;
        }
      }
    }
  });
  const root = new THREE.Group();
  root.name = "aurelia-decor-move-ghost";
  root.add(target);
  return {
    root,
    dispose() {
      root.removeFromParent();
      root.traverse(node => { if (node instanceof THREE.InstancedMesh) node.dispose(); });
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
      root.clear();
    },
  };
}
