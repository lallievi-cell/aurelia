import { useRef } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Move,
  RotateCw,
} from "lucide-react";
import {
  buyRoomDecor,
  decorDef,
  euro,
  moveRoomDecor,
  roomDecorLayout,
  type Game,
  type Room,
} from "@/tycoon/model";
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
import {
  equipmentCirculationQuote,
  equipmentPose,
  localRoomBounds,
  manualFloorDecorObstacles,
  roomDoorReservation,
} from "@/tycoon/engine/equipmentPlacement";
import { equipmentFootprint } from "@/tycoon/engine/equipmentFootprints";
import {
  ROOM_TILE_SIZE,
  ROOM_WALL_THICKNESS,
  rotatedFloorBounds,
  type FloorPose,
} from "@/tycoon/engine/interiorGeometry";
import { campusNavigation } from "@/tycoon/engine/navigation";
import { soundClick } from "@/tycoon/audio";
import { DecorPortrait } from "./DecorPortrait";
import "./equipmentLayoutEditor.css";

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
  const size = 0.14;
  const tip = 0.14;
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

export function DecorLayoutEditor({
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
  apply: (value: Game | string) => void;
}) {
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

  const floorSize = isFloor ? floorDecorSize(draft.decorId) : null;
  const activeBounds =
    isFloor && floorSize && isFloorDecorPose(draft.pose)
      ? rotatedFloorBounds(floorSize, draft.pose)
      : null;

  const route =
    isFloor && !block && isFloorDecorPose(draft.pose)
      ? equipmentCirculationQuote(game, room.id, undefined, {
          index: draft.buy ? room.decor?.length ?? 0 : draft.index,
          id: draft.decorId,
          pose: draft.pose,
        })
      : equipmentCirculationQuote(game, room.id);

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
  const wallPose = isWall && isWallDecorPose(draft.pose) ? draft.pose : null;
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
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    moveFloor(point.x, point.y);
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
    if (typeof result !== "string") soundClick();
    apply(result);
    if (typeof result !== "string") onDraft(null);
  };

  return (
    <section
      className="aurelia-equipment-layout aurelia-decor-layout"
      data-testid="decor-layout-editor"
      data-placement={def.placement}
      data-valid={String(!block)}
    >
      <header>
        <div className="aurelia-layout-head">
          <div className="aurelia-decor-editor-title">
            <span className="decor-installed-thumb">
              <DecorPortrait id={draft.decorId} />
            </span>
            <strong>Posizione · {def.name}</strong>
          </div>
          <span data-testid="decor-pose-value" className="aurelia-layout-pose-pill">
            {isFloorDecorPose(draft.pose)
              ? `${draft.pose.x.toFixed(1)} · ${draft.pose.z.toFixed(1)} · ${draft.pose.turn * 90}°`
              : `Parete ${DECOR_SIDE_LABEL[draft.pose.side]}`}
          </span>
        </div>
        <small>
          {isFloor
            ? "Trascina col dito sulla pianta o in 3D. La freccia indica il fronte."
            : "Tocca un punto verde sulle pareti della pianta o scegli la parete qui sotto."}
          {draft.buy ? ` Acquisto · ${euro(def.cost)} alla conferma.` : " Spostamento gratuito."}
        </small>
      </header>

      <svg
        viewBox={`-.32 -.32 ${width + 0.64} ${depth + 0.64}`}
        aria-label={isFloor ? "Pianta interattiva degli arredi" : "Pianta delle pareti disponibili"}
        data-testid="decor-layout-plan"
        className={`aurelia-equipment-plan aurelia-decor-plan ${isWall ? "is-wall-mode" : ""}`}
        onPointerDown={
          isFloor
            ? (event) => {
                dragPointer.current = event.pointerId;
                try {
                  event.currentTarget.setPointerCapture(event.pointerId);
                } catch {}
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
                } catch {}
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
                } catch {}
              }
            : undefined
        }
      >
        <rect
          x="0"
          y="0"
          width={width}
          height={depth}
          fill="#e4ece0"
          stroke="#506f63"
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
            stroke="#a6bba8"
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
              fill="#ecd092"
              stroke="#b0873c"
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
                stroke="#228157"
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
                fill={slot.item ? "#688886" : "#f7f4ea"}
                fillOpacity={slot.item ? 0.9 : 0.6}
                stroke="#527268"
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
              fill={block ? "#c95e58" : "#2f9869"}
              fillOpacity=".95"
              stroke={block ? "#7d2824" : "#164f36"}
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
              fill={block ? "#9e3430" : "#1b6d49"}
              stroke="#fffdf6"
              strokeWidth=".025"
            />
          </g>
        )}
        {isWall && (
          <g>
            <text x={width / 2} y={-0.12} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#3b5a50">N</text>
            <text x={width / 2} y={depth + 0.24} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#3b5a50">S</text>
            <text x={-0.17} y={depth / 2 + 0.07} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#3b5a50">O</text>
            <text x={width + 0.17} y={depth / 2 + 0.07} fontSize=".22" fontWeight="800" textAnchor="middle" fill="#3b5a50">E</text>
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
                isWallDecorPose(draft.pose) &&
                draft.pose.side === c.side &&
                Math.abs(draft.pose.x - c.x) < 0.02;
              return (
                <g
                  key={`${c.side}:${c.x.toFixed(2)}`}
                  style={{ cursor: c.occupied ? "not-allowed" : "pointer" }}
                  onClick={() => {
                    if (c.occupied) return;
                    soundClick();
                    onDraft({ ...draft, pose: { side: c.side, x: Number(c.x.toFixed(2)) } });
                  }}
                >
                  <circle cx={cx} cy={cz} r=".45" fill="transparent" />
                  <circle
                    cx={cx}
                    cy={cz}
                    r={selected ? ".22" : ".17"}
                    fill={selected ? "#2f9869" : c.occupied ? "#d1a36b" : "#89c9aa"}
                    stroke={selected ? "#fffdf6" : c.occupied ? "#7f5524" : "#245743"}
                    strokeWidth={selected ? ".06" : ".04"}
                  />
                  {selected && (
                    <circle
                      cx={cx}
                      cy={cz}
                      r=".29"
                      fill="none"
                      stroke="#1b6d49"
                      strokeWidth=".035"
                    />
                  )}
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {isFloor && isFloorDecorPose(draft.pose) ? (
        <div className="aurelia-layout-pad">
          <div className="aurelia-layout-dpad" role="group" aria-label="Sposta di 0,2 unità">
            <button
              type="button"
              className="is-up"
              aria-label="Su"
              onClick={() => moveFloor(draft.pose.x, (draft.pose as FloorPose).z - 0.2)}
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="is-left"
              aria-label="Sinistra"
              onClick={() => moveFloor(draft.pose.x - 0.2, (draft.pose as FloorPose).z)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="is-center" aria-hidden="true">
              <Move className="h-3.5 w-3.5" />
            </span>
            <button
              type="button"
              className="is-right"
              aria-label="Destra"
              onClick={() => moveFloor(draft.pose.x + 0.2, (draft.pose as FloorPose).z)}
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="is-down"
              aria-label="Giù"
              onClick={() => moveFloor(draft.pose.x, (draft.pose as FloorPose).z + 0.2)}
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="aurelia-layout-pad-side">
            <button
              type="button"
              className="aurelia-game-btn is-gold w-full"
              data-testid="rotate-decor"
              onClick={() => {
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
                onDraft({
                  ...draft,
                  pose: {
                    x: nextX,
                    z: nextZ,
                    turn: nextTurn,
                  },
                });
              }}
            >
              <RotateCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ruota 90°</span>
            </button>
            <p
              role="status"
              data-testid="decor-move-status"
              className="aurelia-layout-status"
              data-valid={String(!block)}
            >
              {block ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{block ?? "Posizione valida · percorsi liberi"}</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="aurelia-wall-picker">
          <div className="aurelia-wall-sides" role="group" aria-label="Pareti disponibili">
            {freeWallSides.map((side) => {
              const firstFree = wallOptions.find((c) => c.side === side && !c.occupied);
              const selected = isWallDecorPose(draft.pose) && draft.pose.side === side;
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
            <div className="aurelia-wall-cycle">
              <button
                type="button"
                className="aurelia-game-btn is-secondary aurelia-btn-compact"
                data-testid="wall-slot-prev"
                onClick={() => cycleSideSlot(-1)}
              >
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Punto prec.</span>
              </button>
              <span className="aurelia-wall-count">
                {Math.max(1, activeSideIdx + 1)}/{activeSideFree.length}
              </span>
              <button
                type="button"
                className="aurelia-game-btn is-secondary aurelia-btn-compact"
                data-testid="wall-slot-next"
                onClick={() => cycleSideSlot(1)}
              >
                <span>Punto succ.</span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
          <p
            role="status"
            data-testid="decor-move-status"
            className="aurelia-layout-status"
            data-valid={String(!block)}
          >
            {block ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{block ?? "Parete libera e visibile"}</span>
          </p>
        </div>
      )}

      <div className="aurelia-layout-actions">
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
          {draft.buy ? `Acquista · ${euro(def.cost)}` : "Conferma posizione"}
        </button>
      </div>
    </section>
  );
}
