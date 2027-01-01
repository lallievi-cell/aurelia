import { postCash } from "@/tycoon/engine/cash";
import { deliveredClient, waitingLot } from "@/tycoon/engine/decisionContext";
import type { DecisionEvent, EventChoice } from "@/tycoon/events";
import { clamp, type Game } from "@/tycoon/model";

// These invitations expire with the report. decisionRelevant checks the fact
// both when building the pool and at settlement, including after a reload.
function option(
  id: string,
  label: string,
  cost: number,
  blurb: string,
  changes: (g: Game) => void,
  log: string,
): EventChoice {
  return {
    id,
    label,
    ...(cost ? { cost } : {}),
    blurb,
    changes,
    apply(g) {
      if (cost) postCash(g, "event", -cost);
      return { log, tone: "good" };
    },
  };
}
function morale(g: Game, points: number) {
  for (const s of g.staff) s.morale = clamp((s.morale ?? 75) + points, 0, 100);
}
function quality(g: Game, points: number) {
  g.quality = clamp(g.quality + points, 0, 100);
}
function reputation(g: Game, points: number) {
  g.reputation = clamp(g.reputation + points, 0, 100);
}

export const campusDecisions: DecisionEvent[] = [
  {
    id: "punctual_delivery",
    title: "Un grazie in copia a tutti",
    category: "market",
    description:
      "Il cliente si complimenta per la puntualità. Prima che qualcuno prema «Rispondi a tutti», come vuoi festeggiare?",
    canTrigger: (g) => g.stats.batches >= 2,
    choices: [
      option(
        "host_client",
        "Invita il cliente",
        12_000,
        "La fiducia del cliente sale di 6 punti.",
        (g) => {
          const c = deliveredClient(g)!.client;
          c.trust = clamp(c.trust + 6, 0, 100);
        },
        "Il cliente ha dato un volto alle firme sulle bolle. E ha chiesto la ricetta dei biscotti.",
      ),
      option(
        "thank_crew",
        "Ringrazia la squadra",
        0,
        "Il morale di tutti sale di 4 punti.",
        (g) => morale(g, 4),
        "Applausi in reparto. Per una volta il microfono funzionava.",
      ),
    ],
  },
  {
    id: "release_queue",
    title: "Il furgone può aspettare?",
    category: "production",
    description:
      "I controlli sono al completo e la consegna è vicina. Il cliente sposta il ritiro se copri il costo del viaggio a vuoto.",
    canTrigger: () => true,
    choices: [
      option(
        "move_pickup",
        "Sposta il ritiro",
        16_000,
        "Hai una settimana in più per consegnare l’ordine.",
        (g) => {
          waitingLot(g)!.due++;
        },
        "Ritiro spostato di una settimana. Il controllo resta in coda.",
      ),
      option(
        "keep_pickup",
        "Tieni la data",
        0,
        "Mantieni la scadenza. La squadra guadagna un punto di conoscenza.",
        (g) => {
          g.science++;
        },
        "La squadra ha ricostruito la coda dei controlli. La scadenza resta la stessa.",
      ),
    ],
  },
  {
    id: "scrap_review",
    title: "Il lotto da ricordare",
    category: "production",
    description:
      "Dopo lo scarto la squadra vuole capire cosa è andato storto. Chi conduce il confronto?",
    canTrigger: (g) => g.stats.batches > 0,
    choices: [
      option(
        "review_independent",
        "Invita un esperto",
        24_000,
        "Recuperi 4 punti qualità. Lo scarto resta registrato.",
        (g) => quality(g, 4),
        "La squadra ha trovato un errore nella lista dei controlli. Lo scarto resta a registro.",
      ),
      option(
        "review_internal",
        "Confronta gli appunti",
        0,
        "Ottieni 3 punti di conoscenza. Lo scarto resta registrato.",
        (g) => {
          g.science += 3;
        },
        "Tre quaderni e una sola versione dei fatti. Un piccolo miracolo.",
      ),
    ],
  },
  {
    id: "repair_notes",
    title: "Il quaderno dell’officina",
    category: "production",
    description:
      "A riparazione finita, sul banco resta uno schema geniale. È disegnato sul retro del menù del giorno.",
    canTrigger: () => true,
    choices: [
      option(
        "share_repair",
        "Stampane una guida",
        8_000,
        "Ottieni 2 punti qualità e 2 di conoscenza.",
        (g) => {
          quality(g, 2);
          g.science += 2;
        },
        "La guida è pronta. A pagina due c’è ancora il risotto.",
      ),
      option(
        "credit_repair",
        "Premia l’idea in bacheca",
        0,
        "Il morale della squadra sale di 3 punti.",
        (g) => morale(g, 3),
        "L’officina firma il suo primo autografo.",
      ),
    ],
  },
  {
    id: "coffee_queue",
    title: "L’ultimo della fila",
    category: "staff",
    description:
      "Qualcuno ha saltato la pausa al bar. Il caffè era pronto, mancava solo un posto nel calendario.",
    canTrigger: () => true,
    choices: [
      option(
        "coffee_trolley",
        "Offri la merenda",
        6_000,
        "Tutti recuperano fino a 6 punti di energia.",
        (g) => {
          for (const s of g.staff) s.energy = clamp((s.energy ?? 80) + 6, 0, 100);
        },
        "Il carrello ha raggiunto anche il collega che diceva «arrivo subito».",
      ),
      option(
        "coffee_meeting",
        "Accorcia la riunione",
        0,
        "Il morale di tutti sale di 3 punti.",
        (g) => morale(g, 3),
        "La riunione è durata nove minuti. La squadra chiede di incorniciare il verbale.",
      ),
    ],
  },
  {
    id: "first_permission",
    title: "La firma che aspettavi",
    category: "science",
    description:
      "È arrivata l’approvazione. I giornalisti chiedono una conferenza, il laboratorio vuole raccontare come ci è arrivato.",
    canTrigger: () => true,
    choices: [
      option(
        "press_launch",
        "Chiama la stampa",
        28_000,
        "Guadagni 6 punti di reputazione. Il lancio resta una tua scelta.",
        (g) => reputation(g, 6),
        "La notizia è sul giornale. Adesso puoi decidere il futuro del progetto.",
      ),
      option(
        "teach_launch",
        "Apri il laboratorio",
        0,
        "Guadagni 4 punti di conoscenza.",
        (g) => {
          g.science += 4;
        },
        "L’ultima domanda dello stagista ha dato un’idea a tutti.",
      ),
    ],
  },
  {
    id: "patent_countdown",
    title: "Prima che scada il brevetto",
    category: "market",
    description:
      "Presto altre aziende potranno vendere lo stesso farmaco. A chi vuoi dedicare queste ultime settimane?",
    canTrigger: () => true,
    choices: [
      option(
        "pharmacy_tour",
        "Incontra le farmacie",
        32_000,
        "Guadagni 5 punti di reputazione. La scadenza non cambia.",
        (g) => reputation(g, 5),
        "Le farmacie ora conoscono la squadra dietro la confezione.",
      ),
      option(
        "archive_patent",
        "Prepara il prossimo progetto",
        0,
        "Guadagni 3 punti di conoscenza. La scadenza non cambia.",
        (g) => {
          g.science += 3;
        },
        "Anni di appunti entrano in un quaderno. Il titolo occupa due pagine.",
      ),
    ],
  },
  {
    id: "parallel_shifts",
    title: "Due linee, una lavagna",
    category: "staff",
    description:
      "Più linee hanno lavorato insieme. A fine turno due squadre si contendono l’unico pennarello che scrive.",
    canTrigger: () => true,
    choices: [
      option(
        "shift_boards",
        "Attrezza ogni reparto",
        15_000,
        "Guadagni 3 punti qualità.",
        (g) => quality(g, 3),
        "Ora ogni reparto ha una lavagna. Il pennarello è ancora uno solo.",
      ),
      option(
        "shift_meet",
        "Riunisci le squadre",
        0,
        "Guadagni 2 punti di conoscenza.",
        (g) => {
          g.science += 2;
        },
        "Le squadre si sono scambiate qualche trucco e quattro pennarelli secchi.",
      ),
    ],
  },
];
