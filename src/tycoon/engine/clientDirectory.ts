// Narrative profiles only. Offers and signed commitments carry the actual terms.
// Keep names, marks and contacts keyed by the same client IDs as the order book.
export type ClientIdentity = {
  contact: string;
  initials: string;
  priority: string;
  quote: string;
  specialty: string;
  size: string;
  budget: string;
  price: string;
  timing: string;
  quality: string;
  color: string;
};

type ClientId =
  "lumen" | "oster" | "marrow" | "siena" | "quill" | "nord" | "petra" | "ilex" | "monte" | "nara";

type Sensitivity = "Bassa" | "Media" | "Alta" | "Molto alta";
type Profile = ClientIdentity & {
  size: "Piccola" | "Media" | "Grande";
  budget: "Ridotto" | "Medio" | "Ampio";
  price: Sensitivity;
  timing: Sensitivity;
  quality: Sensitivity;
  color: `#${string}`;
};

const directory: Record<ClientId, Profile> = {
  lumen: {
    contact: "Iris Valli",
    initials: "L",
    priority: "Piccoli ordini",
    quote: "Per rompere il ghiaccio basta un piccolo ordine.",
    specialty: "Prime forniture",
    size: "Piccola",
    budget: "Ridotto",
    price: "Alta",
    timing: "Media",
    quality: "Media",
    color: "#216249",
  },
  oster: {
    contact: "Vera Keller",
    initials: "OV",
    priority: "Puntualità",
    quote: "Per noi conta la data.",
    specialty: "Consegne programmate",
    size: "Media",
    budget: "Medio",
    price: "Media",
    timing: "Molto alta",
    quality: "Alta",
    color: "#174E75",
  },
  marrow: {
    contact: "Nadia Serra",
    initials: "M",
    priority: "Zero scarti",
    quote: "Niente scarti, per favore.",
    specialty: "Studi clinici",
    size: "Grande",
    budget: "Ampio",
    price: "Bassa",
    timing: "Alta",
    quality: "Molto alta",
    color: "#803653",
  },
  siena: {
    contact: "Bruno Bardi",
    initials: "SL",
    priority: "Rinnovi",
    quote: "Ci tenete il posto anche il mese prossimo?",
    specialty: "Forniture mensili",
    size: "Media",
    budget: "Medio",
    price: "Media",
    timing: "Alta",
    quality: "Alta",
    color: "#944321",
  },
  quill: {
    contact: "Enzo Pini",
    initials: "Q",
    priority: "Prezzo contenuto",
    quote: "Abbiamo pochi soldi e un quaderno pieno di idee.",
    specialty: "Ricerca applicata",
    size: "Piccola",
    budget: "Ridotto",
    price: "Molto alta",
    timing: "Bassa",
    quality: "Media",
    color: "#594587",
  },
  nord: {
    contact: "Liv Bauer",
    initials: "NL",
    priority: "Conservazione al freddo",
    quote: "I flaconi al fresco, il caffè bollente.",
    specialty: "Farmaci refrigerati",
    size: "Grande",
    budget: "Ampio",
    price: "Media",
    timing: "Alta",
    quality: "Molto alta",
    color: "#105C70",
  },
  petra: {
    contact: "Fatima Conti",
    initials: "PB",
    priority: "Affidabilità",
    quote: "Il nostro piano B? Fare bene il piano A.",
    specialty: "Farmaci biologici",
    size: "Media",
    budget: "Ampio",
    price: "Bassa",
    timing: "Media",
    quality: "Molto alta",
    color: "#006253",
  },
  ilex: {
    contact: "Dario Fabbri",
    initials: "I",
    priority: "Consegne rapide",
    quote: "Il trimestre chiude venerdì. Anche questa volta.",
    specialty: "Ordini urgenti",
    size: "Grande",
    budget: "Ampio",
    price: "Bassa",
    timing: "Molto alta",
    quality: "Alta",
    color: "#973042",
  },
  monte: {
    contact: "Agnese Mori",
    initials: "ML",
    priority: "Forniture regolari",
    quote: "Ci serve la stessa puntualità anche la settimana prossima.",
    specialty: "Farmacia ospedaliera",
    size: "Grande",
    budget: "Medio",
    price: "Alta",
    timing: "Alta",
    quality: "Alta",
    color: "#394D81",
  },
  nara: {
    contact: "Sofia Bellini",
    initials: "N",
    priority: "Crescita graduale",
    quote: "Un passo alla volta. L’ufficio è ancora la cucina.",
    specialty: "Nuove terapie",
    size: "Piccola",
    budget: "Ridotto",
    price: "Alta",
    timing: "Media",
    quality: "Alta",
    color: "#774D18",
  },
};

// An imported save may refer to a client outside the current catalogue.
const unknown: ClientIdentity = {
  contact: "Referente da conoscere",
  initials: "?",
  priority: "Da conoscere",
  quote: "Vediamo insieme le condizioni dell’ordine.",
  specialty: "Da conoscere",
  size: "Non indicata",
  budget: "Non indicato",
  price: "Non indicata",
  timing: "Non indicata",
  quality: "Non indicata",
  color: "#375262",
};

export function clientIdentity(id: string): ClientIdentity {
  return Object.hasOwn(directory, id) ? directory[id as ClientId] : unknown;
}
