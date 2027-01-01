import {reviewDuration,AUTHORITIES,NEXT_STAGE,authorityBlock,hasTech,techDef,labPace,licenseValue,matPrice,researchCost,researchGate,trialRisk,type Game,type Program} from "@/tycoon/model";
/** Preview command constraints without executing a command or consuming RNG. */
export function projectAdvanceGate(g:Game,p:Program){
 return researchGate(g,p);
}
export function researchDossier(g:Game,p:Program){
 const pace=labPace(g,p),step=NEXT_STAGE[p.stage],cost=researchCost(g,p),risk=trialRisk(g,p);
 const requiresVials=p.waiting&&(p.modality??"chimica")==="biologico"&&(p.stage==="phase1"||p.stage==="phase2");
 const missing=requiresVials?Math.max(0,4-g.vials):0;
 const vialCost=missing&&g.autoBuy?missing*matPrice(g,"vials"):0;
 const gate=projectAdvanceGate(g,p);
 const canPush=!p.waiting&&["discovery","lead","preclinical","dossier"].includes(p.stage);
 const pushBlock=canPush?(pace.speed<=0?pace.text:g.science<4?"Servono 4 punti conoscenza.":null):null;
 const canLicense=p.patented&&!["failed","launched","licensed","approved"].includes(p.stage);
 const licenseBlock=canLicense&&!hasTech(g,"licenze")?`Sblocca la tecnologia ${techDef("licenze").name}.`:null;
 const authorities=AUTHORITIES.map(a=>({...a,duration:reviewDuration(g,a.weeks),block:gate??authorityBlock(g,a.id)}));
 const total=cost+vialCost;
 const cashAfterSuccess=g.cash-total;
 const cashAfterFailure=risk>0?g.cash-Math.round(cost*.35)-vialCost:null;
 return {pace,step,cost,risk,gate,total,cashAfterSuccess,cashAfterFailure,requiresVials,missing,vialCost,canPush,pushBlock,canLicense,licenseBlock,licensePayment:canLicense?licenseValue(p,g):null,authorities};
}

/** Remaining decisions only, assuming success at each step. No previews of future RNG. */
export function remainingStudy(g:Game, p:Program){
 let cost=0, vials=0;
 for(let stage=p.stage, step=NEXT_STAGE[stage];step;step=NEXT_STAGE[stage]){
   cost+=researchCost(g,{...p,stage});
   if(p.modality==="biologico"&&(stage==="phase1"||stage==="phase2"))vials+=4;
   stage=step.stage;
 }
 return {cost,vials};
}
