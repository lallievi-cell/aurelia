import type {WeekLedger} from "@/tycoon/ledger";
export function financeProfitability(history:WeekLedger[],period:1|4|12){
 const sample=history.slice(-period);
 const sum=(fn:(l:WeekLedger)=>number)=>sample.reduce((n,l)=>n+fn(l),0);
 const revenue=[["Ordini dei clienti","batches"],["Farmaci propri","commerce"],["Licenze","licenses"],["Obiettivi e premi","goals"],["Bandi e contributi","grants"]].map(([label,key])=>({label,value:sum(l=>l.revenue[key as "batches"|"commerce"|"licenses"|"goals"|"grants"])}));
 const expenses=[["Personale","payroll"],["Strutture ed energia","upkeep"],["Materiali","materials"],["Penali","penalties"],["Ricerca","research"],["Interessi","interest"],["Altre spese","other"]].map(([label,key])=>({label,value:sum(l=>l.expenses[key as "payroll"|"upkeep"|"materials"|"penalties"|"research"|"interest"|"other"]??0)}));
 const income=sum(l=>l.revenue.total),cost=sum(l=>l.expenses.total),net=sum(l=>l.net),commercial=revenue.slice(0,3).reduce((n,r)=>n+r.value,0);
 return {weeks:sample.length,revenue,expenses,income,cost,net,commercial,commercialResult:commercial-cost,margin:income>0?100*net/income:null,revenueDifference:income-revenue.reduce((n,r)=>n+r.value,0),expenseDifference:cost-expenses.reduce((n,r)=>n+r.value,0)};
}
