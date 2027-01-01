import { useLayoutEffect, useRef } from "react";
import { Check, ChevronRight, Clock3, Trophy, X } from "lucide-react";
import { NEEDS } from "@/tycoon/engine/staffNeeds";
import { euro } from "@/tycoon/model";
import type { CampusGame } from "@/tycoon/engine/scenarioProgress";
import {
  SCENARIOS, observedUpgrade, scenarioObjectives,
  type CampusId, type Career, type Objective, type ScenarioReward,
} from "@/tycoon/engine/scenarios";
import { introUpgrades } from "@/tycoon/engine/session";
import { brandAsset } from "./BrandLogo";
import { CampusBadge } from "./CampusBadge";
import "./campaignProgress.css";

type Destination = "deals" | "team" | "world" | "growth";
const services = {
  deals: { title: "Apri contratti", icon: "contracts" },
  team: { title: "Apri squadra", icon: "staff" },
  world: { title: "Apri bilancio", icon: "finance" },
  growth: { title: "Scegli una miglioria", icon: "tech" },
} as const;

function Stars({ count, earned = 0 }: { count: number; earned?: number }) {
  return (
    <span className="campaign-stars" aria-hidden="true">
      {[1, 2, 3].map(n => (
        <svg key={n} viewBox="0 0 48 48" data-lit={n <= count} data-won={n <= count && n > count - earned}>
          <path strokeLinejoin="round" strokeWidth="3" d="M24 3 31 16 46 19 35 30 37 45 24 38 11 45 13 30 2 19 17 16Z"/>
          {n <= count && <>
            <path fill="#fff6af" d="M24 6 24 25 6 20 18 18Z"/>
            <path fill="#f79518" d="M24 25 43 20 33 29 35 42 24 36 13 42Z"/>
            <path fill="#ffb919" d="M24 25 33 29 35 42Z"/>
          </>}
        </svg>
      ))}
    </span>
  );
}

export function CampaignButton({ game, onOpen, disabled }: {
  game: CampusGame;
  onOpen: () => void;
  disabled?: boolean;
}) {
  const run = game.scenario;
  if (!run || run.id === "sandbox") return null;
  const name = SCENARIOS[run.id].name;
  return (
    <button className="campaign-trigger" type="button" disabled={disabled} onClick={onOpen}
      aria-haspopup="dialog" aria-label={`Obiettivi · ${name} · ${run.stars} ${run.stars === 1 ? "stella" : "stelle"} su 3`}
      data-testid="campaign-progress" data-campus={run.id} data-stars={run.stars}>
      <Stars count={run.stars} />
      <span>Obiettivi</span>
    </button>
  );
}

// Route the player by the engine's first outstanding goal, prioritizing an available improvement.
function advice(game: CampusGame, goals: Objective[], upgrading: boolean): { text: string; to?: Destination } {
  if (upgrading) return { text: "Miglioria installata! Avanza di una settimana per registrarla." };
  const missing = goals.filter(g => !g.met);
  const upgrade = missing.some(g => g.id === "officina.upgrade");
  if (upgrade && introUpgrades(game).length)
    return { text: "Il filtro accelera la linea. Calibrare la Bilancia rende i controlli più affidabili.", to: "growth" };
  const key = missing[0]?.id.split(".")[1].split("-")[0];
  switch (key) {
    case "upgrade": return { text: "Aggiungi il Filtro in linea nel Locale pilota oppure porta la Bilancia al livello 2 in laboratorio." };
    case "cash": return { text: "Confronta gli incassi previsti con le spese. Per la stella la cassa deve superare zero a fine settimana.", to: "world" };
    case "surplus": return { text: "In ciascuna coppia di settimane, i ricavi da ordini, vendite e licenze devono superare le spese. Prestiti e premi sono esclusi.", to: "world" };
    case "rest": return { text: `Tieni un posto libero in Sala relax vicino al lavoro. Con energia prevista sotto ${NEEDS.breakEnd}, chi ha tempo può fare una pausa.`, to: "team" };
    case "training": return { text: "Prepara l’Aula con la Postazione docente e la Lavagna didattica. Scegli chi può lasciare il reparto per seguire le lezioni.", to: "team" };
    case "morale": return { text: "La media comprende anche chi aspetta un incarico. Controlla chi ha il morale basso e migliora il comfort del reparto.", to: "team" };
    case "pace": return { text: "Controlla i lotti vicini alla consegna. Devono arrivare ai clienti nelle stesse quattro settimane.", to: "deals" };
    case "lines": return { text: "Distribuisci gli ordini tra due linee. Ogni settimana le consegne di quattro settimane fa escono dal conteggio.", to: "deals" };
    case "queue": return { text: "Controlla se mancano strumenti o analisti. Con due o più lotti in attesa, il conteggio delle settimane riparte da zero.", to: "deals" };
    case "punctual": return { text: "Dai la precedenza agli ordini in scadenza. Anche un lotto consegnato nella settimana indicata è puntuale.", to: "deals" };
    case "deliveries": return {
      text: upgrade && game.stats.batches === 0
        ? "Dopo il primo lotto consegnato puoi scegliere la miglioria."
        : "Conta ogni lotto consegnato a un cliente. I lotti per le tue scorte restano esclusi.",
      to: "deals",
    };
    default: return { text: "Mantieni i risultati fino alla fine della settimana per ottenere la stella." };
  }
}

