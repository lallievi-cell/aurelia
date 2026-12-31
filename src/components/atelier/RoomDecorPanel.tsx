import {useCampusConfirm} from "./CampusConfirm";
import { useEffect, useRef, useState } from "react";
import { DecorPortrait } from "./DecorPortrait";
import { ChevronDown, MapPin, Move, RotateCcw } from "lucide-react";
import {
  buyRoomDecor,
  canBuyRoomDecor,
  campusDecorQuality,
  DECOR_CATALOG,
  decorDef,
  euro,
  MAX_ROOM_DECOR,
  resetRoomDecorLayout,
  roomComfort,
  roomDecorState,
  roomOnline,
  sellRoomDecor,
  type Game,
  type Room,
} from "@/tycoon/model";
import { decorQualityBonus, decorZoneBlock } from "@/tycoon/engine/roomComfort";
import { isWallDecorPose } from "@/tycoon/engine/decorPlan";
import {
  currentDecorPose,
  DECOR_SIDE_LABEL,
  defaultDecorDraftPose,
  manualDecorRoom,
  type DecorMoveDraft,
} from "@/tycoon/engine/decorPlacement";
import { hasManualDecor } from "@/tycoon/engine/equipmentPlacement";
import { soundClick } from "@/tycoon/audio";
import { GlossaryLink } from "./CampusGlossary";
import type { GlossaryTermId } from "@/tycoon/engine/glossary";
import { DecorLayoutEditor } from "./DecorLayoutEditor";

