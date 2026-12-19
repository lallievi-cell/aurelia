import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { RoomSide, ShellDoor } from "./roomEnvelope.ts";
import { wallSpans, WALL_THICKNESS, SHELL_SIDES } from "./roomEnvelope.ts";
import { roomCharacter } from "./roomCharacter.ts";
import { roomSignPlan } from "./roomSignage.ts";
import { batchStaticTree } from "./staticBatch.ts";
import { decorDef, decorZoneBlock, type RoomDecorId } from "../engine/roomComfort.ts";

export type DecorFootprint = { x: number; z: number; width: number; depth: number };
export type FloorDecorKind = "plant" | "cooler" | "bins" | "lamp" | "bookshelf";
export type WallDecorKind = "clock" | "board" | "poster" | "botanical" | "sop";

export type FloorDecorPlacement = {
  kind: FloorDecorKind;
  x: number;
  z: number;
  rotation: number;
  bounds: DecorFootprint;
};

export type WallDecorPlacement = {
  kind: WallDecorKind;
  side: RoomSide;
  x: number;
  y: number;
  width: number;
  height: number;
  inside: 1 | -1;
};

export type RoomDecorOptions = {
  roomType: string;
  width: number;
  depth: number;
  height: number;
  door?: ShellDoor;
  occupied: readonly DecorFootprint[];
  windows: boolean;
  /** Optional player-purchased decor IDs (M3.2c.2) rendered directly inside the room. */
  extraDecor?: readonly RoomDecorId[];
};

const FLOOR = 0.16;
const CORNER_MARGIN = WALL_THICKNESS + 0.08;

const PROP_SIZE: Record<FloorDecorKind, { w: number; d: number }> = {
  plant: { w: 0.48, d: 0.48 },
  cooler: { w: 0.42, d: 0.40 },
  bins: { w: 0.56, d: 0.34 },
  lamp: { w: 0.38, d: 0.38 },
  bookshelf: { w: 0.72, d: 0.32 },
};

const DECOR_TO_FLOOR: Partial<Record<RoomDecorId, FloorDecorKind>> = {
  "pianta-ulivo": "plant",
  "lampada-ottone": "lamp",
  "libreria-bassa": "bookshelf",
  "carrello-ordine": "bins",
};

const DECOR_TO_WALL: Partial<Record<RoomDecorId, WallDecorKind>> = {
  "stampa-botanica": "botanical",
  "targa-qualita": "sop",
};

const ROOM_FLOOR_PROPS: Partial<Record<string, readonly FloorDecorKind[]>> = {
  // Non-classified office & hospitality areas: leave corner room for player-purchased decor.
  hq: ["plant", "cooler"],
  lounge: ["plant", "cooler"],
  canteen: ["plant", "bins"],
  regulatory: ["plant", "cooler"],
  // Labs, GMP production, sterile suites, gowning & utilities: strictly NO soil plants
  // and NO open drinks/water coolers (GMP Annex 1 contamination control).
  pilot: ["bins"],
  qc: ["bins"],
  discovery: ["bins"],
  stability: ["bins"],
  preclinical: ["bins"],
  plant: ["bins"],
  sterile: ["bins"],
  gown: ["bins"],
  warehouse: ["bins"],
  pack: ["bins"],
  shipping: ["bins"],
  cold: ["bins"],
  quarantine: ["bins"],
  power: ["bins"],
  water: ["bins"],
  phase1: ["cooler", "bins"],
  phase23: ["cooler", "bins"],
};

const ROOM_WALL_PROPS: Partial<Record<string, readonly WallDecorKind[]>> = {
  // Corkboards (wood/paper dust) stay strictly out of labs, GMP, sterile & gowning.
  hq: ["clock", "board"],
  lounge: ["clock", "board"],
  canteen: ["clock", "board"],
  regulatory: ["clock", "board"],
  warehouse: ["board", "poster"],
  shipping: ["board", "poster"],
  pilot: ["clock", "poster"],
  qc: ["clock", "poster"],
  discovery: ["clock", "poster"],
  stability: ["clock", "poster"],
  pack: ["clock", "poster"],
  plant: ["clock", "poster"],
  sterile: ["clock", "poster"],
  preclinical: ["clock", "poster"],
  phase1: ["clock", "poster"],
  phase23: ["clock", "poster"],
  cold: ["poster"],
  quarantine: ["poster"],
  gown: ["poster"],
  power: ["poster"],
  water: ["poster"],
};

