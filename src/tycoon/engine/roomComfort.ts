export type RoomDecorId =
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
export type DecorZone = "wellness" | "arcade" | "qc" | "warehouse" | "hq" | "hr" | "cafe" | "pilot" | "classroom" | "power" | "workshop" | "utility" | "lounge" | "discovery" | "office" | "all";
export type DecorPlacement = "floor" | "wall";
export type DecorTechId = "recupero" | "socialita" | "rapida" | "affidabilita" | "ricevimento" | "rinnovi" | "selezione" | "pause" | "turni" | "specializzazione" | "tutoraggio" | "didattica" | "monitoraggio" | "manutenzione" | "benessere" | "ideazione" | "gmp" | "commerciale" | "formazione" | "acquisti" | "scoperta";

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
const OFFICE_ROOMS = new Set(["wellness","arcade","hr","cafe","hq", "lounge", "canteen", "classroom", "regulatory"]);

/** Classified GMP, cleanroom, lab and gowning zones with strict contamination control. */
const CLEANROOM_ROOMS = new Set([
  "pilot", "plant", "sterile", "qc", "discovery", "stability", "preclinical", "gown",
]);

/** Online lab/GMP rooms where a wipeable SOP board contributes to quality stability. */
const QUALITY_BOARD_ROOMS = new Set([
  "pilot", "plant", "sterile", "qc", "discovery", "stability", "preclinical",
]);

const BASE_COMFORT: Partial<Record<string, number>> = {
  hq: 52,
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
  qc: 46,
  discovery: 46,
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
  workshop: 38,
  power: 38,
  water: 38,
};

/** Diminishing returns per repeated decor category (no spam incentives). */
const CATEGORY_DECAY = [1.0, 0.35, 0.1, 0] as const;

