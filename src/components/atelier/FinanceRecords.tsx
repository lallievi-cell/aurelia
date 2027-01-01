import {useMemo,useState} from "react";
import {AreaChart,Area,XAxis,YAxis,ResponsiveContainer,CartesianGrid,ReferenceLine,ReferenceDot} from "recharts";
import {ChevronLeft,ChevronRight} from "lucide-react";
import {contractForecast,euro,type Game} from "@/tycoon/model";
import type {WeekLedger} from "@/tycoon/ledger";
import type {financeOverview} from "@/tycoon/engine/financeOverview";
import {financeWeek} from "@/tycoon/engine/financeWeek";
import {financeHistory,type FinanceHistoryPeriod} from "@/tycoon/engine/financeHistory";
import {financeProfitability} from "@/tycoon/engine/financeProfitability";
import {CampusBadge} from "./CampusBadge";
import "./financeRecords.css";

const amount=(n:number|null)=>n===null?"—":n.toLocaleString("it-IT")+" €";
const signed=(n:number|null)=>(n!==null&&n>0?"+":"")+amount(n);

function ContractsCash({week}:{week:WeekLedger}){
 const w=financeWeek(week);
 return <div className="book-contracts" data-testid="week-orders">
   <h4><CampusBadge name="contracts"/>Ordini · settimana {week.week}</h4>
   <div className="book-pair">
    <div>Valore consegnato<strong data-testid="week-billed">{amount(w.billed)}</strong></div>
    <div>Incassi dai clienti<strong data-testid="week-received">{amount(w.received)}</strong></div>
   </div>
   {w.received===null?<p>Questo salvataggio non indica quanto hai incassato.</p>:<>
     {!!w.direct&&<p>Pagato alla consegna <b>{amount(w.direct)}</b></p>}
     {!!w.onTerms&&<p>Consegne a pagamento rinviato, anticipi inclusi <b>{amount(w.onTerms)}</b></p>}
     {!!w.difference&&<p className="book-gap">{w.difference<0?"Incassi sotto il valore consegnato di":"Incassi sopra il valore consegnato di"} <b>{amount(Math.abs(w.difference))}</b></p>}
     {!!w.collected&&<p>Incassi da vecchie fatture <b>{amount(w.collected)}</b></p>}
     {!!w.advances&&<p>Anticipi ricevuti <b>{amount(w.advances)}</b></p>}
     {w.received===0&&w.billed===0&&<p>Nessuna consegna o incasso dagli ordini.</p>}
   </>}
 </div>;
}

function CashMovements({week}:{week:WeekLedger}){
 const w=financeWeek(week),flow=week.cashFlow;
 return <div className="book-movements">
   <h4>Cassa · settimana {week.week}</h4>
   {flow?<><p>A inizio settimana <b>{amount(w.opening)}</b></p>
    <p>Gestione del campus <b>{signed(flow.operating)}</b></p>
    <p>Acquisti e vendite di beni <b>{signed(flow.investing)}</b></p>
    <p>Prestiti, rimborsi e investitori <b>{signed(flow.financing)}</b></p>
    <p className="book-total">Variazione totale <b>{signed(w.change)}</b></p>
    {!!w.discrepancy&&<p className="book-alert">Differenza da verificare <b>{signed(w.discrepancy)}</b></p>}
   </>:<p>Questo salvataggio non riporta i movimenti.</p>}
   <p>A fine settimana <b>{amount(w.closing)}</b></p>
 </div>;
}

