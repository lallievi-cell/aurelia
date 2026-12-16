import {creditOffer,weeklyFixedCost,workingCapital,type Game} from "@/tycoon/model";
import {analyzeFinancialHealth,type WeekLedger} from "@/tycoon/ledger";
/** Keep current balances, closed-week results and unclosed cash movements separate. */
export function financeOverview(g:Game){
 const history=g.ledger??[];
 const last:WeekLedger|null=g.lastWeekSummary??history[history.length-1]??null;
 const health=analyzeFinancialHealth(g.cash,history);
 const debt=g.finance?.loan??0,credit=creditOffer(g),working=workingCapital(g),fixed=weeklyFixedCost(g);
 const pending=(g.pendingCash??[]).reduce((sum,t)=>sum+t.amount,0);
 const revenue=last?last.revenue.batches+last.revenue.commerce+last.revenue.licenses+last.revenue.goals+last.revenue.grants:null;
 const expenses=last?last.expenses.payroll+last.expenses.upkeep+last.expenses.materials+last.expenses.penalties+last.expenses.research+last.expenses.interest+(last.expenses.other??0):null;
 const flow=last?.cashFlow??null;
 const reconciliation=last&&flow&&last.cashStart!==undefined?last.cashEnd-last.cashStart-flow.total:null;
 return {cash:g.cash,debt,netCash:g.cash-debt,creditAvailable:Math.max(0,credit.maxLoan-debt),credit,working,fixed,pending,last,history,health,hasHistory:history.length>0,runway:history.length&&health.burnRate>0?health.runwayWeeks:null,revenue,expenses,flow,reconciliation,legacy:!!last&&!flow,periodCount:history.length};
}
