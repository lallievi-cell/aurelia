export type GlossaryCategory =
  | "qualita"
  | "produzione"
  | "personale"
  | "contratti"
  | "ricerca"
  | "campus";

export type GlossaryTermId =
  // Qualità e QC (6)
  | "qualita"
  | "copertura"
  | "rischio-scarti"
  | "capacita-qc"
  | "corsia-rapida"
  | "autoverifica"
  // Produzione e logistica (6)
  | "lotto"
  | "velocita-linea"
  | "tratte"
  | "materiali"
  | "ingressi-controllati"
  | "manutenzione-guasti"
  // Personale e benessere (6)
  | "energia"
  | "morale"
  | "comfort"
  | "abilita"
  | "specializzazione"
  | "veterano"
  // Contratti e finanza (6)
  | "classi-contratto"
  | "tipi-contratto"
  | "rinnovo"
  | "reputazione"
  | "mantenimento"
  | "finanza-quote"
  // Ricerca e tecnologie (5)
  | "conoscenza"
  | "padronanza"
  | "pipeline"
  | "licenza"
  | "proposta-idee"
  // Campus ed energia (5)
  | "energia-kw"
  | "collegamento"
  | "livelli-stanza"
  | "tetto-personale"
  | "arredi-supporti";

export type GlossaryEntry = {
  id: GlossaryTermId;
  term: string;
  aliases?: readonly string[];
  category: GlossaryCategory;
  summary: string;
  impact: string;
  related?: readonly GlossaryTermId[];
};

export const GLOSSARY_CATEGORIES: readonly { id: GlossaryCategory; label: string }[] = [
  { id: "qualita", label: "Qualità e QC" },
  { id: "produzione", label: "Produzione e logistica" },
  { id: "personale", label: "Personale e benessere" },
  { id: "contratti", label: "Contratti e finanza" },
  { id: "ricerca", label: "Ricerca e tecnologie" },
  { id: "campus", label: "Campus ed energia" },
];

