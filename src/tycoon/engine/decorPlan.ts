import { ROOM_TILE_SIZE, entranceClearance, rotatedFloorBounds, overlaps as boundsOverlaps, type FloorPose, type FloorBounds } from "./interiorGeometry.ts";
import { glazedWidth, wallSpans, WALL_THICKNESS, SHELL_SIDES, roomSignPlan, type RoomSide, type ShellDoor } from "./wallPlan.ts";
import { roomCharacter } from "../art/roomProfile.ts";
import { decorDef, decorZoneBlock, type RoomDecorId } from "./roomComfort.ts";

export type DecorFootprint = { x: number; z: number; width: number; depth: number };
export type WallDecorPose = { side: RoomSide; x: number };
export type DecorPose = FloorPose | WallDecorPose;
export type FloorDecorKind = "abstractModel" | "checkerLamp" | "ficus" | "arc" | "waves" | "plant" | "cooler" | "bins" | "lamp" | "bookshelf" | "jukebox" | "prism";
export type WallDecorKind = "scenarioArchive" | "documentTray" | "orderBoard" | "signalMap" | "networkMap" | "serviceKeys" | "modelDrawer" | "profileBoard" | "layeredPrint" | "iridescentPanel" | "discClock" | "mosaicStrip" | "dossierRack" | "reserveGauge" | "privacyScreen" | "scoreboard" | "neonDice" | "arcadePoster" | "pennants" | "pixelArt" | "rapidShelf" | "checkCalendar" | "windows" | "renewals" | "vacancy" | "cups" | "shiftClock" | "register" | "badges" | "handouts" | "gridPanel" | "toolWall" | "cog" | "enamel" | "patent" | "factoryClock" | "cageLight" |  "magazines" | "moon" | "bookends" | "cards" | "insight" | "orbit" | "mobile" | "geometry" | "hourglass" |  "clock" | "board" | "poster" | "botanical" | "sop" | "map";

export function isFloorDecorPose(p: unknown): p is FloorPose {
  if (!p || typeof p !== "object" || "side" in p) return false;
  const a = p as FloorPose;
  return Number.isFinite(a.x) && Number.isFinite(a.z) && a.x >= 0 && a.z >= 0 && [0, 1, 2, 3].includes(a.turn);
}

export function isWallDecorPose(p: unknown): p is WallDecorPose {
  if (!p || typeof p !== "object") return false;
  const a = p as WallDecorPose;
  return ["N", "E", "S", "W"].includes(a.side) && Number.isFinite(a.x);
}

export function validDecorPose(p: unknown): p is DecorPose {
  return isFloorDecorPose(p) || isWallDecorPose(p);
}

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
  partnershipActive?:boolean;
  protoState?:"idle"|"running"|"ready";
  devProfile?:"broad"|"niche"|null;
  reserveRatio?:number;
  recoveryReturnWeek?:number;
  arcadePairs?:number;
  receiptSlots?:boolean[];
  rapidOrders?:number;
  selfCheckWeeks?:number;
  selfCheckQueued?:boolean;
  renewalDue?:number;
  recruiting?:boolean; missedCoffee?:number;
  booked?:boolean;
  /** 1 for a planned switch, 2 while the line changes order. */
  lineSelector?:0|1|2;
  marketStudying?:boolean;
  marketArchived?:boolean;
  verificationWaiting?:number;
  automationSignal?:number;
  networkKw?:number;
  serviceStops?:number;
  toolsOut?:boolean;
  shedding?:boolean;
  readingIndex?:number;
  ideaStatus?:"empty"|"pending"|"ready";
  extraDecor?: readonly RoomDecorId[];
  /** Optional player-selected poses keyed by index in extraDecor (M4b.5b). */
  manualPoses?: Partial<Record<number, DecorPose>>;
};

const CORNER_MARGIN = WALL_THICKNESS + 0.08;

