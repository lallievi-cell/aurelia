import { powerReport, type Game } from "@/tycoon/model";

export type CampusAnnouncement = {
  id: string;
  text: string;
  tone: "info" | "good" | "bad";
  when?: (g: Game) => boolean;
};

/**
 * Brevi annunci stile "radio di campus" (Two Point), non modali e in tono
 * italiano caldo e ironico. Nessun riferimento al vecchio brand Aurelia.
 */
export const CAMPUS_ANNOUNCEMENTS: readonly CampusAnnouncement[] = [
  // Contestuali ai sistemi M4–M5.3
  {
    id: "ctx_partnership_active",
    text: "Altoparlante: in Sala incontri è scattato il caffè d’onore per la partnership attiva. Puntualità e lotti puliti!",
    tone: "good",
    when: (g) => g.partnership?.status === "active",
  },
  {
    id: "ctx_arcade",
    text: "Radio campus: nuovo record al cabinato della Sala giochi. Il reparto QC chiede la rivincita in pausa pranzo.",
    tone: "good",
    when: (g) => g.rooms.some((r) => r.type === "arcade"),
  },
  {
    id: "ctx_cafe",
    text: "Avviso olfattivo: profumo di espresso appena macinato in Caffetteria. Code previste tra le 10:00 e le 10:15.",
    tone: "info",
    when: (g) => g.rooms.some((r) => r.type === "cafe"),
  },
  {
    id: "ctx_wellness",
    text: "Centro benessere: una seduta prenotata oggi vale due pause improvvisate domani. Schiene felici, lotti precisi.",
    tone: "good",
    when: (g) => g.rooms.some((r) => r.type === "wellness"),
  },
  {
    id: "ctx_proto",
    text: "Dal Laboratorio di prototipazione: due modellini a confronto sulla scrivania e zero litigi. Per ora.",
    tone: "info",
    when: (g) => g.rooms.some((r) => r.type === "proto"),
  },
  {
    id: "ctx_devstudio",
    text: "Studio sviluppo prodotti: i grafici di mercato oggi puntano in alto. Ottimismo moderato e caffè lungo.",
    tone: "good",
    when: (g) => g.rooms.some((r) => r.type === "devstudio"),
  },
  {
    id: "ctx_product_stockout",
    text: "Allerta scaffali: un farmaco proprio è rimasto a secco! Controlla Produzione interna o attiva il terzista.",
    tone: "bad",
    when: (g) => g.products.some((p) => (p.stockoutWeeks ?? 0) >= 1 && (p.stock ?? 0) === 0),
  },
  {
    id: "ctx_product_live",
    text: "Bollettino commerciale: le nostre scatole col marchio del campus girano bene in farmacia. Scorte sotto controllo!",
    tone: "good",
    when: (g) => g.products.length > 0 && g.products.every((p) => (p.stock ?? 0) > 0),
  },
  {
    id: "ctx_workshop",
    text: "Officina manutenzione: chiavi inglesi lucidate e guarnizioni di scorta in ordine. Le linee ringraziano.",
    tone: "info",
    when: (g) => g.rooms.some((r) => r.type === "workshop"),
  },
  {
    id: "ctx_qc_rapid",
    text: "Controllo qualità: la corsia rapida fila liscia sugli ordini standard. Ricorda gli specialistici sulle bilance!",
    tone: "info",
    when: (g) =>
      g.rooms.some(
        (r) =>
          r.type === "qc" &&
          r.slots.some((s) => s.item?.defId === "analizzatore-rapido" || s.item?.defId === "autoverifica"),
      ),
  },
  {
    id: "ctx_power_tight",
    text: "Centralina elettrica: i contatori fischiano allegramente. Valuta un generatore o l’accumulatore di riserva.",
    tone: "bad",
    when: (g) => {
      const pr = powerReport(g);
      return pr.demand > 0 && pr.supply - pr.demand <= 1;
    },
  },
  {
    id: "ctx_warehouse_dock",
    text: "Magazzino: finestre di scarico ordinate e bancali allineati al millimetro. Un piccolo capolavoro logistico.",
    tone: "good",
    when: (g) =>
      g.rooms.some(
        (r) => r.type === "warehouse" && r.slots.some((s) => s.item?.defId === "pianificatore"),
      ),
  },
  // Annunci generali del campus
  {
    id: "gen_badges",
    text: "Ricorda: i badge vanno portati al collo, non sul cruscotto del transpallet. Grazie dalla direzione.",
    tone: "info",
  },
  {
    id: "gen_plants",
    text: "Ringraziamento del giorno: chi ha innaffiato le piante in corridoio merita un applauso (e zero scarti).",
    tone: "good",
  },
  {
    id: "gen_clipboard",
    text: "Oggetti smarriti: trovata una cartellina blu con tre diagrammi misteriosi e il disegno di un gatto in camice.",
    tone: "info",
  },
  {
    id: "gen_gloves",
    text: "Consiglio pratico: i guanti blu non sono guanti da giardino. Anche se il parco fuori è davvero invitante.",
    tone: "info",
  },
  {
    id: "gen_clean_batch",
    text: "Un lotto pulito fa felice il cliente, il laboratorio e perfino il foglio di calcolo del bilancio.",
    tone: "good",
  },
  {
    id: "gen_pipette",
    text: "Avviso scientifico: chi sostiene di aver inventato la pipetta silenziosa si presenti pure con la documentazione.",
    tone: "info",
  },
  {
    id: "gen_corridor_flow",
    text: "Viabilità interna: corridoi sgombri fanno correre campioni, tecnici e ottimismo alla stessa velocità.",
    tone: "info",
  },
  {
    id: "gen_rain",
    text: "Meteo sul campus: sole limpido sul piazzale. Ottima giornata per espandere un reparto o rifinire una stanza.",
    tone: "good",
  },
  {
    id: "gen_cookies",
    text: "Promemoria dalla Direzione: i biscotti delle riunioni commerciali non contano come materie prime a magazzino.",
    tone: "info",
  },
  {
    id: "gen_labels",
    text: "Controllo etichette: scrivere «provami dopo» sul frigo della mensa è lecito; in Cella frigo un po’ meno.",
    tone: "info",
  },
];

export function pickCampusAnnouncement(
  g: Game,
  rollValue: number,
  previousText?: string,
): { text: string; tone: "info" | "good" | "bad" } {
  const safeRoll = Number.isFinite(rollValue) ? Math.max(0, Math.min(0.999999, rollValue)) : 0;
  const contextual = CAMPUS_ANNOUNCEMENTS.filter((a) => typeof a.when === "function" && a.when(g));
  const general = CAMPUS_ANNOUNCEMENTS.filter((a) => typeof a.when !== "function");

  let pool: readonly CampusAnnouncement[] = contextual.length > 0 ? contextual : general;
  if (previousText) {
    const filtered = pool.filter((a) => a.text !== previousText);
    if (filtered.length > 0) pool = filtered;
    else if (contextual.length > 0) {
      const alt = general.filter((a) => a.text !== previousText);
      if (alt.length > 0) pool = alt;
    }
  }
  const picked = pool[Math.floor(safeRoll * pool.length)] ?? CAMPUS_ANNOUNCEMENTS[0]!;
  return { text: picked.text, tone: picked.tone };
}