// Woven fabric rugs strictly in office/hospitality; cleanroom/lab zones get
// authentic blue/teal adhesive tacky-mats at thresholds (no shedding fibers!).
const ROOM_MAT_COLOR: Partial<Record<string, { base: string; stripe: string; tacky?: true }>> = {
  hq: { base: "#5f7d6e", stripe: "#c8a363" },
  lounge: { base: "#b47353", stripe: "#f0e3c7" },
  canteen: { base: "#4d827a", stripe: "#e7bf77" },
  regulatory: { base: "#5f7d6e", stripe: "#c8a363" },
  pilot: { base: "#6fa6ba", stripe: "#dceef4", tacky: true },
  plant: { base: "#629bb0", stripe: "#d7ebf2", tacky: true },
  sterile: { base: "#5c9cb5", stripe: "#eef7fa", tacky: true },
  qc: { base: "#7098ad", stripe: "#e1edf2", tacky: true },
  discovery: { base: "#6f9f9c", stripe: "#e2f0ef", tacky: true },
  gown: { base: "#5b98af", stripe: "#e6f3f7", tacky: true },
};

const CLEANROOM_TYPES = new Set([
  "pilot", "plant", "sterile", "qc", "discovery", "stability", "preclinical", "gown",
]);

function overlaps(a: DecorFootprint, b: DecorFootprint, pad = 0.06): boolean {
  return (
    Math.abs(a.x - b.x) < (a.width + b.width) / 2 + pad &&
    Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 + pad
  );
}

function doorReservation(width: number, depth: number, door?: ShellDoor): DecorFootprint | null {
  if (!door) return null;
  const h = door.side === "N" || door.side === "S";
  return {
    x: h ? door.offset : (door.side === "W" ? -1 : 1) * (width / 2 - 1.2),
    z: h ? (door.side === "N" ? -1 : 1) * (depth / 2 - 1.2) : door.offset,
    width: 2.4,
    depth: 2.4,
  };
}

/** Deterministic pure corner-prop planner. Zero overlap with walls, door tile,
 * station reservations, placed starter furniture or physical equipment bounds. */
