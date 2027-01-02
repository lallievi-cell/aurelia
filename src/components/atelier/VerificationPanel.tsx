import { useMemo } from "react";
import { ClipboardCheck, ChevronRight, Zap, Check, CirclePause } from "lucide-react";
import {
  hasMastery,
  productionStatus,
  rapidEligible,
  toggleVerification,
  verificationPreview,
  verificationStatus,
  type Game,
  type Room,
} from "@/tycoon/model";
import "./verificationPanel.css";

type Props = {
  game: Game;
  room: Room;
  apply: (next: Game | string) => void;
  visit: (roomId: string) => void;
  jumpTo: (section: string) => void;
};

export function VerificationPanel({ game, room, apply, visit, jumpTo }: Props) {
  const state = verificationStatus(game);
  const plan = useMemo(() => verificationPreview(game), [game]);
  const report = game.productionReport?.week === game.week ? game.productionReport : undefined;
  const done =
    report?.deliveries.filter((d) =>
      report.work?.some((w) => w.roomId === room.id && w.lotId === d.lotId && w.amount > 0),
    ) ?? [];
  const queue = game.jobs.filter((j) => j.status === "active" && j.step === "rilascio");
  const desk = room.slots.some((s) => s.item?.defId === "banco-esiti");
  const kw = (hasMastery(game, "specialistiche") ? 1 : 2) + Number(state.desk);
  const link = !state.analyst
    ? ["room-crew-section", "Assegna un analista"]
    : state.station < 0
      ? ["room-equipment-section", "Installa la stazione"]
      : null;
  return (
    <section
      className="verification-desk"
      data-testid="verification-panel"
      aria-label="Delega dei controlli"
    >
      <div className="verification-head">
        <ClipboardCheck size={26} aria-hidden />
        <div>
          <strong>
            {state.active ? "Delega attiva" : state.enabled ? "Sala in attesa" : "Solo laboratorio"}
          </strong>
          <small>
            {state.block ??
              state.analyst?.name +
                " · Controllo finale +" +
                Math.round(100 * (state.speed - 1)) +
                "%"}
          </small>
        </div>
        {state.active && (
          <span>
            <Zap size={13} aria-hidden />
            {kw} kW
          </span>
        )}
      </div>
      {link && (
        <button type="button" onClick={() => jumpTo(link[0]!)}>
          {link[1]} <ChevronRight size={16} />
        </button>
      )}
      <div className="verification-toggle" role="group" aria-label="Ordini specialistici">
        {[false, true].map((on) => (
          <button
            key={String(on)}
            type="button"
            aria-pressed={state.enabled === on}
            data-testid={on ? "verification-on" : "verification-off"}
            onClick={() => {
              if (state.enabled !== on) apply(toggleVerification(game, room.id));
            }}
          >
            {on ? <Check size={16} /> : <CirclePause size={16} />}{" "}
            {on ? "Delega" : "Solo laboratorio"}
          </button>
        ))}
      </div>
      {plan && (
        <div className="verification-forecast" data-testid="verification-forecast">
          <strong>Quanti controlli finisci a S{game.week + 1}?</strong>
          <small>Stima per tutto il campus</small>
          <div>
            <span data-current={!state.enabled}>
              Solo laboratorio <b>{plan.lab.checks}</b>
            </span>
            <span data-current={state.enabled}>
              Con delega <b>{plan.delegated.checks}</b>
            </span>
          </div>
        </div>
      )}
      {done.length > 0 && (
        <p className="verification-paid" data-testid="verification-delivered">
          <Check size={16} /> S{game.week} · {done.map((d) => d.client).join(", ")} ·{" "}
          {done.length === 1 ? "lotto consegnato" : "lotti consegnati"}
        </p>
      )}
      {queue.length > 0 && (
        <div className="verification-tickets">
          {queue.map((j) => {
            const status = productionStatus(game, j);
            const here = status.roomId === room.id;
            return (
              <button
                key={j.id}
                type="button"
                onClick={() => visit(j.roomId!)}
                data-testid={"verification-order-" + j.id}
              >
                <span>
                  <strong>{j.client}</strong>
                  <small>
                    {rapidEligible(j) ? "Ordinario" : "Specialistico"} ·{" "}
                    {Math.min(99, Math.round(j.progress * 100))}%
                  </small>
                </span>
                <b data-here={here}>
                  {status.blocked ? "In attesa" : here ? "Sala verifiche" : "Laboratorio"}
                </b>
                <ChevronRight size={15} />
              </button>
            );
          })}
        </div>
      )}
      <p>
        {!state.orders.length
          ? "Nessun ordine specialistico. Puoi sospendere la delega per risparmiare corrente."
          : "La sala segue solo gli ordini specialistici. Se è piena o ferma, il laboratorio può proseguire il controllo."}
      </p>
      {state.active && desk && !state.desk && (
        <p>Banco esiti senza corrente. La stazione funziona da sola.</p>
      )}
    </section>
  );
}
