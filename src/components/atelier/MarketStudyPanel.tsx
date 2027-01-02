import { useState } from "react";
import { soundClick } from "@/tycoon/audio";
import {
  cancelMarketStudy,
  marketForecast,
  marketStudyBlock,
  marketStudyStatus,
  productPriceLimit,
  setPrice,
  startMarketStudy,
  type Game,
  type Product,
} from "@/tycoon/model";
import {
  FORECAST_WEEKS,
  marketCoverage,
  reportResult,
  type MarketReport,
  type Scenario,
} from "@/tycoon/engine/marketStudy";
import "./marketStudy.css";

type Props = { game: Game; apply: (next: Game | string) => void };
const interval = (lo: number, hi: number) => (lo === hi ? String(lo) : lo + "–" + hi);
const percent = (n: number) => n.toLocaleString("it-IT", { maximumFractionDigits: 2 }) + "%";

function Chart({ report, row, points }: { report: MarketReport; row: Scenario; points: number[] }) {
  const add = (numbers: number[]) => numbers.reduce((s, n) => [...s, s[s.length - 1] + n], [0]);
  const low = add(row.weeks.map((w) => w.low)),
    high = add(row.weeks.map((w) => w.high));
  const mid = add(row.weeks.map((w) => w.expected)),
    seen = add(points);
  const max = Math.max(1, row.high, seen.at(-1) ?? 0);
  const x = (i: number) => 9 + i * 39,
    y = (n: number) => 79 - (68 * n) / max;
  const path = (values: number[]) => values.map((n, i) => x(i) + "," + y(n));
  return (
    <svg
      className="ms-chart"
      viewBox="0 0 256 101"
      role="img"
      aria-label={
        "Richieste cumulative al " +
        row.price +
        "%. Stima " +
        interval(row.low, row.high) +
        (points.length ? ". Richieste a questo prezzo " + seen.at(-1) : "")
      }
    >
      {mid.map((_, i) => (
        <g key={i}>
          <path d={`M${x(i)} 8V80`} stroke="#d4ded7" strokeDasharray="2 2" />
          {i > 0 && (
            <text x={x(i)} y="95" fill="#39586a" fontSize="11" textAnchor="middle">
              S{report.issued + i}
            </text>
          )}
        </g>
      ))}
      <polygon fill="#a2dbca" points={[...path(low), ...path(high).reverse()].join(" ")} />
      <polyline
        fill="none"
        stroke="#167668"
        strokeWidth="2.7"
        strokeDasharray="5 3"
        points={path(mid).join(" ")}
      />
      {points.length > 0 && (
        <>
          <polyline fill="none" stroke="#bd551b" strokeWidth="1.5" points={path(seen).join(" ")} />
          {seen.slice(1).map((n, i) => (
            <circle
              key={i}
              cx={x(i + 1)}
              cy={y(n)}
              r={3.7}
              fill="#bd551b"
              stroke="#fff"
              strokeWidth="1.2"
            />
          ))}
        </>
      )}
    </svg>
  );
}

