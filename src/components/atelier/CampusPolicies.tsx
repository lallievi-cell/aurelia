import { ArrowRight, BatteryCharging, ChevronRight, MapPin, Wrench, Zap } from "lucide-react";
import { soundClick } from "@/tycoon/audio";
import {
  SERVICE, campusRoomName, hasTech, networkStatus, powerReport, reserveStatus, roomDecorState,
  toggleCoordination, toggleMaintenance, toggleNetwork, workshopPlan, type Game, type Room,
} from "@/tycoon/model";
import { ServiceTitle } from "./ServiceTitle";

type PolicyProps = {
  game: Game;
  room: Room;
  visit: (id: string) => void;
  apply: (next: Game | string) => void;
};

const money = (value: number) => value.toLocaleString("it-IT") + " €";
const qty = (value: number) => value.toLocaleString("it-IT", { maximumFractionDigits: 1 });

function PolicySwitch({ id, label, active, change }: {
  id: string;
  label: string;
  active: boolean;
  change: () => void;
}) {
  return (
    <button type="button" className="stock-auto min-h-11" role="switch" aria-label={label}
      data-testid={id} aria-checked={active} onClick={() => { soundClick(); change(); }}>
      <span>{label}</span>
      <b>{active ? "Sì" : "No"}</b>
      <i aria-hidden="true" />
    </button>
  );
}

export function EnergyCenterPanel({ game, room, apply, visit }: PolicyProps) {
  if (room.type !== "energycenter") return null;
  const network = networkStatus(game);
  const battery = reserveStatus(game);
  const bank = game.rooms.find(r => r.type === "power");
  const map = roomDecorState(game, room).decor.includes("planimetria-elettrica");
  const fallback = battery.targetName ?? "Nessun reparto";
  const suspended = network.enabled && !network.sharing;
  const flow = network.sharing ? network.allocations : [];
  const draw = flow.reduce((sum, item) => sum + item.kw, 0);
  const last = network.lastAllocations;
  const currentReport = powerReport(game);
  const currentOffSig = currentReport.off.map(h => `${h.roomId}:${h.index}`).sort().join("|");
  const alternative = !suspended && battery.active && battery.charge > 0 ? toggleNetwork(game, room.id) : null;
  const comparison = alternative && typeof alternative !== "string" ? powerReport(alternative) : null;
  const altOffSig = comparison ? comparison.off.map(h => `${h.roomId}:${h.index}`).sort().join("|") : currentOffSig;
  const difference = comparison ? comparison.off.length - currentReport.off.length : 0;
  const beneficiaryChanged = !!comparison && currentOffSig !== altOffSig;
  const flowNames = flow
    .map(({ roomId }) => game.rooms.find(r => r.id === roomId))
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map(r => campusRoomName(game, r));
  const altOffNames = comparison
    ? Array.from(new Set(comparison.off.map(h => {
        const hitRoom = game.rooms.find(r => r.id === h.roomId);
        return hitRoom ? campusRoomName(game, hitRoom) : h.roomId;
      })))
    : [];
  const activeBeneficiary = suspended
    ? (battery.targetName ? `${battery.targetName} (ripiego locale, condivisione sospesa)` : "nessun reparto (condivisione sospesa)")
    : network.sharing
      ? (flowNames.length ? `${flowNames.join(", ")} (condivisa)` : "nessun picco da coprire")
      : `${fallback} (locale)`;
  return (
    <section className="campus-course ops-module" data-testid="energy-network">
      <ServiceTitle symbol="energy" title="Riserva" status={
        suspended ? "Condivisione sospesa" : network.sharing ? "Condivisa" : "Locale"
      } />
      <PolicySwitch id="network-sharing" label="Condividi tra reparti" active={network.enabled}
        change={() => apply(toggleNetwork(game, room.id))} />
      <p role="status" className={suspended ? "course-warning" : undefined} data-testid="network-beneficiary">
        <strong>Protetti ora · </strong>{activeBeneficiary}
      </p>
      <small>{network.status}</small>
      {(!!difference || beneficiaryChanged) && (
        <small data-testid="network-comparison">
          {difference !== 0
            ? `${network.sharing ? "Con protezione locale" : "Con riserva condivisa"} · ${Math.abs(difference)} ${Math.abs(difference) === 1 ? "utenza spenta" : "utenze spente"} in ${difference > 0 ? "più" : "meno"}.`
            : `A parità di utenze spente, cambierebbero i reparti fermi: ${altOffNames.join(", ") || "nessuno"}.`}
        </small>
      )}
      {battery.room && (
        <div className="policy-battery">
          <BatteryCharging aria-hidden size={24} />
          <div>
            <strong>Carica <span className="whitespace-nowrap">{qty(battery.charge)} / {battery.maxCharge} kW·sett.</span></strong>
            <meter min={0} max={battery.maxCharge} value={battery.charge} aria-label="Carica residua" />
          </div>
          <b className="whitespace-nowrap">{qty(battery.coveringKw)} kW</b>
        </div>
      )}
      {flow.length > 0 && (
        <div className="ops-stack" data-testid="network-distribution">
          <strong>{map ? "Planimetria elettrica" : "Ripartizione prevista"}</strong>
          {flow.map(({roomId, kw}) => {
            const recipient = game.rooms.find(r => r.id === roomId);
            if (!recipient) return null;
            const name = campusRoomName(game, recipient);
            return map ? (
              <button key={roomId} type="button" className="ops-rail min-h-11"
                data-testid={"network-allocation-" + roomId} onClick={() => visit(roomId)}>
                <MapPin aria-hidden size={17} /><span>{name}</span>
                <b className="whitespace-nowrap">{qty(kw)} kW</b><ChevronRight aria-hidden size={16} />
              </button>
            ) : (
              <div key={roomId} className="policy-flow" data-testid={"network-allocation-" + roomId}>
                <Zap size={15} aria-hidden /><span>{name}</span><b className="whitespace-nowrap">{qty(kw)} kW</b>
              </div>
            );
          })}
          <small>Dopo il turno resterebbero <b className="whitespace-nowrap">{qty(battery.charge - draw)} kW·sett.</b></small>
        </div>
      )}
      {network.lastWeek != null && last.length > 0 && (
        <small data-testid="network-previous">Sett. {network.lastWeek} · {last.map(({roomId, kw}) => {
          const recipient = game.rooms.find(r => r.id === roomId);
          return (recipient ? campusRoomName(game, recipient) : "Reparto rimosso") + " +" + qty(kw) + " kW";
        }).join(" · ")}</small>
      )}
      {bank ? (
        <button type="button" className="ops-rail min-h-11" data-testid="network-central" onClick={() => visit(bank.id)}>
          <span>Apri Centralina<small>{battery.room ? "Protezione locale · " + fallback : "Installa l’accumulatore"}</small></span>
          <ChevronRight size={18} aria-hidden />
        </button>
      ) : <p className="course-warning">Costruisci la Centralina e installa l’accumulatore.</p>}
      <small>La carica copre i picchi brevi. Se manca potenza ogni settimana, potenzia il trasformatore.</small>
    </section>
  );
}

