import { ROOM_TILE_SIZE } from "./interiorGeometry.ts";
import { wallSpans, WALL_THICKNESS, SHELL_SIDES, roomSignPlan, type RoomSide, type ShellDoor } from "./wallPlan.ts";
import { roomCharacter } from "../art/roomProfile.ts";
import { decorDef, decorZoneBlock, type RoomDecorId } from "./roomComfort.ts";

export type DecorFootprint = { x: number; z: number; width: number; depth: number };
export type FloorDecorKind = "checkerLamp" | "ficus" | "arc" | "waves" | "plant" | "cooler" | "bins" | "lamp" | "bookshelf" | "jukebox" | "prism";
export type WallDecorKind = "privacyScreen" | "scoreboard" | "neonDice" | "arcadePoster" | "pennants" | "pixelArt" | "rapidShelf" | "checkCalendar" | "windows" | "renewals" | "vacancy" | "cups" | "shiftClock" | "register" | "badges" | "handouts" | "gridPanel" | "toolWall" | "cog" | "enamel" | "patent" | "factoryClock" | "cageLight" |  "magazines" | "moon" | "bookends" | "cards" | "insight" | "orbit" | "mobile" | "geometry" | "hourglass" |  "clock" | "board" | "poster" | "botanical" | "sop" | "map";

export type FloorDecorPlacement = {
  ownedIndex?: number;
  kind: FloorDecorKind;
  x: number;
  z: number;
  rotation: number;
  bounds: DecorFootprint;
};

export type WallDecorPlacement = {
  ownedIndex?: number;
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
  recoveryReturnWeek?:number;
  arcadePairs?:number;
  receiptSlots?:boolean[];
  rapidOrders?:number;
  selfCheckWeeks?:number;
  selfCheckQueued?:boolean;
  renewalDue?:number;
  recruiting?:boolean; missedCoffee?:number;
  booked?:boolean;
  toolsOut?:boolean;
  shedding?:boolean;
  readingIndex?:number;
  ideaStatus?:"empty"|"pending"|"ready";
  extraDecor?: readonly RoomDecorId[];
};

const CORNER_MARGIN = WALL_THICKNESS + 0.08;

const PROP_SIZE: Record<FloorDecorKind, { w: number; d: number }> = {
  checkerLamp:{w:.46,d:.46},
  ficus:{w:.56,d:.56}, arc:{w:.6,d:.4}, waves:{w:.84,d:.56},
  plant: { w: 0.48, d: 0.48 },
  cooler: { w: 0.42, d: 0.40 },
  bins: { w: 0.56, d: 0.34 },
  lamp: { w: 0.38, d: 0.38 },
  jukebox: { w: 0.86, d: 0.56 },
  prism: { w: 0.54, d: 0.54 },
  bookshelf: { w: 0.72, d: 0.32 },
};

const DECOR_TO_FLOOR: Partial<Record<RoomDecorId, FloorDecorKind>> = {
  "lampada-scacchi": "checkerLamp",
  "jukebox-riviera": "jukebox",
  "colonna-prisma": "prism",
  "ficus": "ficus",
  "lampada-arco": "arc",
  "tappeto-onde": "waves",
  "pianta-ulivo": "plant",
  "lampada-ottone": "lamp",
  "libreria-bassa": "bookshelf",
  "carrello-ordine": "bins",
};

const DECOR_TO_WALL: Partial<Record<RoomDecorId, WallDecorKind>> = {
  "paravento-acustico": "privacyScreen",
  "segnapunti": "scoreboard",
  "neon-dadi": "neonDice",
  "poster-arcade": "arcadePoster",
  "bandierine": "pennants",
  "quadro-pixel": "pixelArt",
  "portaschede": "cards",
  "poster-intuizioni": "insight",
  "orologio-orbite": "orbit",
  "mobile-sospeso": "mobile",
  "stampa-geometrica": "geometry",
  "lampada-clessidra": "hourglass",
  "leggio-riviste": "magazines",
  "stampa-lunare": "moon",
  "fermalibri": "bookends",
  "schema-utenze": "gridPanel",
  "pannello-attrezzi": "toolWall",
  "ruota-dentata": "cog",
  "placca-smaltata": "enamel",
  "poster-invenzioni": "patent",
  "orologio-industriale": "factoryClock",
  "applique-gabbia": "cageLight",
  "portabadge-tutor":"badges", "portadispense":"handouts",
  "ripiano-standard":"rapidShelf", "calendario-interventi":"checkCalendar",
  "tabella-finestre":"windows",
  "calendario-clienti":"renewals",
  "bacheca-posizioni":"vacancy", "mensola-tazze":"cups",
  "orologio-reparto":"shiftClock", "albo-competenze":"register",
  "mappa-campus": "map",
  "stampa-botanica": "botanical",
  "targa-qualita": "sop",
};