export function planRoomDecor(o: RoomDecorOptions): FloorDecorPlacement[] {
  const baseWanted = ROOM_FLOOR_PROPS[o.roomType] ?? ["bins"];
  const extraFloor: FloorDecorKind[] = [];
  for (const id of o.extraDecor ?? []) {
    const def = decorDef(id);
    if (!def || decorZoneBlock(o.roomType, def)) continue;
    const fk = DECOR_TO_FLOOR[id];
    if (fk) extraFloor.push(fk);
  }
  const wanted = [...baseWanted, ...extraFloor];
  const doorTile = doorReservation(o.width, o.depth, o.door);
  const placed: FloorDecorPlacement[] = [];
  const usedOccupied: DecorFootprint[] = [...o.occupied];

  // Try all 4 corners in a warm back-to-front order (NW, NE, SW, SE), preferring
  // back corners first so cutaway visibility frames plants and coolers naturally.
  const corners: readonly { sx: -1 | 1; sz: -1 | 1; rot: number }[] = [
    { sx: -1, sz: -1, rot: Math.PI / 4 },
    { sx: 1, sz: -1, rot: -Math.PI / 4 },
    { sx: -1, sz: 1, rot: (3 * Math.PI) / 4 },
    { sx: 1, sz: 1, rot: -(3 * Math.PI) / 4 },
  ];

  // Wall-hugging offsets near corners if exact corner is taken by cabinetry.
  const candidateSpots = (kind: FloorDecorKind): { x: number; z: number; rot: number; w: number; d: number }[] => {
    const s = PROP_SIZE[kind];
    const out: { x: number; z: number; rot: number; w: number; d: number }[] = [];
    for (const c of corners) {
      out.push({
        x: c.sx * (o.width / 2 - CORNER_MARGIN - s.w / 2),
        z: c.sz * (o.depth / 2 - CORNER_MARGIN - s.d / 2),
        rot: kind === "plant" ? c.rot : c.sz === -1 ? 0 : Math.PI,
        w: s.w,
        d: s.d,
      });
    }
    // Secondary wall slots along perimeter bays (stays clear of centerlines & doors).
    const offsets: number[] = [];
    for (let x = -o.width / 2 + CORNER_MARGIN + s.w / 2; x <= o.width / 2 - CORNER_MARGIN - s.w / 2; x += 0.55) {
      offsets.push(Number(x.toFixed(2)));
    }
    for (const zSide of [-1, 1] as const) {
      for (const x of offsets) {
        out.push({
          x,
          z: zSide * (o.depth / 2 - CORNER_MARGIN - s.d / 2),
          rot: zSide === -1 ? 0 : Math.PI,
          w: s.w,
          d: s.d,
        });
      }
    }
    const zOffsets: number[] = [];
    for (let z = -o.depth / 2 + CORNER_MARGIN + s.w / 2; z <= o.depth / 2 - CORNER_MARGIN - s.w / 2; z += 0.55) {
      zOffsets.push(Number(z.toFixed(2)));
    }
    for (const xSide of [-1, 1] as const) {
      for (const z of zOffsets) {
        out.push({
          x: xSide * (o.width / 2 - CORNER_MARGIN - s.d / 2),
          z,
          rot: xSide === -1 ? Math.PI / 2 : -Math.PI / 2,
          w: s.d,
          d: s.w,
        });
      }
    }
    return out;
  };

  for (const kind of wanted) {
    const spots = candidateSpots(kind);
    for (const spot of spots) {
      const bounds: DecorFootprint = { x: spot.x, z: spot.z, width: spot.w, depth: spot.d };
      if (Math.abs(spot.x) + spot.w / 2 > o.width / 2 - WALL_THICKNESS - 0.04) continue;
      if (Math.abs(spot.z) + spot.d / 2 > o.depth / 2 - WALL_THICKNESS - 0.04) continue;
      if (doorTile && overlaps(bounds, doorTile, 0.08)) continue;
      if (usedOccupied.some((occ) => overlaps(bounds, occ, 0.06))) continue;
      // Avoid crowding identical props (e.g. twin plants right beside each other).
      if (kind === "plant" && placed.some((prev) => prev.kind === "plant" && Math.hypot(prev.x - spot.x, prev.z - spot.z) < 1.35)) continue;
      placed.push({ kind, x: spot.x, z: spot.z, rotation: spot.rot, bounds });
      usedOccupied.push(bounds);
      break;
    }
  }
  return placed;
}

/** Deterministic pure wall-prop planner. Every item stays strictly inside a solid
 * wall bay or wide window pier, never crossing doors or window glazing. */
