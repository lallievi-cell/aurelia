export type RoomDecorId =
  | "cassettiera-modelli"
  | "pannello-profili"
  | "stampa-stratificata"
  | "pannello-iridescente"
  | "modello-astratto"
  | "orologio-dischi"
  | "fascia-mosaico"
  | "portafascicoli-clienti"
  | "indicatore-riserva"
  | "archivio-ipotesi"
  | "vassoio-documenti"
  | "portaordini"
  | "mappa-segnali"
  | "planimetria-elettrica"
  | "portachiavi-interventi"
  | "paravento-acustico"
  | "segnapunti"
  | "neon-dadi"
  | "poster-arcade"
  | "bandierine"
  | "quadro-pixel"
  | "lampada-scacchi"
  | "ripiano-standard"
  | "calendario-interventi"
  | "tabella-finestre"
  | "calendario-clienti"
  | "bacheca-posizioni" | "mensola-tazze"
  | "orologio-reparto"
  | "albo-competenze"
  | "portabadge-tutor"
  | "portadispense"
  | "schema-utenze"
  | "pannello-attrezzi"
  | "ruota-dentata"
  | "placca-smaltata"
  | "poster-invenzioni"
  | "orologio-industriale"
  | "applique-gabbia"
  | "leggio-riviste"
  | "stampa-lunare"
  | "ficus"
  | "lampada-arco"
  | "tappeto-onde"
  | "fermalibri"
  | "portaschede"
  | "poster-intuizioni"
  | "orologio-orbite"
  | "mobile-sospeso"
  | "stampa-geometrica"
  | "lampada-clessidra"
  | "pianta-ulivo"
  | "stampa-botanica"
  | "lampada-ottone"
  | "libreria-bassa"
  | "targa-qualita"
  | "jukebox-riviera"
  | "mappa-campus"
  | "colonna-prisma"
  | "carrello-ordine";

export type DecorCategory = "flora" | "arte" | "luce" | "relax" | "ordine" | "igiene";
export type DecorZone = "verification" | "plant" | "automation" | "energycenter" | "proto" | "devstudio" | "meeting" | "wellness" | "arcade" | "qc" | "warehouse" | "hq" | "hr" | "cafe" | "pilot" | "classroom" | "power" | "workshop" | "utility" | "lounge" | "discovery" | "office" | "all";
export type DecorPlacement = "floor" | "wall";
export type DecorTechId = "scenari-mercato" | "specialistiche" | "flessibili" | "automazione" | "rete-campus" | "interventi-coordinati" | "prototipi" | "sviluppo-prodotto" | "partnership" | "riserva" | "recupero" | "socialita" | "rapida" | "affidabilita" | "ricevimento" | "rinnovi" | "selezione" | "pause" | "turni" | "specializzazione" | "tutoraggio" | "didattica" | "monitoraggio" | "manutenzione" | "benessere" | "ideazione" | "gmp" | "commerciale" | "formazione" | "acquisti" | "scoperta";

export type RoomDecorDef = {
  id: RoomDecorId;
  name: string;
  category: DecorCategory;
  zone: DecorZone;
  placement: DecorPlacement;
  tech: DecorTechId | null;
  cost: number;
  weight: number;
  blurb: string;
};

export const MAX_ROOM_DECOR = 4;

/** Non-classified office and hospitality areas where plants, wood & textiles are allowed. */
const OFFICE_ROOMS = new Set(["meeting","wellness","arcade","hr","cafe","hq", "lounge", "canteen", "classroom", "regulatory"]);

/** Classified GMP, cleanroom, lab and gowning zones with strict contamination control. */
const CLEANROOM_ROOMS = new Set([
  "pilot", "plant", "sterile", "qc", "verification", "discovery", "proto", "devstudio", "stability", "preclinical", "gown",
]);

/** Online lab/GMP rooms where a wipeable SOP board contributes to quality stability. */
const QUALITY_BOARD_ROOMS = new Set([
  "pilot", "plant", "sterile", "qc", "verification", "discovery", "proto", "devstudio", "stability", "preclinical",
]);

