import { BRANCH_LABEL, type TechId } from "@/tycoon/model";
import type { technologyOverview } from "@/tycoon/engine/technologyOverview";

// Catalogue groups are independent from the historical atlas lanes and save IDs.
export const TECHNOLOGY_AREAS = [
  "Produzione", "Qualità", "Ricerca e sviluppo", "Logistica",
  "Personale", "Infrastrutture", "Commerciale",
] as const;
export type TechnologyArea = typeof TECHNOLOGY_AREAS[number];
export const technologyArea: Record<TechId, TechnologyArea> = {
  "rete-campus":"Infrastrutture", "interventi-coordinati":"Infrastrutture",
  campioni:"Qualità", rapida:"Qualità", affidabilita:"Qualità", movimentazione:"Logistica",
  selezione:"Personale", pause:"Personale", turni:"Produzione", specializzazione:"Personale", modulare:"Produzione", reattore50:"Produzione", classeC:"Produzione", scaleup:"Produzione",
  asettico:"Produzione", continuo:"Produzione",
  gmp:"Qualità", analitica:"Qualità", stabilita:"Qualità",
  ideazione:"Ricerca e sviluppo", prototipi:"Ricerca e sviluppo", "sviluppo-prodotto":"Ricerca e sviluppo", memoria:"Ricerca e sviluppo", scoperta:"Ricerca e sviluppo", preclinica:"Ricerca e sviluppo", brevetti:"Ricerca e sviluppo",
  clinica1:"Ricerca e sviluppo", clinica2:"Ricerca e sviluppo", clinica3:"Ricerca e sviluppo",
  affari:"Ricerca e sviluppo", piattaforma:"Ricerca e sviluppo",
  ricevimento:"Logistica",  acquisti:"Logistica", freddo:"Logistica", packaging:"Logistica",
  benessere:"Personale", recupero:"Personale", socialita:"Personale", tutoraggio:"Personale", didattica:"Personale", formazione:"Personale", monitoraggio:"Infrastrutture", riserva:"Infrastrutture", manutenzione:"Infrastrutture", utilities:"Infrastrutture", acque:"Infrastrutture",
  rinnovi:"Commerciale", partnership:"Commerciale", commerciale:"Commerciale", licenze:"Commerciale", lancio:"Commerciale",
};
type Row = ReturnType<typeof technologyOverview>["rows"][number];
const normalize = (s:string) => s.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("it").trim();

export function matchesTechnology(row:Row, query:string) {
  const {tech, opens}=row;
  const text=[tech.name,tech.blurb,technologyArea[tech.id],BRANCH_LABEL[tech.branch],...opens].join(" ");
  return normalize(text).includes(normalize(query));
}
