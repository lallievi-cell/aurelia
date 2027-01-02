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
  automazione:"Produzione", flessibili:"Produzione", asettico:"Produzione", continuo:"Produzione",
  gmp:"Qualità", analitica:"Qualità", stabilita:"Qualità", specialistiche:"Qualità",
  ideazione:"Ricerca e sviluppo", prototipi:"Ricerca e sviluppo", "sviluppo-prodotto":"Ricerca e sviluppo", "scenari-mercato":"Ricerca e sviluppo", memoria:"Ricerca e sviluppo", scoperta:"Ricerca e sviluppo", preclinica:"Ricerca e sviluppo", brevetti:"Ricerca e sviluppo",
  clinica1:"Ricerca e sviluppo", clinica2:"Ricerca e sviluppo", clinica3:"Ricerca e sviluppo",
  affari:"Ricerca e sviluppo", piattaforma:"Ricerca e sviluppo",
  ricevimento:"Logistica",  acquisti:"Logistica", freddo:"Logistica", packaging:"Logistica",
  benessere:"Personale", recupero:"Personale", socialita:"Personale", tutoraggio:"Personale", didattica:"Personale", formazione:"Personale", monitoraggio:"Infrastrutture", riserva:"Infrastrutture", manutenzione:"Infrastrutture", utilities:"Infrastrutture", acque:"Infrastrutture",
  rinnovi:"Commerciale", partnership:"Commerciale", commerciale:"Commerciale", licenze:"Commerciale", lancio:"Commerciale",
};
type Row = ReturnType<typeof technologyOverview>["rows"][number];
const normalize = (s:string) => s.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("it").trim();

const TECH_KEYWORDS: Partial<Record<TechId, string[]>> = {
  automazione: ["accelerare la produzione", "linea piu veloce", "produrre piu in fretta", "supervisione", "supervisionare", "segnale", "aiutare la linea"],
  flessibili: ["cambio automatico", "cambiare ordine", "cambio lotto", "prossimo ordine", "dopo la consegna", "delegare i cambi", "priorita manuale", "proteggi le scadenze", "solo urgenze"],
  commerciale: ["piu offerte", "piu ordini", "vendite", "piu clienti"],
  selezione: ["assumere", "assunzioni", "assumi", "nuove persone", "candidati"],
  classeC: ["grandi ordini", "produzione industriale", "scala industriale", "linea grande"],
  affari: ["documenti", "invio domanda", "dossier", "autorita", "autorizzazione"],
  packaging: ["confezioni", "scatole", "spedizioni", "packaging"],
  gmp: ["norme di produzione", "come aumentare la qualita", "come migliorare la qualita"],
  manutenzione: ["riparazione", "riparazioni", "guasto", "guasti", "officina", "usura", "fermo linea"],
  "interventi-coordinati": ["riparazione", "riparazioni", "guasto", "guasti", "due guasti", "officina", "giro doppio"],
  analitica: ["meno scarti", "scarti", "controllo qualita", "difetti", "hplc"],
  affidabilita: ["meno scarti", "scarti", "affidabilita", "qualita", "errori"],
  stabilita: ["meno scarti", "scarti", "qualita", "conservazione"],
  specialistiche: ["coda qc", "ordini specialistici", "due controlli", "controlli in parallelo", "analista", "verifiche in coda"],
  rapida: ["controllo veloce", "coda qc", "rilascio rapido", "meno attesa"],
  piattaforma: ["secondo progetto", "due progetti", "piu progetti", "parallelo", "pipeline"],
  clinica1: ["pharmacy", "farmacia", "farmacia clinica", "unita fase 1", "fase i", "primo farmaco", "brevetto"],
  clinica2: ["unit dose", "magazzino imp", "fase ii", "trial clinici", "farmaco", "pazienti"],
  clinica3: ["fase iii", "trial clinici", "farmaco", "approvazione"],
  scoperta: ["lead", "come fare ricerca", "generare conoscenza", "primo farmaco", "laboratorio ricerca", "molecole", "conoscenza", "punti conoscenza"],
  "scenari-mercato": ["previsioni", "prevedere la domanda", "confronto prezzi", "studio sviluppo prodotti", "vendite", "simulazione", "clienti"],
  ideazione: ["nuove idee", "progetti", "lavagna", "molecole"],
  licenze: ["vendere brevetto", "cedere progetto", "incassare ricerca", "licensing"],
  lancio: ["vendere farmaco", "farmaco proprio", "fda", "serializzazione", "mercato"],
  utilities: ["corrente", "blackout", "energia", "potenza", "trasformatore"],
  riserva: ["corrente", "blackout", "energia", "batteria", "accumulatore"],
  "rete-campus": ["corrente", "blackout", "energia", "riserva condivisa", "picchi"],
  pause: ["stanchezza", "affaticamento", "morale", "riposo", "pausa", "stress"],
  benessere: ["stanchezza", "affaticamento", "morale", "riposo", "pausa", "stress"],
  recupero: ["stanchezza", "affaticamento", "morale", "riposo", "pausa", "stress"],
  socialita: ["stanchezza", "affaticamento", "morale", "riposo", "pausa", "stress"],
  formazione: ["competenze", "corso", "livello staff", "migliorare personale", "aula"],
  didattica: ["competenze", "corso", "livello staff", "migliorare personale", "aula"],
  tutoraggio: ["competenze", "corso", "livello staff", "migliorare personale", "aula"],
  ricevimento: ["scorte", "magazzino", "materie prime", "arrivi", "flaconi", "catena del freddo"],
  acquisti: ["scorte", "magazzino", "materie prime", "arrivi", "flaconi", "catena del freddo"],
  freddo: ["scorte", "magazzino", "materie prime", "arrivi", "flaconi", "catena del freddo"],
  movimentazione: ["scorte", "magazzino", "materie prime", "arrivi", "flaconi", "catena del freddo"],
};

export function matchesTechnology(row:Row, query:string) {
  const q=normalize(query);
  if(!q)return true;
  const {tech, opens}=row;
  const haystack=normalize([
    tech.name,
    tech.blurb,
    technologyArea[tech.id],
    BRANCH_LABEL[tech.branch],
    ...opens,
    ...(TECH_KEYWORDS[tech.id]??[]),
  ].join(" "));
  if(haystack.includes(q))return true;
  const tokens=q.split(/\s+/).filter(Boolean);
  return tokens.length>1&&tokens.every(t=>haystack.includes(t));
}