export function WorkshopPanel({ game, room, apply, visit }: PolicyProps) {
  if (room.type !== "workshop") return null;
  const plan = workshopPlan(game, room);
  const { trip } = plan;
  const last = room.serviceLog;
  const enabled = !!room.coordinated;
  const unlocked = hasTech(game, "interventi-coordinati");
  const terminal = room.slots.some(s => s.item?.defId === "terminale-manutenzioni");
  const decor = roomDecorState(game, room).decor;
  const keys = decor.includes("portachiavi-interventi");
  const worker = last && game.staff.find(s => s.id === last.worker);
  return (
    <section data-testid="workshop-plan" className="campus-course ops-module">
      <ServiceTitle symbol="repair" title="Officina" status={trip?.secondTarget ? "Due tappe" : "Priorità"} />
      <div role="group" aria-label="Priorità degli interventi" className="service-picks">
        {[false, true].map(value => (
          <button type="button" className="min-h-11" key={String(value)} aria-pressed={!!room.preventiveFirst === value}
            data-testid={!!room.preventiveFirst !== value ? "service-priority" : undefined}
            onClick={() => { if (!!room.preventiveFirst !== value) apply(toggleMaintenance(game, room.id)); }}>
            {value ? "Prevenzione" : "Guasti"}
          </button>
        ))}
      </div>
      {unlocked && <>
        <PolicySwitch id="coordinate-repairs" label="Unisci i guasti vicini" active={enabled}
          change={() => apply(toggleCoordination(game, room.id))} />
        {!terminal ? (
          <p className={enabled ? "course-warning" : undefined}>Installa il Terminale manutenzioni per unire due riparazioni.</p>
        ) : enabled && !plan.coordinationReady ? (
          <p className="course-warning">Giro doppio sospeso. La preferenza resta salvata.</p>
        ) : (
          <small>Un giro doppio risparmia strada ma può far aspettare una linea lontana.</small>
        )}
      </>}
      <p role="status">{plan.status}</p>
      {trip?.secondTarget && (
        <div className="policy-route" data-testid="service-route">
          {[trip.target, trip.secondTarget].map((target, index) => (
            <button type="button" key={target.id} className="ops-rail min-h-11"
              data-testid={"service-stop-" + (index + 1)} onClick={() => visit(target.id)}>
              <b>{index + 1}</b><span>{campusRoomName(game, target)}</span>
              <ChevronRight aria-hidden size={17} />
            </button>
          ))}
          <small><Wrench size={15} aria-hidden />{trip.savedSteps} passi risparmiati rispetto a due uscite</small>
        </div>
      )}
      <div className="ops-values">
        <span>{trip?.secondTarget ? "Ricambi · 2 tappe" : "Ricambi / uscita"}<b className="whitespace-nowrap">{money(plan.cost)}</b></span>
        <span>Prevenzione da<b className="whitespace-nowrap">{plan.threshold}/{SERVICE.limit} turni</b></span>
      </div>
      {last && <small data-testid="last-service">
        Sett. {last.week} · {last.preventive ? "Prevenzione" : "Riparazione"} · {last.target}
        {last.secondTarget && <> <ArrowRight aria-hidden size={14} className="inline" /> {last.secondTarget}</>} · <b className="whitespace-nowrap">{money(last.cost)}</b>
      </small>}
      {keys && <div className="policy-flow" data-testid="service-keys">
        <Wrench size={17} aria-hidden /><span>Portachiavi · {last?.week === game.week
          ? (worker?.name ?? "Tecnico") + (last.secondTarget ? " ha servito due linee" : " ha completato il giro")
          : "Nessuna uscita nel turno"}</span>
      </div>}
      {decor.includes("pannello-attrezzi") && <small>Attrezzi · {last?.week === game.week
        ? (last.cart ? "Carrello e kit" : "Kit manuale") + " in uso nel turno" : "Tutti disponibili"}</small>}
    </section>
  );
}
