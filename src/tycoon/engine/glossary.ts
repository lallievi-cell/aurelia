import { DECOR_CATALOG } from "./roomComfort.ts";

const comfortCount=DECOR_CATALOG.filter(item=>item.weight>0).length;
const supportCount=DECOR_CATALOG.filter(item=>item.weight===0&&item.category==="ordine").length;
const aestheticCount=DECOR_CATALOG.length-comfortCount-supportCount;

export type GlossaryCategory =
  | "qualita"
  | "produzione"
  | "personale"
  | "contratti"
  | "ricerca"
  | "campus"
  | "sigle";

export type GlossaryFilter = "starter" | "all" | GlossaryCategory;

export type GlossaryTermId =
  // Aiuto per azioni e obiettivi
  | "assunzione"
  | "cambio-turno"
  | "prestito"
  | "consegna"
  | "stelle"
  | "sigla-cdmo"
  // Qualità e controlli
  | "qualita"
  | "copertura"
  | "rischio-scarti"
  | "capacita-qc"
  | "corsia-rapida"
  | "autoverifica"
  // Produzione e logistica
  | "lotto"
  | "velocita-linea"
  | "tratte"
  | "materiali"
  | "ingressi-controllati"
  | "manutenzione-guasti"
  // Personale e benessere
  | "energia"
  | "morale"
  | "comfort"
  | "abilita"
  | "specializzazione"
  | "veterano"
  // Contratti e finanza
  | "classi-contratto"
  | "tipi-contratto"
  | "rinnovo"
  | "partnership"
  | "reputazione"
  | "mantenimento"
  | "finanza-quote"
  // Ricerca e tecnologie
  | "conoscenza"
  | "padronanza"
  | "pipeline"
  | "licenza"
  | "proposta-idee"
  | "prototipi"
  | "sviluppo-prodotto"
  | "scorte-prodotti"
  // Campus ed energia
  | "energia-kw"
  | "riserva-elettrica"
  | "collegamento"
  | "livelli-stanza"
  | "tetto-personale"
  | "arredi-supporti"
  // Sigle del settore
  | "sigla-gmp"
  | "sigla-qc"
  | "sigla-api"
  | "sigla-hplc"
  | "sigla-cip"
  | "sigla-acque"
  | "sigla-autorita"
  | "sigla-gdp-tmf";

export type GlossaryEntry = {
  id: GlossaryTermId;
  term: string;
  /** Alternative names and player questions for search only. */
  aliases?: readonly string[];
  category: GlossaryCategory;
  starter?: boolean;
  summary: string;
  example?: string;
  tip: string;
  numbers?: string;
  related?: readonly GlossaryTermId[];
};

export const GLOSSARY_CATEGORIES: readonly { id: GlossaryCategory; label: string }[] = [
  { id: "qualita", label: "Qualità e controlli" },
  { id: "produzione", label: "Produzione e logistica" },
  { id: "personale", label: "Personale e benessere" },
  { id: "contratti", label: "Contratti e finanza" },
  { id: "ricerca", label: "Ricerca e tecnologie" },
  { id: "campus", label: "Campus ed energia" },
  { id: "sigle", label: "Sigle del settore" },
];