export function planWallDecor(o: RoomDecorOptions): WallDecorPlacement[] {
  const baseWanted = ROOM_WALL_PROPS[o.roomType] ?? ["clock"];
  const extraWall: WallDecorKind[] = [];
  for (const id of o.extraDecor ?? []) {
    const def = decorDef(id);
    if (!def || decorZoneBlock(o.roomType, def)) continue;
    const wk = DECOR_TO_WALL[id];
    if (wk) extraWall.push(wk);
  }
  const wanted = [...baseWanted, ...extraWall];
  const profile = roomCharacter(o.roomType);
  const windowsOn = o.windows && (profile?.windows ?? true);
  const signs = roomSignPlan(o.width, o.depth, o.height, o.door?.side);
  const slots: { side: RoomSide; x: number; y: number; maxW: number; inside: 1 | -1; pier: boolean }[] = [];

  for (const side of SHELL_SIDES) {
    // Never place clocks, boards or posters on the door wall where room signage hangs.
    if (o.door?.side === side) continue;
    const horizontal = side === "N" || side === "S";
    const length = horizontal ? o.width : o.depth;
    const inside: 1 | -1 = side === "N" || side === "E" ? 1 : -1;
    const spans = wallSpans(length, undefined);
    for (const span of spans) {
      const size = span.end - span.start;
      const bays = Math.max(1, Math.ceil(size / 2.4));
      for (let j = 0; j < bays; j++) {
        const bw = size / bays;
        const bx = span.start + (j + 0.5) * bw;
        const hasWindow = windowsOn && bw >= 1.15 && o.height >= 1.45;
        if (hasWindow) {
          const winW = bw * 0.64;
          const flank = (bw - winW) / 2;
          // Merged solid inter-bay pier between two adjacent windows (width = 2 * flank).
          if (j < bays - 1 && flank * 2 >= 0.50 && o.height >= 1.48) {
            slots.push({
              side,
              x: span.start + (j + 1) * bw,
              y: 0.99,
              maxW: flank * 2 - 0.08,
              inside,
              pier: false,
            });
          }
          // Outer solid window pier accommodates clocks cleanly.
          if (flank >= 0.34 && o.height >= 1.48) {
            slots.push({
              side,
              x: bx + (winW / 2 + flank / 2),
              y: 1.08,
              maxW: flank - 0.06,
              inside,
              pier: true,
            });
          }
        } else if (bw >= 0.85 && o.height >= 1.45) {
          slots.push({
            side,
            x: bx,
            y: 1.06,
            maxW: Math.min(0.82, bw - 0.24),
            inside,
            pier: false,
          });
        }
      }
    }
  }

  // Prefer N and W walls (most often visible in default isometric camera angle).
  const sideScore = (s: RoomSide) => ({ N: 0, W: 1, E: 2, S: 3 }[s]);
  slots.sort((a, b) => Number(a.pier) - Number(b.pier) || sideScore(a.side) - sideScore(b.side));

  const out: WallDecorPlacement[] = [];
  const usedKeys = new Set<string>();
  const usedSides = new Set<RoomSide>();

  for (const kind of wanted) {
    const dim =
      kind === "clock"
        ? { w: 0.28, h: 0.28 }
        : kind === "board" || kind === "sop"
          ? { w: 0.58, h: 0.40 }
          : { w: 0.44, h: 0.38 };

    // Clocks look crisp on piers or solid panels; boards/posters need solid panels.
    const slot = slots.find((sl) => {
      const key = `${sl.side}:${sl.x.toFixed(2)}`;
      if (usedKeys.has(key)) return false;
      if (usedSides.has(sl.side) && slots.some((alt) => !usedSides.has(alt.side) && alt.maxW >= dim.w && (kind === "clock" || !alt.pier))) return false;
      if (kind !== "clock" && sl.pier) return false;
      const py = kind === "clock" ? Math.min(1.16, o.height - 0.30) : sl.y;
      if (signs.some((sg) => sg.side === sl.side && Math.abs(sl.x) < sg.width / 2 + dim.w / 2 + 0.08 && py + dim.h / 2 > sg.y - 0.14)) return false;
      return sl.maxW >= dim.w && py + dim.h / 2 <= o.height - 0.14;
    });
    if (!slot) continue;
    usedKeys.add(`${slot.side}:${slot.x.toFixed(2)}`);
    usedSides.add(slot.side);
    out.push({
      kind,
      side: slot.side,
      x: slot.x,
      y: kind === "clock" ? Math.min(1.16, o.height - 0.30) : slot.y,
      width: dim.w,
      height: dim.h,
      inside: slot.inside,
    });
  }
  return out;
}

/** Single-source-of-truth physical fit check: returns true only if adding
 * `candidate` actually produces one more placed floor/wall prop in the room. */