function Outlook({
  game,
  product,
  report,
  apply,
}: Props & { product: Product; report: MarketReport }) {
  const [choice, pick] = useState<number | null>(null);
  const price = choice ?? reportResult(report, report.observations[0]?.price).row.price;
  const result = reportResult(report, price);
  const row = report.rows.find((r) => r.price === price) ?? result.row;
  const elapsed = report.observations.length;
  const { stock, low, high, pickup, gap } = marketCoverage(game, product, report, row);
  const same = row.price === result.row.price;
  const canApply = row.price <= 160 && product.price !== row.price && !result.complete;
  const block = marketStudyBlock(game, product.id);
  return (
    <>
      <div className="ms-heading">
        <b>
          {product.code} · S{report.from}–{report.until}
        </b>
        <span>
          {elapsed}/{FORECAST_WEEKS} sett.
        </span>
      </div>
      <div className="ms-options" role="group" aria-label="Richieste stimate in sei settimane">
        {report.rows.map((r) => (
          <button
            key={r.price}
            type="button"
            aria-pressed={row === r}
            data-testid={"scenario-" + r.price}
            onClick={() => {
              soundClick();
              pick(r.price);
            }}
          >
            {r.price}%<strong>{interval(r.low, r.high)}</strong>
          </button>
        ))}
      </div>
      <p>Richieste in sei settimane. Tocca un prezzo per confrontare.</p>
      <div className="ms-plot">
        <Chart row={row} report={report} points={same ? result.series : []} />
        <div className="ms-heading">
          <b>Stima a 6 sett. · {row.expected}</b>
          {same && elapsed > 0 && (
            <strong>
              ● {result.observed} in {elapsed} sett.
            </strong>
          )}
        </div>
      </div>
      {!result.complete && (
        <>
          <p className="ms-cover" data-testid="market-cover">
            {gap ? (
              <>
                <b>{stock} in magazzino</b> · {interval(low, high)} richieste{" "}
                {elapsed ? "ancora previste" : "previste"} al {row.price}%.{" "}
                {pickup && (
                  <b>
                    Per le farmacie servono altre {pickup.units} confezioni a S{pickup.week}.{" "}
                  </b>
                )}
                {gap.high === 0
                  ? "Le scorte dovrebbero bastare."
                  : gap.low > 0
                    ? `Senza rifornimenti mancano almeno ${gap.low} unità nella stima.`
                    : `Potrebbero mancare ${gap.high} unità.`}
              </>
            ) : pickup ? (
              <>
                Il partner copre le vendite ordinarie. Hai {stock} in magazzino. Per le farmacie
                devono restare{" "}
                <b>
                  {pickup.units} confezioni dopo le vendite di S{pickup.week}
                </b>
                .
              </>
            ) : (
              "Il partner copre le richieste."
            )}
          </p>
          {row.price > productPriceLimit(game, product) && (
            <p className="ms-alert">A questo prezzo rischi di perdere clienti.</p>
          )}
          {canApply && (
            <button
              type="button"
              className="ms-go"
              data-testid="apply-scenario"
              onClick={() => {
                soundClick();
                apply(setPrice(game, product.id, row.price));
              }}
            >
              Cambia prezzo · {product.price}% → {row.price}%
            </button>
          )}
        </>
      )}
      {elapsed > 0 && (
        <div className="ms-score" data-testid="market-score">
          <b>
            Al {result.row.price}% · {result.observed} richieste
            {result.reconstructed ? " ricostruite" : ""}
          </b>
          <p>
            Stima {result.expected} in {elapsed} sett. · scarto {result.error > 0 ? "+" : ""}
            {result.error}
          </p>
          <p>
            Vendute {result.sold} su {result.requested} richieste ai prezzi effettivi.
          </p>
          {(result.changedPrice || result.changedPortfolio || result.changedShare) && (
            <p className="ms-alert">
              Variazioni nel periodo ·{" "}
              {[
                result.changedPrice ? "il prezzo" : "",
                result.changedPortfolio ? "il numero di prodotti" : "",
                result.changedShare ? "il pubblico raggiunto" : "",
              ]
                .filter(Boolean)
                .join(", ")}
              .
            </p>
          )}
        </div>
      )}
      <details className="ms-notes">
        <summary>Ipotesi di S{report.issued - 1}</summary>
        <p>
          Prezzo {report.price}% · quota {percent(report.share)} ·{" "}
          {report.portfolio === 1 ? "un prodotto" : report.portfolio + " prodotti"}
          {report.shared && report.portfolio > 1 ? " con quota condivisa" : ""}.
        </p>
        <p>
          {report.local ? "Domanda dell’area" : "Domanda del campus"}
          {report.localDelta !== undefined &&
            " (" + (report.localDelta > 0 ? "+" : "") + report.localDelta + "%)"}
          . Si presume di servire tutti, senza nuovi lanci o imprevisti. La fascia verde indica le
          richieste stimate. I punti arancio contano anche le richieste a scorte finite. Se cambi
          prezzo puoi tornare al {report.price}% per ricostruire la domanda con il pubblico di ogni
          settimana.
        </p>
      </details>
      {result.complete && !game.marketStudy && (
        <>
          {block ? (
            <p>{block}</p>
          ) : (
            <button
              className="ms-go"
              type="button"
              data-testid="repeat-market"
              onClick={() => {
                soundClick();
                apply(startMarketStudy(game, product.id));
              }}
            >
              Sostituisci stima · 1 settimana
            </button>
          )}
        </>
      )}
    </>
  );
}

