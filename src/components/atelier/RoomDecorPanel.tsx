import { ChevronDown } from "lucide-react";
import {
  buyRoomDecor,
  canBuyRoomDecor,
  campusDecorQuality,
  DECOR_CATALOG,
  decorDef,
  euro,
  MAX_ROOM_DECOR,
  roomComfort,
  roomDecorState,
  roomOnline,
  sellRoomDecor,
  type Game,
  type Room,
} from "@/tycoon/model";
import { decorQualityBonus } from "@/tycoon/engine/roomComfort";
import { soundClick } from "@/tycoon/audio";

export function RoomDecorPanel({
  game,
  room,
  apply,
}: {
  game: Game;
  room: Room;
  apply: (result: Game | string) => void;
}) {
  const installed = room.decor ?? [];
  const { placed, decor, comfort } = roomDecorState(game, room);
  const stored = installed.length - placed.size;
  const online = roomOnline(game, room) && room.halt === 0;
  const quality = campusDecorQuality(game);
  const board = (items: typeof decor) =>
    decorQualityBonus([{ type: room.type, decor: items }], () => online);
  const hasBoard = board(decor);
  const commit = (result: Game | string) => {
    if (typeof result !== "string") soundClick();
    apply(result);
  };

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
      <section
        data-testid="room-decor-section"
        aria-label="Ambiente e decoro"
        className="aurelia-inspector-section grid gap-2"
      >
        {stored > 0 && (
          <p role="status" className="rounded-lg bg-amber/10 p-2 text-sm text-ink">
            Gli arredi riposti tornano al loro posto appena si libera spazio. Nel frattempo non
            danno bonus.
          </p>
        )}
        {installed.map((id, i) => {
          const item = decorDef(id);
          if (!item) return null;
          return (
            <div
              key={id + "-" + i}
              className="flex items-center justify-between gap-2 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-sm"
            >
              <span className="font-semibold">
                {item.name}
                {!placed.has(i) && <small className="block text-amber-800">Riposto</small>}
              </span>
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-full px-2 text-xs font-bold text-teal hover:bg-teal/10 cursor-pointer"
                data-testid={"sell-decor-" + i}
                onClick={() => commit(sellRoomDecor(game, room.id, i))}
              >
                Vendi · +{euro(Math.round(item.cost / 2))}
              </button>
            </div>
          );
        })}
        <p className="text-xs text-mist">
          Alterna gli arredi per ottenere più comfort. A 56 e 64 il personale assegnato recupera 1 e
          2 punti di morale a settimana se la stanza è attiva.
          {["lounge", "canteen"].includes(room.type) &&
            ` Bonus pausa potenziale +${comfort.moraleLift} su 4.`}
          {!!hasBoard && ` Lavagna attiva. Bonus qualità del campus +${quality} su 2.`}
        </p>
        {DECOR_CATALOG.map((item) => {
          const block = canBuyRoomDecor(game, room.id, item.id);
          const next = [...decor, item.id];
          const delta = roomComfort({ type: room.type, decor: next }).score - comfort.score;
          const qualityGain =
            item.id === "targa-qualita" && !hasBoard && quality < 2 && board(next) > 0;
          return (
            <button
              key={item.id}
              type="button"
              disabled={!!block}
              data-testid={"buy-decor-" + item.id}
              onClick={() => commit(buyRoomDecor(game, room.id, item.id))}
              className={`min-h-11 w-full rounded-xl border p-2.5 text-left transition-colors ${block ? "border-line/70 bg-paper/60 text-mist cursor-not-allowed" : "border-line bg-card hover:border-teal cursor-pointer"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <strong className="text-sm text-ink">{item.name}</strong>
                <span className="shrink-0 text-xs font-bold tabular-nums text-teal">
                  {euro(item.cost)}
                </span>
              </span>
              <span className="block text-xs text-mist">{item.blurb}</span>
              <span
                className={`mt-1 block text-xs font-semibold ${block ? "text-amber-800" : "text-teal"}`}
              >
                {block || (
                  <>
                    {item.placement === "wall" ? "Parete" : "Pavimento"} ·{" "}
                    {delta ? `+${delta} comfort` : "Comfort invariato"}
                    {qualityGain && " · +1 obiettivo qualità"}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </section>
    </details>
  );
}
