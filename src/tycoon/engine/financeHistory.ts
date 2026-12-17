import type {WeekLedger} from "@/tycoon/ledger";
export type FinanceHistoryPeriod=4|12|24|52;
export function financeHistory(history:WeekLedger[],period:FinanceHistoryPeriod){
 const sample=history.slice(-period);
 const rows=sample.map(l=>({name:"s."+l.week,week:l.week,revenue:l.revenue.total,expenses:l.expenses.total,net:l.net,cash:l.cashEnd,operating:l.cashFlow?.operating??null,investing:l.cashFlow?.investing??null,financing:l.cashFlow?.financing??null,change:l.cashFlow?.total??null}));
 const known=rows.filter(r=>r.change!==null);
 const sum=(key:"operating"|"investing"|"financing"|"change")=>known.length?known.reduce((n,r)=>n+(r[key]??0),0):null;
 const first=sample[0],last=sample[sample.length-1];
 return {rows,period,recorded:rows.length,flowWeeks:known.length,firstWeek:first?.week??null,lastWeek:last?.week??null,opening:first?.cashStart??null,closing:last?.cashEnd??null,operating:sum("operating"),investing:sum("investing"),financing:sum("financing"),change:sum("change")};
}
