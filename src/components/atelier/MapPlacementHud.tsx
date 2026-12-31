import { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Map,
  Maximize2,
  Minus,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import {
  adjustRoomResize,
  buyRoomDecor,
  decorDef,
  MAT_LABEL,
  gearDef,
  installGear,
  moveEquipment,
  moveRoomDecor,
  resizeRoom,
  roomDecorLayout,
  roomDef,
  roomResizeQuote,
  type Game,
  type Room,
  type RoomResizeDraft,
  type RoomResizeEdge,
} from "@/tycoon/model";
import {
  equipmentCirculationQuote,
  equipmentDraftBlock,
  equipmentDraftGame,
  equipmentPose,
  localRoomBounds,
  manualFloorDecorObstacles,
  roomDoorReservation,
  snapEquipmentPose,
  type EquipmentMoveDraft,
} from "@/tycoon/engine/equipmentPlacement";
import {
  floorDecorSize,
  isFloorDecorPose,
  isWallDecorPose,
  wallDecorCandidates,
} from "@/tycoon/engine/decorPlan";
import {
  DECOR_SIDE_LABEL,
  decorDraftBlock,
  fixedInteriorObstacle,
  snapDecorPose,
  type DecorMoveDraft,
} from "@/tycoon/engine/decorPlacement";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import {
  ROOM_TILE_SIZE,
  ROOM_WALL_THICKNESS,
  rotatedFloorBounds,
  type FloorPose,
} from "@/tycoon/engine/interiorGeometry";
import { campusNavigation } from "@/tycoon/engine/navigation";
import { soundBuild, soundClick } from "@/tycoon/audio";
import { GearThumb } from "../AureliaCatalog";
import { gearDisplayName } from "./gearDisplayName";
import { DecorPortrait } from "./DecorPortrait";
import "./equipmentLayoutEditor.css";
import "./mapPlacementHud.css";

const SIDE_ORDER = ["N", "E", "S", "W"] as const;

function frontChevronPoints(
  cx: number,
  cz: number,
  turn: FloorPose["turn"],
  halfW: number,
  halfD: number,
) {
  const spanX = turn === 1 || turn === 3 ? halfD : halfW;
  const spanZ = turn === 1 || turn === 3 ? halfW : halfD;
  const size = 0.16;
  const tip = 0.16;
  if (turn === 0) {
    const y = cz + spanZ + 0.02;
    return `${cx - size},${y} ${cx + size},${y} ${cx},${y + tip}`;
  }
  if (turn === 1) {
    const x = cx - spanX - 0.02;
    return `${x},${cz - size} ${x},${cz + size} ${x - tip},${cz}`;
  }
  if (turn === 2) {
    const y = cz - spanZ - 0.02;
    return `${cx - size},${y} ${cx + size},${y} ${cx},${y - tip}`;
  }
  const x = cx + spanX + 0.02;
  return `${x},${cz - size} ${x},${cz + size} ${x + tip},${cz}`;
}

const price = (amount:number) => amount.toLocaleString("it-IT")+" €";

export function EquipmentPlacementHud({
  game,
  room,
  draft,
  onDraft,
  apply,
}: {
  game: Game;
  room: Room;
  draft: EquipmentMoveDraft;
  onDraft: (next: EquipmentMoveDraft | null) => void;
  apply: (v: Game | string) => void;
}) {
  const initialPose = useRef(draft.pose);
  const [showPlan, setShowPlan] = useState(false);
  const dragPointer = useRef<number | null>(null);
  const navDoor = campusNavigation(game).doors.get(room.id);
  const bounds = localRoomBounds(room);
  const width = bounds.maxX;
  const depth = bounds.maxZ;
  const previewGame = equipmentDraftGame(game, draft);
  const previewRoom = previewGame?.rooms.find((r) => r.id === room.id) ?? room;
  const block = equipmentDraftBlock(game, draft);
  const route =
    showPlan && !block && previewGame
      ? equipmentCirculationQuote(previewGame, room.id, { index: draft.index, pose: draft.pose })
      : null;
  const item = previewRoom.slots[draft.index]?.item;
  const name = item ? gearDisplayName(item.defId,item.level) : "Attrezzatura";
  const variant = item?.mat ? name + " · " + MAT_LABEL[item.mat] : name;
  const door = roomDoorReservation(room, navDoor);

  const move = (x: number, z: number) => {
    onDraft({ ...draft, pose: snapEquipmentPose(room, draft.pose, x, z) });
  };
  const pointToMove = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    move(pt.x, pt.y);
  };
  const rotate = () => {
    soundClick();
    onDraft({
      ...draft,
      pose: { ...draft.pose, turn: ((draft.pose.turn + 1) % 4) as FloorPose["turn"] },
    });
  };
  const confirm = () => {
    const next = draft.install
      ? installGear(game, room.id, draft.index, draft.install.defId, draft.install.mat, draft.pose)
      : moveEquipment(game, room.id, draft.index, draft.pose);
    apply(next);
    if (typeof next !== "string") {
      soundClick();
      onDraft(null);
    }
  };

  return (
    <section
      data-testid="campus-inspector"
      data-placement-hud="true"
      className="aurelia-placement-hud"
      aria-label="Posizionamento attrezzatura"
    >
      <div data-testid="equipment-layout-editor" data-valid={String(!block)}>
        <div className="aurelia-placement-hud-head">
          <div className="aurelia-placement-hud-title">
            {item&&<GearThumb placement id={item.defId} name={name} level={item.level} mat={item.mat}
              maxLevel={gearDef(item.defId).maxLevel} testId="gear-placement-preview"/>}
            <strong className="gear-placement-label" title={variant}>
              <small data-testid="placement-mode-badge" className="block text-[11px] font-semibold text-[#d7eef7]">{draft.install ? `Nuovo acquisto · ${price(gearDef(draft.install.defId).cost)}` : "Spostamento gratuito · Già acquistato"}{item&&" · Liv. "+item.level}</small>
              {variant}
            </strong>
          </div>
          <span data-testid="equipment-pose-value" className="aurelia-placement-pose-badge">
            {draft.pose.x.toFixed(1)} · {draft.pose.z.toFixed(1)} · {draft.pose.turn * 90}°
          </span>
          <button
            type="button"
            className="aurelia-placement-plan-toggle"
            data-testid="toggle-placement-plan"
            aria-expanded={showPlan}
            onClick={() => {
              soundClick();
              setShowPlan((v) => !v);
            }}
          >
            <Map className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{showPlan?"Vista 3D":"Piantina"}</span>
          </button>
        </div>

        {showPlan && (
          <div className="aurelia-placement-plan-drawer">
            <svg
              viewBox={`-.2 -.2 ${width + 0.4} ${depth + 0.4}`}
              aria-label="Pianta interattiva del laboratorio"
              className="aurelia-equipment-plan"
              onPointerDown={(event) => {
                dragPointer.current = event.pointerId;
                try {
                  event.currentTarget.setPointerCapture(event.pointerId);
                } catch { /* pointer capture optional */ }
                pointToMove(event.currentTarget, event.clientX, event.clientY);
              }}
              onPointerMove={(event) => {
                if (dragPointer.current !== event.pointerId) return;
                pointToMove(event.currentTarget, event.clientX, event.clientY);
              }}
              onPointerUp={(event) => {
                if (dragPointer.current !== event.pointerId) return;
                dragPointer.current = null;
                try {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                } catch { /* pointer capture optional */ }
              }}
              onPointerCancel={(event) => {
                if (dragPointer.current !== event.pointerId) return;
                dragPointer.current = null;
                try {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                } catch { /* pointer capture optional */ }
              }}
            >
              <rect
                x="0"
                y="0"
                width={width}
                height={depth}
                fill="#e1f4ff"
                stroke="#337497"
                strokeWidth=".09"
                rx=".08"
              />
              {Array.from({ length: room.w * room.h }, (_, i) => (
                <rect
                  key={i}
                  x={(i % room.w) * ROOM_TILE_SIZE}
                  y={Math.floor(i / room.w) * ROOM_TILE_SIZE}
                  width={ROOM_TILE_SIZE}
                  height={ROOM_TILE_SIZE}
                  fill="none"
                  stroke="#98c9e2"
                  strokeWidth=".028"
                />
              ))}
              {door && (
                <g pointerEvents="none">
                  <rect
                    x={door.minX}
                    y={door.minZ}
                    width={door.maxX - door.minX}
                    height={door.maxZ - door.minZ}
                    fill="#ffdb72"
                    stroke="#b97615"
                    strokeWidth=".045"
                    rx=".06"
                  />
                  <text
                    x={(door.minX + door.maxX) / 2}
                    y={(door.minZ + door.maxZ) / 2 + 0.09}
                    fontSize=".26"
                    fontWeight="700"
                    textAnchor="middle"
                    fill="#6b4b14"
                  >
                    Porta
                  </text>
                </g>
              )}
              {route?.routes.map(
                (r) =>
                  r.route && (
                    <polyline
                      key={r.id}
                      points={r.route.map((p) => `${p.x},${p.z}`).join(" ")}
                      fill="none"
                      stroke="#077546"
                      strokeWidth=".065"
                      strokeDasharray=".14 .09"
                      strokeLinecap="round"
                      pointerEvents="none"
                    />
                  ),
              )}
              {manualFloorDecorObstacles(room).map((o) => (
                <rect
                  key={o.id}
                  x={o.bounds.minX}
                  y={o.bounds.minZ}
                  width={o.bounds.maxX - o.bounds.minX}
                  height={o.bounds.maxZ - o.bounds.minZ}
                  rx=".05"
                  fill="#6f8e70"
                  fillOpacity=".7"
                  stroke="#3f5940"
                  strokeWidth=".035"
                  pointerEvents="none"
                />
              ))}
              {previewRoom.slots.map((slot, i) => {
                const p = i === draft.index ? draft.pose : equipmentPose(room, i, navDoor);
                const size = slot.item
                  ? equipmentFootprint(slot.item.defId, slot.item.level)
                  : { width: 1.5, depth: 1.5 };
                const b = p && size ? rotatedFloorBounds(size, p) : null;
                if (!b || !p || !size) return null;
                const active = i === draft.index;
                return (
                  <g key={i} pointerEvents="none">
                    <rect
                      x={b.minX}
                      y={b.minZ}
                      width={b.maxX - b.minX}
                      height={b.maxZ - b.minZ}
                      rx=".1"
                      fill={active ? (block ? "#f57961" : "#2fe0ba") : slot.item ? "#487ca0" : "#f7f4ea"}
                      fillOpacity={slot.item ? 0.96 : 0.65}
                      stroke={active ? (block ? "#7d2824" : "#025b55") : "#204768"}
                      strokeWidth={active ? ".075" : ".048"}
                      strokeDasharray={slot.item ? undefined : ".14 .09"}
                    />
                    {slot.item && (
                      <polygon
                        points={frontChevronPoints(p.x, p.z, p.turn, size.width / 2, size.depth / 2)}
                        fill={active ? (block ? "#9e3430" : "#005e58") : "#4f6f68"}
                        stroke="#fffdf6"
                        strokeWidth=".028"
                      />
                    )}
                    <text
                      x={p.x}
                      y={p.z + 0.11}
                      fontSize=".34"
                      fontWeight="800"
                      textAnchor="middle"
                      fill={slot.item ? "#fff" : "#4e6759"}
                    >
                      {slot.item ? i + 1 : "+"}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="aurelia-placement-plan-hint">
              Tocca o trascina · Tratteggio verde = percorso libero
            </p>
          </div>
        )}

        <div className="aurelia-placement-hud-body">
          <p
            role="status"
            data-testid="equipment-move-status"
            className="aurelia-placement-status"
            data-valid={String(!block)}
          >
            {block ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {block ?? (showPlan?"Postazioni raggiungibili":"Trascina in 3D · Zoom con due dita")}
            </span>
          </p>
          {block&&!showPlan&&(
            <button type="button" className="aurelia-game-btn is-secondary aurelia-btn-compact w-full min-h-11 mt-1"
              data-testid="placement-show-obstacle" onClick={()=>{soundClick();setShowPlan(true);}}>
              Vedi ostacolo in piantina
            </button>
          )}

          <div className="aurelia-placement-controls">
            <div className="aurelia-nudge-strip" role="group" aria-label="Sposta di 0,3 unità">
              <button
                type="button"
                aria-label="Sinistra"
                onClick={() => move(draft.pose.x - 0.3, draft.pose.z)}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Su"
                onClick={() => move(draft.pose.x, draft.pose.z - 0.3)}
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Giù"
                onClick={() => move(draft.pose.x, draft.pose.z + 0.3)}
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Destra"
                onClick={() => move(draft.pose.x + 0.3, draft.pose.z)}
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              className="aurelia-game-btn is-gold aurelia-placement-rotate"
              data-testid="rotate-equipment"
              onClick={rotate}
            >
              <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ruota 90°</span>
            </button>
          </div>

          <div className="aurelia-placement-actions">
            <button type="button" className="aurelia-game-btn is-secondary" data-testid="restore-pose"
              aria-label="Ripristina posizione iniziale" title="Ripristina posizione iniziale"
              onClick={()=>onDraft({...draft,pose:initialPose.current})}>
              <RotateCcw size={19} aria-hidden/>
            </button>
            <button
              type="button"
              className="aurelia-game-btn is-secondary"
              onClick={() => onDraft(null)}
            >
              Annulla
            </button>
            <button
              type="button"
              className="aurelia-game-btn is-upgrade flex-1"
              data-testid="confirm-equipment-move"
              disabled={!!block}
              onClick={confirm}
            >
              {draft.install
                ? `Acquista · ${price(gearDef(draft.install.defId).cost)}`
                : "Conferma spostamento · 0 €"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DecorPlacementHud({
  game,
  room,
  draft,
  onDraft,
  apply,
}: {
  game: Game;
  room: Room;
  draft: DecorMoveDraft;
  onDraft: (next: DecorMoveDraft | null) => void;
  apply: (v: Game | string) => void;
}) {
  const initialPose = useRef(draft.pose);
  const [showPlan, setShowPlan] = useState(false);
  const dragPointer = useRef<number | null>(null);
  const def = decorDef(draft.decorId);
  if (!def) return null;

  const navDoor = campusNavigation(game).doors.get(room.id);
  const bounds = localRoomBounds(room);
  const width = bounds.maxX;
  const depth = bounds.maxZ;
  const door = roomDoorReservation(room, navDoor);
  const fixed = fixedInteriorObstacle(game, room);
  const otherDecor = manualFloorDecorObstacles(room, draft.buy ? undefined : draft.index);
  const block = decorDraftBlock(game, draft);
  const isFloor = def.placement === "floor" && isFloorDecorPose(draft.pose);
  const isWall = def.placement === "wall" && isWallDecorPose(draft.pose);
  const wallPose = isWall && isWallDecorPose(draft.pose) ? draft.pose : null;
  const floorSize = isFloor ? floorDecorSize(draft.decorId) : null;
  const activeBounds =
    isFloor && floorSize && isFloorDecorPose(draft.pose)
      ? rotatedFloorBounds(floorSize, draft.pose)
      : null;

  const route =
    showPlan && isFloor && !block && isFloorDecorPose(draft.pose)
      ? equipmentCirculationQuote(game, room.id, undefined, {
          index: draft.buy ? room.decor?.length ?? 0 : draft.index,
          id: draft.decorId,
          pose: draft.pose,
        })
      : showPlan
        ? equipmentCirculationQuote(game, room.id)
        : null;

  const wallOptions = isWall
    ? wallDecorCandidates(
        roomDecorLayout(game, room).options,
        draft.decorId,
        draft.buy ? undefined : draft.index,
      )
    : [];
  const freeWallSides = SIDE_ORDER.filter((side) =>
    wallOptions.some((c) => c.side === side && !c.occupied),
  );
  const activeSideFree = wallPose
    ? wallOptions.filter((c) => c.side === wallPose.side && !c.occupied)
    : [];
  const activeSideIdx = wallPose
    ? activeSideFree.findIndex((c) => Math.abs(c.x - wallPose.x) < 0.02)
    : -1;

  const moveFloor = (x: number, z: number) => {
    if (!isFloorDecorPose(draft.pose)) return;
    onDraft({ ...draft, pose: snapDecorPose(room, draft.pose, x, z) });
  };
  const pointToMove = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    moveFloor(pt.x, pt.y);
  };
  const rotateFloor = () => {
    if (!isFloorDecorPose(draft.pose)) return;
    soundClick();
    const nextTurn = ((draft.pose.turn + 1) % 4) as FloorPose["turn"];
    let nextX = draft.pose.x;
    let nextZ = draft.pose.z;
    if (floorSize) {
      const hw = (nextTurn % 2 ? floorSize.depth : floorSize.width) / 2;
      const hd = (nextTurn % 2 ? floorSize.width : floorSize.depth) / 2;
      const minX = Math.ceil((ROOM_WALL_THICKNESS + hw) * 10) / 10;
      const maxX = Math.floor((width - ROOM_WALL_THICKNESS - hw) * 10) / 10;
      const minZ = Math.ceil((ROOM_WALL_THICKNESS + hd) * 10) / 10;
      const maxZ = Math.floor((depth - ROOM_WALL_THICKNESS - hd) * 10) / 10;
      if (minX <= maxX) nextX = Math.max(minX, Math.min(maxX, nextX));
      if (minZ <= maxZ) nextZ = Math.max(minZ, Math.min(maxZ, nextZ));
    }
    onDraft({ ...draft, pose: { x: nextX, z: nextZ, turn: nextTurn } });
  };
  const cycleSideSlot = (delta: -1 | 1) => {
    if (!activeSideFree.length) return;
    const base = activeSideIdx >= 0 ? activeSideIdx : 0;
    const next = activeSideFree[(base + delta + activeSideFree.length) % activeSideFree.length]!;
    soundClick();
    onDraft({ ...draft, pose: { side: next.side, x: Number(next.x.toFixed(2)) } });
  };
  const confirm = () => {
    const result = draft.buy
      ? buyRoomDecor(game, room.id, draft.decorId, draft.pose)
      : moveRoomDecor(game, room.id, draft.index, draft.pose);
    apply(result);
    if (typeof result !== "string") {
      soundClick();
      onDraft(null);
    }
  };

  return (
    <section
      data-testid="campus-inspector"
      data-placement-hud="true"
      className="aurelia-placement-hud"
      aria-label="Posizionamento arredo"
    >
      <div
        data-testid="decor-layout-editor"
        data-placement={def.placement}
        data-valid={String(!block)}
      >
        <div className="aurelia-placement-hud-head">
          <div className="aurelia-placement-hud-title">
            <span className="decor-installed-thumb">
              <DecorPortrait id={draft.decorId} />
            </span>
            <div><strong>{def.name}</strong><small data-testid="placement-mode-badge" className="block text-[11px] font-semibold text-[#d7eef7]">{draft.buy?`Nuovo acquisto · ${price(def.cost)}`:"Spostamento gratuito · Già acquistato"}</small></div>
          </div>
          <span data-testid="decor-pose-value" className="aurelia-placement-pose-badge">
            {isFloorDecorPose(draft.pose)
              ? `${draft.pose.x.toFixed(1)} · ${draft.pose.z.toFixed(1)} · ${draft.pose.turn * 90}°`
              : `Parete ${DECOR_SIDE_LABEL[draft.pose.side]}`}
          </span>
          <button
            type="button"
            className="aurelia-placement-plan-toggle"
            data-testid="toggle-placement-plan"
            aria-expanded={showPlan}
            onClick={() => {
              soundClick();
              setShowPlan((v) => !v);
            }}
          >
            <Map className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{showPlan?"Vista 3D":"Piantina"}</span>
          </button>
        </div>

        {showPlan && (
          <div className="aurelia-placement-plan-drawer">
            <svg
              viewBox={isWall ? `-.58 -.58 ${width + 1.16} ${depth + 1.16}` : `-.32 -.32 ${width + 0.64} ${depth + 0.64}`}
              aria-label={isFloor ? "Pianta interattiva degli arredi" : "Pianta delle pareti disponibili"}
              data-testid="decor-layout-plan"
              className={`aurelia-equipment-plan aurelia-decor-plan ${isWall ? "is-wall-mode" : ""}`}
              onPointerDown={
                isFloor
                  ? (event) => {
                      dragPointer.current = event.pointerId;
                      try {
                        event.currentTarget.setPointerCapture(event.pointerId);
                      } catch { /* pointer capture optional */ }
                      pointToMove(event.currentTarget, event.clientX, event.clientY);
                    }
                  : undefined
              }
              onPointerMove={
                isFloor
                  ? (event) => {
                      if (dragPointer.current !== event.pointerId) return;
                      pointToMove(event.currentTarget, event.clientX, event.clientY);
                    }
                  : undefined
              }
              onPointerUp={
                isFloor
                  ? (event) => {
                      if (dragPointer.current !== event.pointerId) return;
                      dragPointer.current = null;
                      try {
                        event.currentTarget.releasePointerCapture(event.pointerId);
                      } catch { /* pointer capture optional */ }
                    }
                  : undefined
              }
              onPointerCancel={
                isFloor
                  ? (event) => {
                      if (dragPointer.current !== event.pointerId) return;
                      dragPointer.current = null;
                      try {
                        event.currentTarget.releasePointerCapture(event.pointerId);
                      } catch { /* pointer capture optional */ }
                    }
                  : undefined
              }
            >
              <rect
                x="0"
                y="0"
                width={width}
                height={depth}
                fill="#e1f4ff"
                stroke="#337497"
                strokeWidth=".09"
                rx=".08"
              />
              {Array.from({ length: room.w * room.h }, (_, i) => (
                <rect
                  key={i}
                  x={(i % room.w) * ROOM_TILE_SIZE}
                  y={Math.floor(i / room.w) * ROOM_TILE_SIZE}
                  width={ROOM_TILE_SIZE}
                  height={ROOM_TILE_SIZE}
                  fill="none"
                  stroke="#98c9e2"
                  strokeWidth=".028"
                />
              ))}
              {door && (
                <g pointerEvents="none">
                  <rect
                    x={door.minX}
                    y={door.minZ}
                    width={door.maxX - door.minX}
                    height={door.maxZ - door.minZ}
                    fill="#ffdb72"
                    stroke="#b97615"
                    strokeWidth=".045"
                    rx=".06"
                  />
                  <text
                    x={(door.minX + door.maxX) / 2}
                    y={(door.minZ + door.maxZ) / 2 + 0.09}
                    fontSize=".26"
                    fontWeight="700"
                    textAnchor="middle"
                    fill="#6b4b14"
                  >
                    Porta
                  </text>
                </g>
              )}
              {route?.routes.map(
                (r) =>
                  r.route && (
                    <polyline
                      key={r.id}
                      points={r.route.map((p) => `${p.x},${p.z}`).join(" ")}
                      fill="none"
                      stroke="#077546"
                      strokeWidth=".06"
                      strokeDasharray=".14 .09"
                      strokeLinecap="round"
                      pointerEvents="none"
                    />
                  ),
              )}
              {fixed && (
                <rect
                  x={fixed.bounds.minX}
                  y={fixed.bounds.minZ}
                  width={fixed.bounds.maxX - fixed.bounds.minX}
                  height={fixed.bounds.maxZ - fixed.bounds.minZ}
                  rx=".06"
                  fill="#b8a991"
                  fillOpacity=".85"
                  stroke="#7d6e58"
                  strokeWidth=".04"
                  pointerEvents="none"
                />
              )}
              {room.slots.map((slot, i) => {
                const p = equipmentPose(room, i, navDoor);
                const size = slot.item
                  ? equipmentFootprint(slot.item.defId, slot.item.level)
                  : { width: 1.5, depth: 1.5 };
                const b = p && size ? rotatedFloorBounds(size, p) : null;
                if (!b || !p) return null;
                return (
                  <g key={i} pointerEvents="none">
                    <rect
                      x={b.minX}
                      y={b.minZ}
                      width={b.maxX - b.minX}
                      height={b.maxZ - b.minZ}
                      rx=".09"
                      fill={slot.item ? "#487ca0" : "#f7f4ea"}
                      fillOpacity={slot.item ? 0.9 : 0.6}
                      stroke="#204768"
                      strokeWidth=".04"
                      strokeDasharray={slot.item ? undefined : ".14 .09"}
                    />
                    <text
                      x={p.x}
                      y={p.z + 0.1}
                      fontSize=".3"
                      fontWeight="800"
                      textAnchor="middle"
                      fill={slot.item ? "#fff" : "#4e6759"}
                    >
                      {slot.item ? i + 1 : "+"}
                    </text>
                  </g>
                );
              })}
              {otherDecor.map((o) => (
                <rect
                  key={o.id}
                  x={o.bounds.minX}
                  y={o.bounds.minZ}
                  width={o.bounds.maxX - o.bounds.minX}
                  height={o.bounds.maxZ - o.bounds.minZ}
                  rx=".05"
                  fill="#6f8e70"
                  fillOpacity=".82"
                  stroke="#3f5940"
                  strokeWidth=".035"
                  pointerEvents="none"
                />
              ))}
              {isFloor && activeBounds && floorSize && isFloorDecorPose(draft.pose) && (
                <g pointerEvents="none">
                  <rect
                    x={activeBounds.minX}
                    y={activeBounds.minZ}
                    width={activeBounds.maxX - activeBounds.minX}
                    height={activeBounds.maxZ - activeBounds.minZ}
                    rx=".07"
                    fill={block ? "#f57961" : "#2fe0ba"}
                    fillOpacity=".95"
                    stroke={block ? "#7d2824" : "#025b55"}
                    strokeWidth=".06"
                  />
                  <polygon
                    points={frontChevronPoints(
                      draft.pose.x,
                      draft.pose.z,
                      draft.pose.turn,
                      floorSize.width / 2,
                      floorSize.depth / 2,
                    )}
                    fill={block ? "#9e3430" : "#005e58"}
                    stroke="#fffdf6"
                    strokeWidth=".025"
                  />
                </g>
              )}
              {isWall && (
                <g>
                  <text x={width / 2} y={-0.3} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#173e55">N</text>
                  <text x={width / 2} y={depth + 0.49} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#173e55">S</text>
                  <text x={-0.39} y={depth / 2 + 0.07} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#173e55">O</text>
                  <text x={width + 0.39} y={depth / 2 + 0.07} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#173e55">E</text>
                  {wallOptions.map((c) => {
                    const cx =
                      c.side === "N" || c.side === "S"
                        ? width / 2 + c.x
                        : c.side === "E"
                          ? width - 0.08
                          : 0.08;
                    const cz =
                      c.side === "N" ? 0.08 : c.side === "S" ? depth - 0.08 : depth / 2 + c.x;
                    const selected =
                      !!wallPose &&
                      wallPose.side === c.side &&
                      Math.abs(wallPose.x - c.x) < 0.02;
                    return (
                      <g
                        key={`${c.side}:${c.x.toFixed(2)}`}
                        style={{ cursor: c.occupied ? "not-allowed" : "pointer" }}
                        onClick={() => {
                          if (c.occupied) return;
                          soundClick();
                          onDraft({
                            ...draft,
                            pose: { side: c.side, x: Number(c.x.toFixed(2)) },
                          });
                        }}
                      >
                        <circle cx={cx} cy={cz} r=".45" fill="transparent" />
                        <circle
                          cx={cx}
                          cy={cz}
                          r={selected ? ".22" : ".17"}
                          fill={selected ? "#2fe0ba" : c.occupied ? "#d1a36b" : "#50d9ac"}
                          stroke={selected ? "#fffdf6" : c.occupied ? "#7f5524" : "#245743"}
                          strokeWidth={selected ? ".06" : ".04"}
                        />
                        {selected && (
                          <circle cx={cx} cy={cz} r=".29" fill="none" stroke="#005e58" strokeWidth=".035" />
                        )}
                      </g>
                    );
                  })}
                </g>
              )}
            </svg>
            <p className="aurelia-placement-plan-hint">
              {isFloor
                ? "Tocca o trascina · Tratteggio verde = percorso libero"
                : "Tocca un punto verde o usa i tasti parete qui sotto"}
            </p>
          </div>
        )}

        <div className="aurelia-placement-hud-body">
          <p
            role="status"
            data-testid="decor-move-status"
            className="aurelia-placement-status"
            data-valid={String(!block)}
          >
            {block ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {block ??
                (isFloor
                  ? (showPlan?"Percorsi liberi":"Trascina in 3D · Zoom con due dita")
                  : (showPlan?"Scegli parete e posizione":"Tocca una parete in 3D o scegli qui sotto"))}
            </span>
          </p>
          {block&&!showPlan&&<button type="button" data-testid="placement-show-obstacle" className="aurelia-game-btn is-secondary aurelia-btn-compact w-full min-h-11 mt-1" onClick={()=>{soundClick();setShowPlan(true);}}>Vedi ostacolo in piantina</button>}

          {isFloor && isFloorDecorPose(draft.pose) ? (
            <div className="aurelia-placement-controls">
              <div className="aurelia-nudge-strip" role="group" aria-label="Sposta di 0,2 unità">
                <button
                  type="button"
                  aria-label="Sinistra"
                  onClick={() => moveFloor((draft.pose as FloorPose).x - 0.2, (draft.pose as FloorPose).z)}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Su"
                  onClick={() => moveFloor((draft.pose as FloorPose).x, (draft.pose as FloorPose).z - 0.2)}
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Giù"
                  onClick={() => moveFloor((draft.pose as FloorPose).x, (draft.pose as FloorPose).z + 0.2)}
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Destra"
                  onClick={() => moveFloor((draft.pose as FloorPose).x + 0.2, (draft.pose as FloorPose).z)}
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                className="aurelia-game-btn is-gold aurelia-placement-rotate"
                data-testid="rotate-decor"
                onClick={rotateFloor}
              >
                <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ruota 90°</span>
              </button>
            </div>
          ) : (
            <div className="aurelia-placement-wall-row">
              <div className="aurelia-wall-sides" role="group" aria-label="Pareti disponibili">
                {freeWallSides.map((side) => {
                  const firstFree = wallOptions.find((c) => c.side === side && !c.occupied);
                  const selected = wallPose?.side === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      data-testid={`wall-side-${side}`}
                      aria-pressed={selected}
                      onClick={() => {
                        if (!firstFree) return;
                        soundClick();
                        onDraft({
                          ...draft,
                          pose: { side: firstFree.side, x: Number(firstFree.x.toFixed(2)) },
                        });
                      }}
                    >
                      {DECOR_SIDE_LABEL[side]}
                    </button>
                  );
                })}
              </div>
              {activeSideFree.length > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Punto precedente"
                    data-testid="wall-slot-prev"
                    className="aurelia-game-btn is-secondary aurelia-btn-compact"
                    onClick={() => cycleSideSlot(-1)}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="aurelia-wall-count">
                    {Math.max(1, activeSideIdx + 1)}/{activeSideFree.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Punto successivo"
                    data-testid="wall-slot-next"
                    className="aurelia-game-btn is-secondary aurelia-btn-compact"
                    onClick={() => cycleSideSlot(1)}
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="aurelia-placement-actions">
            <button type="button" className="aurelia-game-btn is-secondary" data-testid="restore-pose"
              aria-label="Ripristina posizione iniziale" title="Ripristina posizione iniziale"
              onClick={()=>onDraft({...draft,pose:initialPose.current})}>
              <RotateCcw size={19} aria-hidden/>
            </button>
            <button
              type="button"
              className="aurelia-game-btn is-secondary"
              onClick={() => onDraft(null)}
            >
              Annulla
            </button>
            <button
              type="button"
              className="aurelia-game-btn is-upgrade flex-1"
              data-testid="confirm-decor-move"
              disabled={!!block}
              onClick={confirm}
            >
              {draft.buy ? `Acquista · ${price(def.cost)}` : "Conferma spostamento · 0 €"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function RoomResizeHud({
  game,
  room,
  draft,
  onDraft,
  apply,
}: {
  game: Game;
  room: Room;
  draft: RoomResizeDraft;
  onDraft: (next: RoomResizeDraft | null) => void;
  apply: (v: Game | string) => void;
}) {
  const original = { c: room.c, r: room.r, w: room.w, h: room.h };
  const target = draft.target;
  const changed =
    target.c !== room.c || target.r !== room.r || target.w !== room.w || target.h !== room.h;
  const quote = roomResizeQuote(game, room.id, target);
  const adjust = (edge: RoomResizeEdge, delta: number) => {
    soundClick();
    onDraft({ ...draft, target: adjustRoomResize(game, room, target, edge, delta) });
  };

  return (
    <section
      data-testid="campus-inspector"
      data-placement-hud="true"
      className="aurelia-placement-hud"
      aria-label="Ridimensionamento stanza"
    >
      <div data-testid="room-resize-editor">
        <div className="aurelia-placement-hud-head">
          <div className="aurelia-placement-hud-title">
            <Maximize2 size={20} aria-hidden className="shrink-0 text-cyan-200"/>
            <strong>{roomDef(room.type).name} · {room.w}×{room.h}{changed&&<span className="inline-block"> → {target.w}×{target.h}</span>}</strong>
          </div>
          <span className="aurelia-placement-pose-badge">
            {!changed?"Perimetro":quote.block?"Bloccato":quote.cost?price(quote.cost):"Nessun rimborso"}
          </span>
        </div>

        <div className="aurelia-placement-hud-body">
          <p
            role="status"
            className="aurelia-placement-status"
            data-valid={String(!changed || !quote.block)}
          >
            {changed && quote.block ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {changed && quote.block
                ? quote.block
                : changed
                  ? [quote.added ? "+"+quote.added : null, quote.removed ? "−"+quote.removed : null]
                      .filter(Boolean).join(" / ")+" caselle · "+quote.stations+" postazioni · Base "+price(quote.upkeep)+"/sett."+(quote.cost>0?" · Cassa dopo "+price(game.cash-quote.cost):"")
                  : "Trascina i bordi in 3D o regola un lato qui sotto"}
            </span>
          </p>

          <div className="aurelia-resize-edge-strip">
            {(
              [
                ["N", "N", "Nord"],
                ["S", "S", "Sud"],
                ["W", "O", "Ovest"],
                ["E", "E", "Est"],
              ] as const
            ).map(([edge, short, label]) => (
              <div key={edge} className="aurelia-resize-edge-pill">
                <button
                  type="button"
                  aria-label={`Riduci ${label}`}
                  disabled={adjustRoomResize(game,room,target,edge,-1)===target}
                  data-testid={`resize-${edge}-minus`}
                  onClick={() => adjust(edge, -1)}
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span title={label}>{short}</span>
                <button
                  type="button"
                  aria-label={`Estendi ${label}`}
                  disabled={adjustRoomResize(game,room,target,edge,1)===target}
                  data-testid={`resize-${edge}-plus`}
                  onClick={() => adjust(edge, 1)}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="aurelia-placement-actions">
            <button
              type="button"
              className="aurelia-game-btn is-secondary aurelia-btn-compact"
              aria-label="Ripristina" title="Ripristina" disabled={!changed}
              onClick={() => onDraft({ roomId: room.id, target: original })}
            >
              <RotateCcw size={19} aria-hidden />
            </button>
            <button
              type="button"
              className="aurelia-game-btn is-secondary aurelia-btn-compact"
              onClick={() => onDraft(null)}
            >
              Annulla
            </button>
            <button
              type="button"
              className="aurelia-game-btn is-upgrade flex-1"
              data-testid="confirm-room-resize"
              disabled={!changed || !!quote.block}
              onClick={() => {
                const result = resizeRoom(game, room.id, draft.target);
                apply(result);
                if (typeof result !== "string") {
                  soundBuild();
                  onDraft(null);
                }
              }}
            >
              {quote.cost&&!quote.block?"Paga e conferma":"Conferma"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function RoomMoveHud({
  room,
  onCancel,
}: {
  room: Room;
  onCancel: () => void;
}) {
  return (
    <section
      data-testid="room-move-hud"
      className="aurelia-placement-hud"
      aria-label="Spostamento stanza"
    >
      <div data-testid="campus-mode-notice" data-mode="move">
        <div className="aurelia-placement-hud-head">
          <div className="aurelia-placement-hud-title">
            <Move className="h-4 w-4 shrink-0" aria-hidden="true" />
            <strong>Sposta · {roomDef(room.type).name}</strong>
          </div>
          <span className="aurelia-placement-pose-badge">
            {room.w}×{room.h}
          </span>
        </div>
        <div className="aurelia-placement-hud-body">
          <div className="aurelia-placement-actions">
            <span className="aurelia-room-move-hint">
              Scegli una casella. Verifica i collegamenti prima di confermare.
            </span>
            <button
              type="button"
              className="aurelia-game-btn is-secondary"
              onClick={onCancel}
            >
              Annulla
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
