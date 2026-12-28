import type { Game } from "@/tycoon/model";

// Compare committed states only. In particular, never replay a choice to obtain its outcome.
export function decisionReceipt(before:Game,after:Game){
 const result=after.log[0]!;
 const amounts:string[]=[];
 function change(label:string,value:number,suffix=""){
  if(value)amounts.push(label+" "+value.toLocaleString("it-IT",{signDisplay:"always"})+suffix);
 }
 change("Cassa",after.cash-before.cash," €");
 change("Qualità",after.quality-before.quality);
 change("Reputazione",after.reputation-before.reputation);
 change("Conoscenza",after.science-before.science);
 change("Quota",after.playerShare-before.playerShare," pp");
 change("Personale",after.staff.length-before.staff.length);
 change("Lotti",after.stats.batches-before.stats.batches);
 change("API",after.api-before.api);
 change("Solvente",after.solvent-before.solvent);
 change("Eccipiente",after.eccipient-before.eccipient);
 return {
  message:result.text,
  detail:amounts.join(" · ")||"Cassa invariata",
  tone:result.tone==="bad"?"warning" as const:result.tone==="good"?"success" as const:"info" as const
 };
}