export function WeekReport({game,overview,onOrders}:{game:Game;overview:ReturnType<typeof financeOverview>;onOrders:()=>void}){
 const {last,working,pending}=overview;
 const bills=[...(game.receivables??[])].sort((a,b)=>a.dueWeek-b.dueWeek);
 return <section className="book-panel book-report" data-testid="finance-period-context">
   <header><h3>{last?"Settimana "+last.week:"Primo bilancio"}</h3>
   <span>{last?"Chiusa":"In attesa"}</span></header>
   <div className="book-totals" data-testid="finance-week-summary">
     <div>Ricavi<strong>{last?amount(last.revenue.total):"—"}</strong></div>
     <div>Costi<strong>{last?amount(last.expenses.total):"—"}</strong></div>
     <div data-loss={!!last&&last.net<0}>{last&&last.net<0?"Perdita":last&&last.net>0?"Utile":"Risultato"}<strong>{last?amount(last.net):"—"}</strong></div>
   </div>
   {last?<><small>I ricavi contano alla consegna, anche se il cliente paga dopo.</small><ContractsCash week={last}/></>:<p>Avanza di una settimana per vedere il primo risultato del campus.</p>}
   <div className="book-bills" data-testid="finance-bills">
     <h4>Da incassare <b>{amount(working.receivables)}</b></h4>
     {bills.length?<><p>Entro la settimana {game.week+1} <b>{amount(working.dueNextWeek)}</b></p>
       {bills.slice(0,2).map(b=><p key={b.id}>{b.client} · S{b.dueWeek} <b>{amount(b.amount)}</b></p>)}
       {bills.length>2&&<details><summary>{bills.length===3?"Un’altra fattura":"Altre "+(bills.length-2)+" fatture"}</summary>
         {bills.slice(2).map(b=><p key={b.id}>{b.client} · S{b.dueWeek} <b>{amount(b.amount)}</b></p>)}
       </details>}</>:<p>Nessuna fattura da incassare.</p>}
     {working.advances>0&&<p>Anticipi per ordini da consegnare <b>{amount(working.advances)}</b></p>}
   </div>
   {last&&<CashMovements week={last}/>}
   {game.pendingCash?.length?<div className="book-open"><p>Movimenti di questa settimana <b>{signed(pending)}</b></p><small>Già inclusi nella cassa disponibile.</small></div>:null}
   <button type="button" className="journey-action" onClick={onOrders}>Vai agli ordini ›</button>
 </section>;
}

const plots={
 cash:[{key:"cash",label:"Cassa a fine settimana",color:"#096cae"}],
 results:[{key:"revenue",label:"Ricavi",color:"#008471"},{key:"expenses",label:"Costi",color:"#c45413"},{key:"net",label:"Risultato",color:"#6954b5"}],
 flows:[{key:"operating",label:"Gestione",color:"#008471"},{key:"investing",label:"Investimenti",color:"#c45413"},{key:"financing",label:"Finanziamenti",color:"#6954b5"}]
} as const;
function axisTick(value:number){
 const n=Math.abs(value);
 const unit=n>=1000000?1000000:n>=10000?1000:1;
 return (value/unit).toLocaleString("it-IT",{maximumFractionDigits:unit===1000000?3:1})+(unit===1000000?" M":unit===1000?" k":"");
}
function cashDomain([lo,hi]:[number,number]){
 const pad=Math.max(100,Math.abs(hi)*.01,(hi-lo)*.08);
 return [Math.floor(lo-pad),Math.ceil(hi+pad)] as [number,number];
}