export const DECOR_CATALOG: readonly RoomDecorDef[] = [
  {
    id: "pianta-ulivo",
    name: "Ulivo in vaso",
    category: "flora",
    zone: "office",
    placement: "floor",
    tech: null,
    cost: 1_800,
    weight: 2.2,
    blurb: "Pianta mediterranea in terracotta per uffici e aree pausa.",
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
    blurb: "Contenitori chiusi sanificabili adatti anche a GMP e lab.",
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
    blurb: "Superficie lavabile per turni e checklist (+1 qualità target in GMP/Lab online, max +2).",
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
    blurb: "Tavola d'erbario incorniciata in legno caldo.",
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
    blurb: "Luce morbida da terra per pause e riunioni.",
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
    blurb: "Scaffale basso con volumi tecnici e riviste.",
  },
  {
    id: "jukebox-riviera", name: "Jukebox Riviera", category: "relax",
    zone: "office", placement: "floor", tech: "formazione",
    cost: 5_600, weight: 3.2,
    blurb: "Un angolo da bar della Riviera per le pause della squadra.",
  },
  {
    id: "mappa-campus", name: "Mappa del campus", category: "ordine",
    zone: "all", placement: "wall", tech: "acquisti",
    cost: 2_100, weight: 1.6,
    blurb: "Planimetria a colori per dare carattere alle pareti.",
  },
  {
    id: "colonna-prisma", name: "Colonna Prisma", category: "arte",
    zone: "all", placement: "floor", tech: "scoperta",
    cost: 3_800, weight: 2.3,
    blurb: "Una scultura di cristallo su un piedistallo compatto.",
  },
  { id: "portaschede", name: "Portaschede", category: "ordine", zone: "discovery", placement: "wall", tech: "ideazione", cost: 1500, weight: 0, blurb: "Ambra durante il lavoro, verde con una proposta pronta. Non serve per avviare il progetto." },
  { id: "poster-intuizioni", name: "Poster delle intuizioni", category: "arte", zone: "all", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Una lampadina incorniciata su fondo blu." },
  { id: "orologio-orbite", name: "Orologio a orbite", category: "arte", zone: "all", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Un piccolo sistema solare da parete." },
  { id: "mobile-sospeso", name: "Mobile sospeso", category: "arte", zone: "office", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Forme colorate appese a un braccio da parete." },
  { id: "stampa-geometrica", name: "Stampa geometrica", category: "arte", zone: "all", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Un gioco di forme su carta avorio." },
  { id: "lampada-clessidra", name: "Lampada a clessidra", category: "luce", zone: "office", placement: "wall", tech: "ideazione", cost: 750, weight: 0, blurb: "Una doppia applique color miele." },
  { id: "leggio-riviste", name: "Leggio riviste", category: "ordine", zone: "lounge", placement: "wall", tech: "benessere", cost: 1500, weight: 0, blurb: "Cambia il titolo della prossima lettura. Non aggiunge posti." },
  { id: "stampa-lunare", name: "Stampa lunare", category: "arte", zone: "office", placement: "wall", tech: "benessere", cost: 750, weight: 0, blurb: "Una falce di luna fra le stelle." },
  { id: "ficus", name: "Ficus a foglia larga", category: "flora", zone: "office", placement: "floor", tech: "benessere", cost: 750, weight: 0, blurb: "Foglie lucide in vaso di terracotta." },
  { id: "lampada-arco", name: "Lampada ad arco", category: "luce", zone: "office", placement: "floor", tech: "benessere", cost: 750, weight: 0, blurb: "Una cupola dorata su uno stelo ricurvo." },
  { id: "tappeto-onde", name: "Tappeto a onde", category: "arte", zone: "office", placement: "floor", tech: "benessere", cost: 750, weight: 0, blurb: "Onde turchesi su un tappeto color sabbia." },
  { id: "fermalibri", name: "Fermalibri in ceramica", category: "arte", zone: "office", placement: "wall", tech: "benessere", cost: 750, weight: 0, blurb: "Due mezze lune di ceramica su una mensola." },
  { id: "schema-utenze", name: "Schema utenze", category: "ordine", zone: "power", placement: "wall", tech: "monitoraggio", cost: 1500, weight: 0, blurb: "Segnala distacchi e identifica la prima utenza esclusa nel quadro." },
  { id: "pannello-attrezzi", name: "Pannello attrezzi", category: "ordine", zone: "workshop", placement: "wall", tech: "manutenzione", cost: 1500, weight: 0, blurb: "Indica il kit usato dal tecnico nel turno." },
  { id: "ruota-dentata", name: "Ruota dentata da parete", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Una corona in ottone su fondo antracite." },
  { id: "placca-smaltata", name: "Placca smaltata", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Targa bicolore con motivo a freccia." },
  { id: "poster-invenzioni", name: "Poster delle invenzioni", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Schizzo tecnico su carta blu." },
  { id: "orologio-industriale", name: "Orologio industriale", category: "arte", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Quadrante avorio e lancette rosse." },
  { id: "applique-gabbia", name: "Applique a gabbia", category: "luce", zone: "utility", placement: "wall", tech: "manutenzione", cost: 750, weight: 0, blurb: "Una luce ambrata protetta da una griglia." },
  { id: "portabadge-tutor", name: "Portabadge tutor", category: "ordine", zone: "classroom", placement: "wall", tech: "tutoraggio", cost: 1500, weight: 0, blurb: "Mostra i tutor disponibili nella scheda dell’aula." },
  { id: "portadispense", name: "Portadispense", category: "ordine", zone: "classroom", placement: "wall", tech: "didattica", cost: 1500, weight: 0, blurb: "Mostra i ruoli abbinabili per gli esercizi." },
  { id: "orologio-reparto", name: "Orologio di reparto", category: "ordine", zone: "pilot", placement: "wall", tech: "turni", cost: 1500, weight: 0, blurb: "Segnala il cambio turno e le prenotazioni nel Locale pilota." },
  { id: "albo-competenze", name: "Albo competenze", category: "ordine", zone: "classroom", placement: "wall", tech: "specializzazione", cost: 1500, weight: 0, blurb: "Filtra gli specialisti per reparto nella scheda dell’aula." },
  { id: "bacheca-posizioni", name: "Bacheca posizioni", category: "ordine", zone: "hr", placement: "wall", tech: "selezione", cost: 1500, weight: 0, blurb: "Segnala la posizione aperta sulla parete e nella scheda della stanza." },
  { id: "mensola-tazze", name: "Mensola tazze", category: "ordine", zone: "cafe", placement: "wall", tech: "pause", cost: 1500, weight: 0, blurb: "Mostra le richieste rimaste senza posto all’ultimo turno." },
  { id: "calendario-clienti", name: "Calendario clienti", category: "ordine", zone: "hq", placement: "wall", tech: "rinnovi", cost: 1500, weight: 0, blurb: "Indica il rinnovo più vicino in Direzione e la sua scadenza." },
  { id: "tabella-finestre", name: "Tabella finestre", category: "ordine", zone: "warehouse", placement: "wall", tech: "ricevimento", cost: 1500, weight: 0, blurb: "Indica quali delle prossime due settimane hanno già uno scarico prenotato nel campus." },
  { id: "ripiano-standard", name: "Ripiano ordini standard", category: "ordine", zone: "qc", placement: "wall", tech: "rapida", cost: 1500, weight: 0, blurb: "Conta gli ordini ammessi alla corsia rapida sulla parete e nella scheda del QC." },
  { id: "calendario-interventi", name: "Calendario interventi", category: "ordine", zone: "qc", placement: "wall", tech: "affidabilita", cost: 1500, weight: 0, blurb: "Indica la prossima autoverifica e le settimane di copertura nella scheda del QC." },
  { id: "paravento-acustico", name: "Paravento acustico", category: "ordine", zone: "wellness", placement: "wall", tech: "recupero", cost: 1500, weight: 0, blurb: "Separa visivamente il posto prenotato e mostra la settimana di rientro nella scheda della stanza." },
  { id: "segnapunti", name: "Segnapunti", category: "ordine", zone: "arcade", placement: "wall", tech: "socialita", cost: 1500, weight: 0, blurb: "Registra sulla parete e nella scheda della Sala giochi le ultime coppie di gioco." },
  { id: "neon-dadi", name: "Neon dadi", category: "luce", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Due dadi luminosi dal gusto retrò per le aree comuni." },
  { id: "poster-arcade", name: "Poster arcade", category: "arte", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Manifesto grafico con navicella e punteggi colorati." },
  { id: "bandierine", name: "Bandierine", category: "arte", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Ghirlanda triangolare in tessuto vivace." },
  { id: "quadro-pixel", name: "Quadro pixel", category: "arte", zone: "office", placement: "wall", tech: "socialita", cost: 750, weight: 0, blurb: "Mosaico astratto a tasselli colorati." },
  { id: "lampada-scacchi", name: "Lampada a scacchi", category: "luce", zone: "office", placement: "floor", tech: "socialita", cost: 750, weight: 0, blurb: "Luce da terra con paralume a scacchiera bicolore." },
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
  if(def.zone==="lounge")return roomType==="lounge"?null:"Solo in Sala relax";
  if(def.zone==="wellness")return roomType==="wellness"?null:"Solo nel Centro benessere";
  if(def.zone==="arcade")return roomType==="arcade"?null:"Solo in Sala giochi";
  if(def.zone==="power")return roomType==="power"?null:"Solo in Centralina";
  if(def.zone==="workshop")return roomType==="workshop"?null:"Solo in Officina";
  if(def.zone==="utility")return ["power","workshop","water"].includes(roomType)?null:"Solo nelle sale tecniche";
  if(def.zone==="classroom")return roomType==="classroom"?null:"Solo in Aula di formazione";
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
