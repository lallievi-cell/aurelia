import {creditOffer,investmentGate,type Game} from "@/tycoon/model";
import {roundEquityPercent,dilutedFounderOwnership,type InvestmentRound} from "@/tycoon/finance";
export function debtPreview(g:Game,mode:"borrow"|"repay",amount:number){
 const debt=g.finance?.loan??0,offer=creditOffer(g),valid=Number.isSafeInteger(amount)&&amount>0;
 const actual=valid?(mode==="repay"?Math.min(debt,amount):amount):0;
 const gate=!valid?"Importo non valido":mode==="borrow"&&debt+actual>offer.maxLoan?"Fido insufficiente":mode==="repay"&&debt<=0?"Nessun debito":mode==="repay"&&g.cash<actual?"Cassa insufficiente":null;
 const after=debt+(mode==="borrow"?actual:-actual);
 return {actual,gate,cashAfter:g.cash+(mode==="borrow"?actual:-actual),debtAfter:after,interestBefore:Math.round(debt*offer.interestRate),interestAfter:Math.round(after*offer.interestRate)};
}
export function equityPreview(g:Game,round:InvestmentRound){
 const ownership=g.finance?.equityOwned??100,percent=roundEquityPercent(round);
 return {ownership,after:dilutedFounderOwnership(ownership,percent),cashAfter:g.cash+round.cashRaised,gate:investmentGate(g,round)};
}
