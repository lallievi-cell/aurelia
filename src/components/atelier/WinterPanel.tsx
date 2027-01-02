import { CashWarning } from "./CashWarning";
import { PharmacyPanel } from "./PharmacyPanel";
import { pharmacyWindow, pharmacyStatus } from "@/tycoon/engine/pharmacy";
import type { MouseEventHandler } from "react";
import { Snowflake, ChevronRight } from "lucide-react";
import {
  apiPrice,
  contractForecast,
  contractKind,
  prepareWinter,
  winterQuote,
  type Game,
} from "@/tycoon/model";
import { winterDates, winterPhase } from "@/tycoon/engine/winter";
import "./winter-panel.css";

const price = (amount: number) => amount.toLocaleString("it-IT", { useGrouping: true }) + " €";
type Props = {
  game: Game;
  apply: (g: Game | string) => void;
  onRush: (id: string, el: HTMLButtonElement) => void;
  onMaterials?: () => void;
};

function firstRush(g: Game) {
  if (!g.winter) return;
  const { prices, retreat } = winterDates(g.winter);
  if (g.week < prices || g.week >= retreat) return;
  return g.offers
    .filter((o) => o.expires >= g.week && contractKind(o) === "rush")
    .sort((a, b) => a.expires - b.expires || a.dueWeeks - b.dueWeeks)[0];
}
export function WinterButton({
  game,
  onClick,
}: {
  game: Game;
  onClick: MouseEventHandler<HTMLButtonElement>;
}) {
  const e = game.winter;
  if (!e) return null;
  const { prices, retreat, close, surcharge } = winterDates(e);
  if (game.week > close + 3) return null;
  const rush = firstRush(game);
  const booking = pharmacyStatus(game);
  const cue = pharmacyWindow(game)
    ? "Farmacie · scegli entro S" + (prices - 1)
    : booking?.next && booking.next <= game.week + 1
      ? "Ritiro " + booking.product.code + " a S" + booking.next
      : rush
        ? rush.client +
          (rush.expires === game.week ? " · ultima settimana" : " · firma entro S" + rush.expires)
        : game.week >= close
          ? "Il tuo resoconto"
          : game.week >= retreat
            ? "Prezzi invernali terminati"
            : game.week >= prices
              ? "Materiali +" + surcharge + "% fino a S" + (retreat - 1)
              : e.prepared
                ? "Scorta acquistata"
                : "Materiali +" + surcharge + "% da S" + prices;
  return (
    <button type="button" data-testid="winter-open" className="winter-entry" onClick={onClick}>
      <Snowflake size={22} />
      <span>
        Inverno in Riviera<small>{cue}</small>
      </span>
      <ChevronRight size={17} />
    </button>
  );
}

