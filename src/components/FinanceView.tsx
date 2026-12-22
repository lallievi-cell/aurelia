import { useState, useMemo, useRef } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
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
  setPrice,
  type Game,
  borrowMoney,
  repayMoney,
  acceptInvestmentRound,
  investmentGate,
  creditOffer,
  workingCapital,
  canRestructure,
  restructureCompany,
  acquireRival,
  extendPatent,
} from "@/tycoon/model";
import { soundCash, soundClick, soundSuccess } from "@/tycoon/audio";
import { fireConfetti } from "@/tycoon/celebrate";
import {
  type CreditRating,
  type InvestmentRound,
  roundEquityPercent,
} from "@/tycoon/finance";
import {
  calculateEnterpriseValuation,
  currentRank,
  nextRank,
  RANKS,
} from "@/tycoon/valuation";
import { ACHIEVEMENTS_LIST, type Achievement } from "@/tycoon/achievements";
import { createEmptyLedger } from "@/tycoon/ledger";
import { financeOverview,financeDashboard } from "@/tycoon/engine/financeOverview";
import { financeHistory,type FinanceHistoryPeriod } from "@/tycoon/engine/financeHistory";
import { financeProfitability } from "@/tycoon/engine/financeProfitability";
import { debtPreview,equityPreview } from "@/tycoon/engine/financeCapital";

interface FinanceViewProps {
  game: Game;
  apply: (g: Game | string) => void;
  armReset: boolean;
  reset: () => void;
}

type SubTab = "pnl" | "bank" | "equity" | "mna" | "achievements" | "log";