function Goal({ goal, pending }: { goal: Objective; pending: boolean }) {
  const { current, target, met } = goal;
  const cash = goal.id === "officina.cash";
  const above = !cash && current > target;
  const value = cash ? euro(current) : pending ? "In verifica" : above ? current : `${current} / ${target}`;
  return (
    <li data-testid={"campaign-goal-" + goal.id} data-met={met} data-current={current} data-target={target}>
      <span className="campaign-mark" role="img" aria-label={met ? "Raggiunto" : pending ? "In verifica" : "Da completare"}>
        {met ? <Check /> : pending && <Clock3 />}
      </span>
      <div>
        {goal.label}{above && ` (minimo ${target})`}
        {goal.detail && <p className="campaign-hint">{goal.detail}</p>}
      </div>
      <strong>{value}</strong>
    </li>
  );
}

type ProgressProps = {
  game: CampusGame;
  career?: Career;
  rewards?: readonly ScenarioReward[];
  unsaved?: boolean;
  onClose: () => void;
  onVisit?: (destination: Destination) => void;
  onStartNext?: (campus: CampusId) => void;
};

export function CampaignProgress({ game, career, rewards = [], unsaved, onClose, onVisit, onStartNext }: ProgressProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);
  const run = game.scenario;
  if (!run || run.id === "sandbox") return null;
  const { id, stars } = run;
  const { name, badges } = SCENARIOS[id];
  const goals = scenarioObjectives(run, game)[stars] ?? [];
  const upgrading = goals.some(g => g.id === "officina.upgrade" && !g.met) && observedUpgrade(game);
  const tip = advice(game, goals, upgrading);
  const to = tip.to;
  const unlocked = rewards.find(r => r.unlock)?.unlock;
  const celebrating = rewards.length > 0 && !unsaved;
  const best = career?.[id] ?? 0;
  const next = stars < 3 ? badges.at(stars) : undefined;
  return (
    <dialog ref={dialog} className="campaign-progress" data-testid="campaign-objectives" data-campus={id}
      data-stars={stars} data-celebrating={celebrating} aria-labelledby="campaign-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => event.stopPropagation()}>
      <header>
        <img src={brandAsset("campus-sunrise.webp")} alt="" />
        <div>
          <p>{celebrating ? "Nuovo traguardo!" : next ? "Campagna" : "Campus completato"}</p>
          <h2 id="campaign-title">{name}</h2>
          <Stars count={stars} earned={celebrating ? rewards.length : 0} />
          <span className="sr-only">{stars} {stars === 1 ? "stella ottenuta" : "stelle ottenute"} su 3</span>
          {!celebrating && next && stars > 0 && <div className="campaign-earned">
            <Trophy aria-label="Stelle ottenute in questa partita" />
            {badges.slice(0, stars).join(" · ")}
          </div>}
          {!celebrating && best > stars && <div className="campaign-best">Record di carriera · {best} su 3</div>}
        </div>
        <button type="button" aria-label="Chiudi obiettivi" data-testid="campaign-close" onClick={onClose}><X /></button>
      </header>
      <div className="campaign-body">
        {celebrating ? (
          <section className="campaign-prize" data-testid="campaign-reward">
            <Trophy aria-hidden="true" />
            <p>{rewards.length === 1 ? "Distintivo ottenuto" : "Distintivi ottenuti"}</p>
            <h3>{rewards.map(r => r.badge).join(" · ")}</h3>
            {unlocked && (onStartNext ?
              <button type="button" className="campaign-unlock" data-testid="campaign-start-next"
                data-unlock={unlocked} onClick={() => onStartNext(unlocked)}>
                <span aria-hidden="true" />
                <span><strong>Hai sbloccato {SCENARIOS[unlocked].name}!</strong>Configura il nuovo campus</span>
                <ChevronRight aria-hidden="true" />
              </button> :
              <p>Hai sbloccato {SCENARIOS[unlocked].name}! Puoi aprirlo da Nuova partita.</p>
            )}
            <p>{next ? `Prossima stella · ${next}` : "Hai tutte e tre le stelle! Puoi continuare a gestire il campus."}</p>
          </section>
        ) : <>
          {unsaved && <p role="status" className="campaign-unsaved">I progressi di questa partita non sono ancora salvati.</p>}
          {next && <>
            <div className="campaign-next">
              <p>{["Prima", "Seconda", "Terza"][stars]} stella</p>
              <h3>{next}</h3>
            </div>
            <ul>{goals.map(goal => <Goal key={goal.id} goal={goal} pending={upgrading && goal.id === "officina.upgrade"} />)}</ul>
            <p className="campaign-hint">{tip.text}</p>
          </>}
          {!next && <div className="campaign-record">
            <Trophy aria-hidden="true" />
            <div><strong>Tutte le stelle ottenute!</strong>
              {badges.slice(0, stars).join(" · ")}
            </div>
          </div>}
          {!next && <p>Puoi continuare a giocare. Le stelle ottenute restano tue.</p>}
        </>}
      </div>
      <footer>
        {!celebrating && next && to && onVisit && <button type="button" data-testid={"campaign-visit-" + to} onClick={() => onVisit(to)}>
          <CampusBadge name={services[to].icon} />{services[to].title}<ChevronRight />
        </button>}
        <button type="button" data-testid="campaign-continue" onClick={onClose}>
          {celebrating || !next ? "Continua a giocare" : "Chiudi"}
        </button>
      </footer>
    </dialog>
  );
}
