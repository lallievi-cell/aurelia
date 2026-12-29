import { postCash } from "@/tycoon/engine/cash";
import { nextRandom } from "@/tycoon/engine/foundation";
import { clamp, type Game } from "@/tycoon/model";
import { BALANCE } from "@/tycoon/balance";
import { addFloating } from "@/tycoon/floating";

// Shared by the preview and the original strict comparison in each choice.
const risks = {
  let_go: { threshold: 0.45, effect: "Perdi uno scienziato esperto" },
  filter_swap: { threshold: 0.5, effect: "Qualità −5", changes:(g:Game)=>{ g.quality = clamp(g.quality - 5, 0, 100); } },
  protocol_update: { threshold: 0.4, effect: "Reputazione −5", changes:(g:Game)=>{ g.reputation = clamp(g.reputation - 5, 0, 100); } },
  self_certification: { threshold: 0.4, effect: "Conguaglio", loss: 40_000 },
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
};

/* MG7.3 — copy pass in original Italian Atelier tone: warm, sharp, mildly satirical and
   strictly honest about real game effects. IDs, triggers, costs and apply math unchanged. */
const definitions: DecisionEvent[] = [
  {
    id: "aifa_audit",
    title: "Bussano gli ispettori",
    category: "regulatory",
    description: "Due ispettori in doppiopetto grigio e valigetta impeccabile aspettano al cancello: vogliono controllare registri GMP, fiale e pure la macchinetta del caffè in corridoio.",
    canTrigger: (g) => g.week > 14 && g.stats.batches >= 2,
    choices: [
      {
        id: "hire_consultants",
        label: "Chiama gli ex-ispettori",
        cost: 65_000,
        blurb: "Squadra di consulenti lampo: mette in riga i faldoni e fa salire qualità e reputazione.",
        changes: (g) => {
          g.quality = clamp(g.quality + 5, 0, 100);
          g.reputation = clamp(g.reputation + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -65_000);
          addFloating("-65k €", "bad", 1, 1);
          return { log: "Registri tirati a lucido: gli ispettori sono usciti sorridendo e quasi commossi.", tone: "good" };
        },
      },
      {
        id: "trust_team",
        label: "Si va in campo con la nostra squadra",
        blurb: "Con un QA esperto (liv. 4+) o qualità alta (55+) fai bella figura gratis. Altrimenti rischi una multa da 40.000 €.",
        changes: (g) => {
          if (auditPassed(g)) g.reputation = clamp(g.reputation + 6, 0, 100);
          else {
            g.quality = clamp(g.quality - 4, 0, 100);
            g.reputation = clamp(g.reputation - 5, 0, 100);
          }
        },
        apply: (g) => {
          if (auditPassed(g)) {
            return { log: "Il team QA ha risposto a memoria perfino sui numeri di lotto: zero rilievi critici!", tone: "good" };
          } else {
            postCash(g, "event", -auditFine);
            return { log: "Qualche firma mancava davvero: prescrizioni da sanare e multa da 40.000 €.", tone: "bad" };
          }
        },
      },
    ],
  },
  {
    id: "poach_attempt",
    title: "Caccia grossa al talento",
    category: "staff",
    description: "Una multinazionale rivale ha offerto a uno dei tuoi scienziati di punta stipendio doppio, parcheggio coperto e il diritto sacro al secondo espresso gratis.",
    canTrigger: (g) => g.staff.some((s) => s.role === "scientist" && s.skill >= 4) && g.week > 20,
    choices: [
      {
        id: "counter_offer",
        label: "Rilancia con un bonus fedeltà",
        cost: 40_000,
        blurb: "Alza lo stipendio del 15%, aggiunge +2 conoscenza e blinda lo scienziato al bancone.",
        changes: (g) => {
          const sci = g.staff.find((s) => s.role === "scientist" && s.skill >= 4);
          if (sci) {
            sci.salary = Math.round(sci.salary * 1.15);
            g.science += 2;
          }
        },
        apply: (g) => {
          postCash(g, "event", -40_000);
          return { log: "Controfferta accettata: resta con noi, con camice stirato e morale altissimo.", tone: "good" };
        },
      },
      {
        id: "let_go",
        label: "Tieni il punto sul bilancio",
        risk: risks.let_go,
        blurb: "Lascia che sia il ricercatore a decidere se restare.",
        apply: (g) => {
          if (nextRandom(g, g.seq) > risks.let_go.threshold) {
            const sciIdx = g.staff.findIndex((s) => s.role === "scientist" && s.skill >= 4);
            if (sciIdx >= 0) {
              const gone = g.staff.splice(sciIdx, 1)[0]!;
              return { log: `${gone.name} ha salutato tutti e ha portato la sua pipetta preferita dalla concorrenza.`, tone: "bad" };
            }
          }
          return { log: "Lo scienziato ha sorriso all'offerta dei rivali e l'ha usata come sottobicchiere.", tone: "good" };
        },
      },
    ],
  },
  {
    id: "batch_rush_emergency",
    title: "Codice rosso in corsia",
    category: "opportunity",
    description: "Un consorzio di ospedali pediatrici è rimasto quasi a secco di un farmaco oncologico iniettabile e chiede una consegna lampo fuori calendario.",
    canTrigger: (g) => g.stats.batches >= 5,
    choices: [
      {
        id: "accept_humanitarian",
        transfer: transfers.accept_humanitarian,
        label: "Prendi il turno straordinario",
        blurb: "Incasso immediato di 220.000 €, +1 lotto registrato e grande spinta alla reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 8, 0, 100);
          g.stats.batches += 1;
          g.stats.revenue += 220_000;
        },
        apply: (g) => {
          postCash(g, "batches", transfers.accept_humanitarian);
          addFloating("+220k €", "gold", 1, 1);
          return { log: "Casse caricate all'alba e consegna perfetta: i reparti ringraziano e la reputazione vola!", tone: "good" };
        },
      },
      {
        id: "decline_humanitarian",
        label: "Resta sul piano ordinario",
        blurb: "Evita la corsa fuori programma e mantieni le linee concentrate sui contratti già in corso.",
        apply: () => {
          return { log: "Richiesta declinata con garbo: la produzione resta sui ritmi pianificati.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "green_synthesis_patent",
    title: "La provetta sostenibile",
    category: "science",
    description: "Un tuo ricercatore ha trovato una via di sintesi che taglia del 60% i solventi tossici — e giura di averlo sognato durante la pausa tisana.",
    canTrigger: (g) => g.science >= 8 && g.rooms.some((r) => r.type === "discovery"),
    choices: [
      {
        id: "publish_and_patent",
        label: "Deposita il brevetto di processo",
        cost: 50_000,
        blurb: "Tutela industriale della ricetta: +4 conoscenza e +5 reputazione.",
        changes: (g) => {
          g.science += 4;
          g.reputation = clamp(g.reputation + 5, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -50_000);
          return { log: "Brevetto di sintesi verde registrato: timbro lucido e prestigio garantito.", tone: "good" };
        },
      },
      {
        id: "open_science",
        label: "Pubblica tutto in Open-Access",
        blurb: "Nessun costo: grande eco scientifica con +6 conoscenza e +9 reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 9, 0, 100);
          g.science += 6;
        },
        apply: (g) => {
          return { log: `La rivista scientifica mette ${g.name} in copertina: mail di complimenti da mezzo continente!`, tone: "good" };
        },
      },
    ],
  },
  {
    id: "raw_material_cartel",
    title: "Navi ferme e solventi cari",
    category: "market",
    description: "Un blocco nei trasporti marittimi ha trasformato i listini chimici in un tabellone del bingo: scorte ballerine e prezzi che ballano peggio.",
    canTrigger: (g) => g.week > 16,
    choices: [
      {
        id: "stockpile_now",
        label: "Riempi il magazzino subito",
        cost: 120_000,
        blurb: "Scorta immediata di +15 solventi e +10 API prima che il listino decolli.",
        changes: (g) => {
          g.solvent += 15;
          g.api += 10;
        },
        apply: (g) => {
          postCash(g, "event", -120_000);
          return { log: "Scaffali pieni fino al soffitto: per mesi non dovremo neppure guardare i listini.", tone: "good" };
        },
      },
      {
        id: "risk_fluctuation",
        label: "Compra solo al bisogno",
        blurb: "Conserva liquidità adesso, ma rischi una lieve flessione di qualità (-2).",
        changes: (g) => {
          g.quality = clamp(g.quality - 2, 0, 100);
        },
        apply: () => {
          return { log: "Qualche fusto è arrivato tardi: lieve scossone sulla qualità del mese.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "eu_innovation_grant",
    title: "Bando Horizon Health",
    category: "opportunity",
    description: "Bruxelles apre un bando per officine biotecnologiche moderne. Moduli da compilare: soltanto 184 pagine in triplice copia, niente di spaventoso.",
    canTrigger: (g) => g.reputation >= 45 && g.science >= 5,
    choices: [
      {
        id: "write_grant",
        transfer: transfers.write_grant,
        label: "Affida il fascicolo agli esperti",
        cost: 30_000,
        blurb: "Incasso a fondo perduto di 380.000 € (+350.000 € netti) e +8 conoscenza.",
        changes: (g) => {
          g.science += 8;
        },
        apply: (g) => {
          postCash(g, "event", -30_000);
          postCash(g, "grants", transfers.write_grant);
          addFloating("+350k €", "gold", 1, 1);
          return { log: "Bando vinto! 380.000 € sul conto e +8 conoscenza senza nemmeno un timbro storto.", tone: "good" };
        },
      },
      {
        id: "skip_grant",
        label: "Risparmiati la burocrazia",
        blurb: "Nessun esborso e nessuna montagna di allegati, ma niente contributo.",
        apply: () => {
          return { log: "Fascicolo chiuso nel cassetto: almeno la stampante aziendale respira.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "reactor_breakdown",
    title: "Guarnizione in sciopero",
    category: "production",
    description: "Nel cuore del lotto, una guarnizione del reattore ha deciso di andare in pensione anticipata con un soffio drammatico di vapore.",
    canTrigger: (g) => g.week > 12 && g.rooms.some((r) => r.type === "plant" || r.type === "pilot"),
    choices: [
      {
        id: "express_repair",
        label: "Tecnici volanti express",
        cost: 75_000,
        blurb: "Ricambi originali consegnati al volo: linea salvata e +2 qualità.",
        changes: (g) => {
          g.quality = clamp(g.quality + 2, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -75_000);
          addFloating("-75k €", "bad", 1, 1);
          return { log: "Sostituzione chirurgica in poche ore: il reattore ronza di nuovo come un gatto.", tone: "good" };
        },
      },
      {
        id: "patch_internally",
        label: "Metti mano con la squadra interna",
        blurb: "Nessun costo extra, ma la riparazione arrangiata lascia -4 qualità.",
        changes: (g) => {
          g.quality = clamp(g.quality - 4, 0, 100);
        },
        apply: () => {
          return { log: "Tenuta sistemata con pazienza e chiavi inglesi: qualche ritocco alla qualità da recuperare.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "api_supplier_crisis",
    title: "Asta lampo di principi attivi",
    category: "market",
    description: "Un vecchio fornitore lombardo ha chiuso i battenti e i suoi fusti certificati di API vanno all'asta a prezzo d'occasione.",
    canTrigger: (g) => g.week > 18,
    choices: [
      {
        id: "buy_auction",
        label: "Rileva il lotto all'asta",
        cost: 90_000,
        blurb: "Porta in magazzino +25 unità di API puro a tariffa stracciata.",
        changes: (g) => {
          g.api += 25;
        },
        apply: (g) => {
          postCash(g, "event", -90_000);
          addFloating("+25 API", "gold", 1, 1);
          return { log: "Martelletto battuto al momento giusto: +25 unità di API al sicuro in deposito!", tone: "good" };
        },
      },
      {
        id: "pass_auction",
        label: "Lascia passare l'occasione",
        blurb: "Tieni liquida la cassa e resta sui fornitori abituali.",
        apply: () => {
          return { log: "Asta seguita solo da lontano: il saldo di cassa resta intatto.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "press_investigation",
    title: "Microfoni al cancello",
    category: "regulatory",
    description: "Un cronista locale indaga sugli scarichi del distretto chimico e ha inserito la tua azienda nella lista delle «fabbriche da visitare con taccuino».",
    canTrigger: (g) => g.week > 22 && g.reputation > 30,
    choices: [
      {
        id: "open_doors",
        label: "Apri le porte con perizia indipendente",
        cost: 45_000,
        blurb: "Visita guidata a filtri e impianti WFI: +7 reputazione e +3 qualità.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 7, 0, 100);
          g.quality = clamp(g.quality + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -45_000);
          return { log: "Il servizio TV elogia trasparenza e filtri impeccabili: pubblicità d'oro!", tone: "good" };
        },
      },
      {
        id: "no_comment",
        label: "Tieni le tapparelle abbassate",
        blurb: "Nessuna spesa, ma il «no comment» costa -4 reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation - 4, 0, 100);
        },
        apply: () => {
          return { log: "Il silenzio stampa alimenta chiacchiere di paese: reputazione in lieve calo.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "union_strike",
    title: "Turni notturni e caffè scarso",
    category: "staff",
    description: "I tecnici di linea hanno steso uno striscione ordinatissimo davanti ai reattori: chiedono un accordo vero su turni notturni e welfare.",
    canTrigger: (g) => g.staff.length >= 4 && g.week > 15,
    choices: [
      {
        id: "sign_pact",
        label: "Firma accordo welfare e mensa",
        cost: 35_000,
        blurb: "Regala +25 morale a tutta la squadra e +4 qualità.",
        changes: (g) => {
          for (const s of g.staff) {
            s.morale = Math.min(100, (s.morale ?? 75) + 25);
          }
          g.quality = clamp(g.quality + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -35_000);
          return { log: "Stretta di mano, brioche calde in sala relax e morale dei reparti schizzato in alto.", tone: "good" };
        },
      },
      {
        id: "hard_line",
        label: "Applica il contratto base",
        blurb: "Risparmia la spesa, ma ogni dipendente perde 20 punti di morale.",
        changes: (g) => {
          for (const s of g.staff) {
            s.morale = Math.max(20, (s.morale ?? 75) - 20);
          }
        },
        apply: () => {
          return { log: "Lo striscione è sceso, i musi lunghi no: il morale scende di brutto.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "cleanroom_contamination",
    title: "Polvere ribelle in camera bianca",
    category: "regulatory",
    description: "I sensori ottici della suite sterile ISO 5 hanno pizzicato troppe particelle vaganti — sospetto numero uno: un guanto ribelle o un'ondata di sfortuna.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "sterile"),
    choices: [
      {
        id: "h2o2_fumigation",
        label: "Ciclo completo al perossido",
        cost: 50_000,
        blurb: "Decontaminazione certificata e taratura HEPA: +6 qualità.",
        changes: (g) => {
          g.quality = clamp(g.quality + 6, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -50_000);
          return { log: "Camera bianca lucida come uno specchio: zero particelle e qualità su!", tone: "good" };
        },
      },
      {
        id: "filter_swap",
        label: "Cambio filtri rapido",
        cost: 15_000,
        risk: risks.filter_swap,
        blurb: "Sostituisci solo i filtri e riavvia subito la linea.",
        apply: (g) => {
          postCash(g, "event", -15_000);
          if (nextRandom(g, g.seq) > risks.filter_swap.threshold) {
            risks.filter_swap.changes(g);
            return { log: "Il ritocco rapido non è bastato: qualche fiala finisce negli scarti.", tone: "bad" };
          }
          return { log: "I nuovi filtri hanno riportato i sensori in riga senza drammi.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "ai_drug_design",
    title: "Cervelli di silicio in provetta",
    category: "science",
    description: "Una startup di Zurigo offre un software predittivo pieno di grafici scintillanti: promette di scovare molecole promosse prima che finisca il pranzo.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "discovery") && g.week > 25,
    choices: [
      {
        id: "license_ai",
        label: "Licenza software e server GPU",
        cost: 80_000,
        blurb: "Accelera il lavoro del laboratorio e aggiunge subito +10 conoscenza.",
        changes: (g) => {
          g.science += 10;
        },
        apply: (g) => {
          postCash(g, "event", -80_000);
          addFloating("+10 Sci", "gold", 1, 1);
          return { log: "Server accesi, ventole allegre: la libreria molecolare guadagna subito +10 conoscenza!", tone: "good" };
        },
      },
      {
        id: "stick_to_bench",
        label: "Resta fedele al bancone",
        blurb: "Nessun abbonamento: si prosegue con quaderno a quadretti e chimica classica.",
        apply: () => {
          return { log: "Niente abbonamenti cloud: la squadra si gode il silenzio del laboratorio.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "energy_crisis",
    title: "Bolletta ad alta tensione",
    category: "production",
    description: "Le tariffe elettriche sono schizzate in orbita e i gruppi frigo del WFI non accettano di fare la pennichella pomeridiana.",
    canTrigger: (g) => g.week > 20,
    choices: [
      {
        id: "solar_rooftop",
        label: "Pannelli solari sul tetto",
        cost: 95_000,
        blurb: "Investimento green d'immagine che porta subito +4 reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -95_000);
          addFloating("-95k €", "bad", 1, 1);
          return { log: "Tetto blu scintillante: i visitatori fotografano il campus e la reputazione sale!", tone: "good" };
        },
      },
      {
        id: "absorb_bills",
        transfer: transfers.absorb_bills,
        label: "Ingoia il conguaglio",
        blurb: "Paga la maggiorazione secca di 25.000 € senza aprire cantieri.",
        apply: (g) => {
          postCash(g, "event", transfers.absorb_bills);
          return { log: "Conguaglio pagato con un sospirone (-25.000 €).", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "clinical_adverse_event",
    title: "Allerta dal reparto clinico",
    category: "science",
    description: "Uno degli ospedali partner segnala effetti lievi su due volontari. Niente panico, ma serve rispondere prima che il comitato etico aggrotti il sopracciglio.",
    canTrigger: (g) => g.pipeline.some((p) => p.stage.startsWith("phase")),
    choices: [
      {
        id: "deep_audit",
        label: "Rifai i test di tossicità",
        cost: 60_000,
        blurb: "Controllo esemplare e trasparente: +5 qualità e +3 reputazione.",
        changes: (g) => {
          g.quality = clamp(g.quality + 5, 0, 100);
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -60_000);
          return { log: `Tutto chiarito su dosaggio e dati: il comitato applaude il rigore di ${g.name}.`, tone: "good" };
        },
      },
      {
        id: "protocol_update",
        label: "Aggiorna solo la scheda posologica",
        risk: risks.protocol_update,
        blurb: "Invia la scheda aggiornata al comitato per la revisione.",
        apply: (g) => {
          if (nextRandom(g, g.seq) > risks.protocol_update.threshold) {
            risks.protocol_update.changes(g);
            return { log: "Richiamo formale del comitato etico: reputazione un po' ammaccata.", tone: "bad" };
          }
          return { log: "Scheda approvata senza intoppi: sospiro di sollievo generale.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "university_spin_off",
    title: "Tesoro dimenticato in ateneo",
    category: "science",
    description: "Un trio di ricercatori universitari ha in mano un inibitore promettente, ma zero spazio per produrlo oltre la libreria del corridoio.",
    canTrigger: (g) => g.science >= 10 && g.week > 30,
    choices: [
      {
        id: "buy_patent_rights",
        label: "Rileva i diritti del brevetto",
        cost: 130_000,
        blurb: "Porta subito +12 conoscenza e +6 reputazione nel portfolio scientifico.",
        changes: (g) => {
          g.science += 12;
          g.reputation = clamp(g.reputation + 6, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -130_000);
          addFloating("+12 Sci", "gold", 1, 1);
          return { log: `Firma messa in aula magna: +12 conoscenza e nuovo brevetto di casa ${g.name}!`, tone: "good" };
        },
      },
      {
        id: "pass_deal",
        label: "Rimani sulle molecole interne",
        blurb: "Nessun esborso: concentrazione totale sui progetti già aperti.",
        apply: () => {
          return { log: "Proposta salutata con un caffè in rettorato: si resta concentrati sulle linee interne.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "fda_priority_voucher",
    title: "Corsia preferenziale FDA",
    category: "opportunity",
    description: "Un fondo biotech in uscita mette sul mercato un ambito «Priority Review Voucher» — il lasciapassare più chiacchierato del settore.",
    canTrigger: (g) => g.week > 35 && g.stats.batches >= 8,
    choices: [
      {
        id: "buy_voucher",
        label: "Acquista il voucher",
        cost: 180_000,
        blurb: "Visibilità internazionale immediata: +4% quota di mercato e +8 reputazione.",
        changes: (g) => {
          g.playerShare = clamp(g.playerShare + 4, 0, 50);
          g.reputation = clamp(g.reputation + 8, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -180_000);
          addFloating("Accesso prioritario", "gold", 1, 1);
          return { log: "Voucher in cassaforte: i buyer d'oltreoceano chiedono subito la brochure!", tone: "good" };
        },
      },
      {
        id: "pass_voucher",
        label: "Procedi per la strada normale",
        blurb: "Risparmia i 180.000 € e lascia parlare il curriculum dei lotti.",
        apply: () => {
          return { log: "Niente scorciatoie costose: si avanza passo dopo passo col lavoro pulito.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "rival_counterfeit",
    title: "Pasticcio in casa del rivale",
    category: "market",
    description: "Il concorrente numero uno ha finito in prima pagina per fiale poco trasparenti — letteralmente. I suoi clienti cercano un porto sicuro.",
    canTrigger: (g) => g.rivals.length > 0 && g.week > 25,
    choices: [
      {
        id: "campaign_trust",
        label: "Lancia la campagna affidabilità",
        cost: 40_000,
        blurb: "Strappa +3% di quota di mercato al rivale principale.",
        changes: (g) => {
          g.playerShare = clamp(g.playerShare + 3, 0, 50);
          if(!g.rivals.length)return;
          const topRival = g.rivals.reduce((prev, curr) => (curr.share > prev.share ? curr : prev), g.rivals[0]!);
          topRival.share = clamp(topRival.share - 3, 5, 50);
        },
        apply: (g) => {
          postCash(g, "event", -40_000);
          return { log: "Centralino bollente! I clienti del concorrente distratto hanno trovato il nostro numero.", tone: "good" };
        },
      },
      {
        id: "low_profile",
        label: "Resta elegante e in silenzio",
        blurb: "Nessuna spesa: il fair play ti porta comunque +2 reputazione.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 2, 0, 100);
        },
        apply: (g) => {
          return { log: `${g.name} non infierisce e il settore apprezza lo stile.`, tone: "good" };
        },
      },
    ],
  },
  {
    id: "hospital_network_pact",
    title: "Alleanza coi policlinici",
    category: "opportunity",
    description: "Una rete di ospedali universitari cerca una CDMO affidabile disposta a sostenere giovani medici ricercatori nelle malattie rare.",
    canTrigger: (g) => g.reputation >= 40 && g.week > 20,
    choices: [
      {
        id: "fund_fellowship",
        label: "Finanzia 3 borse cliniche",
        cost: 55_000,
        blurb: "Rafforza la partnership medica: +6 conoscenza e +5 reputazione.",
        changes: (g) => {
          g.science += 6;
          g.reputation = clamp(g.reputation + 5, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -55_000);
          return { log: "Tre borse di ricerca firmate: +6 conoscenza e ottime relazioni con i primari!", tone: "good" };
        },
      },
      {
        id: "standard_agreement",
        label: "Accordo base senza borse",
        blurb: "Nessuna spesa anticipata: stretta di mano formale e si riparte.",
        apply: () => {
          return { log: "Accordo ordinario archiviato in buona compagnia.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "tax_rd_credit",
    title: "Buste verdi sui crediti R&S",
    category: "regulatory",
    description: "L'ufficio tributario vuole vederci chiaro sui conti delle provette: serve dimostrare che le spese di ricerca erano davvero ricerca e non merende.",
    canTrigger: (g) => g.week > 30 && g.science >= 8,
    choices: [
      {
        id: "hire_expert_certifier",
        transfer: transfers.hire_expert_certifier,
        label: "Chiama un perito certificatore",
        cost: 35_000,
        blurb: "Blinda i fascicoli e sblocca subito 90.000 € di rimborso (+55.000 € netti).",
        apply: (g) => {
          postCash(g, "event", -35_000);
          postCash(g, "grants", transfers.hire_expert_certifier);
          return { log: "Perizia blindata: 90.000 € di crediti R&S incassati senza nemmeno un'obiezione.", tone: "good" };
        },
      },
      {
        id: "self_certification",
        label: "Presenta la documentazione interna",
        risk: risks.self_certification,
        blurb: "Usa i registri aziendali. Se il controllo fallisce, paghi un conguaglio.",
        apply: (g) => {
          if (nextRandom(g, g.seq) > risks.self_certification.threshold) {
            postCash(g, "event", -risks.self_certification.loss);
            return { log: "Qualche timbro fuori riga: concordato chiuso pagando 40.000 €.", tone: "bad" };
          }
          return { log: "Cartelle ordinate al millimetro: pratica chiusa senza un centesimo di extra.", tone: "good" };
        },
      },
    ],
  },
  // M5.4b — 10 nuovi dilemmi contestuali ai sistemi reali M4–M5.3
  {
    id: "partnership_milestone_dinner",
    title: "Cena di chiusura con il partner",
    category: "opportunity",
    description: "I referenti dell’accordo attivo in Sala incontri propongono una serata di allineamento anticipato: un modo elegante per consolidare fiducia e qualità.",
    canTrigger: (g) => g.partnership?.status === "active",
    choices: [
      {
        id: "host_executive_dinner",
        label: "Organizza la serata in campus",
        cost: 28_000,
        blurb: "Investimento relazionale: +5 reputazione, +3 qualità e +1 sett. extra alla scadenza dell’accordo.",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 5, 0, 100);
          g.quality = clamp(g.quality + 3, 0, 100);
          if (g.partnership && g.partnership.status === "active") g.partnership.dueWeek += 1;
        },
        apply: (g) => {
          postCash(g, "event", -28_000);
          addFloating("+1 sett. accordo", "gold", 1, 1);
          return { log: "Cena impeccabile: il partner concede una settimana in più di margine sull’accordo!", tone: "good" };
        },
      },
      {
        id: "send_slide_deck",
        label: "Invia solo il report settimanale",
        blurb: "Nessun costo: il partner apprezza comunque la trasparenza (+2 reputazione).",
        changes: (g) => {
          g.reputation = clamp(g.reputation + 2, 0, 100);
        },
        apply: () => {
          return { log: "Slide pulite e numeri chiari: accordo confermato senza spese extra.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "reserve_grid_surge",
    title: "Sbalzo di rete sulla linea esterna",
    category: "production",
    description: "Il gestore elettrico avvisa di una manutenzione improvvisa in zona: il tuo Accumulatore in Centralina può coprire il picco oppure puoi noleggiare energia d’emergenza.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore")),
    choices: [
      {
        id: "charge_reserve_boost",
        label: "Ricarica rapida della riserva",
        cost: 22_000,
        blurb: "Allinea gli inverter e porta l’Accumulatore a +4 kW·sett. di carica (entro il limite) e +2 qualità.",
        changes: (g) => {
          const pwr = g.rooms.find((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore"));
          if (pwr) pwr.reserveCharge = Math.min(BALANCE.reserve.masteryMaxCharge, (pwr.reserveCharge ?? 0) + 4);
          g.quality = clamp(g.quality + 2, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -22_000);
          return { log: "Accumulatori tirati a lucido: campus blindato anche contro i picchi serali.", tone: "good" };
        },
      },
      {
        id: "ride_with_existing_charge",
        label: "Affidati alla carica già accumulata",
        blurb: "Nessun esborso: se hai accumulatore carico non succede nulla, altrimenti lieve calo di reputazione (-1).",
        changes: (g) => {
          const pwr = g.rooms.find((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore"));
          if ((pwr?.reserveCharge ?? 0) < 3) g.reputation = clamp(g.reputation - 1, 0, 100);
        },
        apply: (g) => {
          const pwr = g.rooms.find((r) => r.type === "power" && r.slots.some((s) => s.item?.defId === "accumulatore"));
          if ((pwr?.reserveCharge ?? 0) >= 3) {
            return { log: "La riserva interna ha assorbito lo sbalzo senza far battere ciglio a una sola bilancia.", tone: "good" };
          }
          return { log: "Piccolo sfarfallio nei corridoi: niente danni, ma qualche telefonata di troppo.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "workshop_spare_parts_offer",
    title: "Cassa d’occasione per l’Officina",
    category: "production",
    description: "Un fornitore storico di valvole e guarnizioni chiude il magazzino trimestrale e propone un kit completo scontato per la tua Officina manutenzione.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "workshop"),
    choices: [
      {
        id: "buy_spare_kit",
        label: "Ritira il kit di ricambi",
        cost: 25_000,
        blurb: "Scorta strategica di guarnizioni e sensori: +3 qualità e +2 reputazione operativa.",
        changes: (g) => {
          g.quality = clamp(g.quality + 3, 0, 100);
          g.reputation = clamp(g.reputation + 2, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -25_000);
          return { log: "Armadio ricambi pieno: le linee girano con la dolcezza di un orologio svizzero.", tone: "good" };
        },
      },
      {
        id: "skip_spare_kit",
        label: "Tieni lo scaffale leggero",
        blurb: "Conservi cassa e ordini solo i pezzi strettamente necessari quando servono.",
        apply: () => ({ log: "Offerta declinata con ordine: nessun fermo di capitale in officina.", tone: "info" }),
      },
    ],
  },
  {
    id: "prototype_benchmark_leak",
    title: "Confronto esterno sui prototipi",
    category: "science",
    description: "Una rivista di ingegneria farmaceutica vuole raccontare il metodo di prototipazione del tuo campus con un dossier fotografico sui tuoi banchi.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "proto"),
    choices: [
      {
        id: "commission_proto_feature",
        label: "Co-produci il caso studio tecnico",
        cost: 30_000,
        blurb: "Ottima vetrina per talenti e partner: +5 conoscenza e +4 reputazione.",
        changes: (g) => {
          g.science += 5;
          g.reputation = clamp(g.reputation + 4, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -30_000);
          addFloating("+5 Scienza", "gold", 1, 1);
          return { log: "Articolo uscito in prima pagina: domande di collaborazione già in arrivo!", tone: "good" };
        },
      },
      {
        id: "short_quote_only",
        label: "Concedi solo una breve intervista",
        blurb: "Nessun costo: visibilità discreta con +2 conoscenza.",
        changes: (g) => {
          g.science += 2;
        },
        apply: () => {
          return { log: "Due colonne pulite e zero distrazioni per il Laboratorio di prototipazione.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "devstudio_focus_group",
    title: "Tavolo medici sullo sviluppo prodotti",
    category: "science",
    description: "Un gruppo di farmacisti e clinici offre una sessione dedicata per validare posizionamento e confezione delle prossime molecole nello Studio sviluppo prodotti.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "devstudio"),
    choices: [
      {
        id: "run_full_focus_group",
        label: "Prenota la sessione completa",
        cost: 35_000,
        blurb: "Dati freschi dal campo: +4 conoscenza, +2% quota di mercato e +3 reputazione.",
        changes: (g) => {
          g.science += 4;
          g.playerShare = clamp(g.playerShare + 2, 0, 50);
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -35_000);
          return { log: "Osservazioni preziosissime: il piano commerciale dei prossimi lanci è ora cristallino.", tone: "good" };
        },
      },
      {
        id: "email_survey",
        label: "Manda un questionario rapido",
        blurb: "Gratis: raccogli spunti essenziali con +2 conoscenza.",
        changes: (g) => {
          g.science += 2;
        },
        apply: () => {
          return { log: "Qualche risposta sintetica ma utile: il simulatore di mercato ringrazia.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "qc_rapid_calibration_check",
    title: "Gara tra corsie al Controllo qualità",
    category: "regulatory",
    description: "Il laboratorio di riferimento regionale invita i tuoi analisti a un confronto incrociato su standard rapidi e procedure di autoverifica.",
    canTrigger: (g) =>
      g.rooms.some(
        (r) =>
          r.type === "qc" &&
          r.slots.some((s) => s.item?.defId === "analizzatore-rapido" || s.item?.defId === "autoverifica"),
      ),
    choices: [
      {
        id: "enter_ring_trial",
        label: "Partecipa con campioni certificati",
        cost: 18_000,
        blurb: "Ottima prova esterna: +4 qualità, +3 reputazione e +1 conoscenza.",
        changes: (g) => {
          g.quality = clamp(g.quality + 4, 0, 100);
          g.reputation = clamp(g.reputation + 3, 0, 100);
          g.science += 1;
        },
        apply: (g) => {
          postCash(g, "event", -18_000);
          return { log: "Analisi allineate allo 0,1% con lo standard regionale: il QC esulta!", tone: "good" };
        },
      },
      {
        id: "observe_results",
        label: "Leggi solo il bollettino finale",
        blurb: "Nessun costo: resti concentrato sui lotti interni senza spendere campioni.",
        apply: () => ({ log: "Report archiviato in bacheca per il prossimo aggiornamento del laboratorio.", tone: "info" }),
      },
    ],
  },
  {
    id: "wellness_ergonomics_day",
    title: "Giornata del benessere in campus",
    category: "staff",
    description: "Tra Centro benessere e Sala giochi, il team propone una mezza giornata dedicata a ergonomia, tornei amichevoli e tisane della casa.",
    canTrigger: (g) => g.rooms.some((r) => r.type === "wellness" || r.type === "arcade"),
    choices: [
      {
        id: "sponsor_wellness_day",
        label: "Finanzia la giornata completa",
        cost: 20_000,
        blurb: "Tutto lo staff recupera +25 energia e +8 morale, più +3 reputazione.",
        changes: (g) => {
          for (const member of g.staff) {
            member.energy = clamp((member.energy ?? 80) + 25, 0, 100);
            member.morale = clamp((member.morale ?? 75) + 8, 0, 100);
          }
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -20_000);
          return { log: "Sorrisi in ogni corridoio: clima splendido e personale ricaricato al massimo!", tone: "good" };
        },
      },
      {
        id: "keep_regular_breaks",
        label: "Resta sulle pause ordinarie",
        blurb: "Nessuna spesa: lieve recupero naturale (+3 morale al team).",
        changes: (g) => {
          for (const member of g.staff) member.morale = clamp((member.morale ?? 75) + 3, 0, 100);
        },
        apply: () => {
          return { log: "Un brindisi con espresso e biscotti durante il cambio turno: semplice ed efficace.", tone: "info" };
        },
      },
    ],
  },
  {
    id: "own_product_pharmacy_boom",
    title: "Richiesta boom nelle farmacie",
    category: "market",
    description: "Una catena di farmacie indipendenti chiede un rifornimento straordinario dei tuoi prodotti propri per metterli in vetrina per tutto il mese.",
    canTrigger: (g) => g.products.length > 0 && g.week > 20,
    choices: [
      {
        id: "express_pharmacy_stock",
        label: "Prepara un lotto extra immediato",
        cost: 42_000,
        blurb: "Aggiunge +24 unità alle scorte del primo prodotto proprio (entro il tetto) e +2% quota di mercato.",
        changes: (g) => {
          const prod = g.products[0];
          if (prod) prod.stock = Math.min(BALANCE.ownProduct.maxStock, (prod.stock ?? 0) + 24);
          g.playerShare = clamp(g.playerShare + 2, 0, 50);
        },
        apply: (g) => {
          postCash(g, "event", -42_000);
          addFloating("Rifornimento", "gold", 1, 1);
          return { log: "Vetrine piene in decine di farmacie: scorte rafforzate e marchio più riconosciuto!", tone: "good" };
        },
      },
      {
        id: "keep_standard_allocation",
        label: "Mantieni le consegne ordinarie",
        blurb: "Nessun costo: lasci che la produzione interna e il terzista seguano la soglia impostata.",
        apply: () => ({ log: "Allocazione regolare confermata: nessun picco imprevisto sul magazzino.", tone: "info" }),
      },
    ],
  },
  {
    id: "own_product_stockout_press",
    title: "Scaffali vuoti sotto i riflettori",
    category: "market",
    description: "Alcune farmacie segnalano attese sui tuoi prodotti propri rimasti temporaneamente senza scorte. Serve rassicurare i pazienti in fretta.",
    canTrigger: (g) => g.products.some((p) => (p.stockoutWeeks ?? 0) >= 1),
    choices: [
      {
        id: "emergency_contract_batch",
        label: "Acquista un ponte dal terzista",
        cost: 38_000,
        blurb: "Riempie subito +20 unità sul prodotto più scarso (entro il tetto) e recupera +3 reputazione.",
        changes: (g) => {
          const low = g.products.slice().sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0))[0];
          if (low) low.stock = Math.min(BALANCE.ownProduct.maxStock, (low.stock ?? 0) + 20);
          g.reputation = clamp(g.reputation + 3, 0, 100);
        },
        apply: (g) => {
          postCash(g, "event", -38_000);
          return { log: "Fornitura ponte arrivata in tempo record: scaffali ripristinati e clienti sollevati!", tone: "good" };
        },
      },
      {
        id: "transparent_apology",
        label: "Comunica la data del prossimo lotto",
        blurb: "Nessuna spesa: eviti costi extra ma perdi leggermente reputazione (-2).",
        changes: (g) => {
          g.reputation = clamp(g.reputation - 2, 0, 100);
        },
        apply: () => {
          return { log: "Avviso onesto inviato alle farmacie: qualcuno aspetta, qualcun altro prova un rivale.", tone: "bad" };
        },
      },
    ],
  },
  {
    id: "receiving_dock_discount",
    title: "Finestra lampo al molo arrivi",
    category: "production",
    description: "Il tuo Pianificatore arrivi ha individuato uno slot libero di un corriere locale carico di materie prime certificate a prezzo ribassato.",
    canTrigger: (g) =>
      g.rooms.some((r) => r.type === "warehouse" && r.slots.some((s) => s.item?.defId === "pianificatore")),
    choices: [
      {
        id: "grab_dock_bundle",
        label: "Blocca lo scarico agevolato",
        cost: 55_000,
        blurb: "Rifornimento immediato: +12 API, +12 solventi e +10 eccipienti pronti in magazzino.",
        changes: (g) => {
          g.api += 12;
          g.solvent += 12;
          g.eccipient += 10;
        },
        apply: (g) => {
          postCash(g, "event", -55_000);
          addFloating("+34 materie", "gold", 1, 1);
          return { log: "Scarico lampo perfetto: magazzino rimpinguato con un bel risparmio sul listino!", tone: "good" };
        },
      },
      {
        id: "leave_dock_free",
        label: "Lascia libera la finestra",
        blurb: "Nessun esborso: il magazzino continua con il piano ordinario degli arrivi.",
        apply: () => ({ log: "Finestra lasciata libera per gli arrivi già prenotati.", tone: "info" }),
      },
    ],
  },
];

// Settlement retains the public choice.apply contract for simulation and saves.
// Evaluate the story first so conditional events see the original campus.
export const DECISION_EVENTS: DecisionEvent[] = definitions.map(event=>({
  ...event,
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
