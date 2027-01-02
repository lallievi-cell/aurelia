import {
  ArrowRight,
  CirclePause,
  RadioTower,
  Waypoints,
  Zap,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import {
  automationStatus,
  campusRoomName,
  gearDef,
  isAutomationLine,
  powerReport,
  productionQueuePlan,
  productionStatus,
  setAutomationLine,
  type Game,
  type Room,
} from "@/tycoon/model";
import { BALANCE } from "@/tycoon/balance";
import "./automationPanel.css";

type Props = {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
  visit: (roomId: string) => void;
  jumpTo: (section: string) => void;
};
const pct = (fraction: number) => Math.round(100 * fraction) + "%";

export function AutomationLink({ game, room, visit }: Props) {
  if (!isAutomationLine(room)) return null;
  const state = automationStatus(game);
  const center = state.room;
  if (!center || state.line?.id !== room.id) return null;
  return (
    <button
      type="button"
      className="signal-link"
      data-testid="automation-back"
      onClick={() => visit(center.id)}
    >
      <RadioTower size={20} />
      <span>
        Centro di automazione{" "}
        <strong>{state.active ? "Produzione +" + pct(state.bonus) : state.status}</strong>
      </span>
      <ChevronRight size={18} />
    </button>
  );
}

function LineChoice({
  game,
  room,
  apply,
  visit,
  line,
  manual,
}: { line: Room; manual: Game } & Props) {
  const linked = room.automationTarget === line.id;
  const next = linked ? game : setAutomationLine(game, room.id, line.id);
  if (typeof next === "string") return null;
  const state = automationStatus(next);
  const job = game.jobs.find((j) => j.status === "active" && j.roomId === line.id);
  const flow = job && productionStatus(next, job);
  const date = (g: Game) => {
    if (!job || flow?.blocked || !state.active) return null;
    const weeks = productionQueuePlan(g).activeFinish[job.id];
    return weeks && Number.isFinite(weeks) ? g.week + weeks : null;
  };
  const before = date(manual),
    after = date(next);
  const name = campusRoomName(game, line);
  const prev = game.rooms.find((r) => r.id === room.automationTarget);
  const stateText = !state.active
    ? state.status
    : flow?.blocked
      ? flow.detail
      : !job
        ? "In attesa di ordini. Parte con il prossimo lotto."
        : job.step === "rilascio"
          ? "Controllo in corso. L’aiuto riprende in produzione."
          : before && after && before > after
            ? before - after === 1
              ? "Guadagni una settimana."
              : "Guadagni " + (before - after) + " settimane."
            : before && before === after
              ? "La linea lavora più in fretta, ma la data non cambia."
              : "Produzione +" + pct(state.bonus);
  return (
    <div
      className="signal-choice"
      data-linked={linked}
      data-testid="automation-choice"
      data-room-id={line.id}
    >
      <button
        type="button"
        className="signal-room"
        onClick={() => visit(line.id)}
        data-testid="automation-visit"
      >
        <span>
          {name}
          <small>
            {job
              ? job.client + " · Lotto " + (job.done + 1) + " di " + job.batches
              : "Linea libera"}
          </small>
        </span>
        <ChevronRight size={19} aria-label="Vai alla linea" />
      </button>
      {job && before && after ? (
        <div
          className="signal-estimate"
          data-late={after > job.due}
          data-testid="automation-estimate"
        >
          <span>
            Fine stimata<small>Entro S{job.due}</small>
          </span>
          {before !== after ? (
            <b>
              <s>S{before}</s>
              <ArrowRight aria-label="diventa" size={18} />S{after}
            </b>
          ) : (
            <b>S{after}</b>
          )}
        </div>
      ) : null}
      <p>{stateText}</p>
      {!linked && prev && (
        <small>Se cambi, {campusRoomName(game, prev)} torna al ritmo normale.</small>
      )}
      <button
        type="button"
        className="signal-action"
        aria-pressed={linked}
        data-testid={linked ? "automation-off" : "automation-connect"}
        onClick={() => apply(linked ? manual : next)}
      >
        {linked ? <CirclePause size={20} /> : <Waypoints size={20} />}
        {linked ? "Scollega la linea" : prev ? "Sposta qui l’aiuto" : "Collega la linea"}
      </button>
    </div>
  );
}

export function AutomationPanel(props: Props) {
  const { game, room, jumpTo } = props;
  if (room.type !== "automation") return null;
  const state = automationStatus(game);
  const manual = setAutomationLine(game, room.id, null);
  if (typeof manual === "string") return null;
  const lines = game.rooms.filter(isAutomationLine);
  const missing = ["console-automatica", "ripetitore-linea"].find(
    (id) => !room.slots.some((s) => s.item?.defId === id),
  );
  const capacity = powerReport(manual);
  const spare = Math.max(0, capacity.supply - capacity.demand);
  const log =
    game.productionReport?.week === game.week ? game.productionReport.supervision : undefined;
  const actual =
    log && log.centerId === room.id && log.lineId === room.automationTarget && state.active;
  const bonus = state.bank ? BALANCE.automation.withBench : BALANCE.automation.base;
  return (
    <section className="signal-station" data-testid="automation-panel" data-active={state.active}>
      <header>
        <RadioTower size={25} aria-hidden />
        <div>
          <small>{state.operator?.name ?? "Centro di automazione"}</small>
          <strong>
            {!state.line
              ? "Quale linea aiutiamo?"
              : state.active
                ? "Linea collegata"
                : "Aiuto in pausa"}
          </strong>
        </div>
      </header>
      <div className="signal-info">
        {actual ? (
          <span className="signal-log" data-testid="automation-log">
            <CheckCircle2 size={17} />S{game.week} · Aiuto per il {pct(log.time)} del turno
          </span>
        ) : (
          <span>+{pct(bonus)} in produzione. I controlli mantengono il loro ritmo.</span>
        )}
        <small>
          <Zap size={16} />
          {state.line
            ? "Console · " + state.kw + " kW richiesti"
            : state.kw + " kW richiesti · " + spare + " disponibili"}
        </small>
      </div>
      {missing ? (
        <button
          type="button"
          className="signal-action"
          onClick={() => jumpTo("room-equipment-section")}
        >
          Installa {gearDef(missing).name}
          <ChevronRight size={18} />
        </button>
      ) : !lines.length ? (
        <p>Costruisci un Locale pilota o un Impianto GMP.</p>
      ) : null}
      {lines.map((line) => (
        <LineChoice key={line.id} {...props} line={line} manual={manual} />
      ))}
      {!state.bank && !missing && (
        <button
          type="button"
          className="signal-more"
          onClick={() => jumpTo("room-equipment-section")}
        >
          Con il Banco supervisione arrivi a +{pct(BALANCE.automation.withBench)}
          <ChevronRight size={19} />
        </button>
      )}
    </section>
  );
}
