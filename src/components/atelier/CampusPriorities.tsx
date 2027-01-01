import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, Clock3, Scale, X, TriangleAlert, Check } from "lucide-react";
import { BALANCE } from "@/tycoon/balance";
import { euro, researchPlan, setCampusPriority, type Game, type Offer } from "@/tycoon/model";
import {
  canPlanCampus,
  campusChoices,
  preparedPercent,
  preparesProduct,
  priorityGate,
  priorityRate,
  priorityNames,
  priorityUnlock,
  type CampusChoice,
} from "@/tycoon/engine/campusPriority";
import type { CampusGame } from "@/tycoon/engine/scenarioProgress";
import { priorityImpact } from "@/tycoon/engine/priorityImpact";
import { technologyThumbnail } from "./technologyThumbs";
import "./campusPriorities.css";

const rules = BALANCE.campusPriority;
const pictures = { regular: "rinnovi", rush: "continuo", product: "scoperta" } as const;
function percentage(rate: number) {
  const n = Math.round((rate - 1) * 100);
  return (n < 0 ? "−" : "+") + Math.abs(n) + "%";
}
function Picture({ id }: { id: CampusChoice }) {
  return id === "normal" ? (
    <Scale size={30} aria-hidden="true" />
  ) : (
    <span
      className="campus-plan-art"
      style={technologyThumbnail(pictures[id])}
      aria-hidden="true"
    />
  );
}

export function PriorityEntry({ game, open }: { game: Game; open: () => void }) {
  if (!canPlanCampus(game)) return null;
  const kind = game.campusPriority?.kind ?? "normal";
  const unlock = priorityUnlock(game);
  return (
    <button
      className="campus-plan-entry"
      type="button"
      onClick={open}
      aria-haspopup="dialog"
      data-testid="campus-priorities"
    >
      <Picture id={kind} />
      <span>
        <strong>{kind === "normal" ? "Priorità del campus" : priorityNames[kind]}</strong>
        <small>
          {unlock > game.week
            ? "Cambi da S" + unlock
            : kind === "normal"
              ? "Confronta i tempi"
              : "Rivedi la scelta"}
        </small>
      </span>
      <ChevronRight size={20} aria-hidden="true" />
    </button>
  );
}

export function OfferPriority({ game, offer }: { game: Game; offer: Offer }) {
  const kind = game.campusPriority?.kind;
  const rate = priorityRate(game, offer);
  if (!kind || rate === 1) return null;
  return (
    <p className="campus-plan-effect" data-testid="offer-priority" data-gain={rate > 1}>
      {priorityNames[kind]} · Velocità di produzione {percentage(rate)}
    </p>
  );
}

export function ResearchPrep({ game }: { game: Game }) {
  const pct = preparedPercent(game);
  if (!pct && game.campusPriority?.kind !== "product") return null;
  return (
    <p className="campus-study-credit" data-testid="study-credit">
      {pct > 0 && (
        <>
          Grazie ai lotti consegnati, la prossima Scoperta parte dal <b>{pct}%</b>.{" "}
        </>
      )}
      {game.campusPriority?.kind === "product" && (
        <>
          Scoperta e Selezione avanzano del {percentage(rules.project).slice(1)} in più mentre il
          laboratorio lavora al prodotto.
        </>
      )}
    </p>
  );
}

function FocusSummary({ game, kind }: { game: Game; kind: CampusChoice }) {
  const plan = researchPlan(game);
  const prep = preparedPercent(game);
  if (kind === "product") {
    const tip = !preparesProduct(game)
      ? Object.keys(plan.projects).length
        ? "Il laboratorio sta già lavorando al prodotto."
        : "Apri Ricerca per vedere cosa manca al progetto."
      : prep >= rules.maxPrep * rules.prepPercent
        ? "Hai il massimo vantaggio per la prossima Scoperta."
        : "Ogni lotto per un cliente prepara il " +
          rules.prepPercent +
          "% della prossima Scoperta, fino al " +
          rules.maxPrep * rules.prepPercent +
          "%.";
    return (
      <>
        <p>
          <b>Ricerca {percentage(rules.project)} in Scoperta e Selezione</b> · Produzione per i
          clienti {percentage(rules.client)}.
        </p>
        <p className="plan-research">
          {tip} {!plan.labs.length && "Per avviare il progetto serve un laboratorio attivo."}
          {game.products.length > 0 && " Produzione propria " + percentage(rules.own) + "."}
        </p>
      </>
    );
  }
  if (kind === "regular" && (game as CampusGame).scenario?.id === "crescita")
    return (
      <p>
        <b>Ordini di abituali e partner</b> · Produzione {percentage(rules.growthRecurring)}. Le
        urgenze di tutti i clienti rallentano del {percentage(rules.displaced).slice(1)}. Gli altri
        ordini mantengono il ritmo normale.
      </p>
    );
  if (kind === "regular")
    return (
      <p>
        <b>Velocità di produzione</b> · Abituali e partner {percentage(rules.recurring)}, altri
        ordini {percentage(rules.regular)}. Le urgenze rallentano del{" "}
        {percentage(rules.displaced).slice(1)}.
      </p>
    );
  if (kind === "rush")
    return (
      <p>
        <b>Urgenze {percentage(rules.rush)}</b> in produzione. Gli altri ordini dei clienti
        rallentano del {percentage(rules.others).slice(1)}.
      </p>
    );
  return <p>La squadra torna al ritmo normale. Conservi i progetti e tutto il lavoro già fatto.</p>;
}

