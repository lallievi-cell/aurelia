import {reviewDuration,AUTHORITIES,NEXT_STAGE,capOf,hasGear,hasTech,labPace,licenseValue,matPrice,researchCost,researchGate,trialRisk,type Game,type Program} from "@/tycoon/model";
/** Preview command constraints without executing a command or consuming RNG. */
export function projectAdvanceGate(g:Game,p:Program){
 const gate=researchGate(g,p);
 if(gate)return gate;
 if(!p.waiting||(p.modality??"chimica")!=="biologico"||!(p.stage==="phase1"||p.stage==="phase2")||g.vials>=4)return null;
 if(!g.autoBuy)return "Servono 4 flaconi. Comprali o accendi il riordino.";
 if(capOf(g,"vials")<4)return "Lo scaffale flaconi non regge 4 pezzi.";
 return g.cash<researchCost(g,p)+(4-g.vials)*matPrice(g,"vials")?"Cassa insufficiente per passaggio e flaconi.":null;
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
 const licenseBlock=canLicense&&!hasTech(g,"licenze")?"Sblocca la tecnologia Licensing.":null;
 const authorities=AUTHORITIES.map(a=>({...a,duration:reviewDuration(g,a.weeks),block:gate??(a.id==="fda"&&!hasGear(g,"serial")?"La FDA chiede la serializzazione.":null)}));
 const total=cost+vialCost;
 const cashAfterSuccess=g.cash-total;
 const cashAfterFailure=risk>0?g.cash-Math.round(cost*.35)-vialCost:null;
 return {pace,step,cost,risk,gate,total,cashAfterSuccess,cashAfterFailure,requiresVials,missing,vialCost,canPush,pushBlock,canLicense,licenseBlock,licensePayment:canLicense?licenseValue(p,g):null,authorities};
}