const PROP_SIZE: Record<FloorDecorKind, { w: number; d: number }> = {
  abstractModel:{w:.48,d:.48},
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
  "modello-astratto": "abstractModel",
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
  "cassettiera-modelli": "modelDrawer",
  "pannello-profili": "profileBoard",
  "stampa-stratificata": "layeredPrint",
  "pannello-iridescente": "iridescentPanel",
  "orologio-dischi": "discClock",
  "fascia-mosaico": "mosaicStrip",
  "portafascicoli-clienti": "dossierRack",
  "archivio-ipotesi": "scenarioArchive",
  "vassoio-documenti": "documentTray",
  "portaordini": "orderBoard",
  "mappa-segnali": "signalMap",
  "planimetria-elettrica": "networkMap",
  "portachiavi-interventi": "serviceKeys",
  "indicatore-riserva": "reserveGauge",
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
  meeting: ["plant"],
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
  verification: ["bins"],
  qc: ["bins"],
  discovery: ["bins"],
  proto: ["bins"],
  devstudio: ["bins"],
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
  automation: ["bins"],
  energycenter: ["bins"],
  workshop: ["bins"],
  power: ["bins"],
  water: ["bins"],
  phase1: ["cooler", "bins"],
  phase23: ["cooler", "bins"],
};