function Riviera() {
  return (
    <svg viewBox="0 0 360 120" aria-hidden="true" preserveAspectRatio="xMaxYMax slice">
      <circle cx="304" cy="27" r="17" fill="#ffdf9b" />
      <path fill="#5391aa" d="M105 86 211 26l38 31 16-13 31 24 48-49 25 13v86H105z" />
      <path
        fill="#d6eef4"
        d="m166 52 45-26 25 21-22-10-9 10-2-7zm146 0 32-33 24 13v9l-22-9-5 8-4-6z"
      />
      <path fill="#2b6885" d="M129 98q57-63 142-24t99-36v80H129z" />
      <path fill="#a1dce4" d="M82 87q124-7 284 10v26H82z" />
      <path fill="#2e7c99" d="M108 91q158-7 170 16l-56 4 46 10H90z" />
      {[202, 244, 279, 322, 349].map((x, i) => (
        <g key={x} transform={"translate(" + x + "," + (79 + [0, 7, 1, -6, 4][i]) + ")"}>
          <path fill="#153f56" d="M0-47 -11-24h5l-10 16h6l-9 12h38l-9-12h6L6-24h5Z" />
          <path fill="#d4eff3" d="M0-47 -11-24l11-6 11 6zm-10 29-6 10L0-16l16 8-6-10L0-23z" />
        </g>
      ))}
      <g transform="translate(259 65)">
        <path fill="#174160" d="M0 0h45v30H0zm30-22h7V0h-7z" />
        <path fill="#be6241" d="m-3 0 11-16h31L51 0z" />
        <path fill="#e9fafc" d="m-6-3 14-17h32L53-3z" />
        <path stroke="#ffcd70" strokeWidth="6" d="M8 6v8m10-8v8m17-8v8m-11 3v13" />
      </g>
      <path fill="#edf9fa" d="M241 102q54-13 126-5v27H268l21-15z" />
      {Array.from({ length: 28 }, (_, i) => (
        <circle
          key={i}
          cx={166 + ((i * 53) % 194)}
          cy={5 + ((i * 23) % 94)}
          r={i % 3 === 0 ? 1.7 : 1}
          fill="white"
        />
      ))}
    </svg>
  );
}
export function WinterPanel({ game, apply, onMaterials, onRush }: Props) {
  const e = game.winter;
  if (!e) return null;
  const { prices, peak, retreat, close, surcharge } = winterDates(e);
  const phase = winterPhase(e, game.week);
  const ended = phase === "closed";
  const notice = phase === "notice";
  const expensive = phase === "rising" || phase === "peak";
  const dates = [e.notice, prices, peak, retreat, close];
  const q = winterQuote(game);
  const outstanding = game.jobs.reduce(
    (n, j) => n + Math.max(0, j.batches - j.done - Number(!!j.materialsReserved)) * j.api,
    0,
  );
  const short = Math.max(0, outstanding - game.api - q.reserved);
  const rush = firstRush(game);
  const forecast = rush && contractForecast(game, rush);
  const big = game.jobs.find((j) => !j.ownProductId && j.batches >= 3);
  const overlap = game.mod && game.mod.apiMul > 1;
  return (
    <section className="winter-card" data-testid="winter-card">
      <div className="winter-coast">
        <Riviera />
        <span>{e.level === "strong" ? "Inverno rigido" : "Inverno mite"}</span>
        <strong>
          {ended
            ? "Com’è andata"
            : notice
              ? "Arriva il freddo"
              : phase === "peak"
                ? "Picco invernale"
                : expensive
                  ? "Prezzi in salita"
                  : "Torna il sereno"}
        </strong>
      </div>
      <div className="winter-stages" role="list" aria-label="Fasi dell’inverno">
        {dates.map((d, i) => (
          <div
            role="listitem"
            key={d}
            aria-current={game.week >= d && !(game.week >= dates[i + 1]) ? "step" : undefined}
          >
            S{d}
            <span>{["Avviso", "Rincaro", "Picco", "Rientro", "Esito"][i]}</span>
          </div>
        ))}
      </div>
      <PharmacyPanel key={e.notice} game={game} apply={apply} />
      {rush && forecast && (
        <div className="winter-call">
          <b>
            {rush.client} ·{" "}
            {rush.expires === game.week
              ? "ultima settimana per firmare"
              : "firma entro S" + rush.expires}
          </b>
          <p>
            Se accetti ora, consegna entro S{game.week + rush.dueWeeks}.
            {big && " " + big.client + " aspetta entro S" + big.due + "."}
          </p>
          <p>
            {forecast.blockedReason ?? (
              <>
                {forecast.expectedWeeks !== null &&
                  "Con la coda attuale, consegna stimata a S" +
                    (game.week + forecast.expectedWeeks) +
                    ". "}
                {forecast.deadlineRisk && forecast.expectedPenalty > 0 && (
                  <strong>Penale prevista · {price(forecast.expectedPenalty)}. </strong>
                )}
                {forecast.deadlineRisk || forecast.tightDeadline
                  ? "Controlla se puoi cambiare ordine a fine lotto."
                  : "Verifica gli impegni prima di firmare."}
              </>
            )}
          </p>
          <button
            type="button"
            data-testid="winter-rush"
            onClick={(ev) => onRush(rush.id, ev.currentTarget)}
          >
            Valuta l’urgenza di {rush.client}
          </button>
        </div>
      )}
      {ended ? (
        <div data-testid="winter-results">
          <b>
            Il tuo inverno · S{prices}–{close - 1}
          </b>
          <dl>
            <div>
              <dt>Rincaro pagato</dt>
              <dd>{price(e.extraCost)}</dd>
            </div>
            <div>
              <dt>Lotti puntuali</dt>
              <dd>
                {e.delivered ? e.delivered - e.late + " su " + e.delivered : "Nessuna consegna"}
              </dd>
            </div>
            <div>
              <dt>Urgenze puntuali</dt>
              <dd>{e.urgent ? e.urgent - e.urgentLate + " su " + e.urgent : "Nessuna urgenza"}</dd>
            </div>
            <div>
              <dt>Materiali rimasti</dt>
              <dd>{e.closingStock ?? "–"}</dd>
            </div>
          </dl>
          {e.productWeeks > 0 && (
            <p>
              Vendite ordinarie · {e.sold} su {e.requested} richieste per Respiratorio e Infezioni.
            </p>
          )}
          <p>
            Contano i lotti consegnati ai clienti nel periodo. Le urgenze sono già incluse nel
            totale.
          </p>
        </div>
      ) : (
        <div>
          <b>Materiali base · {game.api} in magazzino</b>
          <p>
            {notice ? (
              <>
                Da S{prices} a S{retreat - 1} il prezzo sale del {surcharge}%. Oggi {price(q.price)}{" "}
                al pezzo, a S{prices} si stimano {price(q.estimate)}.
              </>
            ) : (
              <>
                Oggi {price(apiPrice(game))} al pezzo.{" "}
                {expensive
                  ? "Rincaro invernale del " + surcharge + "% fino a S" + (retreat - 1) + "."
                  : "Rincaro invernale finito."}{" "}
                {overlap && "Si applica solo il rincaro più alto."}
              </>
            )}
          </p>
          {notice &&
            !e.prepared &&
            (q.block ? (
              <p>{q.block}</p>
            ) : (
              <>
                <CashWarning game={game} cost={q.cost} />
                <button
                  type="button"
                  data-testid="winter-buy"
                  onClick={() => apply(prepareWinter(game))}
                >
                  Compra {q.units} · {price(q.cost)}
                </button>
                <p data-testid="winter-need">
                  {short
                    ? "Per i lotti già in programma mancano " +
                      short +
                      " unità, contati gli arrivi."
                    : "Scorte e arrivi coprono i lotti già in programma."}
                </p>
              </>
            ))}
          {!notice && (
            <p>
              Spesa in più per l’inverno finora · <b>{price(e.extraCost)}</b>
            </p>
          )}
        </div>
      )}
      {e.prepared && (
        <p data-testid="winter-prepared">
          Acquisto a S{e.prepared.week} · {e.prepared.units} per {price(e.prepared.cost)}.
          {e.prepared.week === game.week && " I lotti possono usarli subito."}
        </p>
      )}
      {!ended && onMaterials && (
        <button type="button" className="winter-secondary" onClick={onMaterials}>
          Controlla materiali e arrivi
        </button>
      )}
      <details>
        <summary>Come cambia la domanda?</summary>
        <p>
          Tra S{prices} e S{close - 1} può crescere la richiesta di prodotti per infezioni e
          disturbi respiratori. Il picco è tra S{peak} e S{retreat - 1}. Prezzo, concorrenti e
          scorte incidono sulle vendite.
        </p>
        <p>
          Gli ordini già firmati mantengono le condizioni concordate. I materiali prenotati
          conservano il prezzo di acquisto.
        </p>
      </details>
    </section>
  );
}
export function WinterArchive(props: Props) {
  if (!props.game.winter) return null;
  return (
    <details className="winter-archive">
      <summary>Inverno in Riviera · da S{props.game.winter.notice}</summary>
      <WinterPanel {...props} />
    </details>
  );
}