const ROOM_FLOOR_PROPS: Partial<Record<string, readonly FloorDecorKind[]>> = {
  // Non-classified office & hospitality areas: leave corner room for player-purchased decor.
  hq: ["plant", "cooler"],
  lounge: ["plant", "cooler"],
  wellness: ["plant"],
  arcade: ["bins"],
  classroom: ["plant"],
  hr: ["plant"], cafe: ["bins"],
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
  workshop: ["bins"],
  power: ["bins"],
  water: ["bins"],
  phase1: ["cooler", "bins"],
  phase23: ["cooler", "bins"],
};

const ROOM_WALL_PROPS: Partial<Record<string, readonly WallDecorKind[]>> = {
  // Corkboards (wood/paper dust) stay strictly out of labs, GMP, sterile & gowning.
  hq: ["clock", "board"],
  lounge: ["clock", "board"],
  wellness: ["clock"],
  arcade: ["poster"],
  classroom: ["clock","poster"],
  hr: ["clock"], cafe: ["poster"],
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
  workshop: ["clock"],
  power: ["poster"],
  water: ["poster"],
};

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
    x: h ? door.offset : (door.side === "W" ? -1 : 1) * (width / 2 - ROOM_TILE_SIZE / 2),
    z: h ? (door.side === "N" ? -1 : 1) * (depth / 2 - ROOM_TILE_SIZE / 2) : door.offset,
    width: ROOM_TILE_SIZE,
    depth: ROOM_TILE_SIZE,
  };
}

/** Deterministic pure corner-prop planner. Zero overlap with walls, door tile,
 * station reservations, placed starter furniture or physical equipment bounds. */
export function planRoomDecor(o: RoomDecorOptions): FloorDecorPlacement[] {
  const baseWanted = ROOM_FLOOR_PROPS[o.roomType] ?? ["bins"];
  const wanted: {kind: FloorDecorKind; ownedIndex?: number}[] = baseWanted.map(kind => ({kind}));
  o.extraDecor?.forEach((id, ownedIndex) => {
    const def = decorDef(id), kind = DECOR_TO_FLOOR[id];
    if (def && kind && !decorZoneBlock(o.roomType, def)) wanted.push({kind, ownedIndex});
  });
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

  for (const {kind, ownedIndex} of wanted) {
    const spots = candidateSpots(kind);
    for (const spot of spots) {
      const bounds: DecorFootprint = { x: spot.x, z: spot.z, width: spot.w, depth: spot.d };
      if (Math.abs(spot.x) + spot.w / 2 > o.width / 2 - WALL_THICKNESS - 0.04) continue;
      if (Math.abs(spot.z) + spot.d / 2 > o.depth / 2 - WALL_THICKNESS - 0.04) continue;
      if (doorTile && overlaps(bounds, doorTile, 0.08)) continue;
      if (usedOccupied.some((occ) => overlaps(bounds, occ, 0.06))) continue;
      // Avoid crowding identical props (e.g. twin plants right beside each other).
      if (kind === "plant" && placed.some((prev) => prev.kind === "plant" && Math.hypot(prev.x - spot.x, prev.z - spot.z) < 1.35)) continue;
      placed.push({ kind, ownedIndex, x: spot.x, z: spot.z, rotation: spot.rot, bounds });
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
  const wanted: {kind: WallDecorKind; ownedIndex?: number}[] = baseWanted.map(kind => ({kind}));
  o.extraDecor?.forEach((id, ownedIndex) => {
    const def = decorDef(id), kind = DECOR_TO_WALL[id];
    if (def && kind && !decorZoneBlock(o.roomType, def)) wanted.push({kind, ownedIndex});
  });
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

  for (const {kind, ownedIndex} of wanted) {
    const dim =
      kind === "clock"
        ? { w: 0.28, h: 0.28 }
        : kind === "board" || kind === "sop" || kind === "map"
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
      kind, ownedIndex,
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

/** The index distinguishes purchases of the same item from each other and
 * from built-in scenery. Hidden walls still have all their placements. */
export function placedDecorIndices(o: RoomDecorOptions): Set<number> {
  const active = new Set<number>();
  for (const p of [...planRoomDecor(o), ...planWallDecor(o)]) {
    if (p.ownedIndex !== undefined) active.add(p.ownedIndex);
  }
  return active;
}

export function decorFitsInRoom(o: RoomDecorOptions, candidate: RoomDecorId): boolean {
  const def = decorDef(candidate);
  if (!def || decorZoneBlock(o.roomType, def)) return false;
  const extraDecor = [...(o.extraDecor ?? []), candidate];
  const next = { ...o, extraDecor };
  const placements = def.placement === "floor" ? planRoomDecor(next) : planWallDecor(next);
  return placements.some(p => p.ownedIndex === extraDecor.length - 1);
}
