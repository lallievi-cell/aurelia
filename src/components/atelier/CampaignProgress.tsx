import { useLayoutEffect, useRef } from "react";
import { Check, ChevronRight, Clock3, Trophy, X, Wrench, AlertTriangle, PackageCheck, Coffee } from "lucide-react";
import { customerReceipt, urgentAction, type UrgentAction } from "@/tycoon/engine/turnNews";
import { campaignTip, factoryLines, type CampaignLink } from "@/tycoon/engine/campaignAdvice";
import { euro, weeklyFixedCost } from "@/tycoon/model";
import type { CampusGame } from "@/tycoon/engine/scenarioProgress";
import {
  SCENARIOS, observedUpgrade, scenarioObjectives, growthCommitments,
  type CampusId, type Career, type Objective, type ScenarioReward,
} from "@/tycoon/engine/scenarios";

import { brandAsset } from "./BrandLogo";
import { CampusBadge } from "./CampusBadge";
import "./campaignProgress.css";


const services = {
  map: { title: "Vai al campus", icon: "campus" },
  room: { title: "Apri reparto", icon: "campus" },
  tech: { title: "Vedi tecnologia", icon: "tech" },
  research: { title: "Apri ricerca", icon: "research" },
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

export function NextDelivery({game}:{game:CampusGame}) {
  if (game.scenario?.stars !== 2) return null;
  const proof = growthCommitments(game.scenario, game);
  if (!proof || proof.met) return null;
  const message = proof.enough ? "Chiudi un ordine in tempo con tutti gli obiettivi raggiunti."
    : !proof.first ? "Completa in tempo gli ordini di due clienti diversi o tre dello stesso cliente."
    : proof.clients.length === 1 ? "Servi un altro cliente o chiudi altri due ordini per " + proof.first + "."
    : "Basta un altro ordine puntuale, anche per " + proof.first + ".";
  return <div className="campaign-order-tip" data-testid="campaign-order-tip">
    <Trophy size={21} aria-hidden="true"/><span><b>Terza stella</b> · {message}</span>
  </div>;
}

function FactoryReserve({game}:{game:CampusGame}){
  if (game.scenario?.id !== "fabbrica") return null;
  const deficit=2*weeklyFixedCost(game).total-game.cash;
  if(deficit<=0)return null;
  return <div className="campaign-order-tip" data-testid="factory-reserve">
    <AlertTriangle size={20} aria-hidden="true"/>
    <span><b>Occhio alla cassa</b> · Mancano {euro(deficit)} per coprire due settimane di spese fisse. Le stelle sono al sicuro.</span>
  </div>;
}

function GoalEvidence({game,goal}:{game: CampusGame;goal:Objective}) {
  if (goal.id.includes(".deliveries-") && game.scenario && game.stats.batches>game.scenario.deliveries)
    return <p className="campaign-hint">Le consegne speciali contano solo nel totale del campus.</p>;
  if(goal.periods) return <div className="campaign-evidence" data-testid="campaign-periods">
    {goal.periods.map(({start,end,net},i)=><span key={i} data-good={net!==null&&net>0}>
      {net===null?<><span>Periodo {i+1}</span>In attesa</>:<>
        <span>Sett. {start}–{end}</span>
        <b>{net===0?"Pareggio":(net>0?"+":"")+net.toLocaleString("it-IT")+" €"}</b>
      </>}
    </span>)}
  </div>;
  if(goal.lotsByLine){
    const lines=factoryLines(game);
    const counts=new Map(goal.lotsByLine);
    for(const line of lines) if(!counts.has(line.id)) counts.set(line.id,0);
    if(!counts.size)return null;
    return <div className="campaign-evidence" data-testid="campaign-lines">
      {Array.from(counts,([id,n])=><span key={id} data-good={n>=(goal.id==="fabbrica.lines-2"?2:1)}>
        <span>{lines.find(l=>l.id===id)?.name??"Linea rimossa"}</span>
        <b>{n} {n===1?"lotto":"lotti"}</b>
      </span>)}
    </div>;
  }
  if(goal.id==="fabbrica.queue"&&game.scenario){
    const last=game.scenario.recent.at(-1)?.waiting;
    if(last!==undefined)return <p className="campaign-hint">A fine turno in attesa di controllo · {last}</p>;
  }
  return goal.detail?<p className="campaign-hint">{goal.detail}</p>:null;
}

function Goal({ game, goal, pending }: { game: CampusGame; goal: Objective; pending: boolean }) {
  const { current, target, met } = goal;
  if(goal.id === "crescita.commitments" && game.scenario?.commitments) {
    const ids=game.scenario.commitments.clients;
    const distinct=new Set(ids).size;
    const repeats=distinct===1 ? ids.length : 0;
    const client=game.clients.find(c=>c.id===ids[0])?.name;
    const complete=distinct>=2||repeats===3;
    return <li className="campaign-proof" data-testid={"campaign-goal-"+goal.id} data-met={met} data-current={current} data-target={target}>
      <span className="campaign-mark" role="img" aria-label={met?"Raggiunto":"Da completare"}>{met?<Check/>:<PackageCheck/>}</span>
      <div>
        <b>Ordini puntuali dalla seconda stella</b>
        {complete ? <p className="campaign-hint">{goal.detail}</p> :
          <div className="proof-options">
            <span><b>{distinct}/2</b> Clienti diversi</span>
            <i>oppure</i>
            <span><b>{repeats}/3</b> Ordini per {client??"lo stesso cliente"}</span>
          </div>}
      </div>
    </li>;
  }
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
        <GoalEvidence game={game} goal={goal}/>
      </div>
      <strong>{value}</strong>
    </li>
  );
}

