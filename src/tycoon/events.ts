import { decisionRival } from "@/tycoon/engine/activeRivals";
import { campusDecisions } from "@/tycoon/engine/campusDecisions";
import { decisionRelevant, emptyShelf, hospitalStock, windowProduct } from "@/tycoon/engine/decisionContext";
import { addEventStock } from "@/tycoon/engine/decisionStock";
import { postCash } from "@/tycoon/engine/cash";
import { nextRandom } from "@/tycoon/engine/foundation";
import { clamp, reserveLimits, shareCap, removeStaffMember, type Game } from "@/tycoon/model";
import { BALANCE } from "@/tycoon/balance";
import { addFloating } from "@/tycoon/floating";

// Shared by the preview and the original strict comparison in each choice.
const risks = {
  let_go: { threshold: 0.45, effect: "Perdi uno scienziato esperto" },
  filter_swap: { threshold: 0.5, effect: "Qualità −5", changes:(g:Game)=>{ g.quality = clamp(g.quality - 5, 0, 100); } },
  protocol_update: { threshold: 0.4, effect: "Reputazione −5", changes:(g:Game)=>{ g.reputation = clamp(g.reputation - 5, 0, 100); } },
  self_certification: { threshold: 0.4, effect: "Pagamento extra", loss: 40_000 },
};

// Transfers on resolution are distinct from the cash required to pick an option.
const auditPassed=(g:Game)=>g.quality>=55||g.staff.some(s=>s.role==="qa"&&s.skill>=4);
const auditFine=40_000;
const transfers={
  accept_humanitarian:220_000,
  write_grant:380_000,
  hire_expert_certifier:90_000,
  absorb_bills:-25_000,
};

export function decisionCash(g:Game,choice:EventChoice){
  const transfer=choice.id==="trust_team"&&!auditPassed(g)?-auditFine:(choice.transfer??0);
  const balance=g.cash-(choice.cost??0)+transfer;
  return {transfer,balance,minimum:balance-(choice.risk?.loss??0)};
}

export type EventChoice = {
  // Only edits gameplay counters on the supplied draft. No payments, rolls or UI.
  changes?: (draft:Game)=>void;
  transfer?:number;
  risk?: { threshold:number; effect:string; loss?:number; changes?:(g:Game)=>void };
  id: string;
  label: string;
  cost?: number;
  blurb: string;
  apply: (g: Game) => { log: string; tone: "good" | "bad" | "info" };
};

export type DecisionEvent = {
  id: string;
  title: string;
  category: "regulatory" | "science" | "market" | "staff" | "production" | "opportunity";
  description: string;
  choices: EventChoice[];
  canTrigger: (g: Game) => boolean;
  transient?: boolean;
};

