import { type Game } from "@/tycoon/model";

export type Achievement = {
  id: string;
  title: string;
  category: "produzione" | "scienza" | "finanza" | "impero" | "qualita";
  description: string;
  icon: string;
  rewardCash?: number;
  rewardSci?: number;
  isUnlocked: (g: Game) => boolean;
};

export const ACHIEVEMENTS_LIST: Achievement[] = [
  // Produzione
  {
    id: "first_clean_batch",
    title: "Prima consegna",
    category: "produzione",
    description: "Consegna il primo lotto a un cliente.",
    icon: "📦",
    rewardCash: 25_000,
    isUnlocked: (g) => g.stats.batches >= 1,
  },
  {
    id: "batch_master",
    title: "Fabbrica instancabile",
    category: "produzione",
    description: "Consegna almeno 25 lotti ai clienti.",
    icon: "🏭",
    rewardCash: 120_000,
    isUnlocked: (g) => g.stats.batches >= 25,
  },
  {
    id: "sterile_pioneer",
    title: "Pronti per i biologici",
    category: "produzione",
    description: "Installa un Bioreattore nella Suite sterile.",
    icon: "🧪",
    rewardCash: 150_000,
    isUnlocked: (g) => g.rooms.some((r) => r.type === "sterile" && r.slots.some((s) => s.item?.defId === "bioreattore")),
  },
  {
    id: "industrial_scale",
    title: "Impianto a pieno regime",
    category: "produzione",
    description: "Porta l’Impianto GMP al livello 3 e installa la Linea di riempimento al suo interno.",
    icon: "⚙️",
    rewardCash: 180_000,
    isUnlocked: (g) => g.rooms.some((r) => r.type === "plant" && r.level >= 3 && r.slots.some((s) => s.item?.defId === "riempimento")),
  },

  // Scienza
  {
    id: "first_molecule",
    title: "Una scoperta tutta tua",
    category: "scienza",
    description: "Avvia il primo progetto per un farmaco tuo.",
    icon: "🔬",
    rewardSci: 5,
    isUnlocked: (g) => g.pipeline.length >= 1,
  },
  {
    id: "patent_holder",
    title: "Primo brevetto",
    category: "scienza",
    description: "Deposita il brevetto di una delle tue molecole.",
    icon: "📜",
    rewardCash: 80_000,
    rewardSci: 4,
    isUnlocked: (g) => g.pipeline.some((p) => p.patented),
  },
  {
    id: "clinical_phase3",
    title: "Ultima fase degli studi",
    category: "scienza",
    description: "Avvia la terza fase degli studi clinici su un farmaco.",
    icon: "🏥",
    rewardCash: 250_000,
    rewardSci: 6,
    isUnlocked: (g) => g.pipeline.some((p) => p.stage === "phase3" || p.stage === "dossier" || p.stage === "review" || p.stage === "approved" || p.stage === "launched"),
  },
  {
    id: "regulatory_greenlight",
    title: "Via libera",
    category: "scienza",
    description: "Ottieni la prima approvazione per un farmaco. Vale qualsiasi autorità.",
    icon: "✅",
    rewardCash: 400_000,
    isUnlocked: (g) => g.stats.approvals >= 1,
  },

  // Finanza
  {
    id: "self_funded",
    title: "Dieci milioni in cassa",
    category: "finanza",
    description: "Raggiungi almeno 10 milioni di euro in cassa.",
    icon: "💰",
    rewardCash: 100_000,
    isUnlocked: (g) => g.cash >= 10_000_000,
  },
  {
    id: "ipo_bell",
    title: "La campanella della Borsa",
    category: "finanza",
    description: "Quota la tua azienda in Borsa.",
    icon: "🔔",
    rewardCash: 500_000,
    isUnlocked: (g) => g.finance?.ipoDone === true,
  },
  {
    id: "credit_aaa",
    title: "Fiducia della banca",
    category: "finanza",
    description: "Ottieni dalla banca il giudizio più alto, AAA.",
    icon: "⭐",
    rewardCash: 150_000,
    isUnlocked: (g) => g.finance?.creditRating === "AAA",
  },

  // Qualità & Reputazione
  {
    id: "impeccable_quality",
    title: "Qualità da record",
    category: "qualita",
    description: "Porta la qualità del campus ad almeno 90 punti.",
    icon: "🛡️",
    rewardCash: 100_000,
    isUnlocked: (g) => g.quality >= 90,
  },
  {
    id: "legendary_trust",
    title: "Un cliente fedele",
    category: "qualita",
    description: "Raggiungi almeno 90 punti di fiducia con un cliente.",
    icon: "🤝",
    rewardCash: 90_000,
    isUnlocked: (g) => g.clients.some((c) => c.trust >= 90),
  },
  {
    id: "zero_scrap_campaign",
    title: "Senza scarti",
    category: "qualita",
    description: "Usa lo stesso processo di classe Scala per almeno 3 lotti consegnati, con zero scarti complessivi.",
    icon: "🎯",
    rewardCash: 120_000,
    isUnlocked: (g) => g.processes.some((p) => p.tier === "premium" && p.runs >= 3 && p.scrap === 0),
  },

  // Impero & Big Pharma
  {
    id: "campus_expander",
    title: "Campus in espansione",
    category: "impero",
    description: "Possiedi almeno 5 terreni del campus, compreso quello iniziale.",
    icon: "🗺️",
    rewardCash: 300_000,
    isUnlocked: (g) => g.owned.length >= 5,
  },
  {
    id: "veteran_crew",
    title: "Una squadra di esperti",
    category: "impero",
    description: "Porta almeno 3 persone della squadra al livello di abilità 6.",
    icon: "🎖️",
    rewardCash: 150_000,
    isUnlocked: (g) => g.staff.filter((s) => s.skill >= 6).length >= 3,
  },
  {
    id: "market_blockbuster",
    title: "Una fetta di mercato",
    category: "impero",
    description: "Raggiungi almeno il 30% di quota di mercato con la tua azienda.",
    icon: "💊",
    rewardCash: 500_000,
    isUnlocked: (g) => g.playerShare >= 30,
  },
  {
    id: "big_pharma_titan",
    title: "Colosso del settore",
    category: "impero",
    description: "Porta il valore dell’azienda ad almeno 350 milioni di euro.",
    icon: "👑",
    rewardCash: 1_000_000,
    isUnlocked: (g) => (g.stats.highestValuation ?? 0) >= 350_000_000,
  },
];