export function FinancialHistory({history}:{history:WeekLedger[]}){
 const [period,setPeriod]=useState<FinanceHistoryPeriod>(12);
 const [mode,setMode]=useState<keyof typeof plots>("cash");
 const [week,choose]=useState<number|null>(null);
 const view=useMemo(()=>financeHistory(history,period),[history,period]);
 const pos=view.rows.findIndex(r=>r.week===week);
 const at=pos<0?view.recorded-1:pos;
 const selected=view.rows[at],entry=selected&&history.find(l=>l.week===selected.week);
 const series=plots[mode];
 function move(index:number){
   const next=view.rows[Math.min(view.recorded-1,Math.max(0,index))];
   if(next)choose(next.week);
 }
 function scrub(x:number,element:HTMLElement){
   const rect=element.getBoundingClientRect();
   move(Math.round((x-rect.left)/rect.width*(view.recorded-1)));
 }
 return <section data-testid="finance-history" className="book-panel book-history">
   <header><h3>Storico</h3><span>{view.recorded?"S"+view.firstWeek+" – S"+view.lastWeek:"Nessun dato"}</span></header>
   <div className="aurelia-finance-chart-switch" role="group" aria-label="Tipo di grafico">{([{id:"cash",label:"Liquidità"},{id:"results",label:"Ricavi e costi"},{id:"flows",label:"Flussi di cassa"}] as const).map(item=><button type="button" key={item.id} aria-pressed={mode===item.id} onClick={()=>setMode(item.id)}>{item.label}</button>)}</div>
   <div className="aurelia-finance-chart-period" role="group" aria-label="Periodo storico">{([4,12,24,52] as const).map(p=><button type="button" key={p} aria-pressed={period===p} onClick={()=>{setPeriod(p);if(!history.slice(-p).some(l=>l.week===week))choose(null)}}>{p} sett.</button>)}</div>
   {!selected||!entry?<p data-testid="finance-history-empty">Avanza di una settimana per registrare i primi movimenti.</p>:<>
     {mode==="flows"&&!view.flowWeeks?<p>Mancano i movimenti per queste settimane.</p>:
       <div className="book-plot" data-testid="finance-chart">
         <span className="book-marker" aria-hidden="true">S{selected.week}</span>
         <ResponsiveContainer width="100%" height="100%"><AreaChart data={view.rows} accessibilityLayer={false} margin={{top:12,right:12,left:0,bottom:0}}>
          <CartesianGrid vertical={false} stroke="#bedcea"/>
          <XAxis dataKey="name" tick={{fontSize:11,fill:"#1e5273"}} minTickGap={20} tickLine={false}/>
          <YAxis width={56} tick={{fontSize:11,fill:"#1e5273"}} tickFormatter={axisTick} axisLine={false} tickLine={false} domain={mode==="cash"?cashDomain:[0,"auto"]} />
          <ReferenceLine y={0} stroke="#6b909e"/>
          {series.map(s=><Area key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={s.color} fill={s.color} fillOpacity={.09} strokeWidth={3} dot={view.recorded<=12} connectNulls={false} isAnimationActive={false}/>)}
          <ReferenceLine x={selected.name} stroke="#244d70" strokeDasharray="4 3"/>
          {series.map(s=>selected[s.key]===null?null:<ReferenceDot key={s.key} x={selected.name} y={selected[s.key]!} r={6} fill={s.color} stroke="white" strokeWidth={2}/>)}
         </AreaChart></ResponsiveContainer>
         <div role="slider" aria-label="Settimana del grafico" aria-valuemin={1} aria-valuemax={view.recorded} aria-valuenow={at+1} aria-valuetext={"Settimana "+selected.week}
           tabIndex={0} onPointerDown={e=>{if(e.isPrimary&&e.button===0){e.currentTarget.setPointerCapture(e.pointerId);scrub(e.clientX,e.currentTarget)}}}
           onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))scrub(e.clientX,e.currentTarget)}}
           onKeyDown={e=>{
             const target:Record<string,number>={ArrowLeft:at-1,ArrowRight:at+1,ArrowUp:at+1,ArrowDown:at-1,Home:0,End:view.recorded-1};
             if(Object.hasOwn(target,e.key)){e.preventDefault();move(target[e.key]!)}
           }}/>
       </div>}
     <div className="book-week" data-testid="finance-chart-detail">
       <button type="button" aria-label="Settimana precedente" disabled={at===0} onClick={()=>move(at-1)}><ChevronLeft/></button>
       <strong aria-live="polite">Settimana {selected.week}</strong>
       <button type="button" aria-label="Settimana successiva" disabled={at===view.recorded-1} onClick={()=>move(at+1)}><ChevronRight/></button>
     </div>
     <div className="book-values">{series.map(s=><div key={s.key} style={{borderColor:s.color}}>{s.label}<strong>{amount(selected[s.key])}</strong></div>)}</div>
     <ContractsCash week={entry}/>
     <CashMovements week={entry}/>
     {mode==="flows"&&!!view.flowWeeks&&<div className="book-movements" data-testid="finance-flow-totals">
       <h4>Settimane con dati · {view.flowWeeks} su {view.recorded}</h4>
       <p>Gestione del campus <b>{signed(view.operating)}</b></p><p>Investimenti <b>{signed(view.investing)}</b></p><p>Finanziamenti <b>{signed(view.financing)}</b></p>
     </div>}
   </>}
 </section>;
}

