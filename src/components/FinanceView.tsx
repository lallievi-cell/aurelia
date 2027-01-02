import { WinterArchive } from "./atelier/WinterPanel";
import {CampusBadge} from "./atelier/CampusBadge";
import {deliverySummary,paymentBreakdown} from "@/tycoon/engine/contractJourney";
import {RescueButton} from "./atelier/CampusDistress";
import { useState, useMemo, useRef, useLayoutEffect } from "react";
import {FinancialHistory,ProfitabilityPanel,WeekReport} from "./atelier/FinanceRecords";
import {
  Building2,
  CheckCircle2,
  CircleDollarSign,
  Compass,
  CreditCard,
  FileText,
  TrendingUp,
  Trophy,
} from "lucide-react";
import {
  euro,
  type Game,
  borrowMoney,
  repayMoney,
  acceptInvestmentRound,
  canRestructure,
  acquireRival,
} from "@/tycoon/model";
import { ProductSupplyCard } from "@/components/atelier/ProductSupplyCard";
import { soundCash, soundClick, soundSuccess } from "@/tycoon/audio";
import { fireConfetti } from "@/tycoon/celebrate";
import {
  investmentCopy,
  roundEquityPercent,
} from "@/tycoon/finance";
import {
  calculateEnterpriseValuation,
  currentRank,
  nextRank,
} from "@/tycoon/valuation";
import { ACHIEVEMENTS_LIST, type Achievement } from "@/tycoon/achievements";
import { financeOverview,financeDashboard } from "@/tycoon/engine/financeOverview";
import { leadingRival } from "@/tycoon/engine/activeRivals";
import { acquireRivalPreview,debtPreview,equityPreview } from "@/tycoon/engine/financeCapital";
import { useCampusConfirm } from "./atelier/CampusConfirm";

interface FinanceViewProps {
  productId:string|null;
  onStudy:(id:string)=>void;
  onDeliveries:()=>void;
  onOrders:()=>void;
  onOffer:(id:string)=>void;
  onInspectOrder?:(jobId:string)=>void;
  game: Game;
  apply: (g: Game | string) => void;
  reset: () => void;
}

type SubTab = "pnl" | "bank" | "equity" | "mna" | "achievements" | "log";

const exactEuro = (amount: number) => amount.toLocaleString("it-IT") + " €";
const percent = (value: number) => value.toLocaleString("it-IT", {maximumFractionDigits: 2}) + "%";
const weeks = (n: number) => n === 1 ? "1 settimana" : n + " settimane";

