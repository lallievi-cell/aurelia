import type { Role, Staff, Trait } from "@/tycoon/model";

/** One source of truth for role-specific effect magnitudes and player explanations. */
export const TRAIT_EFFECT={
  preciseOperator:.012,preciseQA:.008,preciseRegulatory:.03,
  fastOperator:1.05,fastFatigue:1.10,calmQAFatigue:.85,
  curiousKnowledge:1.15,curiousProject:1.08,preciseProject:1.12,
  calmClinical:.015,clearClinical:1.06,clearRegulatory:1.10,
  negotiatorPay:.02,negotiatorTrust:1,clearCommercialTrust:2
} as const;
const NOTES:Partial<Record<Role,Partial<Record<Trait,string>>>>={
  operator:{preciso:"Riduce il rischio di scarto di 1,2 punti percentuali sui lotti a cui lavora.",svelto:"Linea +5% di velocità quando lavora; consuma il 10% di energia in più."},
  qa:{preciso:"Riduce il rischio di scarto di 0,8 punti percentuali sui lotti che controlla.",calmo:"Consuma il 15% di energia in meno durante il controllo qualità."},
  scientist:{curioso:"Produce il 15% di conoscenza in più; progetti di ricerca e preclinica +8%.",preciso:"Fa avanzare i progetti di scoperta e lead del 12% più rapidamente."},
  clinical:{calmo:"Riduce il rischio clinico di 1,5 punti percentuali nella fase pertinente.",chiaro:"Fasi cliniche I e II +6% di velocità."},
  regulatory:{preciso:"Aumenta di 3 punti percentuali la probabilità di approvazione.",chiaro:"Preparazione del dossier +10% di velocità."},
  commercial:{negoziatore:"Nuove offerte: +2 punti percentuali al moltiplicatore del compenso; +1 fiducia per contratti senza scarti.",chiaro:"Guadagna 2 punti di fiducia aggiuntivi per contratti completati senza scarti."}
};
export function traitDescription(staff:Pick<Staff,"role"|"trait">):string{
  return NOTES[staff.role]?.[staff.trait]??"Tratto personale: nessun effetto attivo per questo ruolo.";
}
export function traitFatigue(staff:Pick<Staff,"role">&Partial<Pick<Staff,"trait">>):number{
  return staff.role==="operator"&&staff.trait==="svelto"?TRAIT_EFFECT.fastFatigue:staff.role==="qa"&&staff.trait==="calmo"?TRAIT_EFFECT.calmQAFatigue:1;
}
export function researchTraitFactor(staff:Pick<Staff,"role"|"trait">,kind:"knowledge"|"project"):number{
  if(staff.role!=="scientist")return 1;
  if(staff.trait==="curioso")return kind==="knowledge"?TRAIT_EFFECT.curiousKnowledge:TRAIT_EFFECT.curiousProject;
  return staff.trait==="preciso"&&kind==="project"?TRAIT_EFFECT.preciseProject:1;
}
export type LotTraitEvidence={operator:boolean;qa:boolean};
export function precisionRiskReduction(evidence:LotTraitEvidence):number{
  return (evidence.operator?TRAIT_EFFECT.preciseOperator:0)+(evidence.qa?TRAIT_EFFECT.preciseQA:0);
}
export function commercialTrustBonus(staff:readonly Pick<Staff,"role"|"trait">[]):number{
  return Math.max(0,...staff.filter(s=>s.role==="commercial").map(s=>s.trait==="chiaro"?TRAIT_EFFECT.clearCommercialTrust:s.trait==="negoziatore"?TRAIT_EFFECT.negotiatorTrust:0));
}
