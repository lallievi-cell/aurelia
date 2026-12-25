import {
  TARGET_STOCK_PRESETS,
  euro,
  productSupplyOverview,
  setPrice,
  setProductProductionMode,
  setProductTargetStock,
  type Game,
  type Product,
} from "@/tycoon/model";
import { soundCash, soundClick } from "@/tycoon/audio";
import { extendPatent } from "@/tycoon/model";

export function ProductSupplyCard({
  game,
  product,
  apply,
  showPricing = false,
}: {
  game: Game;
  product: Product;
  apply: (next: Game | string) => void;
  showPricing?: boolean;
}) {
  const info = productSupplyOverview(game, product.id);
  const pct = info.targetStock > 0 ? Math.min(100, Math.round((info.stock / info.targetStock) * 100)) : 0;
  const statusTone =
    info.stock === 0 && info.mode === "inhouse"
      ? "bg-[#fae1dc] text-[#922c1d]"
      : info.inProduction
        ? "bg-[#d8efe5] text-[#145946]"
        : info.inQueue
          ? "bg-[#e7eff5] text-[#24597c]"
          : info.mode === "outsource"
            ? "bg-[#f4efe1] text-[#6d582b]"
            : info.lowStock
              ? "bg-[#fbf0d7] text-[#7a4d11]"
              : "bg-[#e8f0ec] text-[#284f48]";
  const statusLabel =
    info.stock === 0 && info.mode === "inhouse"
      ? "Scorte esaurite"
      : info.inProduction
        ? "Lotto in linea"
        : info.inQueue
          ? "Lotto in coda"
          : info.mode === "outsource"
            ? "Terzista (62%)"
            : info.lowStock
              ? "Scorta bassa"
              : "Scorta coperta";

  return (
    <article
      className="grid gap-2.5 rounded-xl border border-line/80 bg-paper/70 p-3 text-sm"
      data-testid={"product-supply-card-" + product.id}
    >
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
                  (product.profile === "niche"
                    ? "bg-[#fbf0d7] text-[#7a4d11]"
                    : "bg-[#e3f2ec] text-[#145946]")
                }
              >
                {product.profile === "niche" ? "Nicchia" : "Mercato ampio"}
              </span>
            )}
          </div>
          <p className="text-xs text-mist">
            {(product.modality ?? "chimica") === "biologico" ? "Biologico" : "Chimica"} · Prezzo{" "}
            <strong className="whitespace-nowrap">{euro(product.price)}</strong>
            {product.patentLeft
              ? ` · Brevetto ${product.patentLeft} sett.`
              : " · Generici"}
          </p>
        </div>
        <span className={"whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold " + statusTone}>
          {statusLabel}
        </span>
      </div>

      {/* Stock bar & compact metrics */}
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-mist">Scorte fisiche</span>
          <strong className="whitespace-nowrap text-ink">
            {info.stock} / {info.targetStock} u
          </strong>
        </div>
        <div
          role="progressbar"
          aria-label={`Scorte ${product.code}`}
          aria-valuemin={0}
          aria-valuemax={info.targetStock}
          aria-valuenow={info.stock}
          className="h-2 overflow-hidden rounded-full bg-[#e3ece8]"
        >
          <div
            className={
              "h-full rounded-full transition-all " +
              (info.stock === 0 && info.mode === "inhouse"
                ? "bg-[#b34b43]"
                : info.lowStock
                  ? "bg-[#cf922e]"
                  : "bg-[#1f7d65]")
            }
            style={{ width: `${Math.max(info.stock > 0 ? 6 : 0, pct)}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-center text-xs">
          <div className="rounded-lg bg-white/80 px-2 py-1">
            <small className="block text-[10px] uppercase tracking-wide text-mist">Domanda</small>
            <strong className="whitespace-nowrap">{info.weeklyDemand} u/sett.</strong>
          </div>
          <div className="rounded-lg bg-white/80 px-2 py-1">
            <small className="block text-[10px] uppercase tracking-wide text-mist">Vendute</small>
            <strong className="whitespace-nowrap">{info.lastSold} u</strong>
          </div>
          <div className="rounded-lg bg-white/80 px-2 py-1">
            <small className="block text-[10px] uppercase tracking-wide text-mist">Copertura</small>
            <strong className="whitespace-nowrap">
              {info.mode === "outsource" ? "Auto" : `${info.weeksCover} sett.`}
            </strong>
          </div>
        </div>
      </div>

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
          Interna (100%)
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
          Terzista (62%)
        </button>
      </div>

      {info.mode === "inhouse" && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-mist">Soglia riordino automatico</span>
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
                {preset} u
              </button>
            ))}
          </div>
        </div>
      )}

      {showPricing && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line/60 pt-2">
          <button
            type="button"
            onClick={() => {
              soundClick();
              apply(setPrice(game, product.id, product.price - 5));
            }}
            className="min-h-11 whitespace-nowrap rounded-lg border border-line bg-card px-3 text-xs font-semibold hover:border-teal active:scale-95 transition-all"
          >
            −5 €
          </button>
          <button
            type="button"
            onClick={() => {
              soundClick();
              apply(setPrice(game, product.id, product.price + 5));
            }}
            className="min-h-11 whitespace-nowrap rounded-lg border border-line bg-card px-3 text-xs font-semibold hover:border-teal active:scale-95 transition-all"
          >
            +5 €
          </button>
          <button
            type="button"
            onClick={() => {
              soundCash();
              apply(extendPatent(game, product.id));
            }}
            className="min-h-11 flex-1 whitespace-nowrap rounded-lg border border-teal/30 bg-teal/10 px-3 text-xs font-semibold text-teal hover:bg-teal hover:text-card transition-colors active:scale-95"
            title="Deposita nuova formulazione: estende il brevetto di 120 settimane (+10 € prezzo, costo: 75.000 € e 3 scienza)"
          >
            Nuova Formulazione
          </button>
        </div>
      )}
    </article>
  );
}