function FinancialDashboard({game,overview,onBank}:{game:Game;overview:ReturnType<typeof financeOverview>;onBank:()=>void}){
 const d=financeDashboard(game,overview);
 const labels={critical:"Cassa in rosso",early:"Primo bilancio",tight:"Poca cassa",watch:"La cassa si riduce",positive:"Cassa stabile o in crescita"};
 const detail=d.status==="critical"?"Controlla quando pagano i clienti e quali spese puoi rinviare."
   :d.status==="early"?"Avanza di una settimana per stimare quanto durerà la cassa."
   :d.status==="tight"||d.status==="watch"?`Al ritmo attuale la cassa copre ${overview.runway===0?"meno di una settimana":weeks(overview.health.runwayWeeks)}.`
   :"In media gli incassi coprono le spese di gestione.";
 return <section className="aurelia-finance-dashboard book-panel" data-testid="finance-dashboard">
  <header><div><h3>Costi e riserva</h3></div><span className="aurelia-finance-status" data-status={d.status}>{labels[d.status]}</span></header>
  <p className="text-sm text-mist">{detail}</p>
  <div className="aurelia-finance-dashboard-grid" data-testid="finance-operating-metrics">
   <div><small>Cassa meno debito</small><strong>{euro(d.netCash)}</strong><span>Quanto resterebbe dopo il rimborso</span></div>
   <div><small>Costi fissi a settimana</small><strong>{euro(d.recurring)}</strong><span>Personale, strutture e interessi</span></div>
   <div><small>Quanto dura la cassa</small><strong>{d.fixedCoverage===null?"—":d.fixedCoverage+" sett."}</strong><span>Con i soli costi fissi e senza incassi</span></div>
   <div><small>Ricavi medi a settimana</small><strong>{d.commercialAverage===null?"—":euro(d.commercialAverage)}</strong><span>{d.sampleWeeks?"Ordini, vendite e licenze in "+weeks(d.sampleWeeks):"Ancora nessun dato"}</span></div>
   <div><small>Incassi meno spese a settimana</small><strong>{d.operatingAverage===null?"—":euro(d.operatingAverage)}</strong><span>{d.operatingWeeks?"Solo gestione del campus · "+weeks(d.operatingWeeks):"Ancora nessun dato"}</span></div>
   <div><small>Incassi entro una settimana</small><strong>{euro(d.dueNextWeek)}</strong><span>In tutto devi ricevere {euro(d.receivables)}</span></div>
  </div>
  <div className="aurelia-finance-fixed" data-testid="finance-fixed-costs"><div><strong>Costi fissi di questa settimana</strong><small>Sono esclusi materiali, investimenti ed eventi.</small></div>{[{name:"Personale",amount:overview.fixed.payroll},{name:"Strutture",amount:overview.fixed.facility},{name:"Interessi",amount:d.interest}].map(row=><div key={row.name} className="aurelia-finance-fixed-row"><span>{row.name}</span><strong>{euro(row.amount)}</strong><div className="aurelia-finance-fixed-track"><i style={{width:(d.recurring>0?100*row.amount/d.recurring:0)+"%"}}/></div></div>)}</div>
  <button type="button" className="aurelia-strategy-link" onClick={onBank}>Gestisci debito e credito</button>
 </section>;
}
function DebtPlanner({
  game,
  apply,
  mode,
  setMode,
  amount,
  setAmount,
  plannerRef,
}:{
  game:Game;
  apply:(g:Game|string)=>void;
  mode:"borrow"|"repay";
  setMode:(m:"borrow"|"repay")=>void;
  amount:string;
  setAmount:(v:string)=>void;
  plannerRef:React.RefObject<HTMLElement|null>;
}){
 const p=debtPreview(game,mode,Number(amount));
 const ratingChanged=p.ratingAfter!==p.ratingBefore;
 return <section ref={plannerRef} className="aurelia-finance-history-panel" data-testid="finance-debt-planner">
  <h3>Quanto pagherai?</h3>
  <div className="aurelia-finance-chart-switch" role="group" aria-label="Prestito o rimborso">
   {(["borrow","repay"] as const).map(m=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m==="borrow"?"Prestito":"Rimborso"}</button>)}
  </div>
  <div className="aurelia-finance-chart-detail">
   <label htmlFor="debt-amount">Importo in euro</label>
   <input id="debt-amount" type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)}
     aria-invalid={!!p.gate} aria-describedby={p.gate?"debt-error":undefined} className="min-h-11 rounded-lg border border-line bg-card p-2"/>
   {p.gate ? <p id="debt-error" role="status" className="text-amber">{p.gate}</p> : <>
    {mode==="repay"&&Number(amount)>p.actual&&<p>Rimborsi solo quanto devi.</p>}
    <dl aria-live="polite">
     <div><dt>{mode==="borrow"?"Ricevi subito":"Rimborsi subito"}</dt><dd>{exactEuro(p.actual)}</dd></div>
     <div><dt>Cassa dopo la conferma</dt><dd>{exactEuro(p.cashAfter)}</dd></div>
     <div><dt>Debito rimasto</dt><dd>{exactEuro(p.debtAfter)}</dd></div>
     <div className="debt-charge"><dt>Interessi a fine settimana</dt><dd data-testid="debt-this-week">{exactEuro(p.interestAfter)}</dd></div>
     <div><dt>Interessi la prossima settimana (stima)</dt><dd data-testid="debt-next-week">{exactEuro(p.interestNextTurn)}</dd></div>
    </dl>
    {ratingChanged&&<p data-testid="debt-rating-impact">Giudizio previsto della banca · {p.ratingBefore} → {p.ratingAfter}</p>}
    <small>{!p.debtAfter?"Con questo rimborso azzeri il debito.":mode==="repay"
     ?"Il tasso resta lo stesso fino a fine settimana. Poi la banca lo ricalcola."
     :"Il tasso offerto vale da subito su tutto il debito. A fine settimana la banca lo ricalcola."}</small>
   </>}
   <button type="button" data-testid="debt-confirm" disabled={!!p.gate} className="min-h-11 rounded-full bg-ink text-card disabled:opacity-40" onClick={()=>{soundCash();apply(mode==="borrow"?borrowMoney(game,p.actual):repayMoney(game,p.actual));}}>
    Conferma {mode==="borrow"?"prestito":"rimborso"}{!p.gate&&p.actual>0?` · ${exactEuro(p.actual)}`:""}
   </button>
  </div>
 </section>;
}
export function FinanceView({ game, apply, productId,onStudy,reset, onDeliveries, onOrders, onOffer, onInspectOrder }: FinanceViewProps) {
  const confirm=useCampusConfirm();
  const receipt=deliverySummary(game);
  const settlement=paymentBreakdown(receipt.lots);
  const [subTab, setSubTab] = useState<SubTab>(productId?"mna":"pnl");
  const [advanced,setAdvanced]=useState(false);
  const [debtMode,setDebtMode]=useState<"borrow"|"repay">("borrow");
  const [debtAmount,setDebtAmount]=useState("10000");
  const plannerRef=useRef<HTMLElement|null>(null);
  const workspace=useRef<HTMLDivElement>(null);
  const selectDebt=(mode:"borrow"|"repay",value:number)=>{
    soundClick();
    setDebtMode(mode);
    setDebtAmount(String(value));
    requestAnimationFrame(()=>plannerRef.current?.scrollIntoView({block:"nearest",behavior:"smooth"}));
  };
  const jump=(id:string)=>{const target=workspace.current?.querySelector<HTMLElement>(`[data-testid="${id}"]`);target?.scrollIntoView({block:"start",behavior:"instant"});};
  useLayoutEffect(()=>{
    if(!productId||subTab!=="mna")return;
    const target=Array.from(workspace.current?.querySelectorAll<HTMLElement>("[data-market-id]")??[]).find(e=>e.dataset.marketId===productId);
    target?.scrollIntoView({block:"start",behavior:"instant"});
    target?.focus({preventScroll:true});
  },[productId,subTab]);
  const [achFilter, setAchFilter] = useState<Achievement["category"] | "tutti">("tutti");

  // Valuation & Corporate Rank
  const valInfo = useMemo(() => calculateEnterpriseValuation(game), [game]);
  const cRank = useMemo(() => currentRank(valInfo.total), [valInfo.total]);
  const nRank = useMemo(() => nextRank(valInfo.total), [valInfo.total]);

  const overview=useMemo(()=>financeOverview(game),[game]);
  const {debt:loan,credit:ratingInfo,creditAvailable:availableCredit,health,history:ledgerHistory}=overview;
  const equityPct=game.finance?.equityOwned??100;
  const weeklyRatePct=(ratingInfo.interestRate*100).toLocaleString("it-IT",{maximumFractionDigits:3});
  // Achievements
  const unlockedAchievements = game.achievements ?? [];
  const unlockedCount = unlockedAchievements.length;

  // Investment rounds from state
  const rounds = game.finance?.rounds ?? [];

  return (
    <div ref={workspace} data-testid="finance-console" className="aurelia-finance-console campus-books atelier-console atelier-finance mx-auto grid gap-4">
      <header className="cash-desk" data-red={game.cash<0}>
        <CampusBadge name="finance"/>
        <div><small>Cassa disponibile · S{game.week}</small><strong data-testid="finance-cash">{game.cash.toLocaleString("it-IT")} €</strong></div>
        {overview.flow&&<span><small>Variazione S{overview.last?.week}</small><b>{overview.flow.total>0?"+":""}{overview.flow.total.toLocaleString("it-IT")} €</b></span>}
        {game.cash<0&&(canRestructure(game)?<RescueButton game={game} apply={apply}/>:
          <button type="button" className="journey-action" data-testid="cash-warning" onClick={()=>{
            if(!availableCredit){onOrders();return;}
            setSubTab("bank");requestAnimationFrame(()=>jump("finance-credit"));
          }}>{availableCredit?"Cassa in rosso · Valuta i prestiti":"Nessun prestito · Vedi ordini"} ›</button>)}
      </header>
      {receipt.lots.length>0&&<button className="cash-receipt" type="button" data-testid="finance-receipt" data-amount={receipt.paid} onClick={onDeliveries}>
        <CampusBadge name="contracts"/>
        <span><strong>Consegne · S{receipt.week}</strong>
          <small>{receipt.lots.length===1?receipt.lots[0].client:receipt.lots.length+" lotti"}{settlement.advance>0?" · "+settlement.advance.toLocaleString("it-IT")+" € già anticipati":""}{settlement.due>0?" · "+settlement.due.toLocaleString("it-IT")+" € da incassare":""}{settlement.unknown>0?" · Saldo da verificare nei crediti":""}{receipt.stock?" · "+receipt.stock+" a magazzino":""}</small>
        </span>
        <span><small>Incasso immediato</small><strong>{receipt.paid?"+":""}{receipt.paid.toLocaleString("it-IT")} € ›</strong></span>
      </button>}
      <div data-testid="finance-capital-summary" className="aurelia-finance-metrics"><div><span>Da rimborsare</span><strong>{euro(loan)}</strong></div><div><span>Puoi chiedere</span><strong>{euro(availableCredit)}</strong></div><div><span>Durata stimata</span><strong>{game.cash<0?"Esaurita":health.burnRate>0?health.runwayWeeks+" sett.":"—"}</strong></div></div>
      {/* Navigation Sub-Tabs */}
      <div className="aurelia-finance-tabs" role="group" aria-label="Sezioni bilancio">
        <SubTabBtn
          active={subTab === "pnl"}
          onClick={() => setSubTab("pnl")}
          icon={<TrendingUp className="h-4 w-4" />}
          label="Bilancio"
        />
        <SubTabBtn
          active={subTab === "bank"}
          onClick={() => setSubTab("bank")}
          icon={<CreditCard className="h-4 w-4" />}
          label="Prestiti"
        />
        {advanced && <SubTabBtn
          active={subTab === "equity"}
          onClick={() => setSubTab("equity")}
          icon={<CircleDollarSign className="h-4 w-4" />}
          label="Investitori"
        />}
        {(advanced || game.products.length>0) && <SubTabBtn
          active={subTab === "mna"}
          onClick={() => setSubTab("mna")}
          icon={<Compass className="h-4 w-4" />}
          label="Mercato"
        />}
        <SubTabBtn
          active={subTab === "achievements"}
          onClick={() => setSubTab("achievements")}
          icon={<Trophy className="h-4 w-4" />}
          label="Traguardi"
        />
        <SubTabBtn
          active={subTab === "log"}
          onClick={() => setSubTab("log")}
          icon={<FileText className="h-4 w-4" />}
          label="Registro"
        />
      <button type="button" aria-expanded={advanced} aria-label={advanced?"Nascondi finanza avanzata":"Mostra finanza avanzata"} className="aurelia-finance-advanced self-start text-xs text-mist" onClick={()=>{if(advanced && (subTab==="equity"||(subTab==="mna"&&!game.products.length)))setSubTab("pnl");setAdvanced(!advanced);}}><span aria-hidden="true">{advanced?"−":"+"}</span>{advanced?"Riduci":"Altro"}</button>
      </div>
      {advanced&&<details className="book-rank">
        <summary><CampusBadge name="campus"/><span>{cRank.title}<small>La tua quota · {percent(equityPct)}</small></span><strong>{euro(valInfo.total)} ▾</strong></summary>
        <div className="book-totals">
          <div>{valInfo.cdmoValue>valInfo.facilitiesVal?"Ordini":"Impianti"}<strong>{euro(Math.max(valInfo.cdmoValue,valInfo.facilitiesVal))}</strong></div>
          <div>Ricerca<strong>{euro(valInfo.pipelineVal)}</strong></div>
          <div>Prodotti<strong>{euro(valInfo.commercialVal)}</strong></div>
        </div>
        <p>La stima usa il valore più alto fra impianti e attività per i clienti. Contano anche reputazione, cassa, fatture, anticipi e debiti.</p>
        <p>{nRank?"Prossimo livello · "+nRank.title+" · "+euro(nRank.minValuation):"Livello massimo raggiunto"}</p>
        <div className="aurelia-finance-fixed-track"><i style={{width:(nRank?Math.max(0,Math.min(100,valInfo.total/nRank.minValuation*100)):100)+"%"}}/></div>
      </details>}
      {/* SUBTAB 1: BILANCIO P&L */}
      {subTab === "pnl" && (
        <div className="book-section">
          <nav className="book-nav" aria-label="Vai alla sezione finanziaria">{[
            {id:"finance-period-context",label:"Ultima settimana",short:"Riepilogo",Icon:FileText},
            {id:"finance-history",label:"Storico",short:"Storico",Icon:TrendingUp},
            {id:"finance-profitability",label:"Redditività",short:"Margine",Icon:CircleDollarSign},
            {id:"finance-dashboard",label:"Situazione operativa",short:"Riserva",Icon:Building2}
          ].map(({id,label,short,Icon})=><button type="button" key={id} aria-label={label} onClick={()=>jump(id)}><Icon size={18}/>{short}</button>)}</nav>
          <div className="book-pages">
            <WeekReport game={game} overview={overview} onOrders={onOrders}/>
            <FinancialHistory history={ledgerHistory}/>
            <ProfitabilityPanel history={ledgerHistory} game={game} onOffer={onOffer}/>
            <FinancialDashboard game={game} overview={overview} onBank={()=>{setSubTab("bank");requestAnimationFrame(()=>jump("finance-credit"))}}/>
          </div>
        </div>
      )}

      {/* SUBTAB 2: BANCA & FIDO */}
      {subTab === "bank" && (
        <div className="bank-desk grid gap-4">
          <div className="bank-terms">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-mist uppercase tracking-wider">
                  Banca
                </span>
                <h3 className="font-display text-2xl text-ink">{availableCredit?"Prendi un prestito":"Prestiti non disponibili"}</h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-mist block">Giudizio della banca</span>
                <span className="inline-block px-3 py-1 rounded-xl bg-ink text-card font-display text-lg">
                  {ratingInfo.rating}
                </span>
              </div>
            </div>

            <p className="mt-2 text-sm text-mist leading-relaxed">
              {availableCredit?"Paghi gli interessi ogni settimana sulla cifra che devi ancora restituire.":"La banca decide quanto prestarti in base a ricavi, cassa, debito e reputazione."}
            </p>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-paper/60 p-3 rounded-2xl border border-line/60">
              <div>
                <span className="text-[11px] text-mist block">Tasso per nuovi prestiti</span>
                <span className="font-semibold text-ink">{weeklyRatePct}% a settimana</span>
              </div>
              <div>
                <span className="text-[11px] text-mist block">Debito massimo</span>
                <span className="font-semibold text-ink">{exactEuro(ratingInfo.maxLoan)}</span>
              </div>
              <div>
                <span className="text-[11px] text-mist block">Da rimborsare</span>
                <span className={`font-semibold ${loan > 0 ? "text-amber" : "text-teal"}`}>
                  {exactEuro(loan)}
                </span>
              </div>
            </div>

            {/* Borrow Actions */}
            <div className="mt-4" data-testid="finance-credit">
              <h4 className="text-xs font-semibold text-mist uppercase mb-2">Puoi chiedere · {exactEuro(availableCredit)}</h4>
              <div className="aurelia-credit-meter" role="progressbar" aria-label="Credito utilizzato" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100,100*loan/Math.max(1,ratingInfo.maxLoan)))}><i style={{width:Math.min(100,100*loan/Math.max(1,ratingInfo.maxLoan))+"%"}}/></div>
              <p className="mb-2 text-xs text-mist">Interessi a fine settimana sul debito attuale · {exactEuro(overview.interest)}</p>
              <div className="grid grid-cols-3 gap-2">
                {([10000, 50000, 200000] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={debtMode === "borrow" && Number(debtAmount) === preset}
                    disabled={availableCredit < preset}
                    onClick={() => selectDebt("borrow", preset)}
                    className={`min-h-11 rounded-xl border font-medium text-xs disabled:opacity-40 cursor-pointer transition-colors active:scale-95 ${
                      debtMode === "borrow" && Number(debtAmount) === preset
                        ? "bg-teal/15 border-teal text-ink"
                        : "bg-card border-line hover:border-teal"
                    }`}
                  >
                    +{euro(preset)}
                  </button>
                ))}
              </div>
              <small className="mt-1.5 block text-[11px] text-mist">
                Scegli una cifra o scrivila qui sotto. Vedrai il costo prima di confermare.
              </small>
            </div>

            {/* Repay Actions */}
            {loan > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-semibold text-mist uppercase mb-2">
                  Quanto vuoi restituire?
                </h4>
                <div className="flex flex-wrap gap-2">
                  {loan > 10000 && (
                    <button
                      type="button"
                      aria-pressed={debtMode === "repay" && Number(debtAmount) === 10000}
                      disabled={game.cash < 10000}
                      onClick={() => selectDebt("repay", 10000)}
                      className={`min-h-11 flex-1 min-w-[96px] rounded-xl border font-medium text-xs px-2 disabled:opacity-40 cursor-pointer transition-colors active:scale-95 ${
                        debtMode === "repay" && Number(debtAmount) === 10000
                          ? "bg-amber/20 border-amber text-ink"
                          : "bg-card border-line hover:border-amber"
                      }`}
                    >
                      −{euro(10000)}
                    </button>
                  )}
                  {loan > 50000 && (
                    <button
                      type="button"
                      aria-pressed={debtMode === "repay" && Number(debtAmount) === 50000}
                      disabled={game.cash < 50000}
                      onClick={() => selectDebt("repay", 50000)}
                      className={`min-h-11 flex-1 min-w-[96px] rounded-xl border font-medium text-xs px-2 disabled:opacity-40 cursor-pointer transition-colors active:scale-95 ${
                        debtMode === "repay" && Number(debtAmount) === 50000
                          ? "bg-amber/20 border-amber text-ink"
                          : "bg-card border-line hover:border-amber"
                      }`}
                    >
                      −{euro(50000)}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-pressed={debtMode === "repay" && Number(debtAmount) === loan}
                    disabled={game.cash < loan}
                    onClick={() => selectDebt("repay", loan)}
                    className="min-h-11 flex-1 min-w-[128px] rounded-xl bg-teal text-card font-medium text-xs px-3 hover:opacity-90 disabled:opacity-40 cursor-pointer transition-all active:scale-95 shadow-sm"
                  >
                    Rimborsa tutto ({exactEuro(loan)})
                  </button>
                </div>
              </div>
            )}
          </div>
          <DebtPlanner game={game} apply={apply} mode={debtMode} setMode={setDebtMode} amount={debtAmount} setAmount={setDebtAmount} plannerRef={plannerRef}/>
        </div>
      )}

      {/* SUBTAB 3: ROUND AZIONARI & IPO */}
      {subTab === "equity" && (
        <div className="book-extra grid gap-3" data-testid="finance-equity">
          <div className="rounded-3xl border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-mist uppercase tracking-wider">
                  Investitori
                </span>
                <h3 className="font-display text-2xl text-ink">Offerte di investimento</h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-mist block">La tua quota</span>
                <span className="font-display text-2xl text-teal">{percent(equityPct)}</span>
              </div>
            </div>
            <p className="mt-2 text-sm text-mist leading-relaxed">
              Gli investitori versano denaro in cambio di una parte dell’azienda. Controlla la quota che ti resta.
            </p>
          </div>

          {/* Investment Rounds List */}
          <div className="space-y-2.5">
            {rounds.map((round) => {
              const alreadyTaken = round.completed;
              const {name, blurb} = investmentCopy(round);
              const preview = equityPreview(game, round);
              const {gate} = preview;
              const canTake = !alreadyTaken && !gate;

              return (
                <div
                  key={round.id}
                  className={`book-round rounded-2xl border p-4 transition-all ${
                    alreadyTaken
                      ? "border-teal/30 bg-teal/5 opacity-75"
                      : canTake
                      ? "border-line bg-card hover:border-teal"
                      : "border-line/40 bg-paper/40 opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-lg text-ink">{name}</span>
                        {alreadyTaken && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2 py-0.5 text-[10px] font-bold text-teal">
                            <CheckCircle2 className="h-3 w-3" /> Completato
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-mist mt-0.5">{round.investor} · {blurb}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-display text-base text-teal block">
                        +{euro(round.cashRaised)}
                      </span>
                      <span className="text-[11px] text-amber">
                        {alreadyTaken?"Quota ceduta":"Quota da cedere"} · {percent(alreadyTaken?round.equityPercent:roundEquityPercent(round))}
                      </span>
                    </div>
                  </div>

                  {!alreadyTaken&&<div className="aurelia-finance-period mt-3" data-testid="equity-preview"><div><small>La tua quota</small><strong>{percent(preview.ownership)} → {percent(preview.after)}</strong></div><div><small>Cassa dopo l’investimento</small><strong>{euro(preview.cashAfter)}</strong></div></div>}
                  <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-line/40">
                    <span className="text-mist">
                      {alreadyTaken ? "Offerta accettata" : gate ?? "Puoi accettare"}
                    </span>

                    {alreadyTaken ? (
                      <span className="font-medium text-teal text-xs">Denaro ricevuto</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canTake}
                        onClick={() => {
                          confirm({
                            icon:"finance",
                            title: round.id === "ipo" ? "Quotare l’azienda in Borsa?" : `Accettare l’offerta di ${round.investor}?`,
                            amount: round.cashRaised,
                            balance: preview.cashAfter,
                            investment: true,
                            action: round.id === "ipo" ? "Avvia quotazione" : "Accetta investimento",
                            detail: `La tua quota passa da ${percent(preview.ownership)} a ${percent(preview.after)}. In cassa avrai ${exactEuro(preview.cashAfter)}.`,
                            commit: () => {
                              if (round.id === "ipo") {
                                soundSuccess();
                                fireConfetti();
                              } else {
                                soundCash();
                              }
                              apply(acceptInvestmentRound(game, round.id));
                            },
                          });
                        }}
                        className={`min-h-11 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          canTake
                            ? "bg-teal text-card hover:opacity-90 cursor-pointer shadow-sm active:scale-95"
                            : "bg-line text-mist cursor-not-allowed"
                        }`}
                      >
                        {round.id === "ipo" ? "Avvia quotazione" : "Accetta investimento"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 4: RIVALI & MERCATO (M&A) */}
      {subTab === "mna" && (
        <div className="book-extra grid gap-3" data-testid="finance-mna">
          <WinterArchive game={game} apply={apply} onRush={onOffer}/>
          {/* Products & Pricing */}
          <div className="rd-market">
            <h3>I tuoi farmaci</h3>
            <p className="text-xs text-mist mb-3">
              Un prezzo più alto può ridurre le vendite. Alla scadenza del brevetto arrivano i farmaci generici.
            </p>
            {game.products.length === 0 ? (
              <p className="text-xs text-mist italic">
                Non hai ancora farmaci in vendita. Vai in Ricerca per svilupparne uno.
              </p>
            ) : (
              <div className="grid gap-2.5">
                {game.products.map((product) => (
                  <ProductSupplyCard
                    key={product.id}
                    game={game}
                    product={product}
                    apply={apply}
                    onStudy={onStudy}
                    onInspectOrder={onInspectOrder}
                    showPricing
                  />
                ))}
              </div>
            )}
          </div>

          {/* Competitors & M&A */}
          <div className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-lg text-ink">Acquisizioni</h3>
              <span className="text-xs font-semibold text-teal">
                Il tuo mercato · {percent(game.playerShare)}
              </span>
            </div>
            <p className="text-xs text-mist mb-3">
              {leadingRival(game)
                ? <>Per acquistare un rivale, la tua azienda deve valere almeno il 50% in più. Oggi vale {exactEuro(valInfo.total)}.</>
                : "Nessun concorrente attivo."}
            </p>

            <div className="space-y-2.5">
              {game.rivals.map((rival) => {
                const acq = acquireRivalPreview(game, rival.id);
                if (!acq) return null;
                const { estVal, cost, acquired: isAcquired, shareAfter, capped, shareCap: cap, repGain, cashAfter, gate } = acq;
                if (isAcquired) return (
                  <div key={rival.id} className="book-round rounded-xl border border-line bg-paper/50 p-3" data-testid={"rival-history-" + rival.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-ink">{rival.name}</span>
                      <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[10px] font-bold text-teal">Acquisita</span>
                    </div>
                    <p className="text-xs text-mist mt-1">Fa parte di {game.name}. {rival.note}</p>
                  </div>
                );
                const canAcquire = !gate;

                return (
                  <div key={rival.id} className="book-round rounded-xl border border-line bg-paper/50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-ink">{rival.name}</span>
                          <span className="text-xs font-display text-mist">
                            Quota di mercato · {percent(rival.share)}
                          </span>
                        </div>
                        <p className="text-xs text-mist mt-0.5">{rival.note}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-mist block">Valore stimato</span>
                        <span className="font-display text-sm text-ink">{euro(estVal)}</span>
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${Math.min(100, rival.share)}%` }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-mist" data-testid={"rival-preview-" + rival.id}>
                      <span>La tua quota dopo l’acquisto <strong className="text-ink">{percent(shareAfter)}</strong>{capped ? ` (limite ${percent(cap)})` : ""}</span>
                      <span>Reputazione <strong className="text-ink">{repGain>0?"+"+repGain:"invariata"}</strong></span>
                      {cashAfter>=0&&<span>Cassa dopo l’acquisto <strong className="text-ink">{exactEuro(cashAfter)}</strong></span>}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-line/40">
                      <span className="text-mist">{gate ?? "Puoi procedere"}</span>
                      <button
                        type="button"
                        data-testid={"acquire-rival-" + rival.id}
                        disabled={!canAcquire}
                        onClick={() => {
                          confirm({
                            icon: "finance",
                            title: `Acquisire ${rival.name}?`,
                            amount: cost,
                            balance: cashAfter,
                            purchase: true,
                            action: "Acquisisci",
                            detail: `Quota di mercato · ${percent(game.playerShare)} → ${percent(shareAfter)}${capped ? " (limite del campus)" : ""}. Reputazione · ${game.reputation} → ${acq.repAfter}. Stanze e impianti restano gli stessi.`,
                            commit: () => {
                              soundSuccess();
                              fireConfetti();
                              apply(acquireRival(game, rival.id));
                            },
                          });
                        }}
                        className={`min-h-11 px-3.5 py-1 rounded-full text-xs font-semibold transition-all ${
                          canAcquire
                            ? "bg-amber text-ink hover:opacity-90 cursor-pointer shadow-sm active:scale-95"
                            : "bg-line/60 text-mist cursor-not-allowed"
                        }`}
                      >
                        Acquista ({exactEuro(cost)})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: TRAGUARDI (ACHIEVEMENTS) */}
      {subTab === "achievements" && (
        <div className="book-extra grid gap-3" data-testid="finance-achievements">
          <div className="rounded-3xl border border-line bg-card p-4 md:p-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-mist uppercase tracking-wider">
                  Sala dei trofei
                </span>
                <h3 className="font-display text-2xl text-ink">
                  Traguardi ({unlockedCount} / {ACHIEVEMENTS_LIST.length})
                </h3>
              </div>
              <Trophy className="h-8 w-8 text-amber" />
            </div>
            <p className="mt-1 text-xs text-mist">
              Scegli una categoria per vedere gli obiettivi e i premi.
            </p>

            {/* Category filter pills */}
            <div role="group" aria-label="Categorie traguardi" className="book-choices mt-3">
              {(["tutti", "produzione", "scienza", "finanza", "qualita", "impero"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={achFilter===cat} onClick={() => setAchFilter(cat)}
                    className={`min-h-8 shrink-0 rounded-full px-3 text-xs font-medium transition-all ${
                      achFilter === cat
                        ? "bg-ink text-card"
                        : "bg-paper border border-line text-mist hover:text-ink"
                    }`}
                  >
                    {cat === "tutti"
                      ? "Tutti"
                      : cat === "produzione"
                      ? "Produzione"
                      : cat === "scienza"
                      ? "Scienza"
                      : cat === "finanza"
                      ? "Finanza"
                      : cat === "qualita"
                      ? "Qualità"
                      : "Impero"}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Achievement cards list */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {ACHIEVEMENTS_LIST.filter(
              (ach) => achFilter === "tutti" || ach.category === achFilter
            ).map((ach) => {
              const unlocked = unlockedAchievements.includes(ach.id);

              return (
                <div
                  key={ach.id} data-unlocked={unlocked}
                  className={`book-trophy rounded-2xl border p-3.5 transition-all ${
                    unlocked
                      ? "border-amber/40 bg-card shadow-sm"
                      : "border-line/60 bg-paper/50 opacity-60"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <CampusBadge name={ach.category==="produzione"?"contracts":ach.category==="finanza"?"finance":ach.category==="scienza"?"research":ach.category==="qualita"?"tech":"campus"}/>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-sm text-ink">
                          {ach.title}
                        </span>
                        {unlocked ? (
                          <span className="text-[10px] font-bold text-amber px-2 py-0.5 rounded-full bg-amber/10 shrink-0">
                            Sbloccato
                          </span>
                        ) : (
                          <span className="text-[10px] text-mist shrink-0">
                            In corso
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-mist mt-0.5 leading-snug">
                        {ach.description}
                      </p>
                      {ach.rewardCash && (
                        <p className="text-[11px] text-teal font-medium mt-1">
                          Premio · +{euro(ach.rewardCash)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 6: REGISTRO NOTIZIE & RESET */}
      {subTab === "log" && (
        <div className="book-extra grid gap-3" data-testid="finance-log">
          <div className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-display text-lg text-ink mb-2">Diario del campus</h3>
            <ul className="grid gap-2">
              {game.log.slice(0, 24).map((item, index) => (
                <li key={index} className="text-xs md:text-sm leading-snug py-1 border-b border-line/30 last:border-0">
                  <span className="font-semibold text-mist">S{item.week}</span>
                  <span className="text-ink">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-card p-4 text-center">
            <p className="text-xs text-mist mb-2">
              Puoi scegliere uno spazio libero per la prossima azienda e conservare questa partita.
            </p>
            <button
              type="button"
              className="min-h-11 px-5 rounded-full border border-line text-xs font-semibold text-mist hover:text-red-600 hover:border-red-400"
              onClick={reset}
            >
              Configura una nuova azienda
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SubTabBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        soundClick();
        onClick();
      }}
      aria-pressed={active}
      className={`min-h-11 flex items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all cursor-pointer ${
        active
          ? "bg-ink text-card shadow-sm"
          : "bg-card border border-line text-mist hover:text-ink hover:border-teal/40"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
