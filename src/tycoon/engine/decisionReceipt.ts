import type { Game } from "@/tycoon/model";

export type DecisionDelta={label:string;value:string;good:boolean};
export const signed=(n:number)=>n.toLocaleString("it-IT",{signDisplay:"always",useGrouping:true,maximumFractionDigits:2});

// Both the comparison and the receipt measure effective changes, including caps.
export function decisionDeltas(before:Game,after:Game){
 const changes:DecisionDelta[]=[];
 function change(label:string,value:number,suffix="",expense=false){
  if(Math.abs(value)>=.005)changes.push({label,value:signed(value)+suffix,good:expense?value<0:value>0});
 }
 function shareChange(label:string,delta:number,rival=false){
  change(label,delta,Math.abs(delta)===1?" punto":" punti",rival);
 }
 change("Cassa",after.cash-before.cash," €");
 change("Qualità",after.quality-before.quality);
 change("Reputazione",after.reputation-before.reputation);
 change("Conoscenza",after.science-before.science);
 shareChange("Quota di mercato",after.playerShare-before.playerShare);
 change("Personale",after.staff.length-before.staff.length);
 change("Lotti",after.stats.batches-before.stats.batches);
 change("Principio attivo",after.api-before.api);
 change("Solvente",after.solvent-before.solvent);
 change("Eccipiente",after.eccipient-before.eccipient);
 for(const client of after.clients){
   const old=before.clients.find(c=>c.id===client.id);
   if(old)change("Fiducia "+client.name,client.trust-old.trust);
 }
 for(const job of after.jobs){
   const old=before.jobs.find(j=>j.id===job.id);
   if(old)change("Tempo per "+job.client,job.due-old.due," sett.");
 }
 for(const rival of after.rivals){
   const old=before.rivals.find(r=>r.id===rival.id);
   if(old)shareChange("Quota "+rival.name,rival.share-old.share,true);
 }
 if(after.partnership&&before.partnership)change("Tempo per l’accordo",after.partnership.dueWeek-before.partnership.dueWeek," sett.");
 for(const room of after.rooms){
   if(room.type!=="power")continue;
   const old=before.rooms.find(r=>r.id===room.id);
   change("Carica di riserva",(room.reserveCharge??0)-(old?.reserveCharge??0)," unità");
 }
 for(const product of after.products){
   const old=before.products.find(p=>p.id===product.id);
   if(old)change("Scorte "+product.code,(product.stock??0)-(old.stock??0)," unità");
 }
 // Compare the same people. A departure must not be reported as a change of morale.
 const staff=new Map(before.staff.map(s=>[s.id,s]));
 let morale=0,energy=0,count=0;
 for(const member of after.staff){
   const old=staff.get(member.id);
   if(!old)continue;
   count++;
   morale+=(member.morale??75)-(old.morale??75);
   energy+=(member.energy??80)-(old.energy??80);
   change("Stipendio "+member.name,member.salary-old.salary," €/sett.",true);
 }
 if(count){
   change("Morale medio",morale/count);
   change("Energia media",energy/count);
 }
 return changes;
}

// A saved receipt refers only to the committed states. Never reroll for the diary.
export function decisionReceipt(before:Game,after:Game){
 const result=after.log[0]!;
 return {
  message:result.text,
  detail:decisionDeltas(before,after).map(c=>c.label+" "+c.value).join(" · ")||"Cassa invariata",
  tone:result.tone==="bad"?"warning" as const:result.tone==="good"?"success" as const:"info" as const
 };
}
