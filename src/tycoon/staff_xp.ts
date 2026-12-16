import { seedFromString } from "@/tycoon/engine/foundation";
import { type Staff, type Role } from "@/tycoon/model";

export type VeteranPerk = {
  id: string;
  name: string;
  note: string;
};

export const VETERAN_PERKS: Record<Role, VeteranPerk[]> = {
  operator: [
    { id: "op_zero_waste", name: "Maestro di Linea", note: "Rischio di scarto ridotto quasi a zero." },
    { id: "op_turbo", name: "Cadenza Massima", note: "La linea va il 20% più rapida." },
  ],
  qa: [
    { id: "qa_falcon", name: "Occhio di Falco", note: "La copertura del QC sale di +8." },
    { id: "qa_bulletproof", name: "Audit Blindato", note: "Immune a multe o rilievi delle autorità." },
  ],
  scientist: [
    { id: "sci_breakthrough", name: "Genio Sintetico", note: "Produce +50% scienza a settimana." },
    { id: "sci_de_risk", name: "Preveggenza Molecolare", note: "Rischio di fallimento nei trial dimezzato." },
  ],
  clinical: [
    { id: "clin_fast_track", name: "Fast Track Leader", note: "Le fasi cliniche scorrono il 25% più svelte." },
    { id: "clin_patient_care", name: "Protocollo Perfetto", note: "Eventi avversi durante i trial azzerati." },
  ],
  regulatory: [
    { id: "reg_direct_line", name: "Linea Diretta FDA/EMA", note: "L'autorità approva 2 settimane prima." },
    { id: "reg_ironclad", name: "Dossier Inattaccabile", note: "Probabilità di rinvio del dossier annullata." },
  ],
  commercial: [
    { id: "com_closer", name: "Grande Negoziatore", note: "I contratti pagano il 18% in più." },
    { id: "com_network", name: "Rete Internazionale", note: "Arrivano sempre 4 buste sul tavolo." },
  ],
};

export function xpForSkill(skill: number): number {
  const table = [0, 80, 200, 420, 780, 1300, 2200];
  return table[Math.min(table.length - 1, skill)] ?? 2200;
}

/** Existing cumulative XP scale; veteran titles are recognition, not unimplemented bonuses. */
export function veteranTitle(staff:Staff):VeteranPerk|undefined{
  if(staff.skill<5)return undefined;
  const perks=VETERAN_PERKS[staff.role]??[];
  const previous=staff.veteran;
  const chosen=previous?perks.find(p=>p.id===previous.id):perks[seedFromString(`${staff.id}:${staff.role}:${staff.skill}`)%perks.length];
  const title=previous??chosen;
  return title?{id:title.id,name:title.name,note:"Riconoscimento per l’esperienza raggiunta. Nessun bonus aggiuntivo attivo."}:undefined;
}
export function normalizeStaffProgress(staff:Staff){
  const xp=Number.isFinite(staff.xp)?Math.max(0,staff.xp??0):0;
  staff.xp=Math.min(xpForSkill(6),Math.max(staff.skill>1?xpForSkill(staff.skill-1):0,Math.round(xp)));
  if(staff.veteran||staff.skill>=5)staff.veteran=veteranTitle(staff);
}
export function promoteStaff(staff:Staff):boolean{
  if(staff.skill>=6)return false;
  staff.skill+=1;
  staff.salary=Math.round(staff.salary*1.08);
  staff.morale=Math.min(100,(staff.morale??75)+15);
  normalizeStaffProgress(staff);
  return true;
}
export function grantStaffXP(staff:Staff,amount:number):{leveledUp:boolean;newSkill:number;veteranPerk?:VeteranPerk}{
  normalizeStaffProgress(staff);
  if(!Number.isFinite(amount)||amount<=0||staff.skill>=6)return {leveledUp:false,newSkill:staff.skill};
  staff.xp=Math.min(xpForSkill(6),(staff.xp??0)+Math.round(amount));
  const before=staff.veteran?.id;
  const leveledUp=(staff.xp??0)>=xpForSkill(staff.skill)&&promoteStaff(staff);
  return {leveledUp,newSkill:staff.skill,veteranPerk:staff.veteran?.id!==before?staff.veteran:undefined};
}
export function serviceXP(staff:Staff,fraction:number):number{
  const time=Number.isFinite(fraction)?Math.max(0,Math.min(1,fraction)):0;
  const rate=staff.role==="operator"?24:staff.role==="qa"?18:12;
  return Math.round(rate*time);
}
/** Legacy roles only until their actual service reports are implemented. */
export function grantStaffWorkXP(staff:Staff,roleMatch:boolean){
  return grantStaffXP(staff,roleMatch?12:4);
}