// Do not reduce an older save's value when a positive bonus reaches the current cap.
function gainShare(g:Game,points:number){
  g.playerShare = Math.max(g.playerShare, Math.min(g.playerShare + points, shareCap(g)));
}
const definitions: DecisionEvent[] = [
  {
    id: "aifa_audit",
    title: "Bussano gli ispettori",
    category: "regulatory",
    description: "Due ispettori vogliono controllare i registri di produzione. Chi li accoglie?",
    canTrigger: (g) => g.week > 14 && g.stats.batches >= 2,
    choices: [
      {
        id: "hire_consultants",
        label: "Chiama i consulenti",
        cost: 65_000,
        blurb: "I consulenti sistemano i registri. Guadagni 5 punti qualità e 4 di reputazione.",
        changes: (g) => {
          g.quality = clamp(g.quality + 5, 0, 100);
          g.reputation = clamp(g.reputation + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -65_000);
          addFloating("−65.000 €", "bad", 1, 1);
          return { log: "I consulenti hanno sistemato i registri. Gli ispettori se ne vanno soddisfatti.", tone: "good" };
        },
      },
      {
        id: "trust_team",
        label: "Affidati alla squadra",
        blurb: "Eviti la multa con qualità almeno 55 o un analista di livello 4 o più. Altrimenti paghi 40.000 €.",
        changes: (g) => {
          if (auditPassed(g)) g.reputation = clamp(g.reputation + 6, 0, 100);
          else {
            g.quality = clamp(g.quality - 4, 0, 100);
            g.reputation = clamp(g.reputation - 5, 0, 100);
          }
        },
        apply: (g) => {
          if (auditPassed(g)) {
            return { log: "La squadra risponde a tutte le domande. Ispezione superata!", tone: "good" };
          } else {
            postCash(g, "event", -auditFine);
            return { log: "Mancano alcune firme. Paghi una multa di 40.000 €.", tone: "bad" };
          }
        },
      },
    ],
  },
  {
    id: "poach_attempt",
    title: "Un’offerta dalla concorrenza",
    category: "staff",
    description: "Un rivale offre il doppio dello stipendio a uno dei tuoi migliori scienziati. E il caffè gratis.",
    canTrigger: (g) => g.staff.some((s) => s.role === "scientist" && s.skill >= 4) && g.week > 20,
    choices: [
      {
        id: "counter_offer",
        label: "Offri un aumento",
        cost: 40_000,
        blurb: "Paghi un premio e aumenti lo stipendio del 15%. Ottieni 2 punti di conoscenza.",
        changes: (g) => {
          const sci = g.staff.find((s) => s.role === "scientist" && s.skill >= 4);
          if (sci) {
            sci.salary = Math.round(sci.salary * 1.15);
            g.science += 2;
          }
        },
        apply: (g) => {
          postCash(g, "event", -40_000);
          const person=g.staff.find(s=>s.role==="scientist"&&s.skill>=4);
          return { log: person ? person.name+" accetta l’aumento e resta in squadra." : "Offerta registrata.", tone: "good" };
        },
      },
      {
        id: "let_go",
        label: "Non rilanciare",
        risk: risks.let_go,
        blurb: "Non spendi nulla. C’è il 55% di probabilità che lo scienziato se ne vada.",
        apply: (g) => {
          if (nextRandom(g, g.seq) > risks.let_go.threshold) {
            const sciIdx = g.staff.findIndex((s) => s.role === "scientist" && s.skill >= 4);
            if (sciIdx >= 0) {
              const gone = g.staff[sciIdx]!;
              removeStaffMember(g, gone);
              return { log: `${gone.name} ha salutato tutti e ha portato la sua pipetta preferita dalla concorrenza.`, tone: "bad" };
            }
          }
          const person=g.staff.find(s=>s.role==="scientist"&&s.skill>=4);
          return { log: person ? person.name+" rifiuta l’offerta del rivale e resta in squadra." : "Nessuno lascia la squadra.", tone: "good" };
        },
      },
    ],
  },
  {
    id: "batch_rush_emergency",
    title: "Consegna urgente in ospedale",
    category: "opportunity",
    description: `Un ospedale chiede un lotto del tuo farmaco. Se accetti, prelevi subito ${BALANCE.ownProduct.unitsPerBatch} unità dalle tue scorte.`,
    canTrigger: (g) => g.stats.batches >= 5,
    choices: [
      {
        id: "accept_humanitarian",
        transfer: transfers.accept_humanitarian,
        label: "Consegna il lotto",
        blurb: "Incassi 220.000 €, registri un lotto e guadagni 8 punti di reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 8, 0, 100);
          const product=hospitalStock(g)!;
          product.stock=product.stock!-BALANCE.ownProduct.unitsPerBatch;
          g.stats.batches += 1;
          g.stats.revenue += 220_000;
        },
        apply: (g) => {
          postCash(g, "batches", transfers.accept_humanitarian);
          addFloating("+220.000 €", "gold", 1, 1);
          return { log: "Il lotto è arrivato all’alba. L’ospedale ringrazia!", tone: "good" };
        },
      },
      {
        id: "decline_humanitarian",
        label: "Rifiuta la consegna",
        blurb: "Prosegui con le consegne previste, senza costi né ricavi extra.",
        apply: () => {
          return { log: "L’ospedale cerca un altro fornitore. Il tuo programma resta invariato.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "green_synthesis_patent",
    title: "Una scoperta più pulita",
    category: "science",
    description: "Un nuovo metodo richiede meno solvente. Lo proteggi o lo condividi?",
    canTrigger: (g) => g.science >= 8 && g.rooms.some((r) => r.type === "discovery"),
    choices: [
      {
        id: "publish_and_patent",
        label: "Proteggi la scoperta",
        cost: 50_000,
        blurb: "Ottieni 9 punti di conoscenza e 5 di reputazione.",
        changes: (g) => {
          g.science += 9;
          g.reputation = clamp(g.reputation + 5, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -50_000);
          return { log: "Il metodo del tuo laboratorio attira l’attenzione delle altre aziende.", tone: "good" };
        },
      },
      {
        id: "open_science",
        label: "Pubblica il metodo",
        blurb: "Ottieni 4 punti di conoscenza e 9 di reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 9, 0, 100);
          g.science += 4;
        },
        apply: () => {
          return { log: "La rivista dedica la copertina alla tua scoperta!", tone: "good" };
        },
      },
    ],
  },
  {
    id: "raw_material_cartel",
    title: "Navi ferme in porto",
    category: "market",
    description: "Le navi sono in ritardo. Il fornitore può ancora consegnarti una scorta di materiali.",
    canTrigger: (g) => g.week > 16,
    choices: [
      {
        id: "stockpile_now",
        label: "Fai scorta adesso",
        cost: 55_000,
        blurb: "Ricevi 6 unità di solvente e 6 di principio attivo.",
        changes: (g) => {
          addEventStock(g,"raw_material_cartel");
        },
        apply: (g) => {
          postCash(g, "event", -55_000);
          return { log: "I materiali sono arrivati prima del blocco.", tone: "good" };
        },
      },
      {
        id: "risk_fluctuation",
        label: "Usa materiali meno pregiati",
        blurb: "Risparmi sulla fornitura ma perdi 2 punti qualità.",
        changes: (g) => {
          g.quality = clamp(g.quality - 2, 0, 100);
        },
        apply: () => {
          return { log: "Restano i materiali di seconda scelta. La qualità cala di 2 punti.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "eu_innovation_grant",
    title: "Fondi europei per la ricerca",
    category: "opportunity",
    description: "Per ricevere il contributo europeo devi pagare chi prepara la domanda. Sono solo 184 pagine.",
    canTrigger: (g) => g.reputation >= 45 && g.science >= 5,
    choices: [
      {
        id: "write_grant",
        transfer: transfers.write_grant,
        label: "Affida la domanda a esperti",
        cost: 30_000,
        blurb: "Anticipi 30.000 € e ricevi 380.000 €. Guadagni 350.000 € e 8 punti di conoscenza.",
        changes: (g) => {
          g.science += 8;
        },
        apply: (g) => {
          postCash(g, "event", -30_000);
          postCash(g, "grants", transfers.write_grant);
          addFloating("+350.000 €", "gold", 1, 1);
          return { log: "Bando vinto! Dopo aver pagato gli esperti, ti restano 350.000 € in più.", tone: "good" };
        },
      },
      {
        id: "skip_grant",
        label: "Rinuncia al contributo",
        blurb: "Nessuna spesa e nessun contributo.",
        apply: () => {
          return { log: "Domanda archiviata. La stampante tira un sospiro di sollievo.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "reactor_breakdown",
    title: "Guarnizione in sciopero",
    category: "production",
    description: "Durante la lavorazione la squadra nota una guarnizione usurata. Chi interviene?",
    canTrigger: (g) => g.week > 12,
    transient: true,
    choices: [
      {
        id: "express_repair",
        label: "Chiama i tecnici",
        cost: 75_000,
        blurb: "Guadagni 2 punti qualità.",
        changes: (g) => {
          g.quality = clamp(g.quality + 2, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -75_000);
          addFloating("−75.000 €", "bad", 1, 1);
          return { log: "La guarnizione nuova tiene. Il reattore torna a fare le fusa.", tone: "good" };
        },
      },
      {
        id: "patch_internally",
        label: "Ripara con la squadra",
        blurb: "Risparmi sui tecnici ma perdi 4 punti qualità.",
        changes: (g) => {
          g.quality = clamp(g.quality - 4, 0, 100);
        },
        apply: () => {
          return { log: "La squadra ripara il guasto. La qualità ne risente.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "api_supplier_crisis",
    title: "Un’asta per il magazzino",
    category: "market",
    description: "Un fornitore chiude e vende all’asta il principio attivo, l’ingrediente che dà effetto al farmaco.",
    canTrigger: (g) => g.week > 18,
    choices: [
      {
        id: "buy_auction",
        label: "Compra all’asta",
        cost: 90_000,
        blurb: "Ricevi 25 unità di principio attivo.",
        changes: (g) => {
          addEventStock(g,"api_supplier_crisis");
        },
        apply: (g) => {
          postCash(g, "event", -90_000);
          addFloating("+25 principio attivo", "gold", 1, 1);
          return { log: "Asta vinta! Hai 25 unità di principio attivo in più.", tone: "good" };
        },
      },
      {
        id: "pass_auction",
        label: "Salta l’asta",
        blurb: "Tieni i soldi e continui con i fornitori abituali.",
        apply: () => {
          return { log: "L’asta si chiude senza offerte da parte tua.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "press_investigation",
    title: "Microfoni al cancello",
    category: "regulatory",
    description: "Un giornalista indaga sugli scarichi delle fabbriche. Vorrebbe visitare i tuoi impianti.",
    canTrigger: (g) => g.week > 22 && g.reputation > 30 && g.stats.batches>0,
    choices: [
      {
        id: "open_doors",
        label: "Invita un esperto",
        cost: 45_000,
        blurb: "Mostri gli impianti a un esperto indipendente. Ottieni 7 punti di reputazione e 3 di qualità.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 7, 0, 100);
          g.quality = clamp(g.quality + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -45_000);
          return { log: "L’esperto elogia i controlli durante la visita. Ottima pubblicità!", tone: "good" };
        },
      },
      {
        id: "no_comment",
        label: "Rifiuta l’intervista",
        blurb: "Non spendi nulla ma perdi 4 punti di reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation - 4, 0, 100);
        },
        apply: () => {
          return { log: "Il silenzio alimenta i sospetti. La reputazione cala.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "union_strike",
    title: "Una brioche per tutti",
    category: "staff",
    description: "La squadra chiede la colazione a inizio turno. Il bar del quartiere fa anche consegne.",
    canTrigger: (g) => g.staff.length >= 4 && g.week > 15,
    choices: [
      {
        id: "sign_pact",
        label: "Offri la colazione",
        cost: 35_000,
        blurb: "Ogni persona guadagna fino a 25 punti di morale. La qualità sale di 4 punti.",
        changes: (g) => {
          for (const s of g.staff) {
            s.morale = Math.min(100, (s.morale ?? 75) + 25);
          }
          g.quality = clamp(g.quality + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -35_000);
          return { log: "Le brioche calde vanno a ruba. Qualcuno prenota già quelle di domani.", tone: "good" };
        },
      },
      {
        id: "hard_line",
        label: "Declina la proposta",
        blurb: "Non spendi nulla. Ogni persona perde fino a 20 punti di morale.",
        changes: (g) => {
          for (const s of g.staff) {
            const morale = s.morale ?? 75;
            s.morale = Math.min(morale, Math.max(20, morale - 20));
          }
        },
        apply: () => {
          return { log: "Niente colazione per la squadra. Qualcuno ha già nascosto i biscotti.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "cleanroom_contamination",
    title: "Polvere nella sala sterile",
    category: "regulatory",
    description: "I sensori segnalano troppa polvere nella sala che deve restare sterile. Quanto spendi per intervenire?",
    canTrigger: () => true,
    transient: true,
    choices: [
      {
        id: "h2o2_fumigation",
        label: "Pulisci tutta la sala",
        cost: 50_000,
        blurb: "La pulizia completa migliora la qualità fino a 6 punti.",
        changes: (g) => {
          g.quality = clamp(g.quality + 6, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -50_000);
          return { log: "La sala torna pulita. I sensori danno il via libera.", tone: "good" };
        },
      },
      {
        id: "filter_swap",
        label: "Cambia solo i filtri",
        cost: 15_000,
        risk: risks.filter_swap,
        blurb: "Hai una probabilità su due di perdere fino a 5 punti qualità.",
        apply: (g) => {
          postCash(g, "event", -15_000);
          if (nextRandom(g, g.seq) > risks.filter_swap.threshold) {
            risks.filter_swap.changes(g);
            return { log: "Il cambio dei filtri non basta. La qualità cala.", tone: "bad" };
          }
          return { log: "Con i nuovi filtri i sensori tornano alla normalità.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "ai_drug_design",
    title: "Un aiuto per la ricerca",
    category: "science",
    description: "Una piccola azienda di Zurigo ti offre un programma per confrontare le molecole.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "discovery") && g.week > 25,
    choices: [
      {
        id: "license_ai",
        label: "Compra il programma",
        cost: 80_000,
        blurb: "Ricevi subito 10 punti di conoscenza. La velocità dei progetti resta invariata.",
        changes: (g) => {
          g.science += 10;
        },
        apply: (g) => {
          postCash(g, "event", -80_000);
          addFloating("+10 conoscenza", "gold", 1, 1);
          return { log: "La squadra prova il programma e guadagna 10 punti di conoscenza.", tone: "good" };
        },
      },
      {
        id: "stick_to_bench",
        label: "Tieni i tuoi strumenti",
        blurb: "Nessuna spesa o conoscenza extra.",
        apply: () => {
          return { log: "La squadra continua con gli strumenti di sempre.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "energy_crisis",
    title: "Bolletta ad alta tensione",
    category: "production",
    description: "Sale il prezzo dell’elettricità. Paghi l’aumento o finanzi un progetto di energia solare?",
    canTrigger: (g) => g.week > 20,
    choices: [
      {
        id: "solar_rooftop",
        label: "Finanzia i pannelli solari",
        cost: 95_000,
        blurb: "Guadagni 4 punti di reputazione. La potenza del campus resta uguale.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -95_000);
          addFloating("−95.000 €", "bad", 1, 1);
          return { log: "I pannelli fanno un figurone con i visitatori.", tone: "good" };
        },
      },
      {
        id: "absorb_bills",
        transfer: transfers.absorb_bills,
        label: "Paga l’aumento",
        blurb: "Vengono addebitati subito 25.000 €, anche se vai in rosso.",
        apply: (g) => {
          postCash(g, "event", transfers.absorb_bills);
          return { log: "Hai pagato i 25.000 € in più in bolletta.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "clinical_adverse_event",
    title: "Una segnalazione dall’ospedale",
    category: "science",
    description: "Due volontari segnalano disturbi lievi durante uno studio. Il comitato che li tutela vuole una risposta.",
    canTrigger: (g) => g.pipeline.some((p) => p.stage.startsWith("phase")),
    transient: true,
    choices: [
      {
        id: "deep_audit",
        label: "Ripeti i controlli",
        cost: 60_000,
        blurb: "Ottieni 5 punti qualità e 3 di reputazione.",
        changes: (g) => {
          g.quality = clamp(g.quality + 5, 0, 100);
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -60_000);
          return { log: "Il comitato apprezza la precisione dei nuovi controlli.", tone: "good" };
        },
      },
      {
        id: "protocol_update",
        label: "Aggiorna i documenti",
        risk: risks.protocol_update,
        blurb: "Non anticipi nulla. Hai il 60% di probabilità di perdere fino a 5 punti di reputazione.",
        apply: (g) => {
          if (nextRandom(g, g.seq) > risks.protocol_update.threshold) {
            risks.protocol_update.changes(g);
            return { log: "Il comitato ti richiama. La reputazione cala.", tone: "bad" };
          }
          return { log: "Il comitato accetta i documenti aggiornati.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "university_spin_off",
    title: "Una proposta dall’università",
    category: "science",
    description: "Tre ricercatori ti offrono i diritti su una scoperta. Il rettore ha già ordinato il caffè.",
    canTrigger: (g) => g.science >= 10 && g.week > 30,
    choices: [
      {
        id: "buy_patent_rights",
        label: "Compra i diritti",
        cost: 130_000,
        blurb: "Ricevi 12 punti di conoscenza e 6 di reputazione. I progetti in corso restano gli stessi.",
        changes: (g) => {
          g.science += 12;
          g.reputation = clamp(g.reputation + 6, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -130_000);
          addFloating("+12 conoscenza", "gold", 1, 1);
          return { log: "Accordo firmato in aula magna! La squadra acquisisce nuove conoscenze.", tone: "good" };
        },
      },
      {
        id: "pass_deal",
        label: "Rifiuta la proposta",
        blurb: "Ti concentri sui progetti aperti, senza spese extra.",
        apply: () => {
          return { log: "Niente accordo. Resta il caffè con il rettore.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "fda_priority_voucher",
    title: "Una vetrina negli Stati Uniti",
    category: "opportunity",
    description: "Puoi presentare la tua azienda a nuovi clienti americani. Vale la spesa?",
    canTrigger: (g) => g.week > 35 && g.stats.batches >= 8,
    choices: [
      {
        id: "buy_voucher",
        label: "Prenota la presentazione",
        cost: 180_000,
        blurb: "Guadagni fino a 4 punti di quota di mercato e 8 di reputazione.",
        changes: (g) => {
          gainShare(g, 4);
          g.reputation = clamp(g.reputation + 8, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -180_000);
          addFloating("Nuovi clienti", "gold", 1, 1);
          return { log: "Dopo la presentazione i clienti americani vogliono conoscerti.", tone: "good" };
        },
      },
      {
        id: "pass_voucher",
        label: "Rinuncia alla vetrina",
        blurb: "Tieni i soldi e prosegui con il piano attuale.",
        apply: () => {
          return { log: "La presentazione salta. Il programma resta invariato.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "rival_counterfeit",
    title: "Un rivale in difficoltà",
    category: "market",
    description: "Un concorrente è finito sui giornali per un problema di qualità. I suoi clienti cercano alternative.",
    canTrigger: (g) => g.week > 25,
    choices: [
      {
        id: "campaign_trust",
        label: "Fai pubblicità",
        cost: 40_000,
        blurb: "La tua quota di mercato sale fino a 3 punti. Il concorrente può perdere fino a 3 punti.",
        changes: (g) => {
          const topRival = decisionRival(g, "rival_counterfeit");
          if (!topRival) return;
          gainShare(g, 3);
          topRival.share = Math.min(topRival.share, Math.max(topRival.share - 3, 5));
        },
        apply: (g) => {
          postCash(g, "event", -40_000);
          return { log: "Il centralino squilla. I clienti del concorrente hanno trovato il tuo numero!", tone: "good" };
        },
      },
      {
        id: "low_profile",
        label: "Evita commenti",
        blurb: "Guadagni 2 punti di reputazione senza spendere.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 2, 0, 100);
        },
        apply: () => {
          return { log: "I clienti apprezzano la tua discrezione.", tone: "good" };
        },
      },
    ],
  },
  {
    id: "hospital_network_pact",
    title: "Una mano ai giovani medici",
    category: "opportunity",
    description: "Gli ospedali universitari cercano fondi per tre giovani medici che studiano le malattie rare.",
    canTrigger: (g) => g.reputation >= 40 && g.week > 20,
    choices: [
      {
        id: "fund_fellowship",
        label: "Finanzia tre borse",
        cost: 55_000,
        blurb: "Ottieni 6 punti di conoscenza e 5 di reputazione.",
        changes: (g) => {
          g.science += 6;
          g.reputation = clamp(g.reputation + 5, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -55_000);
          return { log: "I tre medici possono continuare gli studi sulle malattie rare.", tone: "good" };
        },
      },
      {
        id: "standard_agreement",
        label: "Rinuncia alle borse",
        blurb: "Non sostieni spese extra.",
        apply: () => {
          return { log: "Gli ospedali cercheranno altri finanziatori.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "tax_rd_credit",
    title: "Controllo sulle spese di ricerca",
    category: "regulatory",
    description: "Il fisco ti chiede di giustificare le spese di ricerca. Chi prepara i documenti?",
    canTrigger: (g) => g.week > 30 && g.science >= 8,
    choices: [
      {
        id: "hire_expert_certifier",
        transfer: transfers.hire_expert_certifier,
        label: "Incarica un esperto",
        cost: 35_000,
        blurb: "Paghi 35.000 € per ottenere un rimborso di 90.000 €. Ti restano 55.000 € in più.",
        apply: (g) => {
          postCash(g, "event", -35_000);
          postCash(g, "grants", transfers.hire_expert_certifier);
          return { log: "Il fisco approva il rimborso. Dopo le spese guadagni 55.000 €.", tone: "good" };
        },
      },
      {
        id: "self_certification",
        label: "Usa i tuoi registri",
        risk: risks.self_certification,
        blurb: "Nessun anticipo. Hai il 60% di probabilità di dover pagare 40.000 €.",
        apply: (g) => {
          if (nextRandom(g, g.seq) > risks.self_certification.threshold) {
            postCash(g, "event", -risks.self_certification.loss);
            return { log: "I registri sono incompleti. Paghi 40.000 € in più.", tone: "bad" };
          }
          return { log: "I conti tornano. La verifica si chiude senza spese.", tone: "good" };
        },
      },
    ],
  },
  // M5.4b — 10 nuovi dilemmi contestuali ai sistemi reali M4–M5.3
  {
    id: "partnership_milestone_dinner",
    title: "A cena con il cliente",
    category: "opportunity",
    description: "Il cliente vuole fare il punto sull’accordo in corso. Lo inviti a cena o gli scrivi?",
    canTrigger: (g) => g.partnership?.status === "active",
    choices: [
      {
        id: "host_executive_dinner",
        label: "Offri la cena",
        cost: 28_000,
        blurb: "Guadagni 5 punti di reputazione e 3 di qualità. Hai una settimana in più per completare l’accordo.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 5, 0, 100);
          g.quality = clamp(g.quality + 3, 0, 100);
          const agreement = g.partnership;
          if (agreement?.status === "active") {
            agreement.dueWeek += 1;
            const job = g.jobs.find((j) => j.partnershipId === agreement.id);
            if (job?.promise) job.due = agreement.dueWeek;
          }
        },
        apply: (g) => {
          postCash(g, "event", -28_000);
          addFloating("+1 sett. accordo", "gold", 1, 1);
          return { log: "Tra la cena e il dolce, il cliente ti concede una settimana in più.", tone: "good" };
        },
      },
      {
        id: "send_slide_deck",
        label: "Invia il riepilogo",
        blurb: "Guadagni 2 punti di reputazione senza spese extra.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 2, 0, 100);
        },
        apply: () => {
          return { log: "Il cliente apprezza il riepilogo. La scadenza resta invariata.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "reserve_grid_surge",
    title: "Uno sbalzo di corrente",
    category: "production",
    description: "La rete elettrica avrà uno sbalzo. Servono almeno 3 unità di carica per evitare un calo di reputazione.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore")),
    choices: [
      {
        id: "charge_reserve_boost",
        label: "Ricarica la riserva",
        cost: 22_000,
        blurb: "Aggiungi fino a 4 unità di carica e guadagni 2 punti qualità.",
        changes: (g) => {
          const pwr = g.rooms.find((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore"));
          if (pwr) pwr.reserveCharge = Math.min(reserveLimits(g).maxCharge, (pwr.reserveCharge ?? 0) + 4);
          g.quality = clamp(g.quality + 2, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -22_000);
          return { log: "La centralina è pronta per lo sbalzo.", tone: "good" };
        },
      },
      {
        id: "ride_with_existing_charge",
        label: "Usa la carica attuale",
        blurb: "Sotto 3 unità di carica perdi un punto di reputazione. Con almeno 3 eviti il calo.",
        changes: (g) => {
          const pwr = g.rooms.find((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore"));
          if ((pwr?.reserveCharge ?? 0) < 3) g.reputation = clamp(g.reputation - 1, 0, 100);
        },
        apply: (g) => {
          const pwr = g.rooms.find((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore"));
          if ((pwr?.reserveCharge ?? 0) >= 3) {
            return { log: "La riserva basta per superare lo sbalzo.", tone: "good" };
          }
          return { log: "Le luci tremolano. Qualche cliente chiama per protestare.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "workshop_spare_parts_offer",
    title: "Ricambi in offerta",
    category: "production",
    description: "Un fornitore offre all’officina uno sconto su valvole e guarnizioni.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "workshop"),
    choices: [
      {
        id: "buy_spare_kit",
        label: "Compra i ricambi",
        cost: 25_000,
        blurb: "Guadagni 3 punti qualità e 2 di reputazione.",
        changes: (g) => {
          g.quality = clamp(g.quality + 3, 0, 100);
          g.reputation = clamp(g.reputation + 2, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -25_000);
          return { log: "I nuovi pezzi arrivano in officina. I tecnici ringraziano.", tone: "good" };
        },
      },
      {
        id: "skip_spare_kit",
        label: "Rimanda l’acquisto",
        blurb: "Mantieni le scorte attuali senza spendere.",
        apply: () => ({ log: "Acquisto rimandato al prossimo ordine.", tone: "info" }),
      },
    ],
  },
  {
    id: "prototype_benchmark_leak",
    title: "I tuoi prototipi in copertina",
    category: "science",
    description: "Una rivista vuole raccontare come nascono i tuoi prototipi. Quanto spazio le dedichi?",
    canTrigger: (g) => g.rooms.some((r) => r.type === "proto"),
    choices: [
      {
        id: "commission_proto_feature",
        label: "Finanzia il servizio",
        cost: 30_000,
        blurb: "Guadagni 5 punti di conoscenza e 4 di reputazione.",
        changes: (g) => {
          g.science += 5;
          g.reputation = clamp(g.reputation + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -30_000);
          addFloating("+5 conoscenza", "gold", 1, 1);
          return { log: "I tuoi prototipi finiscono in copertina!", tone: "good" };
        },
      },
      {
        id: "short_quote_only",
        label: "Rilascia un’intervista",
        blurb: "Guadagni 2 punti di conoscenza senza spese.",
        changes: (g) => {
          g.science += 2;
        },
        apply: () => {
          return { log: "La rivista pubblica una breve intervista alla squadra.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "devstudio_focus_group",
    title: "Cosa ne pensano i medici?",
    category: "science",
    description: "Medici e farmacisti possono aiutarti a capire chi comprerebbe i tuoi prossimi prodotti.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "devstudio"),
    choices: [
      {
        id: "run_full_focus_group",
        label: "Organizza l’incontro",
        cost: 35_000,
        blurb: "Guadagni 4 punti di conoscenza, fino a 2 punti di quota di mercato e 3 di reputazione.",
        changes: (g) => {
          g.science += 4;
          gainShare(g, 2);
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -35_000);
          return { log: "I consigli dei medici aiutano a trovare nuovi clienti.", tone: "good" };
        },
      },
      {
        id: "email_survey",
        label: "Invia un questionario",
        blurb: "Guadagni 2 punti di conoscenza senza spendere.",
        changes: (g) => {
          g.science += 2;
        },
        apply: () => {
          return { log: "Dalle risposte arrivano idee utili per i prossimi prodotti.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "qc_rapid_calibration_check",
    title: "Un confronto tra laboratori",
    category: "regulatory",
    description: "Il laboratorio regionale invita i tuoi analisti a confrontare i risultati dei controlli di qualità.",
    canTrigger: (g) =>
      g.rooms.some(
        (r) =>
          r.type === "qc" &&
          r.slots.some((s) => s.item?.defId === "analizzatore-rapido" || s.item?.defId === "autoverifica"),
      ),
    choices: [
      {
        id: "enter_ring_trial",
        label: "Partecipa alla prova",
        cost: 18_000,
        blurb: "Guadagni 4 punti qualità, 3 di reputazione e uno di conoscenza.",
        changes: (g) => {
          g.quality = clamp(g.quality + 4, 0, 100);
          g.reputation = clamp(g.reputation + 3, 0, 100);
          g.science += 1;
        },
        apply: (g) => {
          postCash(g, "event", -18_000);
          return { log: "Ottimo risultato nel confronto con il laboratorio regionale!", tone: "good" };
        },
      },
      {
        id: "observe_results",
        label: "Leggi i risultati",
        blurb: "Non partecipi alla prova e non spendi nulla.",
        apply: () => ({ log: "Il laboratorio ha ricevuto i risultati del confronto.", tone: "info" }),
      },
    ],
  },
  {
    id: "wellness_ergonomics_day",
    title: "Una giornata per la squadra",
    category: "staff",
    description: "Tra un turno e l’altro, il personale propone una giornata di giochi e relax al campus.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "wellness" || r.type === "arcade"),
    choices: [
      {
        id: "sponsor_wellness_day",
        label: "Finanzia la giornata",
        cost: 20_000,
        blurb: "Ogni persona recupera fino a 25 punti energia e 8 di morale. Guadagni 3 punti di reputazione.",
        changes: (g) => {
          for (const member of g.staff) {
            member.energy = clamp((member.energy ?? 80) + 25, 0, 100);
            member.morale = clamp((member.morale ?? 75) + 8, 0, 100);
          }
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -20_000);
          return { log: "Una giornata di giochi e riposo rimette in forze la squadra.", tone: "good" };
        },
      },
      {
        id: "keep_regular_breaks",
        label: "Mantieni le pause",
        blurb: "Ogni persona recupera fino a 3 punti di morale senza spese extra.",
        changes: (g) => {
          for (const member of g.staff) member.morale = clamp((member.morale ?? 75) + 3, 0, 100);
        },
        apply: () => {
          return { log: "Biscotti al cambio turno. Un piccolo gesto che fa piacere.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "own_product_pharmacy_boom",
    title: "Una vetrina in farmacia",
    category: "market",
    description: "Le farmacie vogliono mettere in vetrina il tuo farmaco. Aumenti le scorte?",
    canTrigger: (g) => g.products.length > 0 && g.week > 20,
    choices: [
      {
        id: "express_pharmacy_stock",
        label: "Aumenta le scorte",
        cost: 42_000,
        blurb: "Ricevi fino a 24 unità del farmaco e fino a 2 punti di quota di mercato.",
        changes: (g) => {
          const prod = windowProduct(g);
          if (prod) prod.stock = Math.min(BALANCE.ownProduct.maxStock, (prod.stock ?? 0) + 24);
          gainShare(g, 2);
        },
        apply: (g) => {
          postCash(g, "event", -42_000);
          addFloating("Rifornimento", "gold", 1, 1);
          return { log: "Le farmacie mettono il tuo prodotto in vetrina.", tone: "good" };
        },
      },
      {
        id: "keep_standard_allocation",
        label: "Mantieni le consegne",
        blurb: "Lasci invariata la fornitura, senza spese aggiuntive.",
        apply: () => ({ log: "Le consegne continuano come previsto.", tone: "info" }),
      },
    ],
  },
  {
    id: "own_product_stockout_press",
    title: "Scaffali vuoti in farmacia",
    category: "market",
    description: "Le farmacie aspettano un rifornimento. Un’altra azienda può consegnare subito il farmaco esaurito.",
    canTrigger: (g) => g.products.some((p) => (p.stockoutWeeks ?? 0) >= 1),
    choices: [
      {
        id: "emergency_contract_batch",
        label: "Compra da un’altra azienda",
        cost: 38_000,
        blurb: "Ricevi fino a 20 unità del farmaco esaurito e 3 punti di reputazione.",
        changes: (g) => {
          const low = emptyShelf(g);
          if (low) { low.stock = Math.min(BALANCE.ownProduct.maxStock, (low.stock ?? 0) + 20); low.stockoutWeeks=0; }
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -38_000);
          return { log: "Il fornitore consegna in tempo. I clienti tirano un sospiro di sollievo.", tone: "good" };
        },
      },
      {
        id: "transparent_apology",
        label: "Avvisa dei ritardi",
        blurb: "Non spendi nulla ma perdi 2 punti di reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation - 2, 0, 100);
        },
        apply: () => {
          return { log: "Le farmacie ricevono il tuo avviso. Alcuni clienti rinunciano all’ordine.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "receiving_dock_discount",
    title: "Un corriere in anticipo",
    category: "production",
    description: "Si è liberato un posto per una consegna. Vuoi approfittarne per fare scorta di materiali?",
    canTrigger: (g) =>
      g.rooms.some((r) => r.type === "warehouse" && r.slots.some((s) => s.item?.defId === "pianificatore")),
    choices: [
      {
        id: "grab_dock_bundle",
        label: "Ricevi subito i materiali",
        cost: 42_000,
        blurb: "Ricevi 6 unità di principio attivo, 6 di solvente e 5 di eccipiente.",
        changes: (g) => {
          addEventStock(g,"receiving_dock_discount");
        },
        apply: (g) => {
          postCash(g, "event", -42_000);
          addFloating("+17 materiali", "gold", 1, 1);
          return { log: "Il corriere ha consegnato i materiali in magazzino.", tone: "good" };
        },
      },
      {
        id: "leave_dock_free",
        label: "Lascia il posto libero",
        blurb: "Mantieni gli arrivi programmati senza costi extra.",
        apply: () => ({ log: "Restano confermate le consegne già prenotate.", tone: "info" }),
      },
    ],
  },
  ...campusDecisions.map(event=>({...event,transient:true})),
];

// Settlement retains the public choice.apply contract for simulation and saves.
// Evaluate the story first so conditional events see the original campus.
export const DECISION_EVENTS: DecisionEvent[] = definitions.map(event=>({
  ...event,
  canTrigger:g=>event.canTrigger(g)&&decisionRelevant(g,event.id),
  choices:event.choices.map(choice=>{
    const change=choice.changes;
    if(!change)return choice;
    return {...choice,apply:(g:Game)=>{
      const result=choice.apply(g);
      change(g);
      return result;
    }};
  })
}));

// The saved ID is authoritative. Old snapshots can still contain stale wording.
export function decisionStory(saved: {id:string;title:string;description:string}){
  const event=DECISION_EVENTS.find(row=>row.id===saved.id)??saved;
  return {title:event.title,description:event.description};
}