const ROOM_WALL_PROPS: Partial<Record<string, readonly WallDecorKind[]>> = {
  // Corkboards (wood/paper dust) stay strictly out of labs, GMP, sterile & gowning.
  hq: ["clock", "board"],
  meeting: ["clock", "board"],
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
  verification: ["clock", "poster"],
  qc: ["clock", "poster"],
  discovery: ["clock", "poster"],
  proto: ["clock", "poster"],
  devstudio: ["clock", "poster"],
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
  automation: ["clock"],
  energycenter: ["clock"],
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

export function decorFloorKind(id: RoomDecorId): FloorDecorKind | undefined {
  return DECOR_TO_FLOOR[id];
}

export function decorWallKind(id: RoomDecorId): WallDecorKind | undefined {
  return DECOR_TO_WALL[id];
}

export function floorDecorSize(id: RoomDecorId): { width: number; depth: number } | null {
  const kind = DECOR_TO_FLOOR[id];
  if (!kind) return null;
  const s = PROP_SIZE[kind];
  return { width: s.w, depth: s.d };
}

export function wallDecorDim(kind: WallDecorKind): { width: number; height: number } {
  return kind === "clock"
    ? { width: 0.28, height: 0.28 }
    : kind === "board" || kind === "sop" || kind === "map"
      ? { width: 0.58, height: 0.40 }
      : { width: 0.44, height: 0.38 };
}

function manualEntranceBounds(o: RoomDecorOptions): FloorBounds | null {
  if (!o.door) return null;
  return entranceClearance({ minX: 0, maxX: o.width, minZ: 0, maxZ: o.depth }, o.door.side, o.door.offset);
}

/** Deterministic pure corner-prop planner. Zero overlap with walls, door tile,
 * station reservations, placed starter furniture or physical equipment bounds. */
export function planRoomDecor(o: RoomDecorOptions): FloorDecorPlacement[] {
  const placed: FloorDecorPlacement[] = [];
  const usedOccupied: DecorFootprint[] = [...o.occupied];
  const placedManual = new Set<number>();

  // Pass 1: honor valid player-selected floor poses before planning automatic props.
  if (o.extraDecor?.length && o.manualPoses) {
    const entry = manualEntranceBounds(o);
    const placedBounds: FloorBounds[] = [];
    o.extraDecor.forEach((id, ownedIndex) => {
      const pose = o.manualPoses?.[ownedIndex];
      if (!isFloorDecorPose(pose)) return;
      const def = decorDef(id), kind = DECOR_TO_FLOOR[id];
      if (!def || !kind || decorZoneBlock(o.roomType, def)) return;
      const s = PROP_SIZE[kind];
      const nwBounds = rotatedFloorBounds({ width: s.w, depth: s.d }, pose);
      if (!nwBounds) return;
      const w = nwBounds.maxX - nwBounds.minX;
      const d = nwBounds.maxZ - nwBounds.minZ;
      const cx = pose.x - o.width / 2;
      const cz = pose.z - o.depth / 2;
      if (Math.abs(cx) + w / 2 > o.width / 2 - WALL_THICKNESS + 1e-4) return;
      if (Math.abs(cz) + d / 2 > o.depth / 2 - WALL_THICKNESS + 1e-4) return;
      if (entry && boundsOverlaps(nwBounds, entry)) return;
      if (placedBounds.some((prev) => boundsOverlaps(nwBounds, prev))) return;
      const bounds: DecorFootprint = { x: cx, z: cz, width: w, depth: d };
      placed.push({ kind, ownedIndex, x: cx, z: cz, rotation: -pose.turn * Math.PI / 2, bounds });
      usedOccupied.push(bounds);
      placedBounds.push(nwBounds);
      placedManual.add(ownedIndex);
    });
  }

  const baseWanted = ROOM_FLOOR_PROPS[o.roomType] ?? ["bins"];
  const wanted: {kind: FloorDecorKind; ownedIndex?: number}[] = baseWanted.map(kind => ({kind}));
  o.extraDecor?.forEach((id, ownedIndex) => {
    if (placedManual.has(ownedIndex)) return;
    const def = decorDef(id), kind = DECOR_TO_FLOOR[id];
    if (def && kind && !decorZoneBlock(o.roomType, def)) wanted.push({kind, ownedIndex});
  });
  const doorTile = doorReservation(o.width, o.depth, o.door);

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

type WallSlotCandidate = { side: RoomSide; x: number; y: number; maxW: number; inside: 1 | -1; pier: boolean };

function computeWallSlots(o: RoomDecorOptions): { slots: WallSlotCandidate[]; signs: ReturnType<typeof roomSignPlan> } {
  const profile = roomCharacter(o.roomType);
  const windowsOn = o.windows && (profile?.windows ?? true);
  const signs = roomSignPlan(o.width, o.depth, o.height, o.door?.side);
  const slots: WallSlotCandidate[] = [];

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
          const winW = glazedWidth(bw);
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
  return { slots, signs };
}

function wallSlotFits(
  sl: WallSlotCandidate,
  kind: WallDecorKind,
  dim: { w: number; h: number },
  o: RoomDecorOptions,
  signs: ReturnType<typeof roomSignPlan>,
): boolean {
  if (kind !== "clock" && sl.pier) return false;
  const py = kind === "clock" ? Math.min(1.16, o.height - 0.30) : sl.y;
  if (signs.some((sg) => sg.side === sl.side && Math.abs(sl.x) < sg.width / 2 + dim.w / 2 + 0.08 && py + dim.h / 2 > sg.y - 0.14)) return false;
  return sl.maxW >= dim.w && py + dim.h / 2 <= o.height - 0.14;
}

/** Deterministic pure wall-prop planner. Every item stays strictly inside a solid
 * wall bay or wide window pier, never crossing doors or window glazing. */
export function planWallDecor(o: RoomDecorOptions): WallDecorPlacement[] {
  const { slots, signs } = computeWallSlots(o);
  const out: WallDecorPlacement[] = [];
  const usedKeys = new Set<string>();
  const usedSides = new Set<RoomSide>();
  const manualWallPlaced = new Set<number>();

  // Pass 1: honor player-selected wall poses before assigning automatic props.
  if (o.extraDecor?.length && o.manualPoses) {
    o.extraDecor.forEach((id, ownedIndex) => {
      const pose = o.manualPoses?.[ownedIndex];
      if (!isWallDecorPose(pose)) return;
      const def = decorDef(id), kind = DECOR_TO_WALL[id];
      if (!def || !kind || decorZoneBlock(o.roomType, def)) return;
      const rawDim = wallDecorDim(kind);
      const dim = { w: rawDim.width, h: rawDim.height };
      const slot = slots.find((sl) => {
        const key = `${sl.side}:${sl.x.toFixed(2)}`;
        if (usedKeys.has(key)) return false;
        if (sl.side !== pose.side || Math.abs(sl.x - pose.x) >= 0.02) return false;
        return wallSlotFits(sl, kind, dim, o, signs);
      });
      if (!slot) return;
      usedKeys.add(`${slot.side}:${slot.x.toFixed(2)}`);
      usedSides.add(slot.side);
      manualWallPlaced.add(ownedIndex);
      out.push({
        kind,
        ownedIndex,
        side: slot.side,
        x: slot.x,
        y: kind === "clock" ? Math.min(1.16, o.height - 0.30) : slot.y,
        width: dim.w,
        height: dim.h,
        inside: slot.inside,
      });
    });
  }

  const baseWanted = ROOM_WALL_PROPS[o.roomType] ?? ["clock"];
  const wanted: {kind: WallDecorKind; ownedIndex?: number}[] = baseWanted.map(kind => ({kind}));
  o.extraDecor?.forEach((id, ownedIndex) => {
    if (manualWallPlaced.has(ownedIndex)) return;
    const def = decorDef(id), kind = DECOR_TO_WALL[id];
    if (def && kind && !decorZoneBlock(o.roomType, def)) wanted.push({kind, ownedIndex});
  });

  // Keep manually chosen slots above. In small labs and depots, automatic
  // purchases must not be crowded out by stock posters or hidden on cut walls.
  const prioritize=o.roomType==="discovery"||o.roomType==="warehouse";
  if(prioritize){
    const rank=(p:typeof wanted[number])=>p.ownedIndex===undefined?2:p.kind==="cards"||p.kind==="windows"?0:1;
    wanted.sort((a,b)=>rank(a)-rank(b));
  }
  for (const {kind, ownedIndex} of wanted) {
    const rawDim = wallDecorDim(kind);
    const dim = { w: rawDim.width, h: rawDim.height };

    // Clocks look crisp on piers or solid panels; boards/posters need solid panels.
    const slot = slots.find((sl) => {
      const key = `${sl.side}:${sl.x.toFixed(2)}`;
      if (usedKeys.has(key)) return false;
      if ((!prioritize || ownedIndex===undefined) && usedSides.has(sl.side) && slots.some((alt) => !usedSides.has(alt.side) && alt.maxW >= dim.w && (kind === "clock" || !alt.pier))) return false;
      return wallSlotFits(sl, kind, dim, o, signs);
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

export type WallSlotOption = {
  side: RoomSide;
  x: number;
  y: number;
  width: number;
  height: number;
  inside: 1 | -1;
  occupied: boolean;
  occupiedByOwned?: number;
};

/** Valid wall mounting spots for a decor item. Only other player-owned wall decor
 * blocks a slot; built-in wall props shift automatically to free the chosen wall bay. */
export function wallDecorCandidates(
  o: RoomDecorOptions,
  id: RoomDecorId,
  excludeOwnedIndex?: number,
): WallSlotOption[] {
  const def = decorDef(id), kind = DECOR_TO_WALL[id];
  if (!def || !kind || decorZoneBlock(o.roomType, def)) return [];
  const rawDim = wallDecorDim(kind);
  const dim = { w: rawDim.width, h: rawDim.height };
  const { slots, signs } = computeWallSlots(o);
  const occupiedMap = new Map<string, number>();
  for (const p of planWallDecor(o)) {
    if (p.ownedIndex !== undefined && p.ownedIndex !== excludeOwnedIndex) {
      occupiedMap.set(`${p.side}:${p.x.toFixed(2)}`, p.ownedIndex);
    }
  }
  return slots
    .filter((sl) => wallSlotFits(sl, kind, dim, o, signs))
    .map((sl) => {
      const key = `${sl.side}:${sl.x.toFixed(2)}`;
      const owner = occupiedMap.get(key);
      return {
        side: sl.side,
        x: sl.x,
        y: kind === "clock" ? Math.min(1.16, o.height - 0.30) : sl.y,
        width: dim.w,
        height: dim.h,
        inside: sl.inside,
        occupied: owner !== undefined,
        ...(owner !== undefined ? { occupiedByOwned: owner } : {}),
      };
    });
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