function WeekHighlights({game,priority}:{game:CampusGame;priority?:UrgentAction}){
  const receipt=customerReceipt(game);
  const visits=game.productionReport?.week===game.week ? game.productionReport.staffLoungeVisits : undefined;
  const person=game.scenario?.id==="crescita"&&game.staff.find(s=>(visits?.[s.id]?.rest??0)>0);
  return <>
    {priority&&<section data-testid="turn-priority" className="turn-story" data-kind={priority.kind}>
      <i>{priority.kind==="fault"?<Wrench/>:<AlertTriangle/>}</i>
      <div>
        <strong>{priority.title}</strong>
        {"deadline" in priority&&priority.deadline&&<b>{priority.deadline}</b>}
        <p>{priority.body}</p>
      </div>
    </section>}
    {receipt&&<section data-testid="turn-receipt" className="turn-story" data-kind="delivery">
      <i><PackageCheck/></i>
      <div><strong>{receipt.message}</strong><b>{receipt.detail}</b></div>
    </section>}
    {person&&<section className="turn-story" data-kind="rest">
      <i><Coffee/></i><div><strong>{person.name} ha fatto una pausa</strong>
        <p>Il tempo di riposo conta per la stella.</p>
      </div>
    </section>}
  </>;
}

type ProgressProps = {
  game: CampusGame;
  career?: Career;
  rewards?: readonly ScenarioReward[];
  unsaved?: boolean;
  onClose: () => void;
  onVisit?: (link: CampaignLink) => void;
  onUrgent?: (action: UrgentAction) => void;
  onStartNext?: (campus: CampusId) => void;
};

export function CampaignProgress({ game, career, rewards = [], unsaved, onClose, onVisit, onUrgent, onStartNext }: ProgressProps) {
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
  const tip = campaignTip(game, goals, upgrading);
  const {link} = tip;
  const unlocked = rewards.find(r => r.unlock)?.unlock;
  const celebrating = rewards.length > 0 && !unsaved;
  const priority=celebrating&&onUrgent ? urgentAction(game) : undefined;
  const best = career?.[id] ?? 0;
  const next = stars < 3 ? badges.at(stars) : undefined;
  return (
    <dialog ref={dialog} className="campaign-progress" data-testid="campaign-objectives" data-campus={id}
      data-stars={stars} data-celebrating={celebrating} data-priority={priority?.kind} aria-labelledby="campaign-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => event.stopPropagation()}>
      <header>
        <img src={brandAsset("campus-sunrise.webp")} alt="" />
        <div>
          <p>{celebrating ? "Nuovo traguardo! · Sett. "+game.week : next ? "Campagna" : "Campus completato"}</p>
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
          <>
          <WeekHighlights game={game} priority={priority}/>
          <section className="campaign-prize" data-testid="campaign-reward">
            <Trophy aria-hidden="true" />
            <p>{rewards.length === 1 ? "Distintivo ottenuto" : "Distintivi ottenuti"}</p>
            <h3>{rewards.map(r => r.badge).join(" · ")}</h3>
            {unlocked && (onStartNext && !priority ?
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
          </>
        ) : <>
          {unsaved && <p role="status" className="campaign-unsaved">I progressi di questa partita non sono ancora salvati.</p>}
          {next && <>
            <div className="campaign-next">
              <p>{["Prima", "Seconda", "Terza"][stars]} stella</p>
              <h3>{next}</h3>
            </div>
            <ul>{goals.map(goal => <Goal game={game} key={goal.id} goal={goal} pending={upgrading && goal.id === "officina.upgrade"} />)}</ul>
            <p className="campaign-hint campaign-next-step" data-testid="campaign-tip">{tip.text}</p>
          </>}
          {!next && <div className="campaign-record">
            <Trophy aria-hidden="true" />
            <div><strong>Tutte le stelle ottenute!</strong>
              {badges.slice(0, stars).join(" · ")}
            </div>
          </div>}
          {!next && <p>Puoi continuare a giocare. Le stelle ottenute restano tue.</p>}
        </>}
        {!priority && <FactoryReserve game={game}/>}
      </div>
      <footer>
        {priority&&onUrgent&&<button type="button" data-testid="turn-action" onClick={()=>onUrgent(priority)}>
          {priority.action}<ChevronRight aria-hidden="true"/>
        </button>}
        {!celebrating && next && link && onVisit && <button type="button" data-testid={"campaign-visit-" + link.to} onClick={() => onVisit(link)}>
          <CampusBadge name={services[link.to].icon} />{services[link.to].title}<ChevronRight />
        </button>}
        <button type="button" data-testid="campaign-continue" onClick={onClose}>
          {priority?"Chiudi":celebrating || !next ? "Continua a giocare" : "Chiudi"}
        </button>
      </footer>
    </dialog>
  );
}
