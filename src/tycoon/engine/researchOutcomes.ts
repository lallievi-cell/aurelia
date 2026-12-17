import type {Program,Stage,Product} from "@/tycoon/model";
export type ResearchOutcomeKind="failed"|"returned"|"approved"|"licensed"|"launched";
export type ResearchOutcome={id:string;code:string;from:Stage;to:Stage;kind:ResearchOutcomeKind;week:number;authority:string|null;indication:string;modality:Program["modality"];product:Pick<Product,"price"|"patentLeft">|null};
export const RESEARCH_OUTCOME_LABEL:Record<ResearchOutcomeKind,string>={failed:"Sviluppo interrotto",returned:"Dossier da rivedere",approved:"Autorizzazione ottenuta",licensed:"Licenza concessa",launched:"Farmaco in commercio"};
/** Only observed transitions. Do not invent clinical reasons or replay saved terminal states. */
export function researchOutcomes(before:readonly Program[],after:readonly Program[],week:number,products:readonly Product[]=[]):ResearchOutcome[]{
 const old=new Map(before.map(p=>[p.id,p]));
 return after.flatMap((p):ResearchOutcome[]=>{
  const prev=old.get(p.id);if(!prev||prev.stage===p.stage)return [];
  const kind:ResearchOutcomeKind|null=p.stage==="failed"?"failed":p.stage==="licensed"?"licensed":p.stage==="launched"?"launched":p.stage==="approved"?"approved":prev.stage==="review"&&p.stage==="dossier"?"returned":null;
  if(!kind)return [];
  const product=kind==="launched"?products.find(d=>d.code===p.code):undefined;
  return [{id:p.id,code:p.code,from:prev.stage,to:p.stage,kind,week,authority:p.authority??prev.authority??null,indication:p.indication,modality:p.modality??"chimica",product:product?{price:product.price,patentLeft:product.patentLeft}:null}];
 });
}
export function outcomeTone(kind:ResearchOutcomeKind):"warning"|"success"{return kind==="failed"||kind==="returned"?"warning":"success";}