function FinancialDashboard({game,overview,onBank}:{game:Game;overview:ReturnType<typeof financeOverview>;onBank:()=>void}){
 const d=financeDashboard(game,overview);
 const labels={critical:"Liquidità negativa",early:"Avvio del campus",tight:"Riserva da monitorare",watch:"Consumo operativo di cassa",positive:"Nessun consumo medio rilevato"};
 const detail=d.status==="critical"?"Valuta le opzioni di salvataggio e finanziamento disponibili.":d.status==="early"?"Il primo periodo registrato consentirà di valutare la sostenibilità.":d.status==="tight"||d.status==="watch"?"Confronta le entrate operative con gli impegni ricorrenti.":"Il dato storico non garantisce la sostenibilità degli investimenti futuri.";
 return <section className="aurelia-finance-dashboard" data-testid="finance-dashboard">
  <header><div><span className="aurelia-finance-section-kicker">CONTROLLO DI GESTIONE</span><h3>Situazione operativa</h3></div><span className="aurelia-finance-status" data-status={d.status}>{labels[d.status]}</span></header>
  <p className="text-sm text-mist">{detail}</p>
  <div className="aurelia-finance-dashboard-grid" data-testid="finance-operating-metrics">
   <div><small>Cassa al netto del debito</small><strong>{euro(d.netCash)}</strong><span>Liquidità meno capitale da rimborsare</span></div>
   <div><small>Costi fissi attuali / sett.</small><strong>{euro(d.recurring)}</strong><span>Personale, strutture e interessi stimati</span></div>
   <div><small>Copertura dei soli costi fissi</small><strong>{d.fixedCoverage===null?"—":d.fixedCoverage+" sett."}</strong><span>Scenario senza nuovi incassi o spese variabili</span></div>
   <div><small>Ricavi commerciali medi / sett.</small><strong>{d.commercialAverage===null?"—":euro(d.commercialAverage)}</strong><span>{d.sampleWeeks?d.sampleWeeks+" settimane registrate":"Storico assente"}</span></div>
   <div><small>Flusso operativo medio / sett.</small><strong>{d.operatingAverage===null?"—":euro(d.operatingAverage)}</strong><span>{d.operatingWeeks?d.operatingWeeks+" settimane con flussi disponibili":"Dati di cassa non disponibili"}</span></div>
   <div><small>Incassi attesi entro una settimana</small><strong>{euro(d.dueNextWeek)}</strong><span>Crediti totali: {euro(d.receivables)}</span></div>
  </div>
  <div className="aurelia-finance-fixed" data-testid="finance-fixed-costs"><div><strong>Impegni ricorrenti</strong><small>Valori attuali · non includono materiali, investimenti o eventi</small></div>{[{name:"Personale",amount:overview.fixed.payroll},{name:"Strutture",amount:overview.fixed.facility},{name:"Interessi stimati",amount:d.interest}].map(row=><div key={row.name} className="aurelia-finance-fixed-row"><span>{row.name}</span><strong>{euro(row.amount)}</strong><div className="aurelia-finance-fixed-track"><i style={{width:(d.recurring>0?100*row.amount/d.recurring:0)+"%"}}/></div></div>)}</div>
  <button type="button" className="aurelia-strategy-link" onClick={onBank}>Gestisci debito e credito</button>
 </section>;
}
type HistoryMode="cash"|"results"|"flows";
function FinancialHistory({history}:{history:ReturnType<typeof financeOverview>["history"]}){
 const [period,setPeriod]=useState<FinanceHistoryPeriod>(24);
 const [mode,setMode]=useState<HistoryMode>("cash");
 const [selectedWeek,setSelectedWeek]=useState<number|null>(null);
 const view=useMemo(()=>financeHistory(history,period),[history,period]);
 const selected=view.rows.find(r=>r.week===selectedWeek)??view.rows[view.rows.length-1];
 const config={cash:[{key:"cash",label:"Liquidità",color:"#315b50"}],results:[{key:"revenue",label:"Ricavi",color:"#1b7a64"},{key:"expenses",label:"Spese",color:"#c88812"},{key:"net",label:"Risultato",color:"#526c94"}],flows:[{key:"operating",label:"Operativo",color:"#1b7a64"},{key:"investing",label:"Investimenti",color:"#c88812"},{key:"financing",label:"Finanziamenti",color:"#526c94"}]} as const;
 const series=config[mode];
 return <section data-testid="finance-history" className="aurelia-finance-history-panel">
  <header><div><span className="aurelia-finance-section-kicker">STORICO ECONOMICO</span><h3>Andamento finanziario</h3></div><small>{view.recorded?view.recorded+" settimane registrate":"Storico assente"}</small></header>
  <div className="aurelia-finance-chart-switch" role="group" aria-label="Tipo di grafico">{([{id:"cash",label:"Liquidità"},{id:"results",label:"Ricavi e costi"},{id:"flows",label:"Flussi di cassa"}] as const).map(item=><button type="button" key={item.id} aria-pressed={mode===item.id} onClick={()=>setMode(item.id)}>{item.label}</button>)}</div>
  <div className="aurelia-finance-chart-period" role="group" aria-label="Periodo storico">{([4,12,24,52] as const).map(p=><button type="button" key={p} aria-pressed={period===p} onClick={()=>{setPeriod(p);setSelectedWeek(null);}}>{p} sett.</button>)}</div>
  <div className="aurelia-finance-chart-legend">{series.map(s=><span key={s.key}><i style={{background:s.color}}/>{s.label}</span>)}</div>
  {!view.recorded?<p className="aurelia-finance-empty" data-testid="finance-history-empty">Nessun dato storico. Avanza di una settimana per registrare i primi movimenti.</p>:mode==="flows"&&!view.flowWeeks?<p className="aurelia-finance-empty">Flussi dettagliati non disponibili per questo storico.</p>:<div className="aurelia-finance-chart" data-testid="finance-chart">
   <ResponsiveContainer width="100%" height="100%"><AreaChart data={view.rows} margin={{top:10,right:8,left:0,bottom:0}}>
    <CartesianGrid strokeDasharray="3 3" stroke="#d3e0da"/><XAxis dataKey="name" tick={{fontSize:10,fill:"#5d726c"}} minTickGap={18}/><YAxis width={48} tick={{fontSize:10,fill:"#5d726c"}} tickFormatter={v=>Math.round(Number(v)/1000)+"k"}/><ReferenceLine y={0} stroke="#879b91"/>
    <Tooltip formatter={(value:number)=>euro(value)} contentStyle={{backgroundColor:"#f7fbf9",borderColor:"#d3e0da",borderRadius:8,fontSize:12}}/>
    {series.map(s=><Area key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={s.color} fill={s.color} fillOpacity={.09} strokeWidth={2} dot={view.recorded<=4} connectNulls={false} isAnimationActive={false}/>)}
   </AreaChart></ResponsiveContainer>
  </div>}
  {mode==="flows"&&view.recorded>0&&<div className="aurelia-finance-flow-totals" data-testid="finance-flow-totals">{[{name:"Operativo",value:view.operating},{name:"Investimenti",value:view.investing},{name:"Finanziamenti",value:view.financing}].map(s=><div key={s.name}><small>{s.name}</small><strong>{s.value===null?"—":euro(s.value)}</strong></div>)}<p>Totali delle {view.flowWeeks} settimane con dati disponibili, su {view.recorded} registrate.</p></div>}
  {selected&&<div className="aurelia-finance-chart-detail" data-testid="finance-chart-detail"><label htmlFor="finance-history-week">Esamina una settimana registrata</label><select id="finance-history-week" value={selected.week} onChange={e=>setSelectedWeek(Number(e.target.value))}>{view.rows.map(r=><option key={r.week} value={r.week}>Settimana {r.week}</option>)}</select><dl>{series.map(s=><div key={s.key}><dt>{s.label}</dt><dd>{selected[s.key]===null?"Non disponibile":euro(selected[s.key]!)}</dd></div>)}</dl></div>}
 </section>;
}
function ProfitabilityPanel({history}:{history:ReturnType<typeof financeOverview>["history"]}){
 const [period,setPeriod]=useState<1|4|12>(1);
 const v=financeProfitability(history,period);
 return <section className="aurelia-finance-history-panel" data-testid="finance-profitability"><header><div><span className="aurelia-finance-section-kicker">REDDITIVITÀ</span><h3>Ricavi e spese</h3></div><small>{v.weeks} settimane registrate</small></header>
 <div className="aurelia-finance-chart-switch" role="group" aria-label="Periodo redditività">{([1,4,12] as const).map(p=><button type="button" key={p} aria-pressed={p===period} onClick={()=>setPeriod(p)}>{p} sett.</button>)}</div>
 {!v.weeks?<p className="aurelia-finance-empty">Nessun periodo registrato.</p>:<><div className="aurelia-finance-dashboard-grid"><div><small>Risultato registrato</small><strong>{euro(v.net)}</strong></div><div><small>Margine registrato</small><strong>{v.margin===null?"—":v.margin.toFixed(1)+"%"}</strong></div><div><small>Risultato senza premi e contributi</small><strong>{euro(v.commercialResult)}</strong></div></div>
 {([{label:"Fonti di ricavo",rows:v.revenue,total:v.income,delta:v.revenueDifference},{label:"Categorie di spesa",rows:v.expenses,total:v.cost,delta:v.expenseDifference}]).map(group=><div key={group.label} className="aurelia-finance-fixed"><div><strong>{group.label} · {euro(group.total)}</strong></div>{group.rows.map(r=><div className="aurelia-finance-fixed-row" key={r.label}><span>{r.label}</span><strong>{euro(r.value)}</strong><div className="aurelia-finance-fixed-track"><i style={{width:Math.max(0,Math.min(100,group.total>0?r.value/group.total*100:0))+"%"}}/></div></div>)}{group.delta!==0&&<small>Scostamento storico: {euro(group.delta)}</small>}</div>)}
 <p className="text-xs text-mist">Risultato del registro, non variazione di liquidità. Finanziamenti esclusi dai ricavi; investimenti mostrati nei flussi di cassa.</p></>}
 </section>;
}
function DebtPlanner({game,apply}:{game:Game;apply:(g:Game|string)=>void}){
 const [mode,setMode]=useState<"borrow"|"repay">("borrow");
 const [amount,setAmount]=useState("10000");
 const p=debtPreview(game,mode,Number(amount));
 return <section className="aurelia-finance-history-panel" data-testid="finance-debt-planner"><h3>Simula un movimento</h3><div className="aurelia-finance-chart-switch" role="group" aria-label="Tipo di movimento">{(["borrow","repay"] as const).map(m=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m==="borrow"?"Prestito":"Rimborso"}</button>)}</div><div className="aurelia-finance-chart-detail"><label htmlFor="debt-amount">Importo in euro</label><input id="debt-amount" type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)} className="min-h-11 rounded-lg border border-line bg-card p-2"/><dl><div><dt>Importo effettivo</dt><dd>{euro(p.actual)}</dd></div><div><dt>Cassa dopo il movimento</dt><dd>{euro(p.cashAfter)}</dd></div><div><dt>Debito residuo</dt><dd>{euro(p.debtAfter)}</dd></div><div><dt>Interessi stimati / sett.</dt><dd>{euro(p.interestBefore)} → {euro(p.interestAfter)}</dd></div></dl><small>Stima al tasso attuale, soggetto a variazioni del rating.</small>{p.gate&&<p className="text-amber">{p.gate}</p>}<button type="button" disabled={!!p.gate} className="min-h-11 rounded-full bg-ink text-card disabled:opacity-40" onClick={()=>{soundCash();apply(mode==="borrow"?borrowMoney(game,p.actual):repayMoney(game,p.actual));}}>Conferma {mode==="borrow"?"prestito":"rimborso"}</button></div></section>;
}
export function FinanceView({ game, apply, armReset, reset }: FinanceViewProps) {
  const [subTab, setSubTab] = useState<SubTab>("pnl");
  const [advanced,setAdvanced]=useState(false);
  const workspace=useRef<HTMLDivElement>(null);
  const jump=(id:string)=>{const target=workspace.current?.querySelector<HTMLElement>(`[data-testid="${id}"]`);target?.scrollIntoView({block:"start",behavior:"instant"});};
  const [achFilter, setAchFilter] = useState<Achievement["category"] | "tutti">("tutti");

  // Valuation & Corporate Rank
  const valInfo = useMemo(() => calculateEnterpriseValuation(game), [game]);
  const cRank = useMemo(() => currentRank(valInfo.total), [valInfo.total]);
  const nRank = useMemo(() => nextRank(valInfo.total), [valInfo.total]);

  const overview=useMemo(()=>financeOverview(game),[game]);
  const {debt:loan,working,credit:ratingInfo,creditAvailable:availableCredit,health,history:ledgerHistory}=overview;
  const equityPct=game.finance?.equityOwned??100;
  const weeklyRatePct=(ratingInfo.interestRate*100).toFixed(2);
  // A fallback is used only for legacy display bindings; never present it as recorded history.
  const lastWeek=overview.last??createEmptyLedger(game.week,game.cash);

  // Achievements
  const unlockedAchievements = game.achievements ?? [];
  const unlockedCount = unlockedAchievements.length;

  // Investment rounds from state
  const rounds = game.finance?.rounds ?? [];

  return (
    <div ref={workspace} data-testid="finance-console" className="aurelia-finance-console atelier-console atelier-finance mx-auto grid gap-4">
      <header className="aurelia-finance-hero aurelia-finance-masthead"><p className="aurelia-finance-kicker">DIREZIONE FINANZIARIA</p><h2>Bilancio e capitale</h2><p>Settimana {game.week} · Gestione economica del campus</p><div className="aurelia-finance-cash"><span>Liquidità disponibile</span><strong data-testid="finance-cash">{euro(game.cash)}</strong><small>{game.cash<0?"Cassa in rosso":!overview.hasHistory?"Storico non ancora disponibile":health.burnRate>0?"Consumo medio di cassa":"Nessun consumo netto medio di cassa"}</small></div></header>
      <div data-testid="finance-capital-summary" className="aurelia-finance-metrics"><div><span>Debito residuo</span><strong>{euro(loan)}</strong></div><div><span>Credito disponibile</span><strong>{euro(availableCredit)}</strong></div><div><span>Riserva stimata</span><strong>{game.cash<0?"Esaurita":health.burnRate>0?health.runwayWeeks+" sett.":"—"}</strong></div></div>
      {!advanced && <p className="aurelia-finance-advice" data-warning={game.cash<0||health.burnRate>0}>{game.cash<0?"Recupera liquidità prima che il sito chiuda.":health.burnRate>0?"Stai spendendo più di quanto incassi: cerca nuovi ordini.":game.stats.batches===0?"Prepara il primo ordine per iniziare a guadagnare.":"Controlla il bilancio e investi nel campus."}</p>}
      {/* Top Corporate Rank Banner */}
      {advanced && <div className="rounded-3xl border border-line bg-card p-4 md:p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2.5 py-0.5 text-xs font-bold text-teal">
                <Building2 className="h-3.5 w-3.5" />
                {cRank.title}
              </span>
              <span className="text-xs font-medium text-mist">
                Quota Fondatore: {equityPct}%
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl md:text-3xl text-ink">
              Valutazione: {euro(valInfo.total)}
            </h2>
            <p className="text-xs text-mist mt-0.5">
              Impianti: {euro(valInfo.facilitiesVal)} · Pipeline: {euro(valInfo.pipelineVal)} · Prodotti: {euro(valInfo.commercialVal)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-mist">Cassa disponibile</p>
            <p className="font-display text-xl text-ink">{euro(game.cash)}</p>
            <p
              className={`text-xs font-semibold ${
                lastWeek.net >= 0 ? "text-teal" : "text-amber"
              }`}
            >
              {overview.last?(lastWeek.net>=0?"+":"")+euro(lastWeek.net)+" /sett":"Storico assente"}
            </p>
          </div>
        </div>

        {/* Corporate Rank Progress */}
        <div className="mt-3">
          <div className="flex justify-between text-[11px] text-mist mb-1">
            <span>Grado d'Impresa: {cRank.title}</span>
            <span>
              {nRank
                ? `Prossimo: ${nRank.title} (${euro(nRank.minValuation)})`
                : "Vertice dell'Industria: Big Pharma Globale!"}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-teal transition-all duration-500"
              style={{
                width: nRank
                  ? `${Math.min(100, Math.max(5, (valInfo.total / nRank.minValuation) * 100))}%`
                  : "100%",
              }}
            />
          </div>
        </div>
      </div>}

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
          label={`Traguardi (${unlockedCount}/${ACHIEVEMENTS_LIST.length})`}
        />
        <SubTabBtn
          active={subTab === "log"}
          onClick={() => setSubTab("log")}
          icon={<FileText className="h-4 w-4" />}
          label="Registro"
        />
      </div>

      <button type="button" aria-expanded={advanced} className="aurelia-finance-advanced self-start text-xs text-mist" onClick={()=>{if(advanced && (subTab==="equity"||(subTab==="mna"&&!game.products.length)))setSubTab("pnl");setAdvanced(!advanced);}}>{advanced?"Nascondi finanza avanzata":"Mostra finanza avanzata"}</button>
      {/* SUBTAB 1: BILANCIO P&L */}
      {subTab === "pnl" && (
        <div className="grid gap-4">
          <section className="aurelia-finance-period" data-testid="finance-period-context">
            <div><strong>{overview.last?"Ultima settimana registrata · "+overview.last.week:"Nessuna settimana registrata"}</strong><small>La liquidità in alto è quella attuale, non il saldo storico.</small></div>
            <div><small>Movimenti non ancora chiusi</small><strong>{euro(overview.pending)}</strong></div>
            {overview.legacy&&<p>Storico precedente: dettaglio dei flussi di cassa non disponibile.</p>}
            {overview.reconciliation!==null&&overview.reconciliation!==0&&<p>Scostamento da riconciliare: {euro(overview.reconciliation)}</p>}
          </section>
          <nav className="aurelia-finance-quicknav" aria-label="Vai alla sezione finanziaria">{[{id:"finance-week-summary",label:"Ultima settimana"},{id:"finance-dashboard",label:"Situazione operativa"},{id:"finance-history",label:"Storico"},{id:"finance-profitability",label:"Redditività"}].map(item=><button type="button" key={item.id} onClick={()=>jump(item.id)}>{item.label}</button>)}</nav>
          {/* KPI Summary Cards */}
          <div data-testid="finance-week-summary" className="aurelia-finance-week grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-line bg-card p-3">
              <span className="text-[11px] font-medium text-mist uppercase">Entrate registrate</span>
              <p className="mt-1 font-display text-lg text-teal">{overview.last?"+"+euro(lastWeek.revenue.total):"—"}</p>
              <span className="text-[11px] text-mist">ordini, prodotti e premi · esclusi finanziamenti</span>
            </div>
            <div className="rounded-2xl border border-line bg-card p-3">
              <span className="text-[11px] font-medium text-mist uppercase">Spese registrate</span>
              <p className="mt-1 font-display text-lg text-amber">{overview.last?"−"+euro(lastWeek.expenses.total):"—"}</p>
              <span className="text-[11px] text-mist">personale, materiali, ricerca e altre spese</span>
            </div>
            <div className="aurelia-finance-net rounded-2xl border border-line bg-card p-3 col-span-2" data-negative={lastWeek.net<0}>
              <span className="text-xs font-medium text-mist">Risultato registrato</span>
              <p className={`mt-1 font-display text-2xl ${lastWeek.net>=0?"text-teal":"text-amber"}`}>{overview.last?(lastWeek.net>=0?"+":"")+euro(lastWeek.net):"—"}</p>
              <p className="text-xs text-mist">{game.cash<0?"Cassa in rosso":!overview.hasHistory?"Storico non ancora disponibile":health.burnRate>0?`Riserva stimata: ${health.runwayWeeks} settimane`:"Nessun consumo netto medio di cassa"}</p>
            </div>
          </div>

          {advanced && lastWeek.cashFlow && (
            <div className="rounded-2xl border border-line bg-card p-3 grid gap-2">
              <h3 className="font-semibold text-sm text-ink">Movimenti di cassa</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span>Attività operative</span><strong className="text-right">{euro(lastWeek.cashFlow.operating)}</strong>
                <span>Investimenti e dismissioni</span><strong className="text-right">{euro(lastWeek.cashFlow.investing)}</strong>
                <span>Finanziamenti</span><strong className="text-right">{euro(lastWeek.cashFlow.financing)}</strong>
                <span>Variazione di cassa</span><strong className="text-right">{euro(lastWeek.cashFlow.total)}</strong>
                <span>Scostamento contabile</span><strong className="text-right">{euro(lastWeek.cashFlow.reconciliation)}</strong>
              </div>
            </div>
          )}
          {(advanced || working.receivables>0 || working.advances>0) && <div className="rounded-2xl border border-line bg-card p-3 grid gap-2">
            <h3 className="font-semibold text-sm text-ink">Pagamenti in sospeso</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span>Fatture da incassare</span><strong className="text-right">{euro(working.receivables)}</strong>
              <span>Incassi entro 1 settimana</span><strong className="text-right">{euro(working.dueNextWeek)}</strong>
              <span>Anticipi da maturare</span><strong className="text-right">{euro(working.advances)}</strong>
            </div>
            <p className="text-xs text-mist">Le vecchie commesse conservano le condizioni concordate. Le nuove pagano al rilascio.</p>
          </div>}
          {canRestructure(game) && <div className="rounded-2xl border border-amber/50 bg-amber/10 p-3 grid gap-2">
            <h3 className="font-semibold text-ink">Salvataggio del campus</h3>
            <p className="text-xs">Una sola volta: cassa ripristinata a 280.000 €, cessione del 25% post-money e perdita di 10 punti reputazione. Il debito rimane.</p>
            <button className="rounded-full bg-ink text-card min-h-10" onClick={()=>apply(restructureCompany(game))}>Salva il campus</button>
          </div>}
          <FinancialDashboard game={game} overview={overview} onBank={()=>setSubTab("bank")}/>
          <FinancialHistory history={ledgerHistory}/>

          <ProfitabilityPanel history={ledgerHistory}/>
        </div>
      )}

      {/* SUBTAB 2: BANCA & FIDO */}
      {subTab === "bank" && (
        <div className="grid gap-4">
          <div className="rounded-3xl border border-line bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-mist uppercase tracking-wider">
                  Banca
                </span>
                <h3 className="font-display text-2xl text-ink">Prendi un prestito</h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-mist block">Affidabilità</span>
                <span className="inline-block px-3 py-1 rounded-xl bg-ink text-card font-display text-lg">
                  {ratingInfo.rating}
                </span>
              </div>
            </div>

            <p className="mt-2 text-sm text-mist leading-relaxed">
              Prendi in prestito denaro per espandere il campus. Ogni settimana paghi interessi finché non restituisci il prestito.
            </p>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-paper/60 p-3 rounded-2xl border border-line/60">
              <div>
                <span className="text-[11px] text-mist block">Tasso Settimanale</span>
                <span className="font-semibold text-ink">{weeklyRatePct}% /sett</span>
              </div>
              <div>
                <span className="text-[11px] text-mist block">Limite prestito</span>
                <span className="font-semibold text-ink">{euro(ratingInfo.maxLoan)}</span>
              </div>
              <div>
                <span className="text-[11px] text-mist block">Debito Residuo</span>
                <span className={`font-semibold ${loan > 0 ? "text-amber" : "text-teal"}`}>
                  {euro(loan)}
                </span>
              </div>
            </div>

            {/* Borrow Actions */}
            <div className="mt-4" data-testid="finance-credit">
              <h4 className="text-xs font-semibold text-mist uppercase mb-2">Disponibile: {euro(availableCredit)}</h4>
              <div className="aurelia-credit-meter" role="progressbar" aria-label="Credito utilizzato" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100,100*loan/Math.max(1,ratingInfo.maxLoan)))}><i style={{width:Math.min(100,100*loan/Math.max(1,ratingInfo.maxLoan))+"%"}}/></div>
              <p className="mb-2 text-xs text-mist">Interessi sul debito attuale: {euro(loan*ratingInfo.interestRate)} / sett.</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={availableCredit < 10000}
                  onClick={() => {
                    soundCash();
                    apply(borrowMoney(game, 10000));
                  }}
                  className="min-h-11 rounded-xl bg-card border border-line font-medium text-xs hover:border-teal disabled:opacity-40 cursor-pointer transition-colors active:scale-95"
                >
                  +10.000 €
                </button>
                <button
                  type="button"
                  disabled={availableCredit < 50000}
                  onClick={() => {
                    soundCash();
                    apply(borrowMoney(game, 50000));
                  }}
                  className="min-h-11 rounded-xl bg-card border border-line font-medium text-xs hover:border-teal disabled:opacity-40 cursor-pointer transition-colors active:scale-95"
                >
                  +50.000 €
                </button>
                <button
                  type="button"
                  disabled={availableCredit < 200000}
                  onClick={() => {
                    soundCash();
                    apply(borrowMoney(game, 200000));
                  }}
                  className="min-h-11 rounded-xl bg-card border border-line font-medium text-xs hover:border-teal disabled:opacity-40 cursor-pointer transition-colors active:scale-95"
                >
                  +200.000 €
                </button>
              </div>
            </div>

            {/* Repay Actions */}
            {loan > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-semibold text-mist uppercase mb-2">
                  Rimborsa Debito (Interessi settimanali: {euro(Math.round(loan * ratingInfo.interestRate))})
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={game.cash < Math.min(10000,loan)}
                    onClick={() => {
                      soundClick();
                      apply(repayMoney(game, 10000));
                    }}
                    className="min-h-11 rounded-xl bg-card border border-line font-medium text-xs hover:border-amber disabled:opacity-40 cursor-pointer transition-colors active:scale-95"
                  >
                    −{euro(Math.min(10000,loan))}
                  </button>
                  <button
                    type="button"
                    disabled={game.cash < Math.min(50000,loan)}
                    onClick={() => {
                      soundClick();
                      apply(repayMoney(game, 50000));
                    }}
                    className="min-h-11 rounded-xl bg-card border border-line font-medium text-xs hover:border-amber disabled:opacity-40 cursor-pointer transition-colors active:scale-95"
                  >
                    −{euro(Math.min(50000,loan))}
                  </button>
                  <button
                    type="button"
                    disabled={game.cash < loan}
                    onClick={() => {
                      soundClick();
                      apply(repayMoney(game, loan));
                    }}
                    className="min-h-11 rounded-xl bg-teal text-card font-medium text-xs hover:opacity-90 disabled:opacity-40 cursor-pointer transition-all active:scale-95 shadow-sm"
                  >
                    Estingui Debito
                  </button>
                </div>
              </div>
            )}
          </div>
          <DebtPlanner game={game} apply={apply}/>
        </div>
      )}

      {/* SUBTAB 3: ROUND AZIONARI & IPO */}
      {subTab === "equity" && (
        <div className="grid gap-3">
          <div className="rounded-3xl border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-mist uppercase tracking-wider">
                  Cap Table & Investitori
                </span>
                <h3 className="font-display text-2xl text-ink">Finanziamenti Equity</h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-mist block">Quota Fondatore</span>
                <span className="font-display text-2xl text-teal">{equityPct}%</span>
              </div>
            </div>
            <p className="mt-2 text-sm text-mist leading-relaxed">
              Cedere quote societarie porta liquidità immediata senza debito né interessi,
              ma diluisce il tuo controllo sul capitale dell'azienda.
              L'IPO sui mercati pubblici consacra {game.name} tra le grandi Big Pharma mondiali.
            </p>
          </div>

          {/* Investment Rounds List */}
          <div className="space-y-2.5">
            {rounds.map((round) => {
              const alreadyTaken = round.completed;
              const gate = investmentGate(game,round);
              const canTake = !alreadyTaken && !gate;
              const preview=equityPreview(game,round);

              return (
                <div
                  key={round.id}
                  className={`rounded-2xl border p-4 transition-all ${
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
                        <span className="font-display text-lg text-ink">{round.name}</span>
                        {alreadyTaken && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2 py-0.5 text-[10px] font-bold text-teal">
                            <CheckCircle2 className="h-3 w-3" /> Completato
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-mist mt-0.5">{round.investor} · {round.blurb}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-display text-base text-teal block">
                        +{euro(round.cashRaised)}
                      </span>
                      <span className="text-[11px] text-amber">
                        {(alreadyTaken?round.equityPercent:roundEquityPercent(round)).toFixed(2)}% post-money
                      </span>
                    </div>
                  </div>

                  {!alreadyTaken&&<div className="aurelia-finance-period mt-3" data-testid="equity-preview"><div><small>Quota fondatore dopo il round</small><strong>{preview.ownership.toFixed(2)}% → {preview.after.toFixed(2)}%</strong></div><div><small>Liquidità dopo il round</small><strong>{euro(preview.cashAfter)}</strong></div></div>}
                  <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-line/40">
                    <span className="text-mist">
                      {alreadyTaken ? "Round chiuso" : gate ?? "Requisiti soddisfatti"}
                    </span>

                    {alreadyTaken ? (
                      <span className="font-medium text-teal text-xs">Capitale incassato</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canTake}
                        onClick={() => {
                          if (round.id === "ipo") {
                            soundSuccess();
                            fireConfetti();
                          } else {
                            soundCash();
                          }
                          apply(acceptInvestmentRound(game, round.id));
                        }}
                        className={`min-h-11 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          canTake
                            ? "bg-teal text-card hover:opacity-90 cursor-pointer shadow-sm active:scale-95"
                            : "bg-line text-mist cursor-not-allowed"
                        }`}
                      >
                        {round.id === "ipo" ? "Avvia quotazione" : "Accetta Round"}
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
        <div className="grid gap-3">
          {/* Products & Pricing */}
          <div className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-display text-lg text-ink mb-1">Listino Farmaci Propri</h3>
            <p className="text-xs text-mist mb-3">
              Modifica il prezzo dei tuoi farmaci per bilanciare margine e volume di mercato.
              I brevetti proteggono i tuoi ricavi: alla scadenza entrano i generici concorrenti.
            </p>
            {game.products.length === 0 ? (
              <p className="text-xs text-mist italic">
                Nessun farmaco ancora approvato sul mercato. Sviluppa un programma clinico nella scheda Ricerca.
              </p>
            ) : (
              <div className="space-y-2">
                {game.products.map((product) => (
                  <div key={product.id} className="rounded-xl border border-line/70 bg-paper/60 p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-ink">{product.code} · {product.indication}</p>
                      <p className="text-xs text-mist">
                        Prezzo unitario: {euro(product.price)}
                        {product.patentLeft
                          ? ` · Brevetto attivo (${product.patentLeft} sett. rimaste)`
                          : " · Brevetto scaduto (competizione generici)"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundClick();
                          apply(setPrice(game, product.id, product.price - 5));
                        }}
                        className="h-8 px-2.5 rounded-lg border border-line bg-card text-xs font-medium hover:border-teal cursor-pointer active:scale-95 transition-all"
                      >
                        -5 €
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundClick();
                          apply(setPrice(game, product.id, product.price + 5));
                        }}
                        className="h-8 px-2.5 rounded-lg border border-line bg-card text-xs font-medium hover:border-teal cursor-pointer active:scale-95 transition-all"
                      >
                        +5 €
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundCash();
                          apply(extendPatent(game, product.id));
                        }}
                        className="h-8 px-2.5 rounded-lg bg-teal/10 border border-teal/30 text-teal text-xs font-semibold hover:bg-teal hover:text-card transition-colors cursor-pointer active:scale-95"
                        title="Deposita nuova formulazione: estende il brevetto di 120 settimane (+10 € prezzo, costo: 75.000 € e 3 scienza)"
                      >
                        Nuova Formulazione
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Competitors & M&A */}
          <div className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-lg text-ink">Concorrenti & Acquisizioni (M&A)</h3>
              <span className="text-xs font-semibold text-teal">
                La tua quota: {Math.round(game.playerShare)}%
              </span>
            </div>
            <p className="text-xs text-mist mb-3">
              I rivali investono ed erodono quote. Con una valutazione superiore a 1.5x rispetto a loro,
              puoi lanciare un'acquisizione societaria per incorporarne gli impianti e le quote di mercato.
            </p>

            <div className="space-y-2.5">
              {game.rivals.map((rival) => {
                const estVal = Math.round(rival.share * 1_500_000);
                const cost = Math.round(estVal * 0.45);
                const isAcquired = Boolean((rival as any).acquired);
                const canAcquire = !isAcquired && valInfo.total >= estVal * 1.5 && game.cash >= cost;

                return (
                  <div key={rival.id} className="rounded-xl border border-line bg-paper/50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-ink">{rival.name}</span>
                          <span className="text-xs font-display text-mist">
                            Quota: {Math.round(rival.share)}%
                          </span>
                          {isAcquired && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2 py-0.5 text-[10px] font-bold text-teal">
                              Acquisita
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-mist mt-0.5">{rival.note}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs text-mist block">Valutazione stimata</span>
                        <span className="font-display text-sm text-ink">{euro(estVal)}</span>
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${Math.min(100, (rival.share / 50) * 100)}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs pt-2 border-t border-line/40">
                      <span className="text-mist">
                        {isAcquired
                          ? `Azienda fusa nel gruppo ${game.name}`
                          : `Richiede valutazione >= ${euro(Math.round(estVal * 1.5))}`}
                      </span>

                      {!isAcquired && (
                        <button
                          type="button"
                          disabled={!canAcquire}
                          onClick={() => {
                            soundSuccess();
                            fireConfetti();
                            apply(acquireRival(game, rival.id));
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                            canAcquire
                              ? "bg-amber text-ink hover:opacity-90 cursor-pointer shadow-sm active:scale-95"
                              : "bg-line/60 text-mist cursor-not-allowed"
                          }`}
                        >
                          Acquisisci e Fondi ({euro(cost)})
                        </button>
                      )}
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
        <div className="grid gap-3">
          <div className="rounded-3xl border border-line bg-card p-4 md:p-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-mist uppercase tracking-wider">
                  Sala dei Trofei Aziendali
                </span>
                <h3 className="font-display text-2xl text-ink">
                  Traguardi ({unlockedCount} / {ACHIEVEMENTS_LIST.length})
                </h3>
              </div>
              <Trophy className="h-8 w-8 text-amber" />
            </div>
            <p className="mt-1 text-xs text-mist">
              Ogni traguardo raggiunto testimonia l'eccellenza industriale, scientifica e finanziaria della tua CDMO.
            </p>

            {/* Category filter pills */}
            <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar">
              {(["tutti", "produzione", "scienza", "finanza", "qualita", "impero"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAchFilter(cat)}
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
                  key={ach.id}
                  className={`rounded-2xl border p-3.5 transition-all ${
                    unlocked
                      ? "border-amber/40 bg-card shadow-sm"
                      : "border-line/60 bg-paper/50 opacity-60"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="text-2xl shrink-0 mt-0.5">{ach.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-sm text-ink truncate">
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
                          Premio: +{euro(ach.rewardCash)}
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
        <div className="grid gap-3">
          <div className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-display text-lg text-ink mb-2">Registro Storico delle Notizie</h3>
            <ul className="grid gap-2">
              {game.log.slice(0, 24).map((item, index) => (
                <li key={index} className="text-xs md:text-sm leading-snug py-1 border-b border-line/30 last:border-0">
                  <span className="font-semibold text-mist">s.{item.week} · </span>
                  <span className="text-ink">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-card p-4 text-center">
            <p className="text-xs text-mist mb-2">
              Vuoi fondare una nuova azienda da zero? Cancellerà tutti i dati di questa sessione.
            </p>
            <button
              type="button"
              className="min-h-11 px-5 rounded-full border border-line text-xs font-semibold text-mist hover:text-red-600 hover:border-red-400"
              onClick={reset}
            >
              {armReset ? "Conferma: azzera e fonda una nuova azienda" : "Ricomincia da capo"}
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
          ? "bg-ink text-card shadow-sm scale-[1.02]"
          : "bg-card border border-line text-mist hover:text-ink hover:border-teal/40"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