export const GLOSSARY: readonly GlossaryEntry[] = [
  // Qualità e controlli
  {
    id: "qualita",
    term: "Qualità del campus",
    aliases: ["qualità obiettivo", "qualità bassa", "come alzare la qualità", "Qualità e Qualità obiettivo"],
    category: "qualita",
    starter: true,
    summary: "La qualità si avvicina ogni settimana a un obiettivo che dipende dagli analisti e dagli strumenti attivi.",
    example: "Quando attivi un analizzatore HPLC, l’obiettivo sale subito. Il valore attuale impiega più settimane a raggiungerlo.",
    tip: "Assegna un analista al Laboratorio QC, dove si controllano i lotti. Per alzare l’obiettivo puoi anche migliorare gli strumenti.",
    numbers: "L’obiettivo parte da 40 e arriva al massimo a 95. Ogni settimana recuperi l’8% della distanza. Contano l’abilità dell’analista migliore (+2,5 per livello), GMP di base (+5, altri 3 con padronanza), Analitica (+8), HPLC (+4 per livello), Camera climatica (+5), Gabbia di quarantena (+3) e Lavagne SOP inox (+1 ciascuna, fino a 2).",
    related: ["copertura", "rischio-scarti", "sigla-gmp", "reputazione"],
  },
  {
    id: "copertura",
    term: "Affidabilità dei controlli",
    aliases: ["Affidabilità", "Affidabilità del campus", "copertura", "copertura QC", "affidabilità QC", "precisione dei controlli"],
    category: "qualita",
    starter: true,
    summary: "Indica quanto sono accurati i controlli. Se l’ordine richiede di più, aumenta il rischio di scartare il lotto.",
    example: "Due laboratori possono controllare lo stesso numero di lotti, ma quello con strumenti migliori rischia meno scarti.",
    tip: "Confronta l’affidabilità con la richiesta del cliente prima di firmare. Per migliorarla puoi calibrare la Bilancia nel Laboratorio QC.",
    numbers: "Il punteggio va da 0 a 100. Parti da 20 e aggiungi il 45% della qualità. Contribuiscono Bilancia (+4, +6 se calibrata), HPLC (+7 per livello), Microbiologia (+5 per livello), Camera climatica (+6), Analitica (+8, altri 5 con padronanza), Banco IPC sulla linea (+3) e Registro (+2). Senza Gabbia perdi 4 punti.",
    related: ["qualita", "rischio-scarti", "tipi-contratto", "sigla-qc"],
  },
  {
    id: "rischio-scarti",
    term: "Rischio di scarto",
    aliases: ["scarti", "lotto scartato", "perché devo rifare il lotto", "fuori specifica", "Rischio scarti"],
    category: "qualita",
    starter: true,
    summary: "È la probabilità che il lotto fallisca il controllo finale. Se succede, devi rifarlo e consumi altri materiali.",
    example: "Se il secondo lotto di un ordine viene scartato, il primo resta consegnato.",
    tip: "Controlla l’affidabilità prima di prendere un ordine difficile. Se il laboratorio ha tempo libero, programma un’autoverifica.",
    numbers: "Il lotto introduttivo ha rischio zero. Per gli altri il rischio resta tra il 2% e il 45%. Conoscere il processo toglie fino a 5 punti percentuali, il lavaggio automatico 4, gli ingressi controllati 2 e l’autoverifica 3 (4 con padronanza). Per un lotto del cliente scartato perdi 2 punti di qualità, reputazione e fiducia.",
    related: ["copertura", "autoverifica", "ingressi-controllati", "sigla-cip"],
  },
  {
    id: "capacita-qc",
    term: "Capacità di controllo (QC)",
    aliases: ["u./sett.", "Unità di controllo", "capacità QC", "coda", "lotti in coda", "controlli lenti", "quanti lotti", "in attesa di controllo"],
    category: "qualita",
    starter: true,
    summary: "Quanti lotti può controllare il laboratorio ogni settimana. Servono sia strumenti accesi sia analisti disponibili.",
    example: "Se l’analista può controllare 1,8 lotti e la Bilancia solo 1,4, conviene calibrare la Bilancia.",
    tip: "Se i lotti aspettano, apri il Laboratorio QC. Controlla se mancano strumenti o tempo degli analisti prima di spendere.",
    numbers: "Un lotto richiede 1 unità di lavoro dell’analista, 0,75 in corsia rapida. Un analista parte da 1,8 unità a settimana. La Bilancia ne offre 1,4 (1,75 se calibrata), l’HPLC ne aggiunge 1,25 per livello e l’Analizzatore rapido 1,1 (1,45 con padronanza).",
    related: ["corsia-rapida", "autoverifica", "lotto", "sigla-qc"],
  },
  {
    id: "corsia-rapida",
    term: "Corsia rapida e Smistatore",
    aliases: ["analizzatore rapido", "precedenza", "priorità", "saltare la coda"],
    category: "qualita",
    summary: "La corsia rapida accorcia i controlli degli ordini ordinari e urgenti. Lo Smistatore decide quale lotto passa prima.",
    tip: "Per anticipare un lotto vicino alla scadenza, dagli la precedenza con lo Smistatore. Per gli ordini specialistici usa Bilancia o HPLC.",
    numbers: "L’Analizzatore rapido riduce del 25% il tempo dell’analista e controlla 1,1 lotti a settimana (1,45 con padronanza). Con la padronanza di Gestione campioni la precedenza vale per tutto l’ordine.",
    related: ["capacita-qc", "tipi-contratto"],
  },
  {
    id: "autoverifica",
    term: "Autoverifica del laboratorio",
    aliases: ["autoverifica QC", "controllo extra", "prevenire scarti"],
    category: "qualita",
    summary: "Dedichi parte del tempo degli analisti a un controllo extra. Per alcune settimane rischi meno scarti.",
    tip: "Dopo aver sbloccato Affidabilità, installa l’Unità di autoverifica nel Laboratorio QC. Programmala quando la coda è breve.",
    numbers: "Impegna 0,9 unità di lavoro una volta. Riduce il rischio di 3 punti percentuali per 4 settimane. Con padronanza lo riduce di 4 punti per 6 settimane.",
    related: ["capacita-qc", "rischio-scarti"],
  },

  // Produzione e logistica
  {
    id: "lotto",
    term: "Lotto e fasi di produzione",
    aliases: ["Reazione", "Filtrazione", "Rilascio", "fasi produttive", "primo lotto", "produrre", "batch", "produzione", "Lotto e fasi produttive"],
    category: "produzione",
    starter: true,
    summary: "Un lotto è una parte dell’ordine. La linea lo prepara e il laboratorio lo controlla prima della consegna.",
    example: "Un ordine da tre lotti richiede tre controlli. Puoi aver già consegnato il primo mentre prepari gli altri.",
    tip: "Segui la fase indicata sull’ordine. Reazione e filtrazione si svolgono sulla linea. Il Laboratorio QC esegue il controllo finale, chiamato rilascio.",
    related: ["velocita-linea", "capacita-qc", "sigla-qc", "consegna", "sigla-cdmo"],
  },
  {
    id: "velocita-linea",
    term: "Velocità di linea",
    aliases: ["filtro", "filtro pilota", "reattore", "produzione lenta", "accelerare", "linea lenta"],
    category: "produzione",
    summary: "Indica quanto in fretta il reparto prepara un lotto prima di mandarlo al controllo finale.",
    tip: "Se il lotto è ancora in produzione, controlla il reattore, il filtro e la squadra. Se aspetta il rilascio, verifica il laboratorio.",
    numbers: "Ogni livello della stanza migliora la velocità di circa il 5–6%. Il Filtro in linea aggiunge l’8%, il Filtro pressa il 12% e la Linea di riempimento il 15%. Nella Suite sterile il Loop WFI aggiunge il 10% e altri 5 punti con padronanza. Il Processo continuo aggiunge 0,25 alla velocità base dell’Impianto GMP (0,36 con padronanza).",
    related: ["lotto", "livelli-stanza", "specializzazione"],
  },
  {
    id: "tratte",
    term: "Passi e distanze",
    aliases: ["Distanza", "Corridoi", "tratta", "tratte", "trasporto", "cammino", "transpallet", "Passi e tratte"],
    category: "produzione",
    summary: "I passi misurano il percorso lungo i corridoi. Tragitti più brevi lasciano più tempo per lavorare.",
    example: "Una stanza accanto alla linea può essere lontana a piedi se le porte danno su corridoi diversi.",
    tip: "Tieni vicini Magazzino, produzione e laboratorio. Lascia spazio per una Sala relax vicino a chi lavora.",
    numbers: "Il Transpallet toglie 3 passi ai trasporti dei nuovi ordini. Il Carrello compatto fa risparmiare altri 3 punti percentuali di tempo entro 6 passi (9 con padronanza).",
    related: ["collegamento", "manutenzione-guasti"],
  },
  {
    id: "materiali",
    term: "Materiali e flaconi",
    aliases: ["API", "Solvente", "Eccipiente", "Flaconi", "materie prime", "ingredienti", "mancano materiali", "spazio insufficiente", "scaffale", "fiale", "scorte"],
    category: "produzione",
    summary: "Ogni lotto consuma ingredienti dal Magazzino. I lotti biologici richiedono anche flaconi conservati nella Cella frigo.",
    example: "Un ordine può richiedere un principio attivo (API), l’ingrediente che dà al farmaco il suo effetto, oltre a solventi ed eccipienti.",
    tip: "Prima di ordinare, verifica lo spazio sugli Scaffali per gli ingredienti e nei Freezer per i flaconi.",
    numbers: "Ogni Scaffale contiene 25 unità moltiplicate per il suo livello e quello del Magazzino (+10% con Transpallet). Per i Freezer parti da 18 unità e usa il livello della Cella frigo (+15% con padronanza Catena del freddo). Senza Allarme temperatura rischi di perdere il 20% dei flaconi.",
    related: ["sigla-api", "livelli-stanza", "mantenimento"],
  },
  {
    id: "ingressi-controllati",
    term: "Ingressi controllati",
    aliases: ["spogliatoio", "armadietti", "accessi"],
    category: "produzione",
    summary: "Passare dallo Spogliatoio riduce il rischio di scarti nelle linee industriali e sterili.",
    tip: "Prima di avviare l’Impianto GMP o la Suite sterile, prepara lo Spogliatoio con gli Armadietti.",
    numbers: "Gli Armadietti consentono un ingresso a settimana. Con Monitoraggio accessi arrivi a due. Su ogni linea coperta il rischio di scarto cala di 2 punti percentuali.",
    related: ["rischio-scarti", "sigla-gmp"],
  },
  {
    id: "manutenzione-guasti",
    term: "Guasti e manutenzione",
    aliases: ["Interventi coordinati", "Terminale manutenzioni", "Officina", "guasto", "linea ferma", "riparare", "macchina rotta", "usura", "fermo", "riparazione"],
    category: "produzione",
    summary: "Le linee si usurano mentre lavorano. Un guasto ferma la produzione finché la linea torna in servizio.",
    tip: "Per prevenire o riparare un guasto, assegna un operatore all’Officina manutenzione e attiva il Banco riparazioni.",
    numbers: "La prevenzione scatta dopo 20 turni di lavoro (16 con padronanza). I ricambi costano 4.000 € per linea, 2.000 € con Armadio ricambi. Il Terminale unisce due riparazioni entro 6 passi (7 con padronanza). Il Carrello diagnostico riduce da 8 a 4 i passi dedicati al lavoro.",
    related: ["tratte", "lotto"],
  },

  // Personale e benessere
  {
    id: "energia",
    term: "Energia del personale",
    aliases: ["energia", "stanchezza", "stanco", "riposo", "pausa", "pause", "sala relax"],
    category: "personale",
    starter: true,
    summary: "Misura quanto è riposata una persona. Quando si stanca, lascia la postazione per fare una pausa.",
    example: "La Poltrona Alba ricarica più in fretta del Divano. Il Divano accoglie due persone alla volta.",
    tip: "Metti una Sala relax vicino ai reparti. Se più persone si fermano insieme, aggiungi posti a sedere.",
    numbers: "Il valore indica la velocità di recupero. Il Divano vale 100, la Poltrona 115, il Caffè o la Mensa 120, la Caffetteria 155 (175 con padronanza) e l’Angolo lettura 80.",
    related: ["morale", "comfort", "cambio-turno"],
  },
  {
    id: "morale",
    term: "Morale",
    aliases: ["umore", "motivazione", "felicità", "benessere", "morale basso"],
    category: "personale",
    summary: "Misura come si sentono le persone al lavoro. Pause piacevoli e stanze accoglienti aiutano a tenerlo alto.",
    tip: "Per migliorare il morale, aggiungi arredi diversi in un reparto attivo o prepara un Angolo lettura per le pause.",
    numbers: "Il morale va da 0 a 100. Per le stelle della campagna conta la media di tutta la squadra. Il comfort può aggiungere 1 o 2 punti a settimana. L’Angolo lettura dà 3 punti (5 con padronanza), una partita in coppia ne dà 8 (12 con padronanza).",
    related: ["comfort", "energia"],
  },
  {
    id: "comfort",
    term: "Comfort della stanza",
    aliases: ["comfort stanza", "comodità", "arredare", "arredamento"],
    category: "personale",
    summary: "Indica quanto è accogliente una stanza. Se il comfort è alto, migliora il morale di chi ci lavora.",
    example: "Prova ad abbinare una pianta, una lampada e un quadro. Tre piante uguali danno un bonus minore.",
    tip: "Scegli arredi con l’etichetta Comfort e alterna le categorie. Ripetere la stessa categoria rende sempre meno.",
    numbers: "Il comfort va da 0 a 100. In un reparto attivo, da 56 aggiunge 1 punto di morale a settimana e da 64 ne aggiunge 2 in totale. Durante una pausa può aggiungere fino a 4 punti.",
    related: ["morale", "arredi-supporti"],
  },
  {
    id: "abilita",
    term: "Abilità e tratto",
    aliases: ["carattere", "esperienza", "formazione", "livello personale", "talento", "XP"],
    category: "personale",
    summary: "L’abilità cresce con l’esperienza o con i corsi. Il tratto indica un talento personale che resta nel tempo.",
    tip: "Scegli il tratto in base al ruolo. Un operatore Preciso riduce gli scarti, uno scienziato Curioso genera più conoscenza.",
    numbers: "L’abilità va da 1 a 6. Una promozione sul lavoro aumenta lo stipendio dell’8%. I tratti sono Preciso, Svelto, Curioso, Calmo, Chiaro e Negoziatore.",
    related: ["specializzazione", "veterano", "assunzione"],
  },
  {
    id: "specializzazione",
    term: "Specializzazione di reparto",
    aliases: ["Qualifica di reparto", "specialista", "corso", "aula di formazione", "qualifica"],
    category: "personale",
    summary: "È una qualifica che migliora il rendimento in un reparto preciso senza aumentare lo stipendio.",
    tip: "Installa il Banco qualifiche in Aula. Scegli una persona che lavora spesso nello stesso reparto e falle completare due lezioni.",
    numbers: "La qualifica aumenta del 10% il contributo individuale nel reparto scelto (15% con padronanza). Il livello di abilità resta lo stesso.",
    related: ["abilita", "padronanza", "veterano"],
  },
  {
    id: "veterano",
    term: "Specializzazione veterana",
    aliases: ["veterano", "veterana", "promozione"],
    category: "personale",
    summary: "Chi sale di livello grazie al lavoro può ottenere un talento speciale. Il vantaggio vale mentre lavora nel reparto adatto.",
    tip: "Per diventare veterani serve una promozione sul lavoro. Lascia che la persona accumuli esperienza nel suo reparto.",
    numbers: "Il riconoscimento si ottiene salendo al livello 5 o 6 per esperienza. Un corso da solo non lo assegna.",
    related: ["abilita", "specializzazione"],
  },

  // Contratti e finanza
  {
    id: "classi-contratto",
    term: "Classi di contratto",
    aliases: ["Pilota", "Standard", "Scala", "Premium", "Sterile", "classe", "quale linea", "ordine pilota", "impianti", "linea compatibile"],
    category: "contratti",
    summary: "La classe indica quale impianto può produrre l’ordine. Le quattro classi sono Pilota, Standard, Scala e Sterile.",
    example: "La Camera climatica può far comparire offerte Scala. Per produrle serve comunque un Reattore GMP almeno al livello 2.",
    tip: "Verifica la linea prima di firmare. Puoi ricevere un’offerta anche se manca ancora la macchina adatta.",
    numbers: "Per Pilota usa il Locale pilota o l’Impianto GMP. Per Standard serve il Reattore pilota almeno al livello 2 oppure l’Impianto GMP. Per Scala serve il Reattore GMP almeno al livello 2. Per Sterile prepara la Suite sterile, l’acqua purificata e i flaconi.",
    related: ["tipi-contratto", "copertura", "sigla-gmp", "sigla-cdmo"],
  },
  {
    id: "tipi-contratto",
    term: "Tipi di contratto",
    aliases: ["Ordinario", "Urgente", "Specialistico", "offerta", "ordine urgente", "contratto specialistico", "penale", "ritardo", "scadenza"],
    category: "contratti",
    summary: "Un ordine ordinario ti lascia più tempo. Un urgente premia la puntualità. Uno specialistico richiede controlli più rigorosi.",
    example: "Se la linea è già occupata, il premio di un ordine urgente può essere a rischio.",
    tip: "Prima di firmare confronta la scadenza con i tempi stimati. Per uno specialistico assicurati di avere una Bilancia o un HPLC.",
    numbers: "L’urgente offre il 25% in più. Verifica la penale per il ritardo sulla scheda. Lo specialistico offre il 30% in più e richiede 8 punti di qualità in più. La corsia rapida lo esclude.",
    related: ["classi-contratto", "corsia-rapida", "copertura", "consegna"],
  },
  {
    id: "rinnovo",
    term: "Rinnovo riservato e fiducia",
    aliases: ["cliente", "clienti ricorrenti", "fiducia", "agenda rinnovi"],
    category: "contratti",
    summary: "Un cliente soddisfatto può tornare con un altro ordine. Prenotando il rinnovo sulla stessa linea ottieni un premio.",
    tip: "Per verificare se puoi riservare la linea, usa l’Agenda rinnovi in Direzione. Controlla prima quali ordini dovranno aspettare.",
    numbers: "Il rinnovo riservato ha precedenza nella pianificazione e aggiunge il 5% al compenso (10% con padronanza Clienti ricorrenti).",
    related: ["reputazione", "classi-contratto"],
  },
  {
    id: "reputazione",
    term: "Reputazione",
    aliases: ["fama", "immagine", "audit", "ispezione"],
    category: "contratti",
    summary: "Misura la fama dell’azienda. Consegne riuscite aiutano ad attirare nuovi ordini, mentre gli scarti danneggiano la reputazione.",
    tip: "Se perdi reputazione dopo uno scarto, migliora i controlli prima di accettare un altro ordine impegnativo.",
    numbers: "La reputazione va da 0 a 100. Un’ispezione superata aggiunge 3 punti. Uno studio clinico interrotto ne toglie 4, oppure 2 con Farmacovigilanza attiva.",
    related: ["rinnovo", "pipeline", "finanza-quote"],
  },
  {
    id: "mantenimento",
    term: "Spese fisse settimanali",
    aliases: ["Upkeep", "Costi fissi", "perdo soldi", "perché perdo denaro", "stipendi", "stipendio", "spese", "costano", "mantenimento", "perdita", "costi", "cassa in rosso", "perché perdo soldi", "perdite", "soldi finiscono", "Mantenimento fisso"],
    category: "contratti",
    starter: true,
    summary: "Ogni settimana paghi stipendi, stanze, corridoi e attrezzature installate. Anche a produzione ferma la cassa scende.",
    example: "Una macchina continua a costare anche quando è spenta. Se vuoi risparmiare, rimanda gli acquisti che possono aspettare.",
    tip: "Apri il Bilancio. Prima di ampliare il campus, verifica se puoi pagare le spese fino al prossimo incasso.",
    numbers: "Ogni casella di corridoio costa 400 € a settimana. Ogni livello della stanza oltre il primo aggiunge il 20% del suo costo base. Per le macchine moltiplica il costo settimanale di base per il livello.",
    related: ["livelli-stanza", "finanza-quote", "prestito", "consegna"],
  },
  {
    id: "finanza-quote",
    term: "Quota fondatore e quota di mercato",
    aliases: ["investitore", "investimenti", "capitale", "proprietà", "finanziamento", "azioni", "diluizione", "quote"],
    category: "contratti",
    summary: "La quota fondatore è la parte dell’azienda che possiedi. La quota di mercato misura le tue vendite rispetto ai concorrenti.",
    tip: "Prima di accettare un investimento, controlla quanta proprietà cedi. La quota di mercato influisce sulle vendite di tutti i tuoi farmaci.",
    numbers: "Con Lancio globale il limite della quota di mercato sale al 48% (54% con padronanza). Il prezzo iniziale vale 100%. Con il Logger GDP la soglia oltre cui rischi di perdere quota sale dal 120% al 130% nel profilo base.",
    related: ["pipeline", "licenza", "sigla-gdp-tmf"],
  },

  // Ricerca e tecnologie
  {
    id: "conoscenza",
    term: "Punti di conoscenza",
    aliases: ["Punti conoscenza", "Scienza", "punti ricerca", "punti scienza", "come fare conoscenza", "mancano punti", "sbloccare tecnologie", "LC-MS", "Conoscenza"],
    category: "ricerca",
    summary: "Spendi questi punti per sbloccare tecnologie e migliorarle. Li guadagni con le consegne riuscite e la ricerca.",
    tip: "Se ti mancano punti, dedica il Laboratorio di ricerca alla conoscenza. Assegna uno scienziato e attiva il Banco chimico.",
    numbers: "Nel laboratorio, LC-MS aggiunge 0,35 punti di base per livello. L’Archivio studi aumenta la produzione locale del 20% (30% con padronanza). La padronanza del Laboratorio di ricerca la aumenta del 12%.",
    related: ["padronanza", "proposta-idee", "pipeline"],
  },
  {
    id: "padronanza",
    term: "Padronanza tecnica",
    aliases: ["padronanza", "approfondita", "approfondire", "albero tecnologico", "maestria"],
    category: "ricerca",
    summary: "È un miglioramento facoltativo di una tecnologia che hai già sbloccato e usato.",
    example: "Per migliorare Analisi rapida, prima completa un controllo con l’Analizzatore rapido.",
    tip: "Apri la scheda in Tecnologie. Controlla cosa devi fare nel campus e quanto costa il miglioramento.",
    related: ["conoscenza", "specializzazione"],
  },
  {
    id: "pipeline",
    term: "Come sviluppare un farmaco",
    aliases: ["Scoperta", "Lead", "Preclinica", "Fase I", "Fase II", "Fase III", "Dossier", "farmaco", "farmaci", "pipeline", "pipeline molecolare", "molecola", "progetto", "sviluppare", "creare farmaco", "sperimentazione", "studi clinici", "trial", "approvazione", "selezione"],
    category: "ricerca",
    summary: "Per vendere un farmaco tuo devi trovare una molecola promettente, superare gli studi e ottenere l’approvazione.",
    example: "Dopo la scoperta, nella fase di Selezione individui la molecola da approfondire. In Preclinica la studi prima delle prove con le persone.",
    tip: "Inizia nel Laboratorio di ricerca. Prima di finanziare la fase successiva controlla il costo e quali reparti servono.",
    numbers: "Dopo Scoperta, Selezione e Preclinica depositi il brevetto e affronti tre fasi di studi clinici. Affari regolatori prepara il dossier, la raccolta dei documenti da presentare per l’approvazione. Dopo il via libera puoi lanciare il farmaco.",
    related: ["licenza", "proposta-idee", "sigla-autorita", "scorte-prodotti"],
  },
  {
    id: "licenza",
    term: "Brevetto e licenza",
    aliases: ["brevettare", "licenza", "licenze", "licensing", "cessione", "brevetti", "deposito brevetto", "vendere molecola"],
    category: "ricerca",
    summary: "Il brevetto protegge la scoperta. Se concedi una licenza, incassi subito e lasci ad altri il resto dello sviluppo.",
    tip: "Prima del brevetto allestisci l’Unità fase I con la Farmacia clinica. Per cedere il progetto sblocca anche Licenze.",
    numbers: "Puoi cedere una molecola già brevettata e ancora in sviluppo. Conservi il bonus della fase III fino al verdetto. Il Banco brevetti riduce del 25% il costo di deposito. La padronanza di Brevetti toglie un altro 12% dal costo ridotto. La padronanza di Licenze aumenta l’incasso dell’8%.",
    related: ["pipeline", "finanza-quote"],
  },
  {
    id: "proposta-idee",
    term: "Lavagna idee",
    aliases: ["idea", "idee", "proposta", "ideazione"],
    category: "ricerca",
    summary: "Uno scienziato prepara una proposta alternativa. Se la scegli, inizi il nuovo progetto con parte del lavoro già fatto.",
    tip: "Dopo aver sbloccato Ideazione, usa la Lavagna idee in Laboratorio quando puoi dedicare un turno alla proposta.",
    numbers: "In un turno prepari una proposta che parte dal 25% della fase di scoperta (37,5% con padronanza).",
    related: ["conoscenza", "pipeline"],
  },

  // Campus ed energia
  {
    id: "energia-kw",
    term: "Energia elettrica (kW)",
    aliases: ["Sovraccarico", "Quadro consumi", "corrente", "blackout", "manca corrente", "elettricità", "potenza", "senza corrente", "macchina spenta", "kW", "energia del campus"],
    category: "campus",
    starter: true,
    summary: "I kilowatt misurano la potenza disponibile. Se le macchine richiedono troppa corrente, alcune si spengono.",
    example: "Se la rete è al limite, usa il Quadro consumi per dare la precedenza ai reparti più importanti.",
    tip: "Controlla i consumi prima di aggiungere macchine. Per avere più corrente, sblocca Energia del campus e prepara una Centralina con Trasformatore.",
    numbers: "Il Trasformatore fornisce 10 kW moltiplicati per il suo livello e quello della Centralina, fino a 90 kW. Il Gruppo elettrogeno aggiunge 8 kW per livello, fino a 24. La padronanza di Monitoraggio recupera 1 kW con il Quadro consumi.",
    related: ["livelli-stanza", "collegamento", "riserva-elettrica"],
  },
  {
    id: "collegamento",
    term: "Collegare una stanza",
    aliases: ["Corridoio", "Scollegata", "collegamento alla rete", "stanza scollegata", "come collegare", "porta", "non collegata", "corridoio mancante"],
    category: "campus",
    summary: "Una stanza funziona quando la sua porta si affaccia su un corridoio che arriva fino alla Direzione.",
    tip: "Se vedi «Scollegata», segui il percorso dalla porta alla Direzione. Completa i tratti di corridoio mancanti.",
    numbers: "Una stanza scollegata continua a costare ogni settimana anche se la produzione è ferma.",
    related: ["tratte", "mantenimento"],
  },
  {
    id: "livelli-stanza",
    term: "Livelli di stanze e attrezzature",
    aliases: ["livelli stanza", "migliorare", "potenziare", "espansione", "upgrade", "livello stanza", "Livelli stanza e attrezzature"],
    category: "campus",
    summary: "Le stanze e le macchine hanno livelli separati. Aumentarli migliora il reparto e alza le spese settimanali.",
    example: "Potenziare il Magazzino aumenta la capienza di tutti i suoi Scaffali. Potenziare un solo Scaffale migliora solo quello.",
    tip: "Controlla i requisiti prima di potenziare. Alcune stanze richiedono un’attrezzatura precisa per passare al livello successivo.",
    numbers: "Ogni livello oltre il primo aggiunge il 20% del costo base della stanza. Al livello 3 le linee guadagnano un posto per il personale.",
    related: ["mantenimento", "tetto-personale", "materiali"],
  },
  {
    id: "tetto-personale",
    term: "Limite del personale",
    aliases: ["tetto personale", "direzione piena", "assunzioni bloccate", "posti disponibili", "limite assunzioni", "Tetto del personale"],
    category: "campus",
    starter: true,
    summary: "Il livello della Direzione stabilisce quante persone possono far parte della squadra, anche se alcune aspettano un incarico.",
    tip: "Se la Direzione è piena, controlla prima chi è disponibile. Per aggiungere altri posti, potenzia la Direzione.",
    numbers: "Al livello 1 puoi avere 7 persone in squadra, al livello 2 ne puoi avere 10 e al livello 3 arrivi a 13.",
    related: ["livelli-stanza", "mantenimento", "assunzione"],
  },
  {
    id: "arredi-supporti",
    term: "Arredi, indicatori e decori",
    aliases: ["arredamento", "decorazioni", "supporti", "indicatore", "oggetti", "mobili", "SOP"],
    category: "campus",
    summary: "Alcuni oggetti rendono la stanza più accogliente. Altri mostrano informazioni o cambiano solo l’aspetto.",
    tip: "Per migliorare il morale cerca l’etichetta Comfort. Per controllare il lavoro del reparto cerca gli indicatori.",
    numbers: `Il catalogo comprende ${DECOR_CATALOG.length} oggetti. Ci sono ${comfortCount} arredi di comfort, ${supportCount} supporti e indicatori da 1.500 € e ${aestheticCount} decori estetici da 750 €. Solo la Lavagna SOP inox alza anche la qualità obiettivo (+1 per GMP/Lab attivo, massimo +2).`,
    related: ["comfort", "qualita"],
  },

  // Sigle del settore
  {
    id: "sigla-gmp",
    term: "GMP · Regole di produzione",
    aliases: ["GMP", "Good Manufacturing Practice", "buone pratiche", "buone norme di fabbricazione", "impianto GMP", "classe C", "GMP · Buone Pratiche"],
    category: "sigle",
    summary: "Sono regole per produrre farmaci con controlli costanti. Nel gioco le incontri quando ingrandisci la produzione.",
    tip: "GMP di base sblocca lo Spogliatoio. Per costruire l’Impianto GMP devi sbloccare anche Classe C.",
    related: ["qualita", "ingressi-controllati", "classi-contratto"],
  },
  {
    id: "sigla-qc",
    term: "QC · Controllo Qualità",
    aliases: ["QC", "Quality Control", "controllo qualità", "controllo finale", "laboratorio QC", "controlli", "analista"],
    category: "sigle",
    summary: "È l’ultimo controllo di un lotto. Solo quando lo supera puoi consegnarlo al cliente o aggiungerlo alle tue scorte.",
    tip: "Prepara il Laboratorio QC con un analista e la Bilancia. Controlla che la stanza sia collegata e abbia corrente.",
    related: ["copertura", "capacita-qc", "lotto"],
  },
  {
    id: "sigla-api",
    term: "API · Principio attivo",
    aliases: ["API", "Active Pharmaceutical Ingredient", "principio attivo", "principi attivi"],
    category: "sigle",
    summary: "È l’ingrediente responsabile dell’effetto del farmaco. Il gioco lo conta tra i materiali necessari per produrre un lotto.",
    tip: "Controlla quante unità chiede l’ordine e fai spazio sugli Scaffali del Magazzino prima di comprarle.",
    related: ["materiali"],
  },
  {
    id: "sigla-hplc",
    term: "HPLC · Analizzatore chimico",
    aliases: ["HPLC", "analizzatore chimico", "cromatografia"],
    category: "sigle",
    summary: "Questo strumento del laboratorio controlla la composizione dei campioni. Aumenta sia la precisione sia il numero dei controlli.",
    tip: "Sblocca Analitica e installalo nel Laboratorio QC. Verifica che ci siano analisti disponibili per usarlo.",
    numbers: "Ogni livello aggiunge 1,25 unità di controllo a settimana, 7 punti di affidabilità e 4 di qualità obiettivo.",
    related: ["copertura", "capacita-qc", "qualita"],
  },
  {
    id: "sigla-cip",
    term: "CIP · Lavaggio automatico",
    aliases: ["CIP", "Clean-in-Place", "lavaggio", "pulizia", "lavaggio automatico"],
    category: "sigle",
    summary: "Pulisce i serbatoi dell’Impianto GMP senza smontarli. Sulla linea servita diminuisce il rischio di scarti.",
    tip: "Prevedi lo spazio per il lavaggio automatico se vuoi portare l’Impianto GMP al livello 2.",
    numbers: "Consuma 2 kW e abbassa il rischio di scarto di 4 punti percentuali sulla sua linea.",
    related: ["rischio-scarti", "livelli-stanza"],
  },
  {
    id: "sigla-acque",
    term: "PW e WFI · Acque purificate",
    aliases: ["PW", "WFI", "Loop PW", "Loop WFI", "acqua", "acqua purificata", "acque", "acqua per preparazioni iniettabili"],
    category: "sigle",
    summary: "La Suite sterile richiede acqua purificata (PW). L’acqua per preparazioni iniettabili (WFI) accelera la linea.",
    tip: "Nella stanza Acque installa prima il Loop PW per avviare la Suite. Aggiungi il Loop WFI per aumentare la velocità.",
    numbers: "Il Loop WFI aumenta la velocità della Suite sterile del 10%. Con la padronanza di Acque il bonus sale al 15%.",
    related: ["velocita-linea", "classi-contratto"],
  },
  {
    id: "sigla-autorita",
    term: "AIFA, EMA e FDA · Approvazione",
    aliases: ["AIFA", "EMA", "FDA", "autorità", "revisione", "agenzie", "approvazione", "serializzazione", "AIFA, EMA e FDA · Autorità"],
    category: "sigle",
    summary: "Queste autorità esaminano i documenti del tuo farmaco. La loro decisione determina se puoi metterlo in vendita.",
    tip: "Confronta i tempi prima di inviare la domanda. Per la FDA devi anche installare la Serializzazione, che rende riconoscibile ogni confezione.",
    numbers: "Nel gioco i tempi di partenza sono 6 settimane per AIFA (Italia), 10 per EMA (Unione europea) e 12 per FDA (Stati Uniti). L’Archivio dossier al livello 2 risparmia 2 settimane e la padronanza di Affari regolatori ne risparmia una.",
    related: ["pipeline", "finanza-quote"],
  },
  {
    id: "sigla-gdp-tmf",
    term: "GDP, IMP e TMF · Distribuzione e studi",
    aliases: ["GDP", "IMP", "TMF", "logistica e archivi", "magazzino IMP", "archivio TMF", "logger GDP", "distribuzione", "GDP, IMP e TMF · Logistica e archivi"],
    category: "sigle",
    summary: "GDP riguarda la distribuzione dei farmaci. IMP indica il farmaco in studio. TMF è l’archivio dei documenti dello studio.",
    tip: "Per iniziare la fase III prepara l’Archivio TMF. Dopo il lancio usa il Logger GDP per difendere la quota di mercato.",
    numbers: "Il Magazzino IMP consuma un’unità di principio attivo a settimana durante gli studi di fase II e III. Il Logger GDP alza dal 120% al 130% la soglia base di prezzo oltre la quale rischi di perdere quota.",
    related: ["pipeline", "finanza-quote"],
  },
  {
    id: "partnership",
    term: "Accordo a obiettivi",
    aliases: ["Accordo a obiettivi", "Tavolo negoziale", "partnership", "accordo", "clausole", "sala incontri", "Partnership (Sala incontri)"],
    category: "contratti",
    summary: "Un cliente offre un premio extra se rispetti gli impegni scelti insieme, per esempio consegnare senza scarti.",
    example: "Se aggiungi Consegna accelerata hai tre settimane in meno. Controlla la coda in laboratorio prima di accettare.",
    tip: "Dopo Clienti ricorrenti sblocca Partnership. Prepara la Sala incontri con un commerciale, il Tavolo negoziale e il Terminale accordi.",
    numbers: "L’incontro costa 6.000 €. L’accordo base prevede 3 lotti, un premio del 18% e 6 punti di fiducia (28% e 9 punti con padronanza). Zero scarti aggiunge 8 punti percentuali al premio, Consegna accelerata 10 e Volume 12 per un lotto in più.",
    related: ["rinnovo", "reputazione", "classi-contratto"],
  },
  {
    id: "riserva-elettrica",
    term: "Riserva elettrica",
    aliases: ["Accumulatore", "Picco di consumo", "Rete campus", "Centro gestione energetica", "Ripartitore", "batteria", "riserva", "carica", "picco", "Riserva elettrica (Accumulatore)"],
    category: "campus",
    summary: "L’Accumulatore conserva energia quando avanza corrente e la restituisce al reparto scelto quando i consumi salgono.",
    example: "Con Rete campus puoi dividere la carica tra più reparti secondo le priorità della Centralina. Se la console si spegne, resta protetto il reparto scelto.",
    tip: "Per coprire un picco, scegli il reparto da proteggere. Se manca corrente ogni settimana, potenzia il Trasformatore.",
    numbers: "L’Accumulatore conserva 12 kW·settimana (18 con padronanza), si ricarica fino a 3 per settimana (4 con padronanza) ed eroga fino a 6 kW (9 con padronanza).",
    related: ["energia-kw", "collegamento"],
  },
  {
    id: "prototipi",
    term: "Prototipi e preventivi",
    aliases: ["Laboratorio di prototipazione", "Comparatore", "prototipo", "preventivo", "economico", "rapido", "preventivi progetto", "Prototipi (preventivi progetto)"],
    category: "ricerca",
    summary: "Confronti due modi di sviluppare lo stesso progetto. Economico riduce i costi, Rapido accorcia i tempi.",
    example: "Se hai poco denaro, valuta quanto risparmi con Economico e quante settimane in più dovrai sostenere le spese del campus.",
    tip: "Usa il Laboratorio di prototipazione nelle prime tre fasi. Servono uno scienziato, il Banco prototipi e il Comparatore.",
    numbers: "Il confronto costa 8.000 € e dura una settimana. Economico taglia i costi del 18% (24% con padronanza) e riduce la velocità del 10%. Rapido aumenta la velocità del 25% (30% con padronanza) e i costi del 12%.",
    related: ["padronanza", "pipeline"],
  },
  {
    id: "sviluppo-prodotto",
    term: "Sviluppo prodotto",
    aliases: ["Studio sviluppo prodotti", "Mercato ampio", "Nicchia", "profilo commerciale", "posizionamento", "nicchia specialistica", "mercato", "Sviluppo prodotto (profilo commerciale)"],
    category: "ricerca",
    summary: "Scegli a chi destinare il farmaco. Mercato ampio riduce i rischi degli studi, Nicchia specialistica offre ricavi potenziali maggiori.",
    tip: "Nello Studio sviluppo prodotti confronta i profili. Se vuoi cedere la licenza, controlla anche quanto potresti incassare.",
    numbers: "L’analisi costa 12.000 €. Mercato ampio riduce il rischio di 4 punti percentuali, aggiunge 3 punti di quota al lancio e riduce i ricavi del 14% (4% con padronanza). Nicchia aumenta il rischio di 5 punti (3 con padronanza), i ricavi del 34% e il valore della licenza del 22%.",
    related: ["prototipi", "padronanza"],
  },
  {
    id: "scorte-prodotti",
    term: "Scorte dei tuoi farmaci",
    aliases: ["Produzione interna", "Terzista esterno", "Stockout", "scorte prodotti propri", "rifornimento", "senza scorte", "terzista", "vendite", "scorte esaurite", "interna vs terzista", "Scorte prodotti propri (Interna vs Terzista)"],
    category: "ricerca",
    summary: "Puoi produrre sulle tue linee oppure affidare a un’altra azienda, il terzista, le unità che ti mancano.",
    example: "Se hai 12 pezzi e ne servono 20, il terzista fornisce solo gli 8 mancanti. Su quei pezzi incassi meno.",
    tip: "Se le linee sono occupate dagli ordini dei clienti, scegli Terzista esterno. Con Produzione interna controlla spesso le scorte.",
    numbers: "Su una linea interna ottieni 32 unità per lotto. Servono 3 unità di principio attivo, 3 di solvente e 2 di eccipiente, più 2 flaconi per i biologici. Puoi scegliere obiettivi di 32, 64 o 96 unità. Sulle unità del terzista incassi il 62% del ricavo normale.",
    related: ["sviluppo-prodotto", "lotto", "capacita-qc"],
  },

  {
    id: "assunzione",
    term: "Come assumere",
    aliases: ["assumi", "assumere", "come si assume", "assunzione", "candidati", "dipendenti", "personale", "assumere personale", "nuovo dipendente", "assumere un operatore", "reclutare", "assunzioni"],
    category: "personale",
    starter: true,
    summary: "Assumere una persona la fa entrare in squadra. Per farla lavorare devi anche assegnarla a un reparto.",
    tip: "Apri la stanza dove manca personale. Scegli un candidato del ruolo richiesto e conferma con «Assumi e assegna».",
    numbers: "Paghi una volta per l’assunzione. Poi paghi lo stipendio ogni settimana, anche quando la persona aspetta un incarico.",
    related: ["tetto-personale", "abilita", "mantenimento"],
  },
  {
    id: "cambio-turno",
    term: "Cambio turno",
    aliases: ["turni", "turno", "prenotare operatori", "piano turni", "tabellone turni", "operatore prenotato"],
    category: "personale",
    summary: "Puoi prenotare operatori per il Locale pilota. Nella settimana successiva la squadra prenotata lavora più velocemente.",
    tip: "Dopo aver sbloccato Piano turni, installa il Tabellone turni nel Locale pilota e scegli gli operatori disponibili.",
    numbers: "Il contributo degli operatori prenotati cresce del 6%, oppure del 9% con la padronanza di Piano turni.",
    related: ["assunzione", "velocita-linea"],
  },
  {
    id: "prestito",
    term: "Prestito e debito",
    aliases: ["prestito", "prestiti", "debito", "fido", "interessi", "banca", "rimborso", "credito", "denaro", "liquidità", "come chiedere prestito"],
    category: "contratti",
    summary: "Un prestito aumenta subito la cassa. Devi restituire la somma alla banca e intanto paghi interessi ogni settimana.",
    tip: "In Bilancio apri Prestiti e confronta gli interessi prima di confermare. Per ridurre il debito scegli Rimborso.",
    numbers: "Il fido è il massimo che la banca ti concede. Il credito disponibile è la parte che puoi ancora prendere in prestito. Paghi interessi solo sul debito rimasto.",
    related: ["mantenimento", "finanza-quote"],
  },
  {
    id: "consegna",
    term: "Consegna e incasso",
    aliases: ["consegna", "consegne", "incassare", "incasso", "non incasso", "quando mi pagano", "pagamento", "soldi", "fattura", "anticipo", "consegnare", "compenso"],
    category: "contratti",
    starter: true,
    summary: "Ogni lotto che supera il controllo finale va al cliente. Con gli ordini ordinari incassi la sua parte del compenso.",
    tip: "Se aspetti un pagamento, controlla quanti lotti hai già consegnato e le condizioni di pagamento dell’ordine.",
    numbers: "Se il contratto prevede un anticipo, hai già ricevuto parte del denaro. Per il resto conta la data di pagamento concordata.",
    related: ["lotto", "capacita-qc", "tipi-contratto", "mantenimento"],
  },
  {
    id: "stelle",
    term: "Stelle della campagna",
    aliases: ["stella", "stelle", "campagna", "obiettivi", "sbloccare campus", "come ottenere stelle", "scenario", "scenari", "carriera", "record"],
    category: "campus",
    starter: true,
    summary: "Ogni campus della campagna ha tre stelle. La prima apre il campus successivo, se disponibile.",
    tip: "Apri Obiettivi e controlla cosa manca alla prossima stella. Avanza di una settimana per registrare i progressi.",
    numbers: "Il record conserva il miglior risultato di ogni campus. Ripetere lo stesso scenario non somma le stelle. In partita classica e in modalità libera (Sandbox) le stelle non sono previste.",
    related: ["consegna", "mantenimento", "morale"],
  },
  {
    id: "sigla-cdmo",
    term: "CDMO · Lavorare per altri",
    aliases: ["CDMO", "CMDO", "conto terzi", "lavoro per conto terzi", "azienda farmaceutica", "clienti", "commessa", "contract development and manufacturing organization"],
    category: "sigle",
    summary: "È un’azienda che sviluppa o produce farmaci per conto di altre aziende. Nel gioco sei tu a gestirla.",
    tip: "Per iniziare, scegli un ordine adatto alla tua linea. Puoi usare gli incassi dei clienti per finanziare un farmaco tuo.",
    related: ["lotto", "classi-contratto", "pipeline"],
  },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("it")
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function glossaryEntry(id: GlossaryTermId): GlossaryEntry | undefined {
  return GLOSSARY.find((item) => item.id === id);
}

// Questions can include words that are absent from short headings.
// Preserve the full query for exact matches, including names with articles.
const filler = new Set("a ad al alla che chi come cosa cos da del della di devo e faccio gli i il in l la le lo mai mi nel nella per perche posso qual quanto si sono su un una uno significa vuol dire".split(" "));
const keywords = (text: string) => text.split(" ").filter(word => word && !filler.has(word));

const searchIndex = GLOSSARY.map(entry => ({
  entry,
  title: normalizeText(entry.term),
  acronym: entry.category === "sigle" ? normalizeText(entry.term.split(" · ")[0]) : null,
  aliases: (entry.aliases ?? []).map(normalizeText),
  words: normalizeText([entry.term, ...(entry.aliases ?? []), entry.summary, entry.example, entry.tip, entry.numbers].join(" ")).split(" "),
}));

export function filterGlossary(
  query: string,
  filter: GlossaryFilter,
): readonly GlossaryEntry[] {
  const term = normalizeText(query);
  if (!term && query.trim()) return [];
  const terms = keywords(term);
  const words = terms.length ? terms : term.split(" ");
  const matches = searchIndex.filter(({entry, words: index}) => {
    if (filter === "starter" && !entry.starter) return false;
    if (filter !== "all" && filter !== "starter" && entry.category !== filter) return false;
    // Avoid matching short acronyms inside unrelated words (API in "capienza").
    return words.every(word => index.some(token => token.startsWith(word)));
  });
  const phrase = words.join(" ");
  const rank = ({title, aliases, acronym}: typeof searchIndex[number]) => {
    if (title === term || acronym === term) return 0;
    if (acronym === phrase || title === phrase) return 1;
    if (aliases.includes(term) || aliases.includes(phrase)) return 2;
    if (title.startsWith(phrase)) return 3;
    if (words.every(word => title.includes(word))) return 4;
    if (aliases.some(alias => words.every(word => alias.includes(word)))) return 5;
    return 6;
  };
  if (term) matches.sort((a,b) => rank(a) - rank(b));
  return matches.map(item => item.entry);
}
