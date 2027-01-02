import { ArrowRight, Check, Clock3, SlidersHorizontal, Zap } from "lucide-react";
import {
  hasMastery,
  hasTech,
  selectorStatus,
  setLinePolicy,
  switchShare,
  type Game,
  type Room,
} from "@/tycoon/model";
import "./lineSelector.css";

type Props = {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
  jumpTo: (id: string) => void;
};
const options = [
  [null, "Manuale"],
  ["deadlines", "Scadenze"],
  ["rush", "Solo urgenze"],
] as const;

export function LineSelector({ game, room, apply, jumpTo }: Props) {
  if (room.type !== "plant" || !hasTech(game, "flessibili")) return null;
  if (!room.slots.some((s) => s.item?.defId === "selettore-linea"))
    return (
      <button
        className="switch-buy"
        type="button"
        data-testid="selector-buy"
        onClick={() => jumpTo("room-equipment-section")}
      >
        <SlidersHorizontal size={20} />
        Installa il Selettore di linea
        <ArrowRight size={18} />
      </button>
    );
  const state = selectorStatus(game, room.id);
  if (!state) return null;
  const enabled = room.linePolicy;
  const suggested = enabled ? game : setLinePolicy(game, room.id, "deadlines");
  const example =
    typeof suggested === "string" ? null : enabled ? state : selectorStatus(suggested, room.id);
  const change = example?.choice;
  const setting = enabled ?? null;
  const settingUp = state.active?.switchSetup;
  const short = settingUp
    ? switchShare(game, state.active!) < 0.25
    : hasMastery(game, "flessibili");
  return (
    <section className="selector-board" data-testid="selector-board" data-enabled={!!enabled}>
      <header>
        <SlidersHorizontal size={23} />
        <strong>Selettore di linea</strong>
        <small>
          <Zap size={15} />
          {enabled ? "1 kW richiesto" : "Spento"}
        </small>
      </header>
      <div className="selector-controls" role="group" aria-label="Chi decide il cambio?">
        {options.map(([key, title]) => (
          <button
            type="button"
            key={key ?? "manual"}
            data-testid={"selector-" + (key ?? "manual")}
            aria-pressed={setting === key}
            onClick={() => apply(setLinePolicy(game, room.id, key))}
          >
            {setting === key && <Check aria-hidden size={15} />}
            {title}
          </button>
        ))}
      </div>
      <div className="selector-result" aria-live="polite" data-testid="selector-result">
        {change ? (
          <>
            <strong>
              {enabled ? "Dopo il lotto di " + change.current.client : "Con la regola Scadenze"}
            </strong>
            <div
              className="selector-ticket"
              data-testid="selector-target"
              data-late={change.after > change.target.due}
            >
              <span>
                {change.target.client}
                <small>Entro S{change.target.due}</small>
              </span>
              <s>S{change.before}</s>
              <ArrowRight aria-label="diventa" size={16} />
              <b>S{change.after}</b>
            </div>
            <span>
              {change.current.client} finirebbe a S{change.resume}, entro S{change.current.due}.
            </span>
          </>
        ) : (
          <strong>{state.status}</strong>
        )}
        {!change && !enabled && !state.manual && !settingUp && (
          <span>
            {example?.issue ??
              "Con Scadenze anticipi un cliente a rischio. Solo urgenze limita i cambi agli ordini urgenti."}
          </span>
        )}
        {enabled && !state.issue && !state.manual && !settingUp && (
          <span>
            {enabled === "rush"
              ? "Anticipa solo le urgenze a rischio."
              : "Anticipa chi rischia un ritardo."}{" "}
            Le altre scadenze restano protette nella stima.
          </span>
        )}
        <small>
          <Clock3 size={16} />
          {settingUp ? "Avvio" : "Cambio automatico"} · {short ? "⅛" : "¼"} di turno
          {!enabled && !settingUp ? " · 1 kW se attivo" : ""}
        </small>
      </div>
    </section>
  );
}
