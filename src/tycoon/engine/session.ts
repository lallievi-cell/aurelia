import { deliveryKind, deliverySummary, paymentBreakdown } from "@/tycoon/engine/contractJourney";
import { BALANCE } from "@/tycoon/balance";
import type { CampusGame } from "@/tycoon/engine/scenarioProgress";
import { observedUpgrade } from "@/tycoon/engine/scenarios";
import { canInstall, canUpgradeGear, difficultyProfile, gearDef, gearOperational, installGear, powerReport, roomOnline, upgradeGear, upgradeGearCost, waitingProgram, type Game } from "@/tycoon/model";
export type Speed=1|2|4;
export const weekDurationMs=(speed:Speed)=>BALANCE.session.weekMs/speed;
export function canAdvance(g:Game|null|undefined):g is Game{
  return !!g&&!g.distress?.bankrupt&&!g.pendingDecision&&!waitingProgram(g);
}
export function shouldPauseForDelivery(previous:Game,next:Game){
  return !previous.guideHidden&&previous.stats.batches===0&&next.stats.batches>0;
}
export function shouldPauseForDistress(previous:Game,next:Game):boolean{
  if(!difficultyProfile(next).allowBankruptcy||next.distress?.bankrupt)return false;
  const prevWeeks=previous.distress?.negativeWeeks??0;
  const nextWeeks=next.distress?.negativeWeeks??0;
  return prevWeeks===0&&nextWeeks>=1;
}
export function setGuideHidden(g:Game,hidden:boolean):Game{return {...g,guideHidden:hidden};}
export type IntroUpgrade={id:"speed"|"quality"; title:string;description:string;cost:number;roomId:string;index:number;blocked:string|null};
export function introUpgrades(g:CampusGame):IntroUpgrade[]{
  // Loading a save after delivery four can mark the tutorial as over. The
  // first campus still needs a real upgrade, even if the player waited.
  const delayed=g.firstImprovement==="legacy"&&g.scenario?.id==="officina"&&
    !g.scenario.upgraded&&!observedUpgrade(g);
  if(g.stats.batches===0||(g.firstImprovement&&!delayed))return [];
  const choices:IntroUpgrade[]=[];
  const pilot=g.rooms.find(r=>r.type==="pilot");
  if(pilot&&!pilot.slots.some(s=>s.item?.defId==="filtro-pilota")){
    const index=pilot.slots.findIndex(s=>!s.item);
    if(index>=0){
      const def=gearDef("filtro-pilota"),power=powerReport(g);
      const blocked=canInstall(g,pilot.id,index,def.id)||(!roomOnline(g,pilot)||pilot.halt>0?"Prima rendi operativa la stanza.":power.demand+def.kw>power.supply?"Serve più energia.":null);
      choices.push({id:"speed",title:"Più velocità",description:"Installa un filtro: accorcia la lavorazione e libera prima la linea. Usa 2 kW.",cost:def.cost,roomId:pilot.id,index,blocked});
    }
  }
  const qc=g.rooms.find(r=>r.type==="qc"&&r.slots.some(s=>s.item?.defId==="bilancia"&&s.item.level===1));
  if(qc){
    const index=qc.slots.findIndex(s=>s.item?.defId==="bilancia"&&s.item.level===1);
    const blocked=canUpgradeGear(g,qc.id,index)||(!gearOperational(g,qc.id,index)?"Prima rendi operativo il controllo.":null);
    choices.push({id:"quality",title:"Più affidabilità",description:"Calibra gli strumenti: meno scarti e più capacità di controllo con analisti sufficienti.",cost:upgradeGearCost(qc.slots[index]!.item!),roomId:qc.id,index,blocked});
  }
  return choices;
}
export function buyIntroUpgrade(g:Game,id:IntroUpgrade["id"]):Game|string{
  const choice=introUpgrades(g).find(c=>c.id===id);
  if(!choice)return "Miglioramento non disponibile.";
  if(choice.blocked)return choice.blocked;
  return id==="speed"?installGear(g,choice.roomId,choice.index,"filtro-pilota"):upgradeGear(g,choice.roomId,choice.index);
}

/** A presentation receipt for a genuinely observed first delivery. Never replay a loaded save. */
export type FirstDeliveryMilestone={week:number;lots:number;clients:string[];paid:number;deferred:number;advance?:number;unknown?:number};
export function firstDeliveryMilestone(previous:{week:number;batches:number}|null,g:Game):FirstDeliveryMilestone|null{
 const report=g.productionReport;
 if(!previous||previous.batches!==0||g.stats.batches<=0||g.week<=previous.week||g.guideHidden||report?.week!==g.week||!report.deliveries.length)return null;
 const {lots,paid,terms}=deliverySummary(g);
 const orders=lots.filter(l=>deliveryKind(l)!=="stock");
 if(!orders.length)return null;
 // Preserve the historic face value for old certificates. Only classify the
 // balance as due when the engine recorded the amount already advanced.
 const {advance,due,unknown}=paymentBreakdown(orders);
 const split=terms>unknown ? {deferred:due,advance,...(unknown?{unknown}:{})} : {deferred:terms};
 return {week:report.week,lots:orders.length,clients:[...new Set(orders.map(d=>d.client))],paid,...split};
}
