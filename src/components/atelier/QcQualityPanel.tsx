import {
  cancelSelfCheck,
  gearOperational,
  hasMastery,
  hasTech,
  qcServiceBudget,
  rapidEligible,
  roomDecorState,
  scheduleSelfCheck,
  selfCheckActive,
  selfCheckBlock,
  selfCheckDuration,
  selfCheckRiskBonus,
  toggleRapidLane,
  type Game,
  type Room,
} from "@/tycoon/model";
import "./classroom.css";

const fmt = (v: number) => v.toLocaleString("it-IT", { maximumFractionDigits: 2 });

export function QcQualityPanel({
  game,
  room,
  apply,
}: {
  game: Game;
  room: Room;
  apply: (value: Game | string) => void;
}) {
  if (room.type !== "qc") return null;
  const hasRapidGear = room.slots.some((s) => s.item?.defId === "analizzatore-rapido");
  const hasCheckGear = room.slots.some((s) => s.item?.defId === "autoverifica");
  const decor = roomDecorState(game, room).decor;
  const hasShelf = decor.includes("ripiano-standard");
  const hasCalendar = decor.includes("calendario-interventi");
  const showRapid = hasTech(game, "rapida") || hasRapidGear || hasShelf;
  const showCheck = hasTech(game, "affidabilita") || hasCheckGear || hasCalendar;
  if (!showRapid && !showCheck) return null;

  const budget = qcServiceBudget(game, room);
  const rapidActive = room.slots.some(
    (s, i) => s.item?.defId === "analizzatore-rapido" && gearOperational(game, room.id, i),
  );
  const hasUniversal = budget.stations.some((s) => !s.rapid);
  const rapidUsed =
    game.productionReport?.week === game.week ? (game.productionReport.rapidByRoom?.[room.id] ?? 0) : 0;
  const admitted = game.jobs.filter((j) => rapidEligible(j)).length;
  const excluded = game.jobs.length - admitted;

  const checkBlock = selfCheckBlock(game, room);
  const checkActive = selfCheckActive(game, room);
  const checkLeft = room.selfCheckLeft ?? 0;
  const maxWeeks = selfCheckDuration(game);
  const bonusPct = Math.round(selfCheckRiskBonus(game) * 100);
  const lastCheck = room.selfCheckLog;

  return (
    <div className="grid gap-2" data-testid="qc-quality-controls">
      {showRapid && (
        <section className="campus-course" style={{ padding: 8, gap: 5 }} data-testid="qc-rapid-panel">
          <div className="course-heading">
            <strong>Analisi rapida</strong>
            <span>{rapidActive ? (room.rapidLane ? "Corsia rapida" : "Universale") : hasRapidGear ? "Ferma" : "Da installare"}</span>
          </div>
          {!hasRapidGear && <p>Installa l’Analizzatore rapido in una postazione libera del QC.</p>}
          {hasRapidGear && !rapidActive && (
            <p className="course-warning">Verifica corrente, collegamento e analista assegnato.</p>
          )}
          {rapidActive && (
            <>
              <p>
                Standard {fmt(budget.capacity)} · Specialistici {fmt(budget.universalCapacity)} lotti eq./sett.
                {hasMastery(game, "rapida") ? " · Padronanza 1,45" : ""}
              </p>
              {hasUniversal ? (
                <button
                  type="button"
                  className="course-back"
                  data-testid="toggle-rapid-lane"
                  aria-pressed={!!room.rapidLane}
                  onClick={() => apply(toggleRapidLane(game, room.id))}
                >
                  <strong>{room.rapidLane ? "Corsia standard rapida" : "Postazione universale"}</strong>
                  <small className="block">
                    {room.rapidLane
                      ? "Priorità agli ordini ordinari e urgenti (−25% impegno analista). Gli specialistici attendono Bilancia o HPLC."
                      : "Ordine di scadenza tra tutte le postazioni. Tocca per attivare la corsia rapida."}
                  </small>
                </button>
              ) : (
                <p className="course-warning">
                  Senza Bilancia o HPLC i contratti specialistici restano esclusi da questo QC.
                </p>
              )}
            </>
          )}
          {rapidUsed > 1e-9 && (
            <p data-testid="rapid-used-report">Controllati in corsia rapida · {fmt(rapidUsed)} lotti eq.</p>
          )}
          {hasShelf && (
            <p data-testid="rapid-orders-shelf">
              Ripiano ordini standard · {admitted} ammessi · {excluded} specialistici esclusi
            </p>
          )}
        </section>
      )}

      {showCheck && (
        <section className="campus-course" style={{ padding: 8, gap: 5 }} data-testid="qc-reliability-panel">
          <div className="course-heading">
            <strong>Autoverifica</strong>
            <span>{checkActive ? `${checkLeft}/${maxWeeks} sett.` : checkLeft > 0 ? "Sospesa" : "Inattiva"}</span>
          </div>
          {checkActive ? (
            <div data-testid="self-check-active" className="grid gap-1">
              <p>
                Copertura attiva · {checkLeft}/{maxWeeks} sett. · −{bonusPct}% rischio scarti
              </p>
              <span className="aurelia-room-meter" aria-hidden="true">
                <i style={{ width: `${Math.min(100, (100 * checkLeft) / Math.max(1, maxWeeks))}%` }} />
              </span>
            </div>
          ) : checkLeft > 0 && checkBlock ? (
            <p className="course-warning">Copertura sospesa ({checkLeft} sett. residue). {checkBlock}</p>
          ) : (
            <p>Nessuna copertura attiva.</p>
          )}
          {lastCheck && (
            <p data-testid="last-self-check">
              Sett. {lastCheck.week} ·{" "}
              {lastCheck.issue
                ? "Autoverifica saltata. " + lastCheck.issue
                : `Completata · −${bonusPct}% rischio per ${lastCheck.weeks} sett.`}
            </p>
          )}
          {room.selfCheckQueued ? (
            <div data-testid="self-check-queued" className="grid gap-1">
              <p>Autoverifica programmata · sett. {game.week + 1} (0,9 u. analista)</p>
              <button
                type="button"
                className="course-back"
                data-testid="cancel-self-check"
                onClick={() => apply(cancelSelfCheck(game, room.id))}
              >
                Annulla senza spese
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="course-back disabled:opacity-70"
              data-testid="schedule-self-check"
              disabled={!!checkBlock}
              onClick={() => apply(scheduleSelfCheck(game, room.id))}
            >
              <strong>Programma autoverifica · sett. {game.week + 1}</strong>
              <small className="block">
                {checkBlock ?? `Impegna 0,9 u. analista · −${bonusPct}% rischio scarti per ${maxWeeks} sett.`}
              </small>
            </button>
          )}
          {hasCalendar && (
            <p data-testid="self-check-calendar">
              Calendario interventi ·{" "}
              {room.selfCheckQueued
                ? `Prossima verifica sett. ${game.week + 1}`
                : checkActive
                  ? `Copertura fino a sett. ${game.week + checkLeft}`
                  : "Nessun intervento programmato"}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