const BASE_COMFORT: Partial<Record<string, number>> = {
  hq: 52,
  meeting: 54,
  lounge: 52,
  wellness: 54,
  arcade: 54,
  classroom: 50,
  hr: 50, cafe: 52,
  canteen: 52,
  regulatory: 52,
  phase1: 48,
  phase23: 48,
  pilot: 46,
  verification: 46,
  qc: 46,
  discovery: 46,
  proto: 48,
  devstudio: 50,
  stability: 46,
  preclinical: 46,
  plant: 44,
  sterile: 44,
  gown: 44,
  warehouse: 42,
  pack: 42,
  shipping: 42,
  cold: 42,
  quarantine: 42,
  automation: 38,
  energycenter: 38,
  workshop: 38,
  power: 38,
  water: 38,
};

/** Diminishing returns per repeated decor category (no spam incentives). */
const CATEGORY_DECAY = [1.0, 0.35, 0.1, 0] as const;

export const DECOR_CATALOG: readonly RoomDecorDef[] = [
  { id: "cassettiera-modelli", name: "Cassettiera modelli", category: "ordine", zone: "proto", placement: "wall", tech: "prototipi", cost: 1_500, weight: 0, blurb: "Supporto a parete · Richiama lo stato del confronto prototipi (nessun bonus comfort)." },
  { id: "pannello-profili", name: "Pannello profili", category: "ordine", zone: "devstudio", placement: "wall", tech: "sviluppo-prodotto", cost: 1_500, weight: 0, blurb: "Supporto a parete · Mostra il profilo attivo Mercato ampio o Nicchia (nessun bonus comfort)." },
  { id: "stampa-stratificata", name: "Stampa stratificata", category: "arte", zone: "all", placement: "wall", tech: "sviluppo-prodotto", cost: 750, weight: 0, blurb: "Solo estetico · Composizione a livelli colorati della serie Sviluppo." },
  { id: "pannello-iridescente", name: "Pannello iridescente", category: "arte", zone: "all", placement: "wall", tech: "sviluppo-prodotto", cost: 750, weight: 0, blurb: "Solo estetico · Rilievo cromatico satinato idoneo anche ai laboratori." },
  { id: "modello-astratto", name: "Modello astratto", category: "arte", zone: "office", placement: "floor", tech: "sviluppo-prodotto", cost: 750, weight: 0, blurb: "Solo estetico · Scultura molecolare su piedistallo per uffici e aree comuni." },
  { id: "orologio-dischi", name: "Orologio a dischi", category: "arte", zone: "all", placement: "wall", tech: "sviluppo-prodotto", cost: 750, weight: 0, blurb: "Solo estetico · Quadrante stratificato della linea Sviluppo." },
  { id: "fascia-mosaico", name: "Fascia a mosaico", category: "arte", zone: "office", placement: "wall", tech: "sviluppo-prodotto", cost: 750, weight: 0, blurb: "Solo estetico · Pannello geometrico a tasselli smaltati per uffici e pause." },
  { id: "portafascicoli-clienti", name: "Portafascicoli clienti", category: "ordine", zone: "meeting", placement: "wall", tech: "partnership", cost: 1_500, weight: 0, blurb: "Supporto a parete · Espone il riepilogo dell’accordo di partnership attivo in Sala incontri (nessun bonus comfort)." },
  { id: "indicatore-riserva", name: "Indicatore di riserva", category: "ordine", zone: "power", placement: "wall", tech: "riserva", cost: 1_500, weight: 0, blurb: "Supporto a parete · Mostra celle di carica e autonomia residua dell’Accumulatore (nessun bonus comfort)." },
  {
    id: "pianta-ulivo",
    name: "Ulivo in vaso",
    category: "flora",
    zone: "office",
    placement: "floor",
    tech: null,
    cost: 1_800,
    weight: 2.2,
    blurb: "Comfort stanza · Ulivo della Riviera in terracotta per uffici e aree pausa.",
  },
  {
    id: "carrello-ordine",
    name: "Stazione inox doppia",
    category: "igiene",
    zone: "all",
    placement: "floor",
    tech: null,
    cost: 1_900,
    weight: 1.5,
    blurb: "Comfort stanza · Contenitori chiusi sanificabili idonei anche alla produzione e ai laboratori.",
  },
  {
    id: "targa-qualita",
    name: "Lavagna SOP inox",
    category: "ordine",
    zone: "all",
    placement: "wall",
    tech: "gmp",
    cost: 2_600,
    weight: 1.8,
    blurb: "Comfort + qualità · Lista dei controlli lavabile. Aggiunge 1 punto alla qualità obiettivo per reparto idoneo attivo, fino a 2 punti.",
  },
  {
    id: "stampa-botanica",
    name: "Stampa botanica",
    category: "arte",
    zone: "office",
    placement: "wall",
    tech: "commerciale",
    cost: 2_400,
    weight: 2.0,
    blurb: "Comfort stanza · Tavola d’erbario di Alba Design incorniciata in legno caldo.",
  },
  {
    id: "lampada-ottone",
    name: "Piantana in ottone",
    category: "luce",
    zone: "office",
    placement: "floor",
    tech: "commerciale",
    cost: 2_900,
    weight: 1.8,
    blurb: "Comfort stanza · Luce morbida da terra di Alba Design per pause e riunioni.",
  },
  {
    id: "libreria-bassa",
    name: "Libreria bassa",
    category: "relax",
    zone: "office",
    placement: "floor",
    tech: "formazione",
    cost: 4_200,
    weight: 2.6,
    blurb: "Comfort stanza · Scaffale basso con volumi tecnici e riviste della costa.",
  },
  {
    id: "jukebox-riviera", name: "Jukebox Riviera", category: "relax",
    zone: "office", placement: "floor", tech: "formazione",
    cost: 5_600, weight: 3.2,
    blurb: "Comfort stanza · Classico da bar di Officine Riviera per alzare il tono delle pause.",
  },
  {
    id: "mappa-campus", name: "Mappa del campus", category: "ordine",
    zone: "all", placement: "wall", tech: "acquisti",
    cost: 2_100, weight: 1.6,
    blurb: "Comfort stanza · Planimetria a colori del tuo campus, idonea anche alla produzione e ai laboratori.",
  },
  {
    id: "colonna-prisma", name: "Colonna Prisma", category: "arte",
    zone: "all", placement: "floor", tech: "scoperta",
    cost: 3_800, weight: 2.3,
    blurb: "Comfort stanza · Scultura di cristallo compatta, idonea anche alla produzione e ai laboratori.",
  },
  { id: "portaschede", name: "Portaschede", category: "ordine", zone: "discovery", placement: "wall", tech: "ideazione", cost: 1500, weight: 0, blurb: "Indicatore · Ambra durante il lavoro, verde con proposta pronta (non altera il comfort)." },
  { id: "poster-intuizioni", name: "Poster delle intuizioni", category: "arte", zone: "all", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Solo estetico · Lampadina incorniciata su fondo blu per chi vive di notti in bianco." },
  { id: "orologio-orbite", name: "Orologio a orbite", category: "arte", zone: "all", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Solo estetico · Piccolo sistema solare da parete firmato Alba Design." },
  { id: "mobile-sospeso", name: "Mobile sospeso", category: "arte", zone: "office", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Solo estetico · Forme colorate sospese a un braccio da parete per uffici e aree comuni." },
  { id: "stampa-geometrica", name: "Stampa geometrica", category: "arte", zone: "all", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Solo estetico · Composizione essenziale su carta avorio, idonea anche ai laboratori." },
  { id: "lampada-clessidra", name: "Lampada a clessidra", category: "luce", zone: "office", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Solo estetico · Doppia applique color miele della linea Alba Design." },
  { id: "leggio-riviste", name: "Leggio riviste", category: "ordine", zone: "lounge", placement: "wall", tech: "benessere", cost: 1500, weight: 0, blurb: "Supporto stanza · Cambia la rivista della prossima lettura in Sala relax (non aggiunge posti)." },
  { id: "stampa-lunare", name: "Stampa lunare", category: "arte", zone: "office", placement: "wall", tech: "benessere", cost: 750, weight: 0, blurb: "Solo estetico · Falce di luna tra le stelle per angoli silenziosi." },
  { id: "ficus", name: "Ficus a foglia larga", category: "flora", zone: "office", placement: "floor", tech: "benessere", cost: 750, weight: 0, blurb: "Solo estetico · Foglie lucide in terracotta per uffici e aree pausa." },
  { id: "lampada-arco", name: "Lampada ad arco", category: "luce", zone: "office", placement: "floor", tech: "benessere", cost: 750, weight: 0, blurb: "Solo estetico · Cupola dorata su stelo ricurvo, classico Alba Design." },
  { id: "tappeto-onde", name: "Tappeto a onde", category: "arte", zone: "office", placement: "floor", tech: "benessere", cost: 750, weight: 0, blurb: "Solo estetico · Onde turchesi della Riviera su fondo color sabbia." },
  { id: "fermalibri", name: "Fermalibri in ceramica", category: "arte", zone: "office", placement: "wall", tech: "benessere", cost: 750, weight: 0, blurb: "Solo estetico · Due mezze lune in ceramica smaltata su mensola." },
  { id: "schema-utenze", name: "Schema utenze", category: "ordine", zone: "power", placement: "wall", tech: "monitoraggio", cost: 1500, weight: 0, blurb: "Indicatore · Segnala i distacchi e la prima utenza esclusa nel quadro della Centralina." },
  { id: "pannello-attrezzi", name: "Pannello attrezzi", category: "ordine", zone: "workshop", placement: "wall", tech: "manutenzione", cost: 1500, weight: 0, blurb: "Indicatore · Mostra il kit usato dal tecnico nel turno in Officina." },
  { id: "ruota-dentata", name: "Ruota dentata da parete", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Solo estetico · Corona in ottone su antracite per locali tecnici." },
  { id: "placca-smaltata", name: "Placca smaltata", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Solo estetico · Targa smaltata bicolore di Officine Riviera." },
  { id: "poster-invenzioni", name: "Poster delle invenzioni", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Solo estetico · Vecchio schizzo tecnico su carta cianografica." },
  { id: "orologio-industriale", name: "Orologio industriale", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Solo estetico · Quadrante avorio e lancette rosse da capannone storico." },
  { id: "applique-gabbia", name: "Applique a gabbia", category: "luce", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Solo estetico · Luce ambrata protetta da griglia per i locali impianti." },
  { id: "portabadge-tutor", name: "Portabadge tutor", category: "ordine", zone: "classroom", placement: "wall", tech: "tutoraggio", cost: 1500, weight: 0, blurb: "Indicatore · Mostra i tutor disponibili nella scheda dell’Aula di formazione." },
  { id: "portadispense", name: "Portadispense", category: "ordine", zone: "classroom", placement: "wall", tech: "didattica", cost: 1500, weight: 0, blurb: "Indicatore · Mostra i ruoli abbinabili per gli esercizi a coppie in Aula." },
  { id: "orologio-reparto", name: "Orologio di reparto", category: "ordine", zone: "pilot", placement: "wall", tech: "turni", cost: 1500, weight: 0, blurb: "Indicatore · Segnala cambio turno e prenotazioni nel Locale pilota." },
  { id: "albo-competenze", name: "Albo competenze", category: "ordine", zone: "classroom", placement: "wall", tech: "specializzazione", cost: 1500, weight: 0, blurb: "Indicatore · Filtra gli specialisti per reparto nella scheda dell’Aula." },
  { id: "bacheca-posizioni", name: "Bacheca posizioni", category: "ordine", zone: "hr", placement: "wall", tech: "selezione", cost: 1500, weight: 0, blurb: "Indicatore · Segnala la ricerca aperta sulla parete e nella scheda Ufficio personale." },
  { id: "mensola-tazze", name: "Mensola tazze", category: "ordine", zone: "cafe", placement: "wall", tech: "pause", cost: 1500, weight: 0, blurb: "Indicatore · Mostra le pause rimaste senza posto all’ultimo turno in Caffetteria." },
  { id: "calendario-clienti", name: "Calendario clienti", category: "ordine", zone: "hq", placement: "wall", tech: "rinnovi", cost: 1500, weight: 0, blurb: "Indicatore · Mostra il rinnovo più vicino in Direzione e la sua scadenza." },
  { id: "tabella-finestre", name: "Tabella finestre", category: "ordine", zone: "warehouse", placement: "wall", tech: "ricevimento", cost: 1500, weight: 0, blurb: "Indicatore · Segnala gli scarichi già prenotati nelle prossime 2 settimane." },
  { id: "ripiano-standard", name: "Ripiano ordini standard", category: "ordine", zone: "qc", placement: "wall", tech: "rapida", cost: 1500, weight: 0, blurb: "Indicatore · Conta gli ordini ammessi alla corsia rapida in Laboratorio QC." },
  { id: "calendario-interventi", name: "Calendario interventi", category: "ordine", zone: "qc", placement: "wall", tech: "affidabilita", cost: 1500, weight: 0, blurb: "Indicatore · Indica la prossima autoverifica e le settimane di copertura in QC." },
  { id: "paravento-acustico", name: "Paravento acustico", category: "ordine", zone: "wellness", placement: "wall", tech: "recupero", cost: 1500, weight: 0, blurb: "Indicatore · Ripara il posto prenotato e mostra la settimana di rientro nel Centro benessere." },
  { id: "segnapunti", name: "Segnapunti", category: "ordine", zone: "arcade", placement: "wall", tech: "socialita", cost: 1500, weight: 0, blurb: "Indicatore · Registra sulla parete e in scheda le ultime coppie in Sala giochi." },
  { id: "neon-dadi", name: "Neon dadi", category: "luce", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Solo estetico · Due dadi luminosi retrò di Officine Riviera per le aree comuni." },
  { id: "poster-arcade", name: "Poster arcade", category: "arte", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Solo estetico · Locandina anni ’80 con navicella e record imbattuti." },
  { id: "bandierine", name: "Bandierine", category: "arte", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Solo estetico · Festone colorato per celebrare un lotto riuscito." },
  { id: "quadro-pixel", name: "Quadro pixel", category: "arte", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Solo estetico · Mosaico astratto a tasselli vivaci." },
  { id: "lampada-scacchi", name: "Lampada a scacchi", category: "luce", zone: "office", placement: "floor", tech: "socialita", cost: 750, weight: 0, blurb: "Solo estetico · Luce da terra con paralume a scacchiera bicolore." },
  { id: "planimetria-elettrica", name: "Planimetria elettrica", category: "ordine", zone: "energycenter", placement: "wall", tech: "rete-campus", cost: 1_500, weight: 0, blurb: "Indicatore · Segnala la carica distribuita dal Centro nell’ultimo turno." },
  { id: "mappa-segnali", name: "Mappa segnali", category: "ordine", zone: "automation", placement: "wall", tech: "automazione", cost: 1_500, weight: 0, blurb: "Indicatore · Una spia per il Locale pilota, due per l’Impianto GMP. Si accendono quando il Centro aiuta la linea." },
  { id: "portaordini", name: "Portaordini magnetico", category: "ordine", zone: "plant", placement: "wall", tech: "flessibili", cost: 1_500, weight: 0, blurb: "Indicatore · Una spia quando la linea è pronta per il cambio, due mentre passa al nuovo ordine." },
  { id: "portachiavi-interventi", name: "Portachiavi interventi", category: "ordine", zone: "workshop", placement: "wall", tech: "interventi-coordinati", cost: 1_500, weight: 0, blurb: "Indicatore · Mostra quante linee ha servito il tecnico in questo turno." },
  { id: "vassoio-documenti", name: "Vassoio documenti", category: "ordine", zone: "verification", placement: "wall", tech: "specialistiche", cost: 1_500, weight: 0, blurb: "Indicatore · Mostra un fascicolo per ogni ordine in attesa di una verifica specialistica, fino a tre." },
  { id: "archivio-ipotesi", name: "Archivio ipotesi", category: "ordine", zone: "devstudio", placement: "wall", tech: "scenari-mercato", cost: 1_500, weight: 0, blurb: "Indicatore · Una scheda durante lo studio, due quando puoi confrontare le previsioni." },
];

export function decorDef(id: string): RoomDecorDef | undefined {
  return DECOR_CATALOG.find((d) => d.id === id);
}

export function isCleanroomZone(roomType: string): boolean {
  return CLEANROOM_ROOMS.has(roomType);
}

export function isOfficeDecorZone(roomType: string): boolean {
  return OFFICE_ROOMS.has(roomType);
}

export function decorZoneBlock(roomType: string, def: RoomDecorDef): string | null {
  if(def.zone==="discovery")return roomType==="discovery"?null:"Solo nel Laboratorio di ricerca";
  if(def.zone==="proto")return roomType==="proto"?null:"Solo nel Laboratorio di prototipazione";
  if(def.zone==="devstudio")return roomType==="devstudio"?null:"Solo nello Studio sviluppo prodotti";
  if(def.zone==="lounge")return roomType==="lounge"?null:"Solo in Sala relax";
  if(def.zone==="wellness")return roomType==="wellness"?null:"Solo nel Centro benessere";
  if(def.zone==="arcade")return roomType==="arcade"?null:"Solo in Sala giochi";
  if(def.zone==="meeting")return roomType==="meeting"?null:"Solo in Sala incontri";
  if(def.zone==="power")return roomType==="power"?null:"Solo in Centralina";
  if(def.zone==="plant")return roomType==="plant"?null:"Solo nell’Impianto GMP";
  if(def.zone==="automation")return roomType==="automation"?null:"Solo nel Centro di automazione";
  if(def.zone==="energycenter")return roomType==="energycenter"?null:"Solo nel Centro gestione energetica";
  if(def.zone==="workshop")return roomType==="workshop"?null:"Solo in Officina";
  if(def.zone==="utility")return ["power","workshop","water","energycenter","automation"].includes(roomType)?null:"Solo nelle sale tecniche";
  if(def.zone==="classroom")return roomType==="classroom"?null:"Solo in Aula di formazione";
  if(def.zone==="verification")return roomType==="verification"?null:"Solo nella Sala verifiche";
  if(def.zone==="qc")return roomType==="qc"?null:"Solo in Laboratorio QC";
  if(def.zone==="warehouse")return roomType==="warehouse"?null:"Solo in Magazzino";
  if(def.zone==="hq")return roomType==="hq"?null:"Solo in Direzione";
  if(def.zone==="hr")return roomType==="hr"?null:"Solo in Ufficio personale";
  if(def.zone==="cafe")return roomType==="cafe"?null:"Solo in Caffetteria";
  if(def.zone==="pilot")return roomType==="pilot"?null:"Solo nel Locale pilota";
  if (def.zone === "all") return null;
  if (OFFICE_ROOMS.has(roomType)) return null;
  return CLEANROOM_ROOMS.has(roomType)
    ? "Non ammesso in area GMP/laboratorio"
    : "Solo uffici e aree comuni";
}

export type ComfortSummary = {
  base: number;
  bonus: number;
  score: number;
  weighted: number;
  moraleLift: number;
  workMoraleLift: number;
};

/** Computes room comfort score using CONTENT_DESIGN.md §C diminishing formula:
 * comfort = clamp(base + 20 * (1 - exp(-uniqueWeightedDecor / 6)), 0, 100) */
export function roomComfort(room: { type: string; decor?: readonly RoomDecorId[] }): ComfortSummary {
  const base = BASE_COMFORT[room.type] ?? 44;
  const counts = new Map<DecorCategory, number>();
  let weighted = 0;
  for (const id of room.decor ?? []) {
    const def = decorDef(id);
    if (!def || !def.weight || decorZoneBlock(room.type, def)) continue;
    const seen = counts.get(def.category) ?? 0;
    const mult = CATEGORY_DECAY[Math.min(seen, CATEGORY_DECAY.length - 1)] ?? 0;
    weighted += def.weight * mult;
    counts.set(def.category, seen + 1);
  }
  const bonus = Math.round(20 * (1 - Math.exp(-weighted / 6)));
  const score = Math.max(0, Math.min(100, base + bonus));
  // Bounded morale bonus for breaks inside decorated lounge/canteen rooms (0..4).
  const moraleLift = OFFICE_ROOMS.has(room.type) ? Math.max(0, Math.min(4, Math.floor(bonus / 3))) : 0;
  // Gentle morale recovery/week for staff assigned to comfortable active rooms (0..2).
  const workMoraleLift = score >= 64 ? 2 : score >= 56 ? 1 : 0;
  return { base, bonus, score, weighted, moraleLift, workMoraleLift };
}

/** Strictly online-gated quality stability bonus (+1 per active GMP/lab room with
 * a wipeable SOP board, capped at +2 globally; zero magic throughput boosts). */
export function decorQualityBonus<R extends { type: string; decor?: readonly RoomDecorId[] }>(
  rooms: readonly R[],
  isOnline: (room: R) => boolean,
): number {
  let bonus = 0;
  for (const room of rooms) {
    if (!QUALITY_BOARD_ROOMS.has(room.type)) continue;
    if (!room.decor?.includes("targa-qualita")) continue;
    if (!isOnline(room)) continue;
    bonus += 1;
    if (bonus >= 2) break;
  }
  return bonus;
}

export function roomDecorRefund(room: { decor?: readonly RoomDecorId[] }): number {
  let sum = 0;
  for (const id of room.decor ?? []) {
    const def = decorDef(id);
    if (def) sum += Math.round(def.cost * 0.5);
  }
  return sum;
}