export function RoomDecorPanel({
  game,
  room,
  apply,
  onGlossary,
  decorMoveDraft,
  onDecorMoveDraft,
  embedded = false,
}: {
  game: Game;
  room: Room;
  apply: (result: Game | string) => void;
  onGlossary?: (term: GlossaryTermId) => void;
  decorMoveDraft?: DecorMoveDraft | null;
  onDecorMoveDraft?: (draft: DecorMoveDraft | null) => void;
  embedded?: boolean;
}) {
  const confirm=useCampusConfirm();
  const [filter, setFilter] = useState<"all" | "floor" | "wall">("all");
  const [compatibleOnly, setCompatibleOnly] = useState(false);
  const editorWrapRef = useRef<HTMLDivElement>(null);
  const installed = room.decor ?? [];
  const { placed, decor, comfort } = roomDecorState(game, room);
  const stored = installed.length - placed.size;
  const online = roomOnline(game, room) && room.halt === 0;
  const quality = campusDecorQuality(game);
  const canPlaceManually = manualDecorRoom(game, room) && !!onDecorMoveDraft;
  const activeDraft = decorMoveDraft?.roomId === room.id ? decorMoveDraft : null;

  useEffect(() => {
    if (activeDraft) {
      requestAnimationFrame(() => {
        editorWrapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  }, [activeDraft?.roomId, activeDraft?.index, activeDraft?.decorId, activeDraft?.buy]);

  const board = (items: typeof decor) =>
    decorQualityBonus([{ type: room.type, decor: items }], () => online);
  const hasBoard = board(decor);
  const commit = (result: Game | string) => {
    if (typeof result !== "string") soundClick();
    apply(result);
  };

  const entries = DECOR_CATALOG.filter((item) => filter === "all" || item.placement === filter)
    .map((item) => {
      const block = canBuyRoomDecor(game, room.id, item.id);
      const zoneBlocked = !!decorZoneBlock(room.type, item);
      const next = [...decor, item.id];
      const delta = roomComfort({ type: room.type, decor: next }).score - comfort.score;
      const qualityGain =
        item.id === "targa-qualita" && !hasBoard && quality < 2 && board(next) > 0;
      const tier = !block ? 0 : !zoneBlocked ? 1 : 2;
      const impact = (qualityGain ? 10 : 0) + delta;
      const manualCandidate =
        canPlaceManually &&
        !zoneBlocked &&
        (!block || block === "Manca spazio sul pavimento")
          ? defaultDecorDraftPose(game, room, item.id)
          : null;
      return { item, block, zoneBlocked, delta, qualityGain, tier, impact, manualCandidate };
    })
    .filter((e) => !compatibleOnly || !e.zoneBlocked)
    .sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.tier === 0 && a.impact !== b.impact) return b.impact - a.impact;
      return a.item.cost - b.item.cost;
    });

  const body = (
    <section
      data-testid="room-decor-section"
      aria-label="Ambiente e decoro"
      className="aurelia-inspector-section grid gap-2.5"
    >
      <div className="decor-comfort-hero" data-testid="room-decor-comfort">
        <div className="decor-comfort-head">
          <div>
            <small className="aurelia-room-kicker">Benessere ambiente</small>
            <strong className="decor-comfort-score">Comfort {comfort.score}/100</strong>
          </div>
          <span className="decor-slot-pill">
            {installed.length}/{MAX_ROOM_DECOR} arredi
          </span>
        </div>
        <div
          className="decor-comfort-track"
          role="progressbar"
          aria-label="Livello comfort"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={comfort.score}
        >
          <i
            className="decor-comfort-fill"
            style={{ width: `${Math.min(100, Math.max(0, comfort.score))}%` }}
          />
          <span className="decor-comfort-tick" style={{ left: "56%" }} aria-hidden="true">
            <b>56</b>
          </span>
          <span className="decor-comfort-tick" style={{ left: "64%" }} aria-hidden="true">
            <b>64</b>
          </span>
        </div>
        <div className="decor-comfort-badges">
          <span data-active={comfort.score >= 56 ? "true" : "false"}>56+ · +1 morale</span>
          <span data-active={comfort.score >= 64 ? "true" : "false"}>64+ · +2 morale</span>
          {online && comfort.workMoraleLift > 0 && (
            <span data-active="true">Attivo: +{comfort.workMoraleLift}/sett.</span>
          )}
          {!!hasBoard && <span data-active="true">+{quality}/2 qualità campus</span>}
        </div>
      </div>

      {activeDraft && onDecorMoveDraft && (
        <div ref={editorWrapRef} className="decor-editor-wrap">
          <DecorLayoutEditor
            game={game}
            room={room}
            draft={activeDraft}
            onDraft={onDecorMoveDraft}
            apply={apply}
          />
        </div>
      )}

      {stored > 0 && (
        <p role="status" className="rounded-lg bg-amber/10 p-2 text-sm text-ink">
          Gli arredi riposti ({stored}) tornano al loro posto appena si libera spazio. Nel frattempo
          non danno bonus.
        </p>
      )}
      {installed.map((id, i) => {
        const item = decorDef(id);
        if (!item) return null;
        const manualPose = room.decorPoses?.[i];
        const isEditingThis = !!activeDraft && !activeDraft.buy && activeDraft.index === i;
        return (
          <div key={id + "-" + i} className="decor-installed-row">
            <span className="decor-installed-thumb">
              <DecorPortrait id={id} />
            </span>
            <span className="font-semibold min-w-0 flex-1 truncate">
              {item.name}
              {!placed.has(i) ? (
                <small className="block text-amber-800">Riposto</small>
              ) : manualPose ? (
                <small className="block text-xs text-mist">
                  {isWallDecorPose(manualPose)
                    ? `Parete ${DECOR_SIDE_LABEL[manualPose.side]}`
                    : "Posizione manuale"}
                </small>
              ) : null}
            </span>
            <div className="decor-installed-actions">
              {canPlaceManually && !isEditingThis && (
                <button
                  type="button"
                  className="aurelia-game-btn is-secondary aurelia-btn-compact decor-move-btn"
                  data-testid={"move-decor-" + i}
                  onClick={() => {
                    const pose = currentDecorPose(game, room, i);
                    if (!pose) return;
                    soundClick();
                    onDecorMoveDraft({ roomId: room.id, index: i, decorId: id, pose });
                  }}
                >
                  <Move className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Sposta</span>
                </button>
              )}
              <button
                type="button"
                className="aurelia-game-btn is-danger aurelia-btn-compact decor-sell-btn"
                data-testid={"sell-decor-" + i}
                onClick={()=>confirm({icon:"campus",title:"Vendere "+item.name+"?",action:"Vendi",
                  amount:Math.round(item.cost/2),detail:"L’arredo verrà rimosso dalla stanza.",
                  commit:()=>commit(sellRoomDecor(game,room.id,i))})}
              >
                Vendi · +{euro(Math.round(item.cost / 2))}
              </button>
            </div>
          </div>
        );
      })}
      {canPlaceManually && hasManualDecor(room) && !activeDraft && (
        <button
          type="button"
          className="aurelia-game-btn is-secondary aurelia-btn-compact justify-self-start"
          data-testid="reset-decor-layout"
          onClick={() => confirm({
            title:"Ripristinare tutti gli arredi?",action:"Ripristina",icon:"campus",free:true,amount:0,
            detail:"Gli arredi a parete e a pavimento torneranno alle posizioni automatiche. Manterrai tutti gli oggetti.",
            commit:()=>commit(resetRoomDecorLayout(game,room.id))
          })}
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Ripristina arredi</span>
        </button>
      )}
      <p className="text-xs text-mist" data-testid="decor-diminishing-note">
        Arredi della stessa categoria rendono meno se ripetuti (100%, 35%, 10%, poi 0%). Supporti e indicatori aggiungono funzioni alla stanza senza cambiare il comfort.
        {["lounge", "canteen"].includes(room.type) &&
          ` Bonus pausa potenziale +${comfort.moraleLift} su 4.`}
        {!!hasBoard && ` Lavagna attiva. Bonus qualità del campus +${quality} su 2.`}
      </p>
      {!online && comfort.workMoraleLift > 0 && (
        <p role="status" data-testid="decor-inactive-note" className="rounded-lg bg-amber/10 p-2 text-xs text-ink">
          Stanza non operativa: il bonus comfort (+{comfort.workMoraleLift} morale/sett.) riprende quando il reparto torna attivo.
        </p>
      )}
      {onGlossary && (
        <div>
          <GlossaryLink term="comfort" note={"Comfort della stanza "+comfort.score+"/100"} label="Cos'è il comfort?" onOpen={onGlossary} />
        </div>
      )}
      <p className="text-sm font-bold text-ink">Scegli un arredo da acquistare</p>
      <div role="group" aria-label="Tipo di arredo" className="decor-filters">
        {([
          ["all", "Tutti"],
          ["floor", "Pavimento"],
          ["wall", "Parete"],
        ] as const).map(([id, label]) => (
          <button type="button" key={id} onClick={() => setFilter(id)} aria-pressed={filter === id}>
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setCompatibleOnly((v) => !v)}
          aria-pressed={compatibleOnly}
        >
          Adatti qui
        </button>
      </div>
      <div className="decor-shelf">
        {entries.map(({ item, block, zoneBlocked, delta, qualityGain, manualCandidate }) => {
          const sameCatCount = item.weight > 0
            ? decor.filter((dId) => {
                const d = decorDef(dId);
                return !!d && d.weight > 0 && d.category === item.category && !decorZoneBlock(room.type, d);
              }).length
            : 0;
          const moraleGain = roomComfort({ type: room.type, decor: [...decor, item.id] }).workMoraleLift - comfort.workMoraleLift;
          const isSupport = item.id === "leggio-riviste" || item.blurb.startsWith("Supporto");
          return (
          <div key={item.id} className="decor-card">
            <button
              type="button"
              className="decor-buy-btn"
              disabled={!!block}
              data-testid={"buy-decor-" + item.id}
              data-zone-compatible={!zoneBlocked ? "true" : "false"}
              onClick={() => commit(buyRoomDecor(game, room.id, item.id))}
              title={item.blurb}
            >
              <span className="decor-portrait-frame">
                <DecorPortrait id={item.id} />
              </span>
              <span className="decor-card-head">
                <strong>{item.name}</strong>
                <span className="decor-price">{euro(item.cost)}</span>
              </span>
              <span className="decor-card-body">
                <small>
                  {item.placement === "wall" ? "Parete" : "Pavimento"} · {item.category}
                </small>
                <span className="decor-blurb">{item.blurb}</span>
                <span className="decor-action">
                  {block || (
                    <>
                      {delta > 0
                        ? `+${delta} comfort${moraleGain > 0 ? ` (+${moraleGain} morale/sett.)` : ""}${sameCatCount > 0 ? ` · ${sameCatCount + 1}º ${item.category}` : ""}`
                        : item.weight === 0
                          ? isSupport
                            ? "Supporto stanza · +0 comfort"
                            : item.cost >= 1500
                              ? "Indicatore stanza · +0 comfort"
                              : "Solo estetico · +0 comfort"
                          : "Categoria satura (4º oggetto: +0 comfort)"}
                      {qualityGain && " · +1 qualità"}
                    </>
                  )}
                </span>
              </span>
            </button>
            {manualCandidate && onDecorMoveDraft && (
              <button
                type="button"
                className="decor-place-btn"
                data-testid={"place-decor-" + item.id}
                onClick={() => {
                  soundClick();
                  onDecorMoveDraft({
                    roomId: room.id,
                    index: installed.length,
                    decorId: item.id,
                    pose: manualCandidate,
                    buy: true,
                  });
                }}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Scegli posizione</span>
              </button>
            )}
          </div>
          );
        })}
      </div>
    </section>
  );

  if (embedded) return body;

  return (
    <details className="aurelia-inspector-disclosure" data-testid="room-decor-toggle">
      <summary>
        <span>
          <strong>Ambiente e decoro</strong>
          <small aria-live="polite">
            Comfort {comfort.score}/100 · {installed.length}/{MAX_ROOM_DECOR}
            {stored > 0 && ` · Riposti: ${stored}`}
            {online && comfort.workMoraleLift > 0 && ` · +${comfort.workMoraleLift} morale/sett.`}
          </small>
        </span>
        <ChevronDown aria-hidden="true" className="h-4 w-4" />
      </summary>
      {body}
    </details>
  );
}
