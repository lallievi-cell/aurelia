import {creditOffer,investmentGate,shareCap,type Game} from "@/tycoon/model";
import {currentLoanRate,initialFinanceState,roundEquityPercent,dilutedFounderOwnership,type InvestmentRound} from "@/tycoon/finance";
import {calculateEnterpriseValuation} from "@/tycoon/valuation";
import {validMoney} from "@/tycoon/engine/foundation";

export function debtPreview(g:Game,mode:"borrow"|"repay",amount:number){
 const debt=g.finance?.loan??0,offer=creditOffer(g),valid=validMoney(amount);
 const available=Math.max(0,offer.maxLoan-debt);
 const actual=valid?(mode==="repay"?Math.min(debt,amount):amount):0;
 const gate=!valid?"Inserisci un importo in euro interi, almeno 1 €."
   :mode==="borrow"&&actual>available?available?`Puoi chiedere al massimo ${available.toLocaleString("it-IT")} €.`:"La banca non può concederti altri prestiti."
   :mode==="repay"&&debt<=0?"Hai già rimborsato tutto."
   :mode==="repay"&&g.cash<actual?g.cash>0?`Puoi rimborsare al massimo ${g.cash.toLocaleString("it-IT")} €.`:"Aspetta un incasso prima di rimborsare il prestito."
   :null;
 // A repayment changes only the principal. A new draw reprices the whole balance immediately.
 const rateBefore=currentLoanRate(g.finance,offer.interestRate);
 const rateThisWeek=mode==="borrow"?offer.interestRate:rateBefore;
 const after=debt+(mode==="borrow"?actual:-actual);
 const cashAfter=g.cash+(mode==="borrow"?actual:-actual);
 const offerAfter=creditOffer({...g,cash:cashAfter,finance:{...(g.finance??initialFinanceState()),loan:after}});
 return {
  actual,
  gate,
  cashAfter,
  debtAfter:after,
  interestBefore:Math.round(debt*rateBefore),
  interestAfter:Math.round(after*rateThisWeek),
  ratingBefore:offer.rating,
  ratingAfter:offerAfter.rating,
  rateBefore,
  rateAfter:offerAfter.interestRate,
  interestNextTurn:Math.round(after*offerAfter.interestRate),
 };
}
export function equityPreview(g:Game,round:InvestmentRound){
 const ownership=g.finance?.equityOwned??100,percent=roundEquityPercent(round);
 return {ownership,after:dilutedFounderOwnership(ownership,percent),cashAfter:g.cash+round.cashRaised,gate:investmentGate(g,round)};
}
export function acquireRivalPreview(g:Game,rivalId:string){
 const rival=g.rivals.find(r=>r.id===rivalId);
 if(!rival)return null;
 const acquired=Boolean(rival.acquired);
 const estVal=acquired?0:Math.round(rival.share*1_500_000);
 const cost=Math.round(estVal*0.45);
 const minValuation=Math.round(estVal*1.5);
 const myVal=calculateEnterpriseValuation(g).total;
 const cap=shareCap(g);
 const theoreticalShareGain=acquired?0:Math.round(rival.share*0.75);
 const shareAfter=Math.max(g.playerShare,Math.min(cap,g.playerShare+theoreticalShareGain));
 const actualShareGain=Math.max(0,Math.round((shareAfter-g.playerShare)*10)/10);
 const capped=actualShareGain<theoreticalShareGain;
 const repBefore=g.reputation;
 const repAfter=acquired?repBefore:Math.min(100,g.reputation+8);
 const repGain=repAfter-repBefore;
 const cashAfter=g.cash-cost;
 const gate=acquired?"Già acquisita":myVal<minValuation?`La tua azienda deve valere almeno ${minValuation.toLocaleString("it-IT")} €.`:g.cash<cost?`Ti mancano ${(cost-g.cash).toLocaleString("it-IT")} € per l’acquisto.`:null;
 return {rival,acquired,estVal,cost,minValuation,myVal,shareCap:cap,theoreticalShareGain,shareAfter,actualShareGain,capped,repBefore,repAfter,repGain,cashAfter,gate};
}
