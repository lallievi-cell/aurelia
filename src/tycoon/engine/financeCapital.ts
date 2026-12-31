import {creditOffer,investmentGate,shareCap,type Game} from "@/tycoon/model";
import {initialFinanceState,roundEquityPercent,dilutedFounderOwnership,type InvestmentRound} from "@/tycoon/finance";
import {calculateEnterpriseValuation} from "@/tycoon/valuation";
export function debtPreview(g:Game,mode:"borrow"|"repay",amount:number){
 const debt=g.finance?.loan??0,offer=creditOffer(g),valid=Number.isSafeInteger(amount)&&amount>0;
 const actual=valid?(mode==="repay"?Math.min(debt,amount):amount):0;
 const gate=!valid?"Importo non valido":mode==="borrow"&&debt+actual>offer.maxLoan?"Fido insufficiente":mode==="repay"&&debt<=0?"Nessun debito":mode==="repay"&&g.cash<actual?"Cassa insufficiente":null;
 const after=debt+(mode==="borrow"?actual:-actual);
 const cashAfter=g.cash+(mode==="borrow"?actual:-actual);
 const offerAfter=creditOffer({...g,cash:cashAfter,finance:{...(g.finance??initialFinanceState()),loan:after}});
 return {
  actual,
  gate,
  cashAfter,
  debtAfter:after,
  interestBefore:Math.round(debt*offer.interestRate),
  interestAfter:Math.round(after*offer.interestRate),
  ratingBefore:offer.rating,
  ratingAfter:offerAfter.rating,
  rateBefore:offer.interestRate,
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
 const acquired=Boolean((rival as {acquired?:boolean}).acquired);
 const estVal=Math.round(rival.share*1_500_000);
 const cost=Math.round(estVal*0.45);
 const minValuation=Math.round(estVal*1.5);
 const myVal=calculateEnterpriseValuation(g).total;
 const cap=shareCap(g);
 const theoreticalShareGain=Math.round(rival.share*0.75);
 const shareAfter=Math.min(cap,Math.max(0,g.playerShare+theoreticalShareGain));
 const actualShareGain=Math.max(0,Math.round((shareAfter-g.playerShare)*10)/10);
 const capped=actualShareGain<theoreticalShareGain;
 const repBefore=g.reputation;
 const repAfter=Math.min(100,g.reputation+8);
 const repGain=repAfter-repBefore;
 const cashAfter=g.cash-cost;
 const gate=acquired?"Già acquisita":myVal<minValuation?`Richiede valutazione >= ${minValuation.toLocaleString("it-IT")} €`:g.cash<cost?"Fondi insufficienti":null;
 return {rival,acquired,estVal,cost,minValuation,myVal,shareCap:cap,theoreticalShareGain,shareAfter,actualShareGain,capped,repBefore,repAfter,repGain,cashAfter,gate};
}
