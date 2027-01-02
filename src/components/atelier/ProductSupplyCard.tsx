import { pharmacyStatus, pharmacyTarget } from "@/tycoon/engine/pharmacy";
import { MarketStudyPanel } from "./MarketStudyPanel";
import {
  TARGET_STOCK_PRESETS,
  FORMULATION,
  extendPatent,
  formulationPrice,
  listPrice,
  marketPulse,
  productSaleAt,
  productShare,
  productPriceLimit,
  euro,
  productSupplyOverview,
  setPrice,
  setProductProductionMode,
  setProductTargetStock,
  type Game,
  type Product,
} from "@/tycoon/model";
import { soundCash, soundClick } from "@/tycoon/audio";
import { ProductReceipt } from "./ProductReceipt";
import { AreaPulse } from "./AreaPulse";
import { BALANCE } from "@/tycoon/balance";

const externalPercent = Math.round(BALANCE.ownProduct.outsourceMarginMul * 100);

export function ProductSupplyCard({
  game,
  product,
  apply,
  showPricing = false,
  onStudy,
  onInspectOrder,
}: {
  game: Game;
  product: Product;
  apply: (next: Game | string) => void;
  showPricing?: boolean;
  onStudy?: (id: string) => void;
  onInspectOrder?: (jobId: string) => void;
}) {
  const program = showPricing ? game.pipeline.find((p) => p.code === product.code && p.stage === "launched") : null;
  const info = productSupplyOverview(game, product.id);
  const pulse = marketPulse(game, product.indication);
  const market = <AreaPulse area={product.indication} pulse={pulse} />;
  const sold = product.salesWeek && product.weeklyDemand !== undefined
    ? info.lastSold + " su " + product.weeklyDemand
    : info.lastSold ? info.lastSold + " unità" : "—";
  const stalled = info.weeklyDemand === 0;
  const priceLimit = showPricing ? productPriceLimit(game, product) : null;
  const otherHigh = stalled && showPricing && game.products.find(
    (other) => other.id !== product.id && other.price > productPriceLimit(game, other),
  );
  const pickup = pharmacyStatus(game);
  const collecting = pickup?.product.id === product.id && pickup.next;
  const target = collecting ? pharmacyTarget(game, product, info.weeklyDemand) : info.targetStock;
  const pct = target > 0 ? Math.min(100, Math.round((info.stock / target) * 100)) : 0;
  const statusTone =
    stalled || (info.stock === 0 && info.mode === "inhouse")
      ? "bg-[#fae1dc] text-[#922c1d]"
      : info.inProduction
        ? "bg-[#d8efe5] text-[#145946]"
        : info.inQueue
          ? "bg-[#e7eff5] text-[#24597c]"
          : info.mode === "outsource"
            ? "bg-[#f4efe1] text-[#6d582b]"
            : info.lowStock || (collecting && info.stock < target)
              ? "bg-[#fbf0d7] text-[#7a4d11]"
              : "bg-[#e8f0ec] text-[#284f48]";
  const statusLabel = stalled ? (pulse ? "Quota a zero" : "Nessuna domanda") :
    info.stock === 0 && info.mode === "inhouse"
      ? "Scorte esaurite"
      : info.inProduction
        ? "Lotto in linea"
        : info.inQueue
          ? "Lotto in coda"
          : info.mode === "outsource"
            ? "Produzione esterna"
            : collecting && info.stock < target ? "Da rifornire" : info.lowStock
              ? "Scorta bassa"
              : "Scorta coperta";

  return (
    <article
      className="grid gap-2.5 rounded-xl border border-line/80 bg-paper/70 p-3 text-sm"
      data-testid={"product-supply-card-" + product.id}
      data-market-id={showPricing ? product.id : undefined}
      tabIndex={showPricing ? -1 : undefined}
    >
      {showPricing && (
        <section className="rd-retail" aria-label={"Prezzo " + product.code}>
          <div className="rd-retail-title">
            <div>
              <small>Mercato</small>
              <strong>
                {product.code} · {product.indication}
              </strong>
            </div>
            {program && onStudy && (
              <button type="button" data-testid={"back-to-study-" + product.id} onClick={() => onStudy(program.id)}>
                ‹ Dossier
              </button>
            )}
          </div>
          {market}
          {game.portfolioVersion && game.products.length > 1 && (
            <small className="area-estimate">
              Quota divisa tra {game.products.length} prodotti · {productShare(game).toLocaleString("it-IT", {maximumFractionDigits: 3})}% ciascuno.
            </small>
          )}
          <div className="rd-prices">
            {([-5, 0, 5] as const).map((delta) => {
              const price = delta ? listPrice(product.price + delta) : product.price;
              const quote = productSaleAt(game, product, price);
              const amounts = <>
                <small>{quote.weeklyDemand} u/sett.</small>
                {pulse && <small className="area-income">{euro(quote.revenue)}</small>}
              </>;
              if (!delta)
                return (
                  <div key={delta} aria-live="polite">
                    <small>Prezzo</small>
                    <strong>{price}%</strong>
                    {amounts}
                  </div>
                );
              const possible = delta > 0 ? price > product.price : price < product.price;
              return (
                <button
                  type="button"
                  key={delta}
                  data-testid={(delta > 0 ? "raise-" : "lower-") + product.id}
                  disabled={!possible}
                  onClick={() => {
                    soundClick();
                    apply(setPrice(game, product.id, price));
                  }}
                >
                  {possible ? (
                    <>
                      <small>{delta > 0 ? "Alza a" : "Riduci a"}</small>
                      <strong>{price}%</strong>
                      {amounts}
                    </>
                  ) : delta > 0 ? (
                    "Massimo"
                  ) : (
                    "Minimo"
                  )}
                </button>
              );
            })}
          </div>
          {pulse && !stalled && <small className="area-estimate">
            Richieste e incasso stimati per S{pulse.week} {info.mode === "inhouse" ? "con le scorte attuali." : "con l’aiuto del terzista."}
          </small>}
          {stalled ? (
            <div className="grid gap-1.5 rounded-xl border border-amber/40 bg-[#fff4d5] p-2 text-xs text-[#72381a]" data-testid={"recover-market-" + product.id}>
              <strong>Quota di mercato a zero</strong>
              <p>{product.price < 90
                ? "Prezzo sotto il 90%. Puoi recuperare clienti a fine settimana."
                : "Sotto il 90% puoi ritrovare clienti. Ora le vendite sono ferme."}
                {otherHigh && " Anche il prezzo alto di " + otherHigh.code + " frena la ripresa."}</p>
              {product.price >= 90 && (
                <button type="button" className="min-h-11 rounded-xl bg-[#19576d] px-3 text-sm font-bold text-white"
                  data-testid={"recover-price-" + product.id}
                  onClick={() => { soundClick(); apply(setPrice(game, product.id, 85)); }}>
                  Riduci all’85%
                </button>
              )}
            </div>
          ) : priceLimit !== null && product.price > priceLimit ? (
            <p data-testid={"price-warning-" + product.id}>
              Sopra il {priceLimit}% rischi di perdere clienti{game.products.length > 1 ? " anche per gli altri farmaci" : ""}.
            </p>
          ) : (
            <p>{game.portfolioVersion ? "Sotto il 90% attiri clienti se riesci a servirli. Le richieste scoperte ti fanno perdere quota." : pulse ? "Sotto il 90% puoi attirare clienti. Se la domanda è debole, un rincaro pesa di più." : "Il 100% è il prezzo base. Le unità indicano la domanda prevista per S"+(game.week+1)+"."}</p>
          )}
          <MarketStudyPanel game={game} product={product} apply={apply} />
          <details key={product.patentLeft + "-" + product.price} className="rd-license">
            <summary>Prolunga il brevetto di {FORMULATION.weeks} sett.</summary>
            <p>
              Con la nuova formulazione il brevetto dura altre {(product.patentLeft ?? 0) + FORMULATION.weeks} settimane
              da oggi e il prezzo diventa {formulationPrice(product.price)}% del prezzo base. Alla scadenza arrivano i farmaci
              equivalenti e perdi fino a 3 punti di quota di mercato.
            </p>
            <button
              type="button"
              data-testid={"extend-" + product.id}
              disabled={game.cash < FORMULATION.cash || game.science < FORMULATION.science}
              onClick={() => {
                const updated = extendPatent(game, product.id);
                if (typeof updated !== "string") soundCash();
                apply(updated);
              }}
            >
              Conferma · {euro(FORMULATION.cash)} e {FORMULATION.science} punti di conoscenza
            </button>
            {(game.cash < FORMULATION.cash || game.science < FORMULATION.science) && (
              <p>{game.cash < FORMULATION.cash ? "Cassa insufficiente." : "Punti di conoscenza insufficienti."}</p>
            )}
          </details>
        </section>
      )}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <strong className="text-sm text-ink">
              {product.code} · {product.indication}
            </strong>
            {product.profile && (
              <span
                className={
                  "whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold " +
                  (product.profile === "niche" ? "bg-[#fbf0d7] text-[#7a4d11]" : "bg-[#e3f2ec] text-[#145946]")
                }
              >
                {product.profile === "niche" ? "Nicchia" : "Mercato ampio"}
              </span>
            )}
          </div>
          <p className="text-xs text-mist">
            {(product.modality ?? "chimica") === "biologico" ? "Biologico" : "Chimica"} · Prezzo{" "}
            <strong className="whitespace-nowrap">{product.price}% del valore base</strong>
            {product.patentLeft ? ` · Brevetto ${product.patentLeft} sett.` : " · Brevetto scaduto"}
          </p>
        </div>
        <span className={"whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold " + statusTone}>
          {statusLabel}
        </span>
      </div>

      {!showPricing && market}
      {collecting && pickup && <div data-testid="product-pickup" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
        <strong>Farmacie · {pickup.terms.units} confezioni a S{pickup.next}</strong>
        <p>Ritiro dopo le vendite. {info.mode==="outsource"?"Il terzista non rifornisce il magazzino.":`Soglia temporanea di riordino · ${target} unità.`}</p>
      </div>}
      {/* Stock bar & compact metrics */}
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-mist">Scorte disponibili</span>
          <strong className="whitespace-nowrap text-ink">
            {info.stock} / {target} unità
          </strong>
        </div>
        <div
          role="progressbar"
          aria-label={`Scorte ${product.code}`}
          aria-valuemin={0}
          aria-valuemax={Math.max(target, info.stock, 1)}
          aria-valuenow={info.stock}
          aria-valuetext={`${info.stock} unità in scorta su soglia ${target}`}
          className="h-2 overflow-hidden rounded-full bg-[#e3ece8]"
        >
          <div
            className={
              "h-full rounded-full transition-all " +
              (info.stock === 0 && info.mode === "inhouse"
                ? "bg-[#b34b43]"
                : info.lowStock || (collecting && info.stock < target)
                  ? "bg-[#cf922e]"
                  : "bg-[#1f7d65]")
            }
            style={{ width: `${Math.max(info.stock > 0 ? 6 : 0, pct)}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-center text-xs">
          <div className="rounded-lg bg-white/80 px-2 py-1">
            <small className="block text-[10px] uppercase tracking-wide text-mist">Stima S{game.week + 1}</small>
            <strong className="break-words">{info.weeklyDemand} richieste</strong>
          </div>
          <div className="rounded-lg bg-white/80 px-2 py-1">
            <small className="block text-[10px] uppercase tracking-wide text-mist">Vendute{product.salesWeek ? " S" + product.salesWeek : ""}</small>
            <strong className="whitespace-nowrap">{sold}</strong>
          </div>
          <div className="rounded-lg bg-white/80 px-2 py-1">
            <small className="block text-[10px] uppercase tracking-wide text-mist">Autonomia</small>
            <strong className="whitespace-nowrap">{stalled ? "—" : `${info.weeksCover} sett.`}</strong>
          </div>
        </div>
      </div>

      {product.lastSale ? <ProductReceipt sale={product.lastSale} /> : info.lastSold>0 && game.products.length===1 && game.lastWeekSummary?.week===game.week && (
        <p data-testid="last-product-revenue" className="text-xs font-bold text-ink">
          Incasso del turno · {game.lastWeekSummary.revenue.commerce.toLocaleString("it-IT")} €
        </p>
      )}

      {/* 1-tap mode toggle */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          data-testid={"product-mode-inhouse-" + product.id}
          aria-pressed={info.mode === "inhouse"}
          onClick={() => {
            soundClick();
            apply(setProductProductionMode(game, product.id, "inhouse"));
          }}
          className={
            "min-h-11 rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors " +
            (info.mode === "inhouse"
              ? "border-[#1d6f5a] bg-[#1d6f5a] text-white"
              : "border-line bg-white text-ink hover:border-[#1d6f5a]")
          }
        >
          Produci in casa
        </button>
        <button
          type="button"
          data-testid={"product-mode-outsource-" + product.id}
          aria-pressed={info.mode === "outsource"}
          onClick={() => {
            soundClick();
            apply(setProductProductionMode(game, product.id, "outsource"));
          }}
          className={
            "min-h-11 rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors " +
            (info.mode === "outsource"
              ? "border-[#9a6b1b] bg-[#9a6b1b] text-white"
              : "border-line bg-white text-ink hover:border-[#9a6b1b]")
          }
        >
          Affida a un terzista
        </button>
      </div>
      <p className="text-[11px] leading-snug text-mist" data-testid={"product-supply-rule-" + product.id}>
        {info.mode === "outsource"
          ? `Vendi prima le tue scorte a ricavo pieno. Un’altra azienda copre il resto senza usare le tue linee. Su quelle vendite incassi il ${externalPercent}% del ricavo.`
          : `Produci a tue spese e incassi il prezzo pieno. Sulle unità fornite dal terzista incassi il ${externalPercent}%.`}
        {info.mode === "inhouse" && game.products.some(p => p.id !== product.id && p.productionMode !== "outsource") &&
          " Se più scorte vanno rifornite insieme, inizi dal farmaco che si esaurirà prima."}
        {info.mode === "inhouse" && info.inQueue && " Se passi al terzista, annulli il rifornimento in coda."}
        {info.inProduction && " Il lotto già in produzione verrà completato."}
      </p>
      {(() => {
        const supplyJob = game.jobs.find((j) => j.ownProductId === product.id && (j.status === "active" || j.status === "queued"));
        if (!supplyJob || !onInspectOrder) return null;
        return (
          <button
            type="button"
            data-testid={"product-supply-order-" + product.id}
            onClick={() => onInspectOrder(supplyJob.id)}
            className="min-h-11 w-full rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink hover:border-teal transition-colors"
          >
            {supplyJob.status === "active" ? "Apri rifornimento in linea ›" : "Apri rifornimento in coda ›"}
          </button>
        );
      })()}

      {info.mode === "inhouse" && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-mist">{stalled ? "Riordino in pausa" : "Riordino automatico sotto"}</span>
          <div className="flex items-center gap-1">
            {TARGET_STOCK_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                data-testid={`product-target-${product.id}-${preset}`}
                aria-pressed={info.targetStock === preset}
                onClick={() => {
                  soundClick();
                  apply(setProductTargetStock(game, product.id, preset));
                }}
                className={
                  "min-h-9 min-w-11 whitespace-nowrap rounded-lg border px-2 text-xs font-bold " +
                  (info.targetStock === preset
                    ? "border-[#1d6f5a] bg-[#e3f2ec] text-[#145946]"
                    : "border-line bg-white text-mist hover:text-ink")
                }
              >
                {preset} unità
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
