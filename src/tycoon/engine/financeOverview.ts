import {currentLoanRate} from "@/tycoon/finance";
import {creditOffer,weeklyFixedCost,workingCapital,type Game} from "@/tycoon/model";
import {analyzeFinancialHealth,type WeekLedger} from "@/tycoon/ledger";
/** Keep current balances, closed-week results and unclosed cash movements separate. */
export function financeOverview(g:Game){
 const history=g.ledger??[];
 const last:WeekLedger|null=g.lastWeekSummary??history[history.length-1]??null;
 const health=analyzeFinancialHealth(g.cash,history);
 const debt=g.finance?.loan??0,credit=creditOffer(g),working=workingCapital(g),fixed=weeklyFixedCost(g);
 const interest=Math.round(debt*currentLoanRate(g.finance,credit.interestRate));
 const pending=(g.pendingCash??[]).reduce((sum,t)=>sum+t.amount,0);
 const revenue=last?last.revenue.batches+last.revenue.commerce+last.revenue.licenses+last.revenue.goals+last.revenue.grants:null;
 const expenses=last?last.expenses.payroll+last.expenses.upkeep+last.expenses.materials+last.expenses.penalties+last.expenses.research+last.expenses.interest+(last.expenses.other??0):null;
 const flow=last?.cashFlow??null;
 const reconciliation=last&&flow&&last.cashStart!==undefined?last.cashEnd-last.cashStart-flow.total:null;
 return {cash:g.cash,debt,interest,netCash:g.cash-debt,creditAvailable:Math.max(0,credit.maxLoan-debt),credit,working,fixed,pending,last,history,health,hasHistory:history.length>0,runway:history.length&&health.burnRate>0?health.runwayWeeks:null,revenue,expenses,flow,reconciliation,legacy:!!last&&!flow,periodCount:history.length};
}

/** Present observed and estimated quantities without treating the credit line as cash. */
export function financeDashboard(g:Game,overview=financeOverview(g)){
 const {cash,history,health,fixed,interest,working,last}=overview;
 const recurring=fixed.total+interest;
 const fixedCoverage=recurring>0?Math.max(0,Math.floor(cash/recurring)):null;
 const sample=history.slice(-12),n=sample.length;
 const average=(values:number[])=>values.length?values.reduce((sum,v)=>sum+v,0)/values.length:null;
 const commercialAverage=average(sample.map(l=>l.revenue.batches+l.revenue.commerce+l.revenue.licenses));
 const operatingSample=sample.filter(l=>l.cashFlow!==undefined);
 const operatingAverage=average(operatingSample.map(l=>l.cashFlow!.operating));
 const status:"critical"|"early"|"tight"|"watch"|"positive"=cash<0?"critical":!n?"early":health.burnRate>0?(health.runwayWeeks<=16?"tight":"watch"):"positive";
 return {status,interest,recurring,fixedCoverage,commercialAverage,operatingAverage,operatingWeeks:operatingSample.length,sampleWeeks:n,lastOperating:last?.cashFlow?.operating??null,lastCashChange:last?.cashFlow?.total??null,netCash:overview.netCash,receivables:working.receivables,dueNextWeek:working.dueNextWeek};
}
