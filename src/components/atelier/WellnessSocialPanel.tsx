import {useCampusConfirm} from "./CampusConfirm";
import {useState} from "react";
import {
  ROLE_LABEL,
  campusRoomName,
  gearDef,
  gearOn,
  euro,
  roomDecorState,
  roomOnline,
  wellnessService,
  recoveryQuote,
  bookRecovery,
  cancelRecovery,
  type Room,
  type Game,
} from "@/tycoon/model";
import {energyOf, moraleOf} from "@/tycoon/engine/staffNeeds";
import {PersonnelPortrait} from "./PersonnelPortrait";
import {ServiceTitle} from "./ServiceTitle";
import "./classroom.css";

export function WellnessSocialPanel({game, room, apply}: {game: Game; room: Room; apply: (value: Game | string) => void}) {
  const confirm=useCampusConfirm();
  const [weeks, setWeeks] = useState<1 | 2>(1);
  if (room.type !== "wellness" && room.type !== "arcade") return null;
  const decor = roomDecorState(game, room).decor;

  if (room.type === "arcade") {
    const online = roomOnline(game, room) && room.halt <= 0;
    const stations = room.slots
      .map((s, i) => ({item: s.item, on: online && !!s.item && gearOn(game, room.id, i)}))
      .filter(x => x.item && (x.item.defId === "tavolo-gioco" || x.item.defId === "cabinato"));
    const activeSeats = stations.filter(x => x.on).length * 2;
    const report = game.productionReport?.week === game.week ? game.productionReport : undefined;
    const missed = report?.loungeMisses?.[room.id] ?? 0;
    const activeVisits = Object.values(report?.staffLoungeVisits ?? {}).filter(v => v.roomId === room.id && v.partnerId);
    const activePairs = Math.floor(activeVisits.length / 2);
    const log = room.gameLog ?? [];
    return (
      <section className="campus-course" data-testid="arcade-service">
        <ServiceTitle symbol="play" title="Sala giochi" status={activeSeats+" posti a coppie"}/>
        <p>
          {activeSeats > 0
            ? "Due colleghi in pausa nello stesso turno condividono una partita per un bonus di morale. Senza compagno ripiegano su altre pause."
            : "Installa e alimenta un Tavolo da gioco o un Cabinato cooperativo."}
        </p>
        <p>
          Ultimo turno · {activePairs} {activePairs === 1 ? "partita" : "partite"}
          {missed > 0 ? ` · senza posto ${missed}` : ""}
        </p>
        {decor.includes("segnapunti") && (
          <div data-testid="arcade-scoreboard">
            <strong>Segnapunti · ultime coppie</strong>
            {log.length === 0 ? (
              <p>Nessuna partita registrata finora.</p>
            ) : (
              log.slice(0, 4).map((entry, idx) => (
                <p key={`${entry.week}-${idx}`}>
                  Sett. {entry.week} · {entry.names[0]} e {entry.names[1]} · {gearDef(entry.gear).name}
                </p>
              ))
            )}
          </div>
        )}
      </section>
    );
  }

  const {guest, block, returnWeek} = wellnessService(game, room);
  const candidates = game.staff
    .filter(s => (s.role === "operator" || s.role === "qa") && s.id !== guest?.id)
    .sort((a, b) => energyOf(a) - energyOf(b) || moraleOf(a) - moraleOf(b) || a.id.localeCompare(b.id));
  const hasScreen = decor.includes("paravento-acustico");
  const history = room.recoveryLog ?? [];

  return (
    <section className="campus-course" data-testid="wellness-service">
      <ServiceTitle symbol="health" title="Centro benessere" status={guest ? "Occupato" : block ? "In attesa" : "Disponibile"}/>
      {hasScreen && (
        <p data-testid="wellness-screen-note">
          Paravento acustico · {guest && returnWeek !== null ? `posto riservato, rientro sett. ${returnWeek}` : "posto libero per la prossima seduta."}
        </p>
      )}
      {block && <p className="course-warning">{block}</p>}
      {guest?.recovery ? (
        <div>
          <p>
            <strong>{guest.name}</strong> · {guest.recovery.returning ? "rientro al reparto la prossima settimana." : `rientro previsto sett. ${returnWeek}.`}
          </p>
          {!guest.recovery.returning && guest.recovery.left > 0 && (
            <button
              type="button"
              className="course-back"
              data-testid="cancel-recovery"
              onClick={() => confirm({icon:"staff",title:"Interrompere il recupero?",detail:guest.name+" lascerà il Centro benessere prima del termine. La quota versata non viene rimborsata.",amount:0,action:"Interrompi",commit:()=>apply(cancelRecovery(game,guest.id))})}
            >
              Interrompi recupero (senza rimborso)
            </button>
          )}
        </div>
      ) : (
        <>
          <div role="group" aria-label="Durata recupero" style={{display: "flex", gap: "8px"}}>
            {([1, 2] as const).map(d => (
              <button
                key={d}
                type="button"
                className={weeks === d ? "course-enrol" : "course-back"}
                data-testid={`recovery-duration-${d}`}
                aria-pressed={weeks === d}
                onClick={() => setWeeks(d)}
              >
                {d === 1 ? "1 settimana" : "2 settimane"}
              </button>
            ))}
          </div>
          {candidates.length === 0 ? (
            <p>Nessun operatore o analista QC in organico.</p>
          ) : (
            candidates.map(s => {
              const q = recoveryQuote(game, room, s, weeks);
              const expectedReturn = game.week + weeks + 1;
              const durationNote = (weeks === 2 ? "Due settimane di recupero" : "Una settimana di recupero") + " · rientro previsto sett. " + expectedReturn + " · senza rimborso.";
              const peers = q.home ? game.staff.filter(other => other.id !== s.id && other.roomId === q.home!.id && other.role === s.role && !other.course && !other.recovery) : [];
              const homeName = q.home ? campusRoomName(game, q.home) : "";
              const coverNote = !q.home
                ? "Senza reparto assegnato"
                : peers.some(other => game.staffMotion?.[other.id]?.state === "arrived")
                  ? homeName + " · sostituto già al lavoro"
                  : peers.length > 0
                    ? homeName + " · sostituto in viaggio"
                    : homeName + " · reparto scoperto fino al rientro";
              return (
                <button
                  key={s.id}
                  type="button"
                  className="course-candidate"
                  data-testid={`book-recovery-${s.id}`}
                  disabled={!!q.reason}
                  onClick={() => apply(bookRecovery(game, room.id, s.id, weeks))}
                >
                  <PersonnelPortrait game={game} member={s}/>
                  <span>
                    <strong>{s.name} · {ROLE_LABEL[s.role]}</strong>
                    <small>Energia {Math.round(energyOf(s))}% → {q.energyTarget}% · Morale {Math.round(moraleOf(s))}% (+{q.moraleGain})</small>
                    <small>{q.reason ?? durationNote}</small>
                    {!q.reason && <small>{coverNote}</small>}
                  </span>
                  <b>{q.reason?"Bloccato":"Prenota"}<br/>{euro(q.cost)}</b>
                </button>
              );
            })
          )}
        </>
      )}
      {history.length > 0 && (
        <div>
          <small>Ultime sedute:</small>
          {history.slice(0, 3).map((entry, idx) => (
            <p key={`${entry.week}-${idx}`}>
              Sett. {entry.week} · {entry.staffName} ({entry.weeks} sett.) · +{entry.energyGain} energia, +{entry.moraleGain} morale
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
