import { useMemo, useState } from "react";
import { ArrowLeft, Check, Minus, Plus } from "lucide-react";
import {
  capOf,
  lotId,
  materialReadiness,
  matPrice,
  MAT_LABEL,
  orderMat,
  roomDef,
  setAutoBuy,
  type Game,
  type Job,
  type LineTurn,
} from "@/tycoon/model";
import { lotPurchaseUnits } from "@/tycoon/engine/lineSupplies";
import { AtelierIcon } from "./Atelier";
import { exactPay } from "./StaffDecisions";

type Key = keyof typeof MAT_LABEL;
const keys: Key[] = ["api", "solvent", "eccipient", "vials"];
const labels = { ...MAT_LABEL, api: "Materiali base" };
type Props = {
  game: Game;
  jobs: Job[];
  turn: LineTurn;
  apply: (g: Game | string) => void;
  onRoom: (id: string, job?: Job) => void;
  origin?: { id: string; lot: string };
  onReturn: (job: Job) => void;
};

export function ContractMaterials({ game, jobs, turn, apply, onRoom, origin, onReturn }: Props) {
  const needs = jobs.filter(
    (j) => !j.materialsReserved && (j.status === "queued" || j.step === "reazione"),
  );
  const [choice, choose] = useState(
    () =>
      origin?.lot ?? lotIdOrEmpty(needs.find((j) => turn.materials.get(j.id)?.reason) ?? needs[0]),
  );
  // The same contract can move on to another lot while the drawer stays open.
  const selected = needs.find((j) => lotId(j) === choice);
  const original = jobs.find((j) => j.id === origin?.id);
  const predicted = selected && turn.materials.get(selected.id);
  const plan = selected && (predicted ?? materialReadiness(game, selected));
  const [receipt, setReceipt] = useState("");
  const amounts = useMemo(() => {
    const units = new Map<Key, number>();
    for (const s of plan?.shortages ?? []) {
      if (s.need > 0 && selected)
        units.set(s.key, predicted ? lotPurchaseUnits(game, turn, selected, s.key) : s.need);
    }
    return units;
  }, [game, turn, selected, plan, predicted]);
  function buy(key: Key, n: number) {
    const next = orderMat(game, key, n);
    if (next === game) return;
    setReceipt(labels[key] + " +" + n + " · pagati " + exactPay(game.cash - next.cash));
    apply(next);
  }
  function stockMessage() {
    if (!plan)
      return choice
        ? "Questo lotto è uscito dall’elenco. Scegli un altro ordine."
        : "Nessun lotto da rifornire.";
    if (plan.reason === "cash")
      return "Il riordino richiede " + exactPay(plan.cost) + " dopo le altre spese.";
    if (plan.reason) return plan.detail;
    if (plan.cost) return "Riordino automatico previsto · " + exactPay(plan.cost);
    return predicted ? "Materiali coperti per il prossimo turno." : "Materiali disponibili ora.";
  }
  return (
    <div
      className="aurelia-dispatch aurelia-material-deck"
      data-testid="contract-materials"
      data-job-id={selected?.id}
    >
      {original && (
        <button
          type="button"
          className="stock-back"
          data-testid="materials-return"
          onClick={() => onReturn(original)}
        >
          <ArrowLeft size={19} />
          Torna a {original.client} · sett. {original.due}
        </button>
      )}
      {!!needs.length && (
        <label className="lot-choice">
          Fabbisogno del lotto
          <select
            id="contract-material-job"
            value={selected?.id ?? ""}
            onChange={(e) => {
              choose(lotIdOrEmpty(needs.find((j) => j.id === e.target.value)));
              setReceipt("");
            }}
          >
            {!selected && (
              <option value="" disabled>
                Scegli una commessa
              </option>
            )}
            {needs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.client} · S{j.due} · Lotto {j.done + 1}/{j.batches}
                {needs.some((other) => other.id !== j.id && other.client === j.client)
                  ? " · Ordine " + (game.jobs.indexOf(j) + 1)
                  : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="supply-result" data-ok={!!plan?.ready} role="status">
        {receipt && (
          <strong>
            <Check size={18} />
            {receipt}
          </strong>
        )}
        <span>{stockMessage()}</span>
      </div>
      {game.rooms
        .filter((r) => r.inbound)
        .map((r) => (
          <button
            type="button"
            key={r.id}
            className="aurelia-dispatch-secondary"
            data-testid={"material-inbound-" + r.id}
            onClick={() => onRoom(r.id, selected)}
          >
            In arrivo · {labels[r.inbound!.key]} × {r.inbound!.units} · S{r.inbound!.due}
          </button>
        ))}
      <div className="aurelia-material-grid">
        {keys.map((key) => {
          const need = plan?.shortages.find((s) => s.key === key);
          return (
            <MaterialCard
              key={key}
              game={game}
              material={key}
              buy={buy}
              units={amounts.get(key) ?? 0}
              need={need?.need ?? 0}
              required={need?.required ?? 0}
            />
          );
        })}
      </div>
      <button
        type="button"
        className="aurelia-dispatch-action aurelia-toggle-plate"
        data-testid="materials-auto-buy"
        aria-pressed={!!game.autoBuy}
        onClick={() => apply(setAutoBuy(game, !game.autoBuy))}
      >
        <span className="aurelia-toggle-led" aria-hidden="true" />
        Riordino automatico per tutto il campus · {game.autoBuy ? "attivo" : "spento"}
      </button>
      <div className="aurelia-dispatch-actions">
        {game.rooms
          .filter((r) => r.type === "warehouse" || r.type === "cold")
          .map((r) => (
            <button
              type="button"
              key={r.id}
              data-testid={"material-room-" + r.id}
              className="aurelia-dispatch-secondary"
              onClick={() => onRoom(r.id, selected)}
            >
              {roomDef(r.type).name}
              {r.type === "warehouse" && game.tech.includes("ricevimento") ? " · Ricevimento" : ""}
            </button>
          ))}
      </div>
    </div>
  );
}

function lotIdOrEmpty(job?: Job) {
  return job ? lotId(job) : "";
}

function MaterialCard({
  game,
  material: key,
  buy,
  units,
  need,
  required,
}: {
  game: Game;
  material: Key;
  buy: (key: Key, n: number) => void;
  units: number;
  need: number;
  required: number;
}) {
  const [desired, setDesired] = useState<number>();
  const stock = game[key],
    capacity = capOf(game, key),
    space = Math.max(0, capacity - stock);
  const inbound = game.rooms.reduce(
    (sum, r) => sum + (r.inbound?.key === key ? r.inbound.units : 0),
    0,
  );
  const safeSpace = Math.max(0, space - inbound);
  const price = matPrice(game, key);
  const quantity = Math.min(space, desired ?? (key === "vials" ? 6 : 8));
  const ratio = capacity ? Math.min(100, Math.max(0, (stock / capacity) * 100)) : 0;
  function purchase(n: number, minimum: boolean) {
    const cost = n * price,
      clash = inbound > 0 && n > safeSpace && n <= space;
    return (
      <>
        {clash && (
          <small className="stock-risk" role="status">
            Con +{n} mancherebbero {inbound + n - space} posti. Senza spazio lo scarico salta senza
            spese.
          </small>
        )}
        <button
          className="aurelia-dispatch-action"
          type="button"
          data-testid={(minimum ? "material-order-min-" : "material-order-") + key}
          disabled={!n || n > space || game.cash < cost}
          onClick={() => buy(key, n)}
        >
          {n > space || !n
            ? "Spazio insufficiente"
            : (minimum ? "Compra " : "+") + n + " · " + exactPay(cost)}
        </button>
        {n > 0 && n <= space && (minimum || desired !== undefined) && (
          <small>
            {game.cash >= cost
              ? "Restano " + exactPay(game.cash - cost)
              : "Mancano " + exactPay(cost - game.cash)}
          </small>
        )}
      </>
    );
  }
  return (
    <article
      className="aurelia-material-card"
      data-testid={"material-stock-" + key}
      data-warning={need > 0}
    >
      <header>
        <AtelierIcon name={key === "vials" ? "quality" : "contracts"} />
        <strong>{labels[key]}</strong>
      </header>
      <div className="aurelia-material-count">
        <strong>{stock}</strong>
        <span> / {capacity}</span>
      </div>
      <div
        className="aurelia-material-gauge aurelia-stock-meter"
        role="progressbar"
        aria-label={"Scorte " + labels[key]}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ratio)}
      >
        <i style={{ width: ratio + "%" }} />
      </div>
      {required > 0 && (
        <small>
          {need > 0 ? "Da coprire per il lotto · " + need : "Per il lotto · " + required}
        </small>
      )}
      {inbound > 0 && (
        <small data-testid={"material-inbound-note-" + key}>
          In arrivo +{inbound} · {safeSpace} posti liberi dopo gli arrivi
        </small>
      )}
      {units > need && <small>Per coprire anche gli altri ordini servono {units} unità.</small>}
      {units > 0 && purchase(units, true)}
      {space > 0 ? (
        <details className="stock-extra">
          <summary>Scegli quantità</summary>
          <div className="stock-stepper">
            <button
              type="button"
              aria-label={"Riduci " + labels[key]}
              disabled={quantity <= 1}
              onClick={() => setDesired(quantity - 1)}
            >
              <Minus size={16} />
            </button>
            <output>{quantity}</output>
            <button
              type="button"
              aria-label={"Aumenta " + labels[key]}
              disabled={quantity >= space}
              onClick={() => setDesired(quantity + 1)}
            >
              <Plus size={16} />
            </button>
          </div>
          {purchase(quantity, false)}
        </details>
      ) : (
        !units && <small>{capacity ? "Scorte al massimo" : "Nessun posto attivo"}</small>
      )}
    </article>
  );
}
