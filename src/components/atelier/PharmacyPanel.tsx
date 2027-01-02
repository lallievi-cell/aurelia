import { CashWarning } from "./CashWarning";
import { useState } from "react";
import { ChevronDown, Truck, CheckCircle2, Clock3, XCircle, Store } from "lucide-react";
import {
  pharmacyBlock,
  pharmacyStatus,
  pharmacyTerms,
  pharmacyWindow,
  seasonalProduct,
  signPharmacy,
  type PharmacyPlan,
} from "@/tycoon/engine/pharmacy";
import { BALANCE } from "@/tycoon/balance";
import { hasSupplyLine, productSupplyOverview, type Game } from "@/tycoon/model";
import "./pharmacy.css";

const euros = (n: number) => n.toLocaleString("it-IT", { useGrouping: true }) + " €";
type Props = { game: Game; apply: (next: Game | string) => void };
const plans: PharmacyPlan[] = ["departure", "rounds"];
export function PharmacyPanel({ game, apply }: Props) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string>();
  const [plan, setPlan] = useState<PharmacyPlan>("departure");
  const signed = pharmacyStatus(game);
  if (signed) {
    const { product, terms, paid, next, available } = signed;
    return (
      <section className="pharmacy-box" data-testid="pharmacy-ticket">
        <div className="pharmacy-heading">
          <Store size={21} />
          <strong>{terms.district.name}</strong>
        </div>
        <div className="pharmacy-body">
          <b>
            {terms.title} · {product.code}
          </b>
          {terms.dates.map((w, i) => {
            const balance = available[i];
            const missing = balance !== undefined ? terms.units - balance : 0;
            const Icon = balance === undefined ? Clock3 : missing > 0 ? XCircle : CheckCircle2;
            return (
              <div
                key={w}
                className="pharmacy-stop"
                data-result={balance === undefined ? "waiting" : missing > 0 ? "miss" : "paid"}
              >
                <Icon size={18} />
                <b>S{w}</b>
                <span>
                  {balance === undefined
                    ? terms.units + " confezioni"
                    : missing > 0
                      ? "Saltato · " + balance + " su " + terms.units
                      : "Consegnate " + terms.units}
                  <small>
                    {balance === undefined
                      ? "Al ritiro " + euros(terms.price)
                      : missing > 0
                        ? "Le scorte restano a te"
                        : "Incasso +" + euros(terms.price)}
                  </small>
                </span>
              </div>
            );
          })}
          {next ? (
            <p>
              In magazzino <b>{product.stock ?? 0}</b>. Le vendite normali passano prima del ritiro.{" "}
              {product.productionMode === "outsource"
                ? "Il terzista non riempie il magazzino."
                : !hasSupplyLine(game, product)
                  ? "Nessuna linea attiva per rifornire il magazzino."
                  : "La linea prepara le scorte in automatico."}
            </p>
          ) : (
            <p data-testid="pharmacy-net">
              Incassi meno trasporto · <b>{euros(paid - terms.fee)}</b>
              <br />
              Sono esclusi i costi di produzione.
            </p>
          )}
          <p>Trasporto già pagato · {euros(terms.fee)}</p>
        </div>
      </section>
    );
  }
  if (!pharmacyWindow(game)) return null;
  const items = game.products.filter(seasonalProduct);
  const product =
    items.find((p) => p.id === chosen) ??
    items.find((p) => p.productionMode !== "outsource") ??
    items[0]!;
  const terms = pharmacyTerms(game, plan)!;
  const until = game.winter!.notice + BALANCE.winter.prices - 1;
  const info = productSupplyOverview(game, product.id);
  const block = pharmacyBlock(game, product.id, plan);
  const turns = terms.dates[0]! - game.week;
  const batch = BALANCE.ownProduct.unitsPerBatch;
  const afterSales = info.stock - info.weeklyDemand * turns;
  const estimate = Math.ceil(Math.max(0, terms.units - afterSales) / batch);
  const projected = Math.max(0, afterSales + batch);
  return (
    <section className="pharmacy-box" data-testid="pharmacy-offer">
      <button
        className="pharmacy-heading"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        data-testid="pharmacy-expand"
      >
        <Store size={23} />
        <span>
          {terms.district.name}
          <small>
            {open ? "Scegli un solo giro" : "Confronta due giri"} entro S{until}
          </small>
        </span>
        <ChevronDown size={18} />
      </button>
      {open && (
        <div className="pharmacy-body">
          <p>{terms.district.detail}</p>
          {items.length > 1 ? (
            <label className="pharmacy-product">
              Prodotto
              <select
                data-testid="pharmacy-product"
                value={product.id}
                onChange={(ev) => setChosen(ev.target.value)}
              >
                {items.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.code} · {p.stock ?? 0} in magazzino
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <b>
              {product.code} · {info.stock} in magazzino
            </b>
          )}
          <div className="pharmacy-choices" role="group" aria-label="Giro delle farmacie">
            {plans.map((key) => {
              const t = pharmacyTerms(game, key)!;
              return (
                <button
                  type="button"
                  data-testid={"pharmacy-" + key}
                  key={key}
                  aria-pressed={key === plan}
                  onClick={() => setPlan(key)}
                >
                  <strong>{t.title}</strong>
                  <span>
                    {t.dates.length === 2 ? "2 × " : ""}
                    {t.units} confezioni
                  </span>
                  <span>{t.dates.map((d) => "S" + d).join(" e ")}</span>
                  <small>Fino a {euros(t.total)}</small>
                  <span>Costo {euros(t.fee)}</span>
                </button>
              );
            })}
          </div>
          <div role="status" className="pharmacy-eval">
            <b>
              {terms.dates.length === 1 ? "Al ritiro" : "Per ogni ritiro"} · {euros(terms.price)}
            </b>
            <p>Prima servi i clienti. Con meno di {terms.units} confezioni il ritiro salta.</p>
            {!block && (
              <p data-testid="pharmacy-estimate">
                {estimate ? (
                  <>
                    A {info.weeklyDemand} vendute a settimana, con un lotto avresti{" "}
                    <b>
                      {projected} su {terms.units}
                    </b>{" "}
                    a S{terms.dates[0]}. {estimate > 1 && <>Servono {estimate} lotti in tutto. </>}
                    {!hasSupplyLine(game, product)
                      ? "Nessuna linea attiva per questo prodotto."
                      : info.inProduction
                        ? "Un lotto è in produzione."
                        : info.inQueue
                          ? "Un lotto è in coda."
                          : ""}
                  </>
                ) : (
                  <>
                    Con {info.weeklyDemand} vendite a settimana hai già scorte per il primo ritiro.
                  </>
                )}
              </p>
            )}
          </div>
          {block ? (
            <p className="pharmacy-warning">{block}</p>
          ) : (
            <>
              <p>
                Produrre per le farmacie può far aspettare altri ordini. Il trasporto non è
                rimborsabile.
              </p>
              <CashWarning game={game} cost={terms.fee} />
              <button
                type="button"
                data-testid="pharmacy-sign"
                className="pharmacy-sign"
                onClick={() => apply(signPharmacy(game, product.id, plan))}
              >
                <Truck size={19} />
                Prenota · {euros(terms.fee)}
              </button>
            </>
          )}
          <button type="button" className="pharmacy-close" onClick={() => setOpen(false)}>
            Decido più tardi
          </button>
        </div>
      )}
    </section>
  );
}
