import { postCash, type CashState } from "@/tycoon/engine/cash";
export type Receivable = { memoryClientId?: string; id: string; client: string; amount: number; dueWeek: number };
export type ContractPayment = { advanceRemaining: number; delayWeeks: number };
export type WorkingCapitalState = CashState & { receivables?: Receivable[]; pendingBatchRevenue?: number };

export function openContract(g: WorkingCapitalState, advance: number, delayWeeks: number): ContractPayment {
  if (!Number.isSafeInteger(advance) || advance < 0 || !Number.isSafeInteger(delayWeeks) || delayWeeks < 1)
    throw Error("Invalid payment terms");
  postCash(g,"customerAdvance",advance);
  return {advanceRemaining:advance,delayWeeks};
}

export function deliverMilestone(g: WorkingCapitalState, payment: ContractPayment, id: string,
  client: string, gross: number, lotsRemainingBeforeDelivery: number) {
  if (!Number.isSafeInteger(gross) || gross < 0 || !Number.isSafeInteger(lotsRemainingBeforeDelivery) || lotsRemainingBeforeDelivery < 1)
    throw Error("Invalid milestone");
  const applied=Math.min(gross, Math.ceil(payment.advanceRemaining/lotsRemainingBeforeDelivery));
  payment.advanceRemaining-=applied;
  g.pendingBatchRevenue=(g.pendingBatchRevenue??0)+gross;
  const amount=gross-applied;
  if(amount) (g.receivables??=[]).push({id,client,amount,dueWeek:g.week+payment.delayWeeks});
  return {applied,amount};
}

export function collectReceivables(g: WorkingCapitalState) {
  let total=0;
  const remaining: Receivable[]=[];
  for(const invoice of g.receivables??[]){
    if(invoice.dueWeek<=g.week){postCash(g,"invoiceCollection",invoice.amount);total+=invoice.amount;}
    else remaining.push(invoice);
  }
  g.receivables=remaining;
  return total;
}
