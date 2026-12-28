import type {WeekLedger} from "@/tycoon/ledger";
import type {CashKind} from "./cash";

/** Closed ledger only. Customer advances can be applied against later releases.
 * The gross value released on terms is not the outstanding invoice balance. */
export function financeWeek(week:WeekLedger){
 const {transactions:entries,cashFlow:flow,revenue}=week;
 const sum=(kind:CashKind)=>entries?.reduce((n,t)=>n+(t.kind===kind?t.amount:0),0)??null;
 const direct=sum("batches"),collected=sum("invoiceCollection"),advances=sum("customerAdvance");
 const received=direct===null||collected===null||advances===null?null:direct+collected+advances;
 return {
   billed:revenue.batches,direct,collected,advances,received,
   onTerms:direct===null?null:revenue.batches-direct,
   difference:received===null?null:received-revenue.batches,
   opening:week.cashStart??null,closing:week.cashEnd,change:flow?.total??null,
   discrepancy:flow&&week.cashStart!==undefined?week.cashEnd-week.cashStart-flow.total:flow?.reconciliation??null,
 };
}
