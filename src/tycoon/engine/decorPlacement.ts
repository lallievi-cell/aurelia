import {
  floorDecorSize,
  isFloorDecorPose,
  isWallDecorPose,
  planRoomDecor,
  planWallDecor,
  wallDecorCandidates,
  type DecorPose,
  type WallDecorPose,
  type WallSlotOption,
} from "@/tycoon/engine/decorPlan";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import {
  equipmentCirculationQuote,
  equipmentPose,
  localRoomBounds,
  manualFloorDecorObstacles,
  roomDoorReservation,
  stationKey,
} from "@/tycoon/engine/equipmentPlacement";
import {
  floorPlacementQuote,
  ROOM_TILE_SIZE,
  rotatedFloorBounds,
  type FloorObstacle,
  type FloorPose,
} from "@/tycoon/engine/interiorGeometry";
import { campusNavigation } from "@/tycoon/engine/navigation";
import { decorDef, decorZoneBlock, type RoomDecorId } from "@/tycoon/engine/roomComfort";
import { canBuyRoomDecor, roomDecorLayout, type Game, type Room } from "@/tycoon/model";

export type DecorMoveDraft = {
  roomId: string;
  index: number;
  decorId: RoomDecorId;
  pose: DecorPose;
  buy?: true;
};

export const DECOR_SIDE_LABEL = { N: "Nord", E: "Est", S: "Sud", W: "Ovest" } as const;

export function manualDecorRoom(g: Game, _room: Room) {
  return g.layoutVersion === 2;
}

