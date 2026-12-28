import { ServiceTitle } from "./ServiceTitle";
import { soundClick } from "@/tycoon/audio";
import {
  accessPlan, canControlAccess, changingStation, roomDef, setControlledAccess,
  type Game, type Room,
} from "@/tycoon/model";

export function RoomAccessPanel({ game, room, apply, visit }: {
  game: Game;
  room: Room;
  apply: (result: Game | string) => void;
  visit: (roomId: string) => void;
}) {
  const overview = room.type === "gown";
  if (game.layoutVersion !== 2 || (!overview && !canControlAccess(game, room))) return null;

  const plan = overview ? null : accessPlan(game, room);
  const station = plan ? plan.station : changingStation(game);
  const capacity = station?.capacity ?? 0;
  const gown = game.rooms.find(r => r.type === "gown");
  const lines = game.rooms.filter(r => r.controlledAccess);
  const queue = game.staff.filter(s => game.staffMotion?.[s.id]?.access?.phase === "queue");
  const waiting = overview ? queue.length : queue.filter(s => s.roomId === room.id).length;
  const active = !!room.controlledAccess;
  const toggle = () => {
    const result = setControlledAccess(game, room.id, !active);
    if (typeof result !== "string") soundClick();
    apply(result);
  };
  return (
    <details className="campus-course ops-module" data-testid="room-access">
      <summary>
        <ServiceTitle symbol="access" title={overview ? "Ingressi ai reparti" : "Accesso controllato"} status={
          <span aria-live="polite">
            {overview ? lines.length+(lines.length===1?" reparto":" reparti") : !active ? "Facoltativo" : plan?.block ? "Fermo" : "Attivo"}
            {waiting > 0 ? " · In coda " + waiting : plan?.steps ? " · " + plan.steps + " passi" : ""}
          </span>}/>
      </summary>
      <section className="ops-stack">
        <div className="ops-values">
          <span>Ingressi / sett.<b>{capacity}</b></span>
          <span>In coda nel campus<b>{queue.length}</b></span>
        </div>
        {plan?.block && <p role="status" className="course-warning">{plan.block}</p>}
        {plan && <button type="button" className="course-enrol"
          data-testid="toggle-access" onClick={toggle} disabled={!active && !!plan.block}>
          {active ? "Torna all’accesso diretto" : "Attiva accesso controllato"}
        </button>}
        {plan&&<small>Al primo ingresso gli operatori passano dallo spogliatoio. Rischio di scarto ridotto fino a 2 punti percentuali.</small>}
        {capacity === 1 && <p>{gown?.slots.some(s => s.item?.defId === "badge")
          ? "Ripristina la corrente per il secondo ingresso."
          : "Installa Monitoraggio accessi per arrivare a due ingressi a settimana."}</p>}
        {overview && !station && <p>Servono armadietti in uno spogliatoio operativo e collegato.</p>}
        {overview && !lines.length && <p>Attiva l’accesso controllato in un impianto GMP o in una suite sterile.</p>}
        {overview && game.rooms.filter(r=>canControlAccess(game,r)).map(line => {
          const { steps, block } = accessPlan(game, line);
          return <button type="button" className="course-back" data-testid={"access-line-"+line.id} key={line.id} onClick={() => visit(line.id)}>
            <strong>{roomDef(line.type).name} →</strong><small>{line.controlledAccess?"Controllato":"Diretto"} · {block || (steps ? steps + " passi" : "Percorso interrotto")}</small>
          </button>;
        })}
        {(active || overview) && game.staff.filter(s => overview ? queue.includes(s) : s.roomId === room.id).map(s => {
          const m = game.staffMotion?.[s.id];
          return <p className="access-person" key={s.id}><b>{s.name}</b> · {m?.access?.phase === "queue" ? "In coda"
            : m?.access?.phase === "approach" ? "Verso lo spogliatoio"
            : m?.state === "arrived" ? "In reparto" : m?.state === "walking" ? "Verso il reparto" : "Percorso interrotto"}</p>;
        })}
        {plan && gown && <button type="button" className="course-back" data-testid="visit-gown" onClick={() => visit(gown.id)}>
          Apri spogliatoio{plan.steps ? " · " + plan.steps + " passi" : ""} →
        </button>}
      </section>
    </details>
  );
}