export function decorFitsInRoom(o: RoomDecorOptions, candidate: RoomDecorId): boolean {
  const def = decorDef(candidate);
  if (!def || decorZoneBlock(o.roomType, def)) return false;
  const nextOpts: RoomDecorOptions = { ...o, extraDecor: [...(o.extraDecor ?? []), candidate] };
  if (def.placement === "floor") {
    return planRoomDecor(nextOpts).length > planRoomDecor(o).length;
  }
  return planWallDecor(nextOpts).length > planWallDecor(o).length;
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
    blob(r: number): THREE.BufferGeometry {
      const k = `bl:${r}`;
      let g = geos.get(k);
      if (!g) {
        g = new THREE.IcosahedronGeometry(r, 1);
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

    if (p.kind === "plant") {
      // Mediterranean terracotta pot with soft olive/ficus crown.
      add(c.cyl(0.16, 0.115, 0.25, 12), c.mat("#bf6f4c", 0.84), 0, 0.125, 0);
      add(c.cyl(0.175, 0.168, 0.048, 12), c.mat("#cc7e5b", 0.8), 0, 0.255, 0);
      add(c.cyl(0.145, 0.145, 0.018, 10), c.mat("#523e31", 0.96), 0, 0.268, 0);
      add(c.cyl(0.022, 0.032, 0.36, 8), c.mat("#73563e", 0.9), 0, 0.42, 0, 0.06, -0.04);
      add(c.blob(0.155), c.mat("#5c855d", 0.86), 0, 0.62, 0, 0, 0, 1.05, 0.86, 1.02);
      add(c.blob(0.115), c.mat("#729e6c", 0.84), 0.10, 0.68, 0.04, 0, 0, 1.0, 0.88, 0.96);
      add(c.blob(0.105), c.mat("#85b07a", 0.82), -0.09, 0.72, -0.03, 0, 0, 0.95, 0.85, 0.95);
    } else if (p.kind === "cooler") {
      // Crisp ivory water dispenser with aqua glass carboy & cup stack.
      add(c.rbox(0.32, 0.54, 0.29, 0.028), c.mat("#f2ede0", 0.72), 0, 0.27, 0);
      add(c.rbox(0.28, 0.03, 0.12, 0.008), c.mat("#35685f", 0.6), 0, 0.42, 0.115);
      add(c.rbox(0.20, 0.11, 0.02, 0.006), c.mat("#d8dfd6", 0.78), 0, 0.49, 0.145);
      add(c.rbox(0.035, 0.04, 0.035, 0.006), c.mat("#c7604c", 0.55), -0.055, 0.49, 0.16);
      add(c.rbox(0.035, 0.04, 0.035, 0.006), c.mat("#4b99b0", 0.55), 0.055, 0.49, 0.16);
      // Translucent aqua water jug on top collar.
      add(c.cyl(0.125, 0.125, 0.04, 12), c.mat("#d9d5c5", 0.7), 0, 0.56, 0);
      add(c.cyl(0.122, 0.122, 0.28, 12), c.mat("#8fd0dc", 0.25, 0.05, 0.76), 0, 0.72, 0);
      add(c.cyl(0.075, 0.122, 0.07, 12), c.mat("#8fd0dc", 0.25, 0.05, 0.76), 0, 0.895, 0);
      add(c.cyl(0.045, 0.045, 0.04, 10), c.mat("#3c84a8", 0.5), 0, 0.94, 0);
      // Stacked paper cups on right side.
      add(c.cyl(0.032, 0.024, 0.09, 8), c.mat("#fbf8ef", 0.85), 0.165, 0.44, 0.02);
      add(c.cyl(0.034, 0.034, 0.015, 8), c.mat("#d9b974", 0.7), 0.165, 0.49, 0.02);
    } else if (p.kind === "lamp") {
      // Warm brass floor lamp with cream linen drum shade.
      add(c.cyl(0.14, 0.155, 0.04, 14), c.mat("#a88342", 0.38, 0.42), 0, 0.02, 0);
      add(c.cyl(0.018, 0.022, 0.96, 10), c.mat("#c7a055", 0.36, 0.45), 0, 0.50, 0);
      const shadeMat = new THREE.MeshStandardMaterial({ color: "#faf1d6", emissive: "#f5d78e", emissiveIntensity: 0.24, roughness: 0.78 });
      const shade = new THREE.Mesh(c.cyl(0.135, 0.175, 0.24, 16), shadeMat);
      shade.position.set(0, 1.02, 0);
      shade.castShadow = true;
      g.add(shade);
      add(c.cyl(0.032, 0.032, 0.025, 10), c.mat("#b8914b", 0.4, 0.4), 0, 1.15, 0);
    } else if (p.kind === "bookshelf") {
      // Low oak bookcase with colorful spines (offices & common rooms only).
      add(c.rbox(0.68, 0.62, 0.26, 0.018), c.mat("#a87e52", 0.8), 0, 0.31, 0);
      add(c.rbox(0.72, 0.045, 0.29, 0.012), c.mat("#eae5d7", 0.74), 0, 0.642, 0);
      for (const y of [0.18, 0.43]) {
        add(c.rbox(0.60, 0.16, 0.02, 0.004), c.mat("#6f5236", 0.86), 0, y, 0.125);
        const books: readonly [number, string, number][] = [
          [-0.22, "#3c7a69", 0.14],
          [-0.14, "#c98b3f", 0.13],
          [-0.06, "#5d7fa0", 0.15],
          [0.03, "#b8624b", 0.13],
          [0.12, "#d8bc78", 0.145],
          [0.21, "#4f6d63", 0.135],
        ];
        for (const [bx, col, bh] of books) {
          add(c.rbox(0.062, bh, 0.18, 0.008), c.mat(col, 0.78), bx, y - 0.075 + bh / 2, 0.045);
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
        add(c.rbox(0.235, 0.048, 0.255, 0.016), c.mat(lid, 0.56), bx, 0.382, 0);
        add(c.rbox(0.11, 0.02, 0.045, 0.006), c.mat("#2f4a44", 0.58), bx, 0.412, 0.06);
      }
    }
    batchStaticTree(g, "decor-batch");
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
    if (matStyle.tacky) {
      const frame = new THREE.Mesh(c.rbox(1.06, 0.01, 0.44, 0.004), c.mat(matStyle.stripe, 0.52));
      frame.receiveShadow = true;
      mat.add(frame);
      const pad = new THREE.Mesh(c.rbox(0.96, 0.013, 0.36, 0.003), c.mat(matStyle.base, 0.38));
      pad.position.y = 0.001;
      pad.receiveShadow = true;
      mat.add(pad);
    } else {
      const body = new THREE.Mesh(c.rbox(1.04, 0.014, 0.42, 0.006), c.mat(matStyle.base, 0.94));
      body.receiveShadow = true;
      mat.add(body);
      const stripe = new THREE.Mesh(c.rbox(0.92, 0.016, 0.052, 0.004), c.mat(matStyle.stripe, 0.9));
      stripe.position.set(0, 0.001, 0.13);
      stripe.receiveShadow = true;
      mat.add(stripe);
      const stripe2 = stripe.clone();
      stripe2.position.z = -0.13;
      mat.add(stripe2);
    }
  }

  return { floorProps, mat };
}

/** Attaches wall clocks, cork noticeboards and cleanroom/safety posters directly
 * into each envelope wall's cutaway `upper` group so props disappear seamlessly
 * with their wall when rotating the camera. */
export function attachWallDecor(envelopeRoot: THREE.Group, o: RoomDecorOptions): number {
  const placements = planWallDecor(o);
  if (!placements.length) return 0;
  const c = makeCache();
  let count = 0;

  for (const p of placements) {
    const wall = envelopeRoot.getObjectByName(`envelope-${p.side}`);
    const upper = wall?.getObjectByName("upper");
    if (!upper) continue;

    const g = new THREE.Group();
    g.name = `aurelia-wall-${p.kind}`;
    g.position.set(p.x, p.y, p.inside * (WALL_THICKNESS / 2 + 0.014));
    if (p.inside < 0) g.rotation.y = Math.PI;

    if (p.kind === "clock") {
      // Brass-rimmed enamel clock in offices; flush stainless bezel in cleanrooms/labs.
      const sterileClock = CLEANROOM_TYPES.has(o.roomType);
      const rim = new THREE.Mesh(
        c.cyl(0.145, 0.145, 0.028, 18),
        c.mat(sterileClock ? "#b6c5c8" : "#c8a258", sterileClock ? 0.36 : 0.42, sterileClock ? 0.45 : 0.35),
      );
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
      const face = new THREE.Mesh(c.cyl(0.122, 0.122, 0.032, 18), c.mat("#faf6ea", 0.72));
      face.rotation.x = Math.PI / 2;
      face.position.z = 0.002;
      g.add(face);
      const h1 = new THREE.Mesh(c.rbox(0.014, 0.068, 0.012, 0.003), c.mat("#22403a", 0.5));
      h1.position.set(-0.02, 0.022, 0.02);
      h1.rotation.z = 0.85;
      g.add(h1);
      const h2 = new THREE.Mesh(c.rbox(0.011, 0.088, 0.012, 0.003), c.mat("#22403a", 0.5));
      h2.position.set(0.028, 0.026, 0.021);
      h2.rotation.z = -0.82;
      g.add(h2);
      const pin = new THREE.Mesh(c.cyl(0.016, 0.016, 0.018, 10), c.mat("#c96b4e", 0.5));
      pin.rotation.x = Math.PI / 2;
      pin.position.z = 0.022;
      g.add(pin);
    } else if (p.kind === "board") {
      // Framed oak corkboard with colorful pinned notes.
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.024, 0.008), c.mat("#a67d52", 0.8));
      g.add(frame);
      const cork = new THREE.Mesh(c.rbox(p.width - 0.06, p.height - 0.06, 0.028, 0.004), c.mat("#c99d6e", 0.94));
      cork.position.z = 0.002;
      g.add(cork);
      const notes: readonly [number, number, string, number][] = [
        [-0.16, 0.06, "#f7dc88", -0.06],
        [-0.01, 0.07, "#9ed1be", 0.04],
        [0.16, 0.05, "#faf6ea", -0.03],
        [-0.09, -0.07, "#efa489", 0.07],
        [0.10, -0.07, "#f7dc88", -0.05],
      ];
      for (const [nx, ny, col, rot] of notes) {
        const note = new THREE.Mesh(c.rbox(0.11, 0.115, 0.008, 0.002), c.mat(col, 0.85));
        note.position.set(nx, ny, 0.018);
        note.rotation.z = rot;
        g.add(note);
      }
    } else if (p.kind === "botanical") {
      // Framed Mediterranean herbarium botanical print (offices/common rooms only).
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.024, 0.008), c.mat("#9f7649", 0.76));
      g.add(frame);
      const paper = new THREE.Mesh(c.rbox(p.width - 0.055, p.height - 0.055, 0.028, 0.003), c.mat("#fbf6e8", 0.84));
      paper.position.z = 0.002;
      g.add(paper);
      const stem = new THREE.Mesh(c.rbox(0.016, 0.22, 0.009, 0.002), c.mat("#54724f", 0.8));
      stem.position.set(0, -0.02, 0.017);
      g.add(stem);
      for (const [lx, ly, rz] of [[-0.055, 0.02, 0.65], [0.055, 0.04, -0.62], [-0.048, -0.05, 0.75], [0.05, -0.04, -0.72]] as const) {
        const leaf = new THREE.Mesh(c.rbox(0.095, 0.04, 0.009, 0.012), c.mat("#6f9a69", 0.78));
        leaf.position.set(lx, ly, 0.018);
        leaf.rotation.z = rz;
        g.add(leaf);
      }
    } else if (p.kind === "sop") {
      // Wipeable stainless-steel GMP SOP whiteboard (safe in labs & cleanrooms).
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.022, 0.006), c.mat("#aebec2", 0.38, 0.42));
      g.add(frame);
      const board = new THREE.Mesh(c.rbox(p.width - 0.05, p.height - 0.05, 0.026, 0.003), c.mat("#f6faf9", 0.35));
      board.position.z = 0.002;
      g.add(board);
      const band = new THREE.Mesh(c.rbox(p.width - 0.10, 0.05, 0.009, 0.002), c.mat("#3d7e94", 0.45));
      band.position.set(0, 0.11, 0.016);
      g.add(band);
      for (const [ly, col] of [[0.03, "#4f9a78"], [-0.035, "#8da4ab"], [-0.10, "#d4a046"]] as const) {
        const line = new THREE.Mesh(c.rbox(p.width - 0.16, 0.022, 0.008, 0.002), c.mat(col, 0.55));
        line.position.set(0, ly, 0.016);
        g.add(line);
      }
    } else {
      // Framed Atelier safety / process poster (clean geometric bars, zero gibberish).
      const frame = new THREE.Mesh(c.rbox(p.width, p.height, 0.022, 0.006), c.mat("#31544d", 0.65));
      g.add(frame);
      const paper = new THREE.Mesh(c.rbox(p.width - 0.048, p.height - 0.048, 0.026, 0.003), c.mat("#f7f2e4", 0.82));
      paper.position.z = 0.002;
      g.add(paper);
      const header = new THREE.Mesh(c.rbox(p.width - 0.10, 0.055, 0.01, 0.002), c.mat("#3f8b72", 0.72));
      header.position.set(0, 0.105, 0.016);
      g.add(header);
      const bars: readonly [number, number, string][] = [
        [-0.08, 0.08, "#e3b358"],
        [0.0, 0.125, "#4c969f"],
        [0.08, 0.095, "#cf7456"],
      ];
      for (const [bx, bh, col] of bars) {
        const bar = new THREE.Mesh(c.rbox(0.058, bh, 0.009, 0.002), c.mat(col, 0.72));
        bar.position.set(bx, -0.095 + bh / 2, 0.016);
        g.add(bar);
      }
    }
    batchStaticTree(g, "wall-decor-batch");
    upper.add(g);
    count++;
  }
  return count;
}