export function ProfitabilityPanel({history,game,onOffer}:{history:WeekLedger[];game:Game;onOffer:(id:string)=>void}){
 const quotes=useMemo(()=>game.offers.filter(o=>o.expires>=game.week)
   .map(offer=>({offer,quote:contractForecast(game,offer)})),[game]);
 const [period,setPeriod]=useState<1|4|12>(4);
 const v=financeProfitability(history,period);
 return <section className="book-panel book-profit" data-testid="finance-profitability">
   <header><h3>Margine del campus</h3><span>{v.weeks===1?"1 settimana":v.weeks+" settimane"}</span></header>
   <div className="aurelia-finance-chart-switch" role="group" aria-label="Periodo redditività">{([1,4,12] as const).map(p=><button type="button" key={p} aria-pressed={p===period} onClick={()=>setPeriod(p)}>{p} sett.</button>)}</div>
   {!v.weeks?<p>Chiudi la prima settimana per vedere il risultato.</p>:<>
     <div className="book-margin" data-loss={v.net<0}>
       <CampusBadge name="finance"/>
       <div>{v.net<0?"Perdita":v.net>0?"Utile":"Risultato"}<strong>{signed(v.net)}</strong></div>
       <div>Margine<strong>{v.margin===null?"—":v.margin.toFixed(1).replace(".",",")+"%"}</strong></div>
     </div>
     <p>Senza premi e contributi <b>{signed(v.commercialResult)}</b></p>
     {([{label:"Ricavi",rows:v.revenue,total:v.income,delta:v.revenueDifference},{label:"Costi",rows:v.expenses,total:v.cost,delta:v.expenseDifference}]).map(group=>{
       const rows=group.rows.filter(r=>r.value!==0).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value));
       const base=rows.reduce((sum,r)=>sum+Math.abs(r.value),0);
       return <div key={group.label} className="book-categories">
         <h4>{group.label}<b>{amount(group.total)}</b></h4>
         {rows.map(r=><div key={r.label}><p>{r.label}<b>{amount(r.value)}</b></p>
           <div className="aurelia-finance-fixed-track"><i style={{width:100*Math.abs(r.value)/base+"%"}}/></div></div>)}
         {!!group.delta&&<p>Differenza nel registro <b>{amount(group.delta)}</b></p>}
       </div>
     })}
     <small>{v.margin===null?"Per calcolare il margine servono ricavi.":"Il margine indica quanto guadagni o perdi per ogni 100 € di ricavi."}</small>
   </>}
   {!!quotes.length&&<div className="book-estimates">
     <h4><CampusBadge name="contracts"/>Quanto rendono le offerte?</h4>
     <small>Stime dopo materiali, costi fissi e possibili penali.</small>
     {quotes.map(({offer,quote})=><button type="button" key={offer.id} data-testid="finance-offer" data-id={offer.id}
       onClick={()=>onOffer(offer.id)}>
       <span>{offer.client}<small>{!quote.feasible?"Vedi cosa manca":quote.deadlineRisk?"Rischio di ritardo":quote.expectedCost===null?"Apri offerta":"Costo stimato "+euro(quote.expectedCost)}</small></span>
       <span>{quote.margin===null?"—":Math.round(quote.margin)+"%"}<small>{quote.profit===null?"Apri offerta":signed(quote.profit)}</small></span>
       <ChevronRight size={18}/></button>)}
   </div>}
 </section>;
}
