import { ChevronDown } from "lucide-react";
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
    <details className="aurelia-inspector-disclosure" data-testid="room-access">
      <summary>
        <span>
          <strong>{overview ? "Ingressi ai reparti" : "Accesso controllato"}</strong>
          <small aria-live="polite">
            {overview ? "Reparti serviti · " + lines.length : !active ? "Facoltativo" : plan?.block ? "Fermo" : "Attivo"}
            {waiting > 0 ? " · In coda " + waiting : plan?.steps ? " · " + plan.steps + " passi" : ""}
          </small>
        </span>
        <ChevronDown aria-hidden="true" className="h-4 w-4"/>
      </summary>
      <section className="aurelia-service-context text-sm">
        {plan && <p>Fino a 2 punti percentuali in meno di rischio di scarto. A ogni nuova assegnazione gli operatori passano dallo spogliatoio prima di lavorare.</p>}
        <div className="aurelia-service-metrics">
          <div><span>Ingressi totali</span><strong>{capacity} / sett.</strong></div>
          <div><span>In coda nel campus</span><strong>{queue.length}</strong></div>
        </div>
        {capacity === 1 && <p>{gown?.slots.some(s => s.item?.defId === "badge")
          ? "Ripristina la corrente per il secondo ingresso."
          : "Installa Monitoraggio accessi per arrivare a due ingressi a settimana."}</p>}
        {overview && !station && <p>Servono armadietti in uno spogliatoio operativo e collegato.</p>}
        {overview && !lines.length && <p>Attiva l’accesso controllato in un impianto GMP o in una suite sterile.</p>}
        {overview && lines.map(line => {
          const { steps } = accessPlan(game, line);
          return <button type="button" className="min-h-11 rounded-xl border border-line" key={line.id} onClick={() => visit(line.id)}>
            {roomDef(line.type).name} · {steps ? steps + " passi" : "Percorso interrotto"} →
          </button>;
        })}
        {(active || overview) && game.staff.filter(s => overview ? queue.includes(s) : s.roomId === room.id).map(s => {
          const m = game.staffMotion?.[s.id];
          return <p key={s.id}><b>{s.name}</b> · {m?.access?.phase === "queue" ? "In coda"
            : m?.access?.phase === "approach" ? "Verso lo spogliatoio"
            : m?.state === "arrived" ? "In reparto" : m?.state === "walking" ? "Verso il reparto" : "Percorso interrotto"}</p>;
        })}
        {plan?.block && <p role="status">{plan.block}</p>}
        {plan && <button type="button" className="min-h-11 rounded-xl bg-teal text-card font-semibold disabled:opacity-50"
          data-testid="toggle-access" onClick={toggle} disabled={!active && !!plan.block}>
          {active ? "Torna all’accesso diretto" : "Attiva accesso controllato"}
        </button>}
        {plan && gown && <button type="button" className="min-h-11 rounded-xl border border-line" onClick={() => visit(gown.id)}>
          Apri spogliatoio{plan.steps ? " · " + plan.steps + " passi" : ""} →
        </button>}
      </section>
    </details>
  );
}
