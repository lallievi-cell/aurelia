import type { Game } from "@/tycoon/model";
import { decisionCash, type EventChoice } from "@/tycoon/events";
import { decisionDeltas } from "@/tycoon/engine/decisionReceipt";

// No settlement, cash posting, random draw, sound or floating queue in a preview.
export function decisionPreview(game:Game,choice:EventChoice){
 const cash=decisionCash(game,choice);
 const cost=choice.cost??0;
 const draft=structuredClone(game);
 draft.cash=cash.balance;
 choice.changes?.(draft);
 const changes=decisionDeltas(game,draft);
 const net=cash.transfer-cost;
 const risk=choice.risk;
 let downside:string|undefined;
 if(risk){
   if(risk.loss)downside=risk.effect+" −"+risk.loss.toLocaleString("it-IT")+" €";
   else if(risk.changes){
     const lost=structuredClone(draft);
     risk.changes(lost);
     const delta=decisionDeltas(draft,lost)[0];
     downside=delta?delta.label+" "+delta.value:"Nessun calo ulteriore";
   }else{
     const scientist=game.staff.find(s=>s.role==="scientist"&&s.skill>=4);
     downside=choice.id==="let_go"&&scientist?"Lascia il campus · "+scientist.name:risk.effect;
   }
 }
 return {
   ...cash,cost,net,missing:cost>0?Math.max(0,cost-game.cash):0,
   changes:changes.filter(c=>c.label!=="Cassa"),
   risk:risk&&{odds:Math.round((1-risk.threshold)*100),downside,loss:risk.loss},
 };
}