export function fixedInteriorObstacle(g: Game, room: Room): FloorObstacle | null {
  const layout = roomDecorLayout(g, room);
  const fixed = layout.starter ? layout.furniture?.bounds : layout.bench;
  if (!fixed) return null;
  const width = room.w * ROOM_TILE_SIZE;
  const depth = room.h * ROOM_TILE_SIZE;
  return {
    id: "fixed",
    bounds: {
      minX: fixed.x + width / 2 - fixed.width / 2,
      maxX: fixed.x + width / 2 + fixed.width / 2,
      minZ: fixed.z + depth / 2 - fixed.depth / 2,
      maxZ: fixed.z + depth / 2 + fixed.depth / 2,
    },
  };
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function rotationToTurn(radians: number): FloorPose["turn"] {
  const raw = Math.round(-radians / (Math.PI / 2));
  return (((raw % 4) + 4) % 4) as FloorPose["turn"];
}

/** Clamp and snap a floor decor pose in NW-origin room coordinates. */
export function snapDecorPose(room: Pick<Room, "w" | "h">, pose: FloorPose, x: number, z: number): FloorPose {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return pose;
  return {
    ...pose,
    x: round1(Math.max(0, Math.min(room.w * ROOM_TILE_SIZE, x))),
    z: round1(Math.max(0, Math.min(room.h * ROOM_TILE_SIZE, z))),
  };
}

/** Read-only validation for placing or moving a decor item (floor or wall). */
export function decorMoveBlock(
  g: Game,
  roomId: string,
  index: number,
  pose: DecorPose,
  candidateId?: RoomDecorId,
): string | null {
  const room = g.rooms.find((r) => r.id === roomId);
  if (!room || !manualDecorRoom(g, room)) {
    return "Posizionamento libero non disponibile in questa stanza.";
  }
  const id = candidateId ?? room.decor?.[index];
  const def = id ? decorDef(id) : undefined;
  if (!id || !def) return "Arredo non valido.";
  const zoneIssue = decorZoneBlock(room.type, def);
  if (zoneIssue) return zoneIssue;

  const nav = campusNavigation(g);
  const door = nav.doors.get(roomId);

  if (def.placement === "floor") {
    if (!isFloorDecorPose(pose)) return "Posizione non valida.";
    const size = floorDecorSize(id);
    if (!size) return "Dimensioni arredo non disponibili.";

    const obstacles: FloorObstacle[] = [];
    for (let i = 0; i < room.slots.length; i++) {
      const item = room.slots[i]?.item;
      if (!item) continue;
      const f = equipmentFootprint(item.defId, item.level);
      const p = equipmentPose(room, i, door);
      const b = f && p ? rotatedFloorBounds(f, p) : null;
      if (!b) return "Posizione non valida.";
      obstacles.push({ id: stationKey(room, i), bounds: b });
    }
    obstacles.push(...manualFloorDecorObstacles(room, index));
    const fixed = fixedInteriorObstacle(g, room);
    if (fixed) obstacles.push(fixed);

    const entry = roomDoorReservation(room, door);
    const reserved = entry ? [{ id: "entrance", bounds: entry }] : [];
    const quote = floorPlacementQuote(
      localRoomBounds(room),
      size,
      pose,
      obstacles,
      reserved,
      "decor:" + room.id + ":" + index,
    );
    if (quote.block) {
      if (quote.block === "invalid") return "Posizione non valida.";
      if (quote.block === "outside") return "Troppo vicino alla parete.";
      if (quote.block === "access") return "Lascia libero l'ingresso.";
      if (quote.collisions.some((c) => c === "fixed")) return "Spazio occupato dal mobile fisso.";
      if (quote.collisions.some((c) => c.startsWith("decor:"))) return "Sovrapposizione con un altro arredo.";
      return "Sovrapposizione con un'attrezzatura.";
    }

    const emptyPads: FloorObstacle[] = room.slots.flatMap((s, i) => {
      if (s.item) return [];
      const p = equipmentPose(room, i, door);
      const b = p && rotatedFloorBounds({ width: 1.5, depth: 1.5 }, p);
      return b ? [{ id: stationKey(room, i), bounds: b }] : [];
    });
    if (floorPlacementQuote(localRoomBounds(room), size, pose, emptyPads, []).block) {
      return "Lascia libera la postazione per nuove installazioni.";
    }

    if (!nav.rooms.has(roomId) || !door) {
      return "Collega la stanza al corridoio prima di posizionare.";
    }
    const circ = equipmentCirculationQuote(g, roomId, undefined, { index, id, pose });
    if (!circ?.clear) {
      return "Ostruisce il passaggio del personale.";
    }
    return null;
  }

  if (!isWallDecorPose(pose)) return "Posizione parete non valida.";
  const opts = roomDecorLayout(g, room).options;
  const candidates = wallDecorCandidates(opts, id, index);
  const match = candidates.find(
    (c) => c.side === pose.side && Math.abs(c.x - pose.x) < 0.02 && !c.occupied,
  );
  if (!match) return "Posizione parete non valida o già occupata.";
  return null;
}

export function decorDraftBlock(g: Game, draft: DecorMoveDraft): string | null {
  return draft.buy
    ? canBuyRoomDecor(g, draft.roomId, draft.decorId, draft.pose)
    : decorMoveBlock(g, draft.roomId, draft.index, draft.pose);
}

/** Pick the nearest unoccupied wall mounting slot to a 2D NW-origin floor point. */
export function nearestWallCandidate(
  room: Pick<Room, "w" | "h">,
  candidates: readonly WallSlotOption[],
  x: number,
  z: number,
): WallDecorPose | null {
  const width = room.w * ROOM_TILE_SIZE;
  const depth = room.h * ROOM_TILE_SIZE;
  let best: WallDecorPose | null = null;
  let bestDist = Infinity;
  for (const c of candidates) {
    if (c.occupied) continue;
    const px = c.side === "N" || c.side === "S" ? width / 2 + c.x : c.side === "E" ? width : 0;
    const pz = c.side === "N" ? 0 : c.side === "S" ? depth : depth / 2 + c.x;
    const dist = Math.hypot(px - x, pz - z);
    if (dist < bestDist) {
      bestDist = dist;
      best = { side: c.side, x: Number(c.x.toFixed(2)) };
    }
  }
  return best;
}

/** Determine a sensible initial pose when opening the decor placement editor for a new purchase. */
export function defaultDecorDraftPose(
  g: Game,
  room: Room,
  decorId: RoomDecorId,
  excludeIndex?: number,
): DecorPose | null {
  const def = decorDef(decorId);
  if (!def) return null;
  const layout = roomDecorLayout(g, room);
  const width = room.w * ROOM_TILE_SIZE;
  const depth = room.h * ROOM_TILE_SIZE;
  const targetIndex = excludeIndex ?? room.decor?.length ?? 0;

  if (def.placement === "wall") {
    const candidates = wallDecorCandidates(layout.options, decorId, excludeIndex);
    const free = candidates.find((c) => !c.occupied);
    return free ? { side: free.side, x: Number(free.x.toFixed(2)) } : null;
  }

  // Try automatic floor planner spot first so players start from a valid, tidy spot.
  const nextDecor = [...(room.decor ?? []), decorId];
  const auto = planRoomDecor({ ...layout.options, extraDecor: nextDecor }).find(
    (p) => p.ownedIndex === nextDecor.length - 1,
  );
  if (auto) {
    const pose: FloorPose = {
      x: round1(auto.x + width / 2),
      z: round1(auto.z + depth / 2),
      turn: rotationToTurn(auto.rotation),
    };
    if (!decorMoveBlock(g, room.id, targetIndex, pose, decorId)) return pose;
  }

  // Fallback: scan a 0.4m grid inside the room for the first clear spot.
  for (let z = 0.5; z <= depth - 0.5; z += 0.4) {
    for (let x = 0.5; x <= width - 0.5; x += 0.4) {
      const pose: FloorPose = { x: round1(x), z: round1(z), turn: 0 };
      if (!decorMoveBlock(g, room.id, targetIndex, pose, decorId)) return pose;
    }
  }
  return { x: round1(width / 2), z: round1(depth / 2), turn: 0 };
}

/** Return the current effective pose of an installed decor item (manual, auto, or fallback). */
export function currentDecorPose(g: Game, room: Room, index: number): DecorPose | null {
  const id = room.decor?.[index];
  const def = id ? decorDef(id) : undefined;
  if (!id || !def) return null;

  const stored = room.decorPoses?.[index];
  if (def.placement === "floor" && isFloorDecorPose(stored)) return { ...stored };
  if (def.placement === "wall" && isWallDecorPose(stored)) return { ...stored };

  const layout = roomDecorLayout(g, room);
  const width = room.w * ROOM_TILE_SIZE;
  const depth = room.h * ROOM_TILE_SIZE;
  if (def.placement === "floor") {
    const auto = planRoomDecor(layout.options).find((p) => p.ownedIndex === index);
    if (auto) {
      return {
        x: round1(auto.x + width / 2),
        z: round1(auto.z + depth / 2),
        turn: rotationToTurn(auto.rotation),
      };
    }
    return defaultDecorDraftPose(g, room, id, index);
  }
  const auto = planWallDecor(layout.options).find((p) => p.ownedIndex === index);
  if (auto) return { side: auto.side, x: Number(auto.x.toFixed(2)) };
  return defaultDecorDraftPose(g, room, id, index);
}

/** Strip malformed, out-of-bounds, or type-mismatched decorPoses without mutating items. */
export function sanitizeDecorPoses(room: Room) {
  if (!room.decorPoses || typeof room.decorPoses !== "object" || !room.decor?.length) {
    delete room.decorPoses;
    return;
  }
  const bounds = localRoomBounds(room);
  const next: Record<number, DecorPose> = {};
  for (let i = 0; i < room.decor.length; i++) {
    const id = room.decor[i];
    const def = id ? decorDef(id) : undefined;
    const pose = room.decorPoses[i];
    if (!id || !def || !pose) continue;
    if (def.placement === "floor") {
      const size = floorDecorSize(id);
      if (
        isFloorDecorPose(pose) &&
        size &&
        floorPlacementQuote(bounds, size, pose, [], []).block === null
      ) {
        next[i] = { x: pose.x, z: pose.z, turn: pose.turn };
      }
    } else if (isWallDecorPose(pose)) {
      const halfLen =
        ((pose.side === "N" || pose.side === "S" ? room.w : room.h) * ROOM_TILE_SIZE) / 2;
      if (Math.abs(pose.x) <= halfLen) {
        next[i] = { side: pose.side, x: Number(pose.x.toFixed(2)) };
      }
    }
  }
  if (Object.keys(next).length > 0) room.decorPoses = next;
  else delete room.decorPoses;
}