export const GLOSSARY: readonly GlossaryEntry[] = [
  // Qualità e QC
  {
    id: "qualita",
    term: "Qualità e Qualità obiettivo",
    category: "qualita",
    summary: "La Qualità del campus converge dell’8% a settimana verso la Qualità obiettivo (base 40, massimo 95), determinata da analisti, tecnologie e attrezzature attive.",
    impact: "GMP +5 (+3 con padronanza), Analitica +8, HPLC +4/liv., Stabilità +5, Gabbia di quarantena +3 e Lavagne SOP inox +1 ciascuna (max +2).",
    related: ["copertura", "rischio-scarti", "reputazione"],
  },
  {
    id: "copertura",
    term: "Copertura QC",
    aliases: ["Affidabilità", "Affidabilità del campus"],
    category: "qualita",
    summary: "Indice di affidabilità del campus usato per valutare il rischio scarti e sbloccare i contratti specialistici: unisce 20 + 0,45 × Qualità agli strumenti attivi.",
    impact: "Bilancia +4 (+6 calibrazione), HPLC +7/liv., Microbiologia +5/liv., Camera climatica +6, Analitica +8 (+5 padronanza), Banco IPC +3 sulla sua linea, Registro +2; senza Gabbia −4.",
    related: ["qualita", "rischio-scarti", "tipi-contratto"],
  },
  {
    id: "rischio-scarti",
    term: "Rischio scarti",
    category: "qualita",
    summary: "Probabilità che un lotto venga scartato a fine ciclo (sempre compresa tra 2% e 45%), calcolata dal divario tra qualità richiesta e Copertura QC.",
    impact: "Uno scarto applica una penale del 40% sul lotto. Riducilo con conoscenza del processo (fino a −5 pt), CIP (−4 pt), ingressi controllati (−2 pt), Autoverifica (−3/−4 pt) e personale Preciso.",
    related: ["copertura", "autoverifica", "ingressi-controllati"],
  },
  {
    id: "capacita-qc",
    term: "Capacità QC",
    aliases: ["u./sett.", "Unità di controllo"],
    category: "qualita",
    summary: "Quanti lotti equivalenti a settimana può rilasciare un Laboratorio QC. È sempre il valore minore tra la capacità degli strumenti e quella degli analisti (1,8 u./sett. ciascuno).",
    impact: "Ogni lotto consuma 1 unità (0,75 sulla corsia rapida). Bilancia e pH: 1,4 u. (1,75 calibrata); HPLC: +1,25 u./liv.; Analizzatore rapido: 1,1 u. (1,45 con padronanza).",
    related: ["corsia-rapida", "autoverifica", "lotto"],
  },
  {
    id: "corsia-rapida",
    term: "Corsia rapida e Smistatore",
    category: "qualita",
    summary: "L’Analizzatore rapido gestisce i contratti ordinari e urgenti con −25% impegno analista, ma rifiuta gli specialistici. Lo Smistatore permette di scegliere la priorità di coda.",
    impact: "Utile per smaltire i picchi standard senza aumentare la capacità degli analisti; con padronanza la priorità dello Smistatore vale per tutta la commessa.",
    related: ["capacita-qc", "tipi-contratto"],
  },
  {
    id: "autoverifica",
    term: "Autoverifica QC",
    category: "qualita",
    summary: "Controllo preventivo programmato sull’Unità di autoverifica nel Laboratorio QC per stabilizzare la linea rilasciata.",
    impact: "Assorbe 0,9 unità analista quando viene eseguita e riduce di 3 punti percentuali il rischio scarti per 4 settimane (4 punti e 6 settimane con padronanza).",
    related: ["capacita-qc", "rischio-scarti"],
  },

  // Produzione e logistica
  {
    id: "lotto",
    term: "Lotto e fasi produttive",
    aliases: ["Reazione", "Filtrazione", "Rilascio"],
    category: "produzione",
    summary: "Ogni contratto è diviso in lotti. Un lotto attraversa tre fasi in sequenza: reazione e filtrazione sulla linea produttiva, poi rilascio in Laboratorio QC.",
    impact: "Una linea veloce finisce prima reazione e filtrazione, ma se il QC è saturo il lotto resta in coda e rischia ritardi sulla scadenza.",
    related: ["velocita-linea", "capacita-qc"],
  },
  {
    id: "velocita-linea",
    term: "Velocità di linea",
    category: "produzione",
    summary: "Ritmo settimanale con cui il Locale pilota, l’Impianto GMP o la Suite sterile completano reazione e filtrazione.",
    impact: "Dipende dal livello del reattore/bioreattore, dal livello stanza (~+5–6%/liv.), da filtri, WFI, Ciclo continuo (+0,25/+0,36 base in GMP) e da abilità, morale e turni degli operatori.",
    related: ["lotto", "livelli-stanza", "specializzazione"],
  },
  {
    id: "tratte",
    term: "Passi e tratte",
    aliases: ["Distanza", "Corridoi"],
    category: "produzione",
    summary: "Distanza in caselle di corridoio tra magazzino, linee produttive, QC e servizi. Le stanze vicine riducono i tempi di trasporto e di viaggio del personale.",
    impact: "Il Transpallet scala 3 passi di consegna sui nuovi ordini; il Carrello compatto risparmia un altro 3% sulle tratte entro 6 passi (9 con padronanza).",
    related: ["collegamento", "manutenzione-guasti"],
  },
  {
    id: "materiali",
    term: "Materiali e flaconi",
    aliases: ["API", "Solvente", "Eccipiente", "Flaconi"],
    category: "produzione",
    summary: "Scorte fisiche richieste per avviare i lotti: API, solvente ed eccipiente stanno sugli Scaffali del Magazzino; i flaconi per i lotti sterili stanno nei Freezer della Cella frigo.",
    impact: "Ogni Scaffale offre 25 × liv. scaffale × liv. Magazzino (+10% con Transpallet); ogni Freezer offre 18 × liv. freezer × liv. Cella frigo (+15% con padronanza Catena del freddo).",
    related: ["livelli-stanza", "mantenimento"],
  },
  {
    id: "ingressi-controllati",
    term: "Ingressi controllati",
    category: "produzione",
    summary: "Protocollo dello Spogliatoio che prepara gli operatori prima dell’Impianto GMP e della Suite sterile, limitando la contaminazione.",
    impact: "Riduce il rischio scarti di 2 punti percentuali sulle linee protette. Gli Armadietti consentono 1 ingresso/sett.; il Monitoraggio accessi lo porta a 2/sett.",
    related: ["rischio-scarti", "velocita-linea"],
  },
  {
    id: "manutenzione-guasti",
    term: "Guasti e manutenzione",
    category: "produzione",
    summary: "Le macchine accumulate si usurano. L’Officina manutenzione assegna un operatore tecnico per intervenire in anticipo o riparare una linea ferma.",
    impact: "Un intervento a settimana da 4.000 € di ricambi (2.000 € con Armadio ricambi). La prevenzione scatta dopo 20 turni di lavoro (16 con padronanza).",
    related: ["tratte", "lotto"],
  },

  // Personale e benessere
  {
    id: "energia",
    term: "Energia del personale",
    category: "personale",
    summary: "Resistenza settimanale di ogni dipendente. Quando scende, lo staff entra in pausa automatica o può essere inviato a un recupero programmato.",
    impact: "Divano: recupero base 100; Poltrona Alba: 115 (+15%); Caffè o Mensa: 120; Caffetteria: pausa breve da 155 (175 con padronanza); Centro benessere: recupero completo lasciando scoperto il reparto.",
    related: ["morale", "comfort"],
  },
  {
    id: "morale",
    term: "Morale",
    category: "personale",
    summary: "Benessere psicologico della squadra (0–100). Influenza la resa effettiva durante il lavoro e il mantenimento delle prestazioni nei periodi intensi.",
    impact: "Cresce con Comfort stanza (soglie 56 e 64), Angolo lettura (+3/+5), Sala giochi in coppia (+8/+12) e sedute nel Centro benessere (+6/+12, +10/+18 con padronanza).",
    related: ["comfort", "energia"],
  },
  {
    id: "comfort",
    term: "Comfort stanza",
    category: "personale",
    summary: "Qualità ambientale di ogni stanza (0–100) ottenuta alternando arredi di categorie diverse; ripetere la stessa categoria dà rendimenti decrescenti.",
    impact: "A 56 e 64 il personale assegnato alla stanza attiva recupera +1 e +2 morale a settimana. In aree comuni e pausa aggiunge fino a +4 morale extra a pausa.",
    related: ["morale", "arredi-supporti"],
  },
  {
    id: "abilita",
    term: "Abilità e Tratto",
    category: "personale",
    summary: "Ogni dipendente ha un livello di abilità (1–6) e un tratto caratteriale legato al ruolo (Preciso, Svelto, Curioso, Calmo, Chiaro, Negoziatore).",
    impact: "L’abilità sale con esperienza o formazione in Aula e fa crescere lo stipendio. Il tratto aggiunge un bonus gratuito e permanente sul proprio ambito.",
    related: ["specializzazione", "veterano"],
  },
  {
    id: "specializzazione",
    term: "Specializzazione di reparto",
    aliases: ["Qualifica di reparto"],
    category: "personale",
    summary: "Qualifica ottenibile in Aula di formazione tramite il Banco qualifiche (2 lezioni), legata a un reparto specifico del campus.",
    impact: "Aggiunge +10% al contributo individuale nel reparto scelto (+15% con padronanza), lasciando invariati livello e stipendio. È distinta dalla Padronanza tecnica.",
    related: ["abilita", "padronanza", "veterano"],
  },
  {
    id: "veterano",
    term: "Specializzazione veterana",
    category: "personale",
    summary: "Riconoscimento speciale che può attivarsi solo quando un dipendente raggiunge il livello 5 o 6 grazie all’esperienza sul campo.",
    impact: "La formazione in Aula aumenta il livello di abilità, ma non assegna direttamente una Specializzazione veterana.",
    related: ["abilita", "specializzazione"],
  },

  // Contratti e finanza
  {
    id: "classi-contratto",
    term: "Classi di contratto",
    aliases: ["Pilota", "Standard", "Scala", "Premium", "Sterile"],
    category: "contratti",
    summary: "Identificano l’impianto e il livello di scala richiesti: Pilota (reattore base), Standard (50 L o GMP), Scala/Premium (Stabilità o GMP liv. 2 + HPLC) e Sterile (Suite sterile + flaconi).",
    impact: "Le classi superiori pagano sensibilmente di più ma richiedono qualità più alta, più kW e attrezzature dedicate.",
    related: ["tipi-contratto", "copertura"],
  },
  {
    id: "tipi-contratto",
    term: "Tipi di contratto",
    aliases: ["Ordinario", "Urgente", "Specialistico"],
    category: "contratti",
    summary: "Definiscono la sfida commerciale: Ordinario (scadenza comoda), Urgente (margine stretto) e Specialistico (alta esigenza di qualità).",
    impact: "L’Urgente premia del +25% ma fa perdere il bonus se arrivi tardi; lo Specialistico paga +30% ma richiede alta Copertura QC e rifiuta la corsia rapida.",
    related: ["classi-contratto", "corsia-rapida", "copertura"],
  },
  {
    id: "rinnovo",
    term: "Rinnovo riservato e Fiducia",
    category: "contratti",
    summary: "Chiudere un ordine senza scarti alza la fiducia del cliente. Con l’Agenda rinnovi in Direzione puoi prenotare il suo prossimo contratto sulla stessa linea.",
    impact: "Un rinnovo riservato garantisce un premio del +5% sul compenso (+10% con padronanza) e ha precedenza fissa nella pianificazione delle linee.",
    related: ["reputazione", "classi-contratto"],
  },
  {
    id: "reputazione",
    term: "Reputazione",
    category: "contratti",
    summary: "Credibilità pubblica di Aurelia presso clienti, ospedali e autorità (0–100). Sale con lotti puliti e audit del QC.",
    impact: "Sostiene il valore delle offerte e la tenuta sul mercato; uno stop clinico toglie 4 punti di reputazione (2 con Farmacovigilanza attiva).",
    related: ["rinnovo", "pipeline", "finanza-quote"],
  },
  {
    id: "mantenimento",
    term: "Mantenimento fisso",
    aliases: ["Upkeep", "Costi fissi"],
    category: "contratti",
    summary: "Uscita settimanale automatica che copre stipendi, corridoi, stanze e macchinari anche quando una linea non produce.",
    impact: "Stanze +20% sul costo base per ogni livello oltre il 1°; macchinari = costo base × livello; corridoi = 400 €/casella. Controllalo prima di espandere.",
    related: ["livelli-stanza", "finanza-quote"],
  },
  {
    id: "finanza-quote",
    term: "Quota fondatore e Quota di mercato",
    category: "contratti",
    summary: "La Quota fondatore è la percentuale di proprietà che conservi dopo eventuali round di investimento; la Quota di mercato misura le vendite dei tuoi farmaci proprietari.",
    impact: "Con Lancio globale il tetto di quota di mercato passa a 48% (54% con padronanza); il Logger GDP evita erosioni di quota fino a prezzo 130 anziché 120.",
    related: ["pipeline", "licenza"],
  },

  // Ricerca e tecnologie
  {
    id: "conoscenza",
    term: "Conoscenza",
    aliases: ["Punti conoscenza", "Scienza"],
    category: "ricerca",
    summary: "Risorsa usata per sbloccare tecnologie e padronanze. Si genera nei Laboratori di ricerca senza progetto attivo e consegnando lotti puliti.",
    impact: "LC-MS (+0,35 base/liv.), Archivio studi (+20%/+30% locale) e padronanza di Laboratorio di ricerca (+12%) aumentano la resa settimanale.",
    related: ["padronanza", "proposta-idee", "pipeline"],
  },
  {
    id: "padronanza",
    term: "Padronanza tecnica",
    category: "ricerca",
    summary: "Secondo livello di investimento su una tecnologia già sbloccata: richiede l’uso reale sul campo (macchina accesa, corso o ordine completato) più cassa e conoscenza.",
    impact: "Potenzia i numeri della tecnologia (badge Approfondita). È distinta dalla Specializzazione del personale in Aula.",
    related: ["conoscenza", "specializzazione"],
  },
  {
    id: "pipeline",
    term: "Pipeline molecolare",
    aliases: ["Scoperta", "Lead", "Preclinica", "Fase I", "Fase II", "Fase III", "Dossier"],
    category: "ricerca",
    summary: "Percorso di un farmaco di Aurelia: Scoperta → Lead → Preclinica → Brevetto → Fasi I/II/III → Dossier → Revisione (AIFA, EMA o FDA) → Lancio.",
    impact: "Scoperta e Lead avvengono nel Laboratorio di ricerca, la Preclinica solo nel Lab preclinico, i trial nelle Unità cliniche e il Dossier in Affari regolatori.",
    related: ["licenza", "proposta-idee", "finanza-quote"],
  },
  {
    id: "licenza",
    term: "Brevetto e Licenza",
    category: "ricerca",
    summary: "Il brevetto protegge la molecola prima della clinica; la licenza permette di cederla subito a terzi incassando senza sostenere i costi e i rischi dei trial.",
    impact: "Banco brevetti: −25% costo deposito (−12% extra con padronanza). Durata: 48 sett. (60 con padronanza Lancio globale). Padronanza Licensing: +8% sul ricavo.",
    related: ["pipeline", "finanza-quote"],
  },
  {
    id: "proposta-idee",
    term: "Lavagna idee",
    category: "ricerca",
    summary: "Permette allo scienziato di preparare in 1 turno una proposta molecolare alternativa prima di avviare lo sviluppo.",
    impact: "La nuova scoperta parte già dal 25% completato (37,5% con padronanza Ideazione). Il Portaschede segnala quando la proposta è pronta.",
    related: ["conoscenza", "pipeline"],
  },

  // Campus ed energia
  {
    id: "energia-kw",
    term: "Energia elettrica (kW)",
    aliases: ["Sovraccarico", "Quadro consumi"],
    category: "campus",
    summary: "Bilancio tra la potenza fornita dalla rete/Centralina e la somma dei kW assorbiti dalle macchine installate.",
    impact: "In sovraccarico le macchine più pesanti si spengono; con il Quadro consumi scegli la priorità delle stanze (il Simulatore resta sempre ultimo). Padronanza Monitoraggio: +1 kW.",
    related: ["livelli-stanza", "collegamento"],
  },
  {
    id: "collegamento",
    term: "Collegamento alla rete",
    aliases: ["Corridoio", "Scollegata"],
    category: "campus",
    summary: "Ogni stanza deve toccare con la propria porta un corridoio collegato alla Direzione per ricevere personale, energia e materiali.",
    impact: "Una stanza scollegata non lavora e non eroga alcun bonus di qualità o comfort, ma continua a generare costi fissi finché non la colleghi o demolisci.",
    related: ["tratte", "mantenimento"],
  },
  {
    id: "livelli-stanza",
    term: "Livelli stanza e attrezzature",
    category: "campus",
    summary: "I potenziamenti di stanza (liv. 1–3) e di macchina sono investimenti separati e con effetti distinti da reparto a reparto.",
    impact: "Linee: +5–6% velocità/liv. e +1 posto al 3°; Magazzino/Cella frigo/Centralina moltiplicano Scaffali, Freezer e Trasformatore. Alcuni livelli richiedono una macchina specifica.",
    related: ["mantenimento", "tetto-personale", "materiali"],
  },
  {
    id: "tetto-personale",
    term: "Tetto del personale",
    category: "campus",
    summary: "Numero massimo di dipendenti assumibili contemporaneamente nel campus, fissato dal livello della Direzione.",
    impact: "Formula: 4 + 3 × livello Direzione (7 al liv. 1, 10 al liv. 2, 13 al liv. 3). Potenziare la Direzione è il modo per far crescere la squadra.",
    related: ["livelli-stanza", "mantenimento"],
  },
  {
    id: "arredi-supporti",
    term: "Arredi, indicatori e decori",
    category: "campus",
    summary: "I 45 oggetti da parete o pavimento sono divisi in tre famiglie: Comfort (peso > 0), Indicatori/Supporti (1.500 €, funzioni di lettura stanza) e Solo estetici (750 €).",
    impact: "Solo gli arredi con peso > 0 alzano il Comfort; la Lavagna SOP inox aggiunge anche +1 qualità obiettivo per GMP/Lab attivo (max +2).",
    related: ["comfort", "qualita"],
  },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("it")
    .trim();
}

export function glossaryEntry(id: GlossaryTermId): GlossaryEntry | undefined {
  return GLOSSARY.find((item) => item.id === id);
}

export function filterGlossary(
  query: string,
  category: GlossaryCategory | "all",
): readonly GlossaryEntry[] {
  const term = normalizeText(query);
  return GLOSSARY.filter((entry) => {
    if (category !== "all" && entry.category !== category) return false;
    if (!term) return true;
    const haystack = [
      entry.term,
      ...(entry.aliases ?? []),
      entry.summary,
      entry.impact,
    ]
      .map(normalizeText)
      .join(" ");
    return haystack.includes(term);
  });
}