export function MarketStudyPanel({
  game,
  product,
  apply,
  studio = false,
}: Props & { product: Product; studio?: boolean }) {
  const task = game.marketStudy;
  const pending = task?.productId === product.id;
  const report = product.marketReport;
  const [open, toggle] = useState(studio || pending || report?.issued === game.week);
  if (game.layoutVersion !== 2 || !game.tech.includes("scenari-mercato")) return null;
  const current = report && reportResult(report);
  const title = pending
    ? "Confronto in corso"
    : !report
      ? "Scenari di mercato"
      : current?.complete
        ? "Risultati del confronto"
        : "Previsione · " + report.observations.length + "/6";
  const block = pending ? marketStudyStatus(game).block : marketStudyBlock(game, product.id);
  const free = !report && !pending && open ? marketForecast(game, product, false) : null;
  const broad = free?.rows.find((r) => r.price === product.price);
  return (
    <section className="ms-panel" data-testid="market-study">
      <button
        type="button"
        className="ms-toggle"
        aria-expanded={open}
        onClick={() => {
          soundClick();
          toggle(!open);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 4v16h18M6 15l5-6 4 2 6-7M11 9l5 7 5-2" />
        </svg>
        <b>{title}</b>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="ms-body">
          {pending ? (
            <>
              <b>
                {product.code} · {block ? "Studio in pausa" : "Confronto di tre prezzi"}
              </b>
              <p>{block ?? "Stime disponibili nella prossima settimana. Lo Studio è occupato."}</p>
              <button
                className="ms-secondary"
                type="button"
                data-testid="cancel-market"
                onClick={() => {
                  soundClick();
                  apply(cancelMarketStudy(game));
                }}
              >
                Annulla studio
              </button>
            </>
          ) : report ? (
            <Outlook
              key={report.issued + "-" + Boolean(report.observations.length)}
              game={game}
              product={product}
              report={report}
              apply={apply}
            />
          ) : (
            free &&
            broad && (
              <>
                <b>Ti basteranno le scorte?</b>
                <p>
                  Al {product.price}% potresti ricevere{" "}
                  <strong>{interval(broad.low, broad.high)} richieste</strong> tra S{free.from} e S
                  {free.until}. La stima di oggi suppone scorte sufficienti e nessun nuovo lancio.
                </p>
                <p>
                  Uno scienziato nello Studio confronta tre prezzi per una settimana. In quel turno
                  non può lavorare su altri progetti.
                </p>
                {block ? (
                  <p className="ms-alert">{block}</p>
                ) : (
                  <button
                    type="button"
                    className="ms-go"
                    data-testid="start-market"
                    onClick={() => {
                      soundClick();
                      apply(startMarketStudy(game, product.id));
                    }}
                  >
                    Confronta i prezzi · 1 sett.
                  </button>
                )}
              </>
            )
          )}
        </div>
      )}
    </section>
  );
}

export function StudioMarket({ game, apply }: Props) {
  const [choice, pick] = useState("");
  if (game.layoutVersion !== 2 || !game.tech.includes("scenari-mercato")) return null;
  const product =
    game.products.find((p) => p.id === (game.marketStudy?.productId ?? choice)) ??
    game.products.find((p) => p.marketReport) ??
    game.products[0];
  if (!product) return <p>Lancia un prodotto per confrontare i prezzi nello Studio.</p>;
  return (
    <>
      {game.products.length > 1 && (
        <select
          className="ms-select"
          aria-label="Prodotto in vendita"
          disabled={!!game.marketStudy}
          value={product.id}
          onChange={(e) => pick(e.target.value)}
        >
          {game.products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} · {p.indication}
            </option>
          ))}
        </select>
      )}
      <MarketStudyPanel key={product.id} studio game={game} product={product} apply={apply} />
    </>
  );
}
