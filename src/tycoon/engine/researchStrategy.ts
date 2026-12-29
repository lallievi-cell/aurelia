import {researchDossier} from "@/tycoon/engine/researchDossier";
import {type Game} from "@/tycoon/model";
/** Alternatives are mutually exclusive per project, not a financial forecast. */
export function researchStrategy(g:Game){
 const projects=g.pipeline.filter(p=>!["failed","launched","licensed"].includes(p.stage)).map(program=>{
  const d=researchDossier(g,program);
  const advance=program.waiting&&d.step?{
   stage:d.step.stage,cost:d.cost,materials:d.vialCost,total:d.total,
   cashAfterSuccess:d.cashAfterSuccess,risk:d.risk,
   cashAfterFailure:d.cashAfterFailure,
   blocked:d.gate??(program.stage==="dossier"&&d.authorities.every(a=>a.block)?"Nessuna autorità disponibile.":null),
  }:null;
  const license=d.canLicense&&d.licensePayment!==null?{payment:d.licensePayment,cashAfter:g.cash+d.licensePayment,blocked:d.licenseBlock}:null;
  return {program,advance,license,launch:program.stage==="approved",ready:!!(advance&&!advance.blocked||license&&!license.blocked||program.stage==="approved")};
 });
 return {cash:g.cash,projects,ready:projects.filter(p=>p.ready).length};
}