export function CampusPriorities({
  game,
  apply,
  close,
}: {
  game: Game;
  apply: (g: Game | string) => void;
  close: () => void;
}) {
  const active = game.campusPriority?.kind ?? "normal";
  const [kind, select] = useState<CampusChoice>(active === "normal" ? "regular" : active);
  const ref = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    title.current?.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  const locked = priorityUnlock(game) > game.week;
  const same = kind === active;
  const fee = kind === "normal" ? 0 : rules.fee;
  const comparison = priorityImpact(game, same ? "normal" : kind);
  const gate = priorityGate(game, kind);
  const one = (n: number) => comparison.find((r) => r.change === (same ? -n : n));
  const loss = one(1),
    gain = one(-1);
  const risks = comparison.filter((r) => r.signed && r.atRisk && r.after > r.before);
  const current = preparedPercent(game);
  const exposed = [loss, gain].find((r) => r && (same ? r.beforeService : r.afterService) > 0);
  const avoids = [gain, loss].find(
    (r) =>
      r &&
      (same ? r.beforeService : r.afterService) === 0 &&
      (same ? r.before < r.after : r.after < r.before) &&
      (same ? r.afterService : r.beforeService) > 0,
  );
  const downtime = exposed && (same ? exposed.beforeService : exposed.afterService);
  const line = (row: typeof gain, up: boolean) => {
    if (!row) return null;
    const { client, before, after, due } = row;
    const target = same ? before : after;
    return (
      <div
        className="plan-impact"
        data-improves={up}
        data-testid={up ? "campus-gain" : "campus-loss"}
      >
        <span>
          <strong>{client}</strong>
          <small>
            {row.signed ? "In corso" : "Offerta"} · entro S{due}
          </small>
        </span>
        <span>
          {row.shifted ? (
            <strong>
              S{same ? after : before} <ArrowRight size={16} aria-label="diventa" /> S{target}
            </strong>
          ) : (
            <strong>Ancora S{target}</strong>
          )}
          <small>
            {target > due
              ? "Rischio ritardo"
              : row.shifted
                ? up
                  ? "In anticipo"
                  : "Più tardi"
                : up
                  ? "Linea più veloce"
                  : "Linea più lenta"}
          </small>
        </span>
      </div>
    );
  };
  function confirm() {
    const next = setCampusPriority(game, kind);
    apply(next);
    if (typeof next !== "string") close();
  }
  return (
    <dialog
      className="campus-plan"
      ref={ref}
      data-testid="campus-plan"
      aria-labelledby="campus-plan-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <div>
          <small>DIREZIONE · SETTIMANA {game.week}</small>
          <h2 ref={title} tabIndex={-1} id="campus-plan-title">
            Chi ha la priorità?
          </h2>
        </div>
        <button type="button" onClick={close} aria-label="Chiudi priorità">
          <X size={23} />
        </button>
      </header>
      <div className="plan-options" role="group" aria-label="Confronta le priorità">
        {campusChoices
          .filter((k) => k !== "normal" || active !== "normal")
          .map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={kind === k}
              onClick={() => {
                select(k);
                content.current?.scrollTo(0, 0);
              }}
              data-testid={"choose-campus-" + k}
            >
              <Picture id={k} />
              {k === "regular" ? "Regolari" : k === "product" ? "Prodotto" : priorityNames[k]}
              {active === k && (
                <span className="plan-tick" aria-label="Attiva">
                  <Check size={14} />
                </span>
              )}
            </button>
          ))}
      </div>
      <div className="plan-compare" ref={content} aria-live="polite">
        <FocusSummary game={game} kind={kind} />
        {current > 0 && (
          <p className="plan-saved">
            Scoperta già pronta al {current}%. Conservi il vantaggio anche se cambi.
          </p>
        )}
        {gain || loss ? (
          <>
            <h3>
              {same
                ? "Rispetto a Equilibrio"
                : locked
                  ? "Se potessi cambiare oggi"
                  : "Consegne stimate"}
            </h3>
            {line(gain, true)}
            {line(loss, false)}
            {!same && risks.length > 0 && (
              <p className="plan-caution">
                <TriangleAlert size={17} />
                {risks.map((r) => r.client).join(", ")} · la stima supera la data promessa.
              </p>
            )}
            {exposed ? (
              <p className="plan-caution" data-testid="priority-service">
                <TriangleAlert size={17} />
                {exposed.client} · Possibile guasto. La stima non include {downtime} settimane di
                fermo.
              </p>
            ) : null}
            {avoids ? (
              <p className="plan-research" data-testid="priority-avoids">
                {avoids.client} · Consegna prevista prima del possibile guasto.
              </p>
            ) : null}
            <small>Ogni offerta è valutata da sola. Le scadenze restano fisse.</small>
          </>
        ) : (
          <p className="plan-empty">Nessun cambiamento previsto sugli ordini valutabili ora.</p>
        )}
      </div>
      <footer>
        {locked || same ? (
          <div className="plan-locked">
            <Clock3 size={20} />
            <span>
              In uso · {priorityNames[active]}
              <small>
                {locked
                  ? "Puoi cambiare da S" + priorityUnlock(game) + "."
                  : "Puoi cambiare priorità."}
              </small>
            </span>
          </div>
        ) : (
          <>
            {fee > 0 && (
              <div className="plan-after">
                <span>Minimo {rules.weeks} settimane</span>
                <span>
                  {game.cash >= fee
                    ? "Restano " + euro(game.cash - fee)
                    : "Mancano " + euro(fee - game.cash)}
                </span>
              </div>
            )}
            {gate && <small>{gate}</small>}
            <button
              type="button"
              data-testid="confirm-campus-plan"
              onClick={confirm}
              disabled={!!gate}
            >
              {fee ? "Conferma · " + euro(fee) + " · costo unico" : "Torna a Equilibrio · Gratis"}
            </button>
          </>
        )}
      </footer>
    </dialog>
  );
}
