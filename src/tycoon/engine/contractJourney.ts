import type {Game, Job, ProductionReport} from "@/tycoon/model";

type Delivery=ProductionReport["deliveries"][number];

// The model records an internal restock as an unpaid, zero-value release.
// A legacy delivery's face value is neither cash received nor the open debt.
export function deliveryKind(lot:Delivery){
 return lot.paidNow?"paid":lot.amount===0?"stock":"terms";
}
/** Old reports only retained face value. Never treat a missing balance as a promise to pay. */
export function paymentBreakdown(lots:Delivery[]){
 let advance=0,due=0,unknown=0;
 for(const lot of lots){
  if(deliveryKind(lot)!=="terms")continue;
  const balance=lot.amountDue;
  if(typeof balance!=="number"||!Number.isSafeInteger(balance)||balance<0||balance>lot.amount){
   unknown+=lot.amount;
   continue;
  }
  due+=balance;
  advance+=lot.amount-balance;
 }
 return {advance,due,unknown};
}
export function deliverySummary(game:Game,jobId?:string){
 const report=game.productionReport;
 const lots=(report?.deliveries??[]).filter(l=>jobId===undefined||l.jobId===jobId);
 let paid=0,terms=0,stock=0;
 for(const lot of lots){
   switch(deliveryKind(lot)){
     case "paid":paid+=lot.amount;break;
     case "terms":terms+=lot.amount;break;
     case "stock":stock++;break;
   }
 }
 return {week:report?.week,lots,paid,terms,stock};
}
export function jobStation(job:Job){
 return job.status==="queued"?"queue":job.step==="rilascio"?"release":"production";
}
export function orderFocus(game:Game,id:string){
 const job=game.jobs.find(j=>j.id===id);
 const receipt=deliverySummary(game,id);
 // A partial delivery does not retire the order or hide its next lot.
 return {job,receipt,station:job?jobStation(job):receipt.lots.length?"delivered":null};
}
