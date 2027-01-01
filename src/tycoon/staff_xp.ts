import { seedFromString } from "@/tycoon/engine/foundation";
import { type Staff, type Role } from "@/tycoon/model";

export type VeteranPerk = {
  id: string;
  name: string;
  note: string;
};

// Perks persist by id. Older saves also contain obsolete display strings.
export const VETERAN_PERKS = {
  operator: [
    { id: "op_zero_waste", name: "Mano sicura", note: "Sulla sua linea il rischio di scarto scende di 2 punti percentuali, fino al minimo del 2%." },
    { id: "op_turbo", name: "Ritmo di squadra", note: "La sua linea lavora il 2% più in fretta. La capacità del controllo qualità resta invariata." },
  ],
  qa: [
    { id: "qa_falcon", name: "Occhio di falco", note: "Con un laboratorio di controllo attivo, la copertura qualità aumenta di 2 punti, fino a 100." },
    { id: "qa_bulletproof", name: "Verifiche in ordine", note: "Se un’ispezione ferma le linee per scarsa qualità, la multa scende da 80.000 a 40.000 €." },
  ],
  scientist: [
    { id: "sci_breakthrough", name: "Intuito", note: "Il suo laboratorio genera il 10% di conoscenza in più quando non segue progetti o idee." },
    { id: "sci_de_risk", name: "Ricerca prudente", note: "Con un Banco chimico attivo, il rischio di fallire una fase clinica scende del 10% del suo valore, fino al minimo del 3%." },
  ],
  clinical: [
    { id: "clin_fast_track", name: "Studi rapidi", note: "Nella sua unità le fasi cliniche avanzano il 10% più in fretta." },
    { id: "clin_patient_care", name: "Cura dei pazienti", note: "Nella sua unità il rischio di fallire una fase scende di 2 punti percentuali, fino al minimo del 3%." },
  ],
  regulatory: [
    { id: "reg_direct_line", name: "Contatti diretti", note: "Quando invii una domanda, l’esame dura una settimana in meno, con un minimo di 3 settimane." },
    { id: "reg_ironclad", name: "Documenti pronti", note: "Con l’Archivio dossier attivo, la preparazione della domanda avanza il 12% più in fretta." },
  ],
  commercial: [
    { id: "com_closer", name: "Abile nelle trattative", note: "In Sala contratti aggiunge il 4% del compenso base alle nuove offerte. Quelle già ricevute restano invariate." },
    { id: "com_network", name: "Rete di contatti", note: "La Sala contratti può contenere 5 offerte invece di 4. Le nuove arrivano al rinnovo delle offerte." },
  ],
} as const satisfies Record<Role, readonly VeteranPerk[]>;

export type VeteranId = (typeof VETERAN_PERKS)[Role][number]["id"];

export function veteranPerk(s:Staff) {
  return s.skill >= 5 && s.veteran
    ? VETERAN_PERKS[s.role].find(p => p.id === s.veteran?.id)
    : undefined;
}

export function xpForSkill(skill: number): number {
  const table = [0, 80, 200, 420, 780, 1300, 2200];
  return table[Math.min(table.length - 1, skill)] ?? 2200;
}

export function grantStaffWorkXP(staff: Staff, roleMatch: boolean): { leveledUp: boolean; newSkill: number; veteranPerk?: VeteranPerk } {
  // ensure staff has xp and morale fields
  const s = staff as Staff & { xp?: number; morale?: number; veteran?: VeteranPerk };
  s.xp = (s.xp ?? 0) + (roleMatch ? 12 : 4);
  s.morale = Math.max(0, Math.min(100, s.morale ?? 75));

  const needed = xpForSkill(s.skill);
  if (s.xp >= needed && s.skill < 6) {
    s.skill += 1;
    s.salary = Math.round(s.salary * 1.08);
    s.morale = Math.min(100, s.morale + 15);

    let perk: VeteranPerk | undefined;
    if (s.skill >= 5 && !s.veteran) {
      const perks = VETERAN_PERKS[s.role] || [];
      perk = perks[seedFromString(`${s.id}:${s.role}:${s.skill}`) % perks.length];
      s.veteran = perk;
    }
    return { leveledUp: true, newSkill: s.skill, veteranPerk: perk };
  }

  return { leveledUp: false, newSkill: s.skill };
}
