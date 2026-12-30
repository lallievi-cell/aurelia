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
  | "partnership"
  | "reputazione"
  | "mantenimento"
  | "finanza-quote"
  // Ricerca e tecnologie (8)
  | "conoscenza"
  | "padronanza"
  | "pipeline"
  | "licenza"
  | "proposta-idee"
  | "prototipi"
  | "sviluppo-prodotto"
  | "scorte-prodotti"
  // Campus ed energia (5)
  | "energia-kw"
  | "riserva-elettrica"
  | "collegamento"
  | "livelli-stanza"
  | "tetto-personale"
  | "arredi-supporti"
  // Sigle del settore (8)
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
  { id: "qualita", label: "Qualità e QC" },
  { id: "produzione", label: "Produzione e logistica" },
  { id: "personale", label: "Personale e benessere" },
  { id: "contratti", label: "Contratti e finanza" },
  { id: "ricerca", label: "Ricerca e tecnologie" },
  { id: "campus", label: "Campus ed energia" },
  { id: "sigle", label: "Sigle del settore" },
];

export const GLOSSARY: readonly GlossaryEntry[] = [
  // Qualità e QC
  {
    id: "qualita",
    term: "Qualità e Qualità obiettivo",
    category: "qualita",
    starter: true,
    summary: "Dice quanto è affidabile la tua fabbrica agli occhi di clienti e ispettori. Non scatta di colpo: ogni settimana sale pian piano fino a raggiungere il livello dei controlli che hai attivi (la Qualità obiettivo).",
    example: "Se compri un HPLC o sblocchi le GMP di base, la Qualità obiettivo si alza subito, ma la Qualità del campus cresce settimana dopo settimana per arrivarci.",
    tip: "Tieni sempre un analista al lavoro in Laboratorio QC e aggiungi strumenti o tecnologie di controllo per alzare il tetto della Qualità.",
    numbers: "Base 40, massimo 95, recupero settimanale dell’8% verso l’obiettivo. GMP +5 (+3 padronanza), Analitica +8, HPLC +4/liv., Stabilità +5, Gabbia di quarantena +3, Lavagne SOP inox +1 ciascuna (max +2).",
    related: ["copertura", "rischio-scarti", "sigla-gmp", "reputazione"],
  },
  {
    id: "copertura",
    term: "Copertura QC",
    aliases: ["Affidabilità", "Affidabilità del campus"],
    category: "qualita",
    starter: true,
    summary: "È l’Affidabilità reale del campus: misura quanto bene riesci a controllare i lotti prima di consegnarli. Unisce la Qualità generale agli strumenti di controllo effettivamente accesi.",
    example: "Se un ordine specialistico chiede più affidabilità di quella che hai, prima di accettarlo conviene accendere un HPLC o aggiungere una Gabbia di quarantena.",
    tip: "Prima di firmare contratti importanti controlla questo valore: più alto è rispetto alla richiesta dell’ordine, meno rischi di dover buttare il lavoro.",
    numbers: "Formula: 20 + 0,45 × Qualità + strumenti attivi (Bilancia +4, +6 se calibrata; HPLC +7/liv.; Microbiologia +5/liv.; Camera climatica +6; Analitica +8, +5 padronanza; Banco IPC +3 locale; Registro +2; senza Gabbia −4).",
    related: ["qualita", "rischio-scarti", "tipi-contratto", "sigla-qc"],
  },
  {
    id: "rischio-scarti",
    term: "Rischio scarti",
    category: "qualita",
    starter: true,
    summary: "La probabilità che un lotto venga bocciato al controllo finale e debba essere pagato con uno sconto pesante. Più l’ordine è difficile rispetto ai tuoi controlli, più il rischio sale.",
    example: "Un primo ordine pilota è molto tollerante; un lotto sterile senza Isolatore o senza Microbiologia diventa invece rischioso.",
    tip: "Riduci il rischio alzando la Copertura QC, lavando gli impianti con il CIP, usando lo Spogliatoio e programmando un’Autoverifica preventiva.",
    numbers: "Sempre compreso tra 2% e 45%. Penale scarto: −40% sul lotto. Riduzioni: conoscenza processo (fino a −5 pt), CIP (−4 pt), ingressi controllati (−2 pt), Autoverifica (−3 pt, −4 pt con padronanza), tratto Preciso.",
    related: ["copertura", "autoverifica", "ingressi-controllati", "sigla-cip"],
  },
  {
    id: "capacita-qc",
    term: "Capacità QC",
    aliases: ["u./sett.", "Unità di controllo"],
    category: "qualita",
    starter: true,
    summary: "Quanti lotti riesce a controllare e liberare il Laboratorio QC ogni settimana. Dipende sia dagli strumenti accesi sia dagli analisti presenti: comanda sempre il più debole dei due.",
    example: "Se hai 1 analista (quasi 2 lotti a settimana) ma una sola Bilancia base (1,4 lotti), il tappo è la bilancia: calibrarla o aggiungere un HPLC sblocca subito la coda.",
    tip: "Controlla nella scheda del Laboratorio QC quale lato fa da collo di bottiglia prima di assumere nuovo personale o comprare un’altra macchina.",
    numbers: "Ogni lotto consuma 1 unità (0,75 sulla corsia rapida). Un analista regge 1,8 u./sett. Bilancia e pH: 1,4 u. (1,75 calibrata); HPLC: +1,25 u./liv.; Analizzatore rapido: 1,1 u. (1,45 con padronanza).",
    related: ["corsia-rapida", "autoverifica", "lotto", "sigla-qc"],
  },
  {
    id: "corsia-rapida",
    term: "Corsia rapida e Smistatore",
    category: "qualita",
    summary: "Due aiuti per smaltire le code nel Laboratorio QC. L’Analizzatore rapido velocizza i contratti normali e urgenti ma rifiuta gli specialistici; lo Smistatore decide quale lotto passa per primo.",
    example: "Se hai un ordine urgente in ritardo dietro a un ordine comodo, usa lo Smistatore per mandare davanti quello più vicino alla scadenza.",
    tip: "Usa la corsia rapida quando fai tanti ordini standard e vuoi liberare gli analisti senza dover ampliare subito l’organico.",
    numbers: "Analizzatore rapido: −25% impegno analista, capacità 1,1 u./sett. (1,45 con padronanza). Con padronanza Gestione campioni la priorità dello Smistatore vale per tutti i lotti della commessa.",
    related: ["capacita-qc", "tipi-contratto"],
  },
  {
    id: "autoverifica",
    term: "Autoverifica QC",
    category: "qualita",
    summary: "Un controllo extra di prevenzione che puoi prenotare nel Laboratorio QC: tiene occupato un po’ di tempo analista per una settimana, ma in cambio rende la linea molto più sicura nelle settimane successive.",
    tip: "Attivala prima di partire con una serie di lotti di valore o quando hai un piccolo margine libero nel Laboratorio QC.",
    numbers: "Assorbe 0,9 unità analista una sola volta; riduce il rischio scarti di 3 punti percentuali per 4 settimane (4 punti e 6 settimane con padronanza Affidabilità).",
    related: ["capacita-qc", "rischio-scarti"],
  },

  // Produzione e logistica
  {
    id: "lotto",
    term: "Lotto e fasi produttive",
    aliases: ["Reazione", "Filtrazione", "Rilascio"],
    category: "produzione",
    starter: true,
    summary: "Ogni contratto è diviso in blocchi di produzione chiamati lotti. Ogni lotto segue tre tappe: preparazione in linea (reazione e filtrazione) e controllo finale in Laboratorio QC (rilascio).",
    example: "Se la linea lavora velocissima ma il Laboratorio QC è pieno, i lotti finiscono la prima parte e si fermano ad aspettare il rilascio.",
    tip: "Mantieni un buon equilibrio tra velocità della fabbrica e capacità del Laboratorio QC: è così che consegni sempre in tempo.",
    numbers: "Nei contratti a più lotti ogni consegna pulita può pagare subito la propria quota oppure seguire la scadenza di pagamento concordata.",
    related: ["velocita-linea", "capacita-qc", "sigla-qc"],
  },
  {
    id: "velocita-linea",
    term: "Velocità di linea",
    category: "produzione",
    summary: "Quanto in fretta il Locale pilota, l’Impianto GMP o la Suite sterile riescono a completare reazione e filtrazione di un lotto.",
    tip: "Quando un ordine rischia di sforare la scadenza, potenzia il reattore, aggiungi un filtro o assegna operatori più esperti e riposati.",
    numbers: "Sale con il livello della macchina, il livello stanza (~+5–6%/liv.), Filtro pilota (+8%), Filtro pressa (+12%), Linea di riempimento (+15%), WFI (+10%, +5% extra con padronanza), Ciclo continuo (+0,25/+0,36 base in GMP), abilità e Piano turni (+6%/+9%).",
    related: ["lotto", "livelli-stanza", "specializzazione"],
  },
  {
    id: "tratte",
    term: "Passi e tratte",
    aliases: ["Distanza", "Corridoi"],
    category: "produzione",
    summary: "La distanza in caselle di corridoio tra magazzino, sale di produzione, QC e locali pausa. Più le stanze sono vicine, meno tempo si perde camminando.",
    example: "Una Caffetteria messa proprio vicino alle linee fa perdere molto meno tempo rispetto a una dall’altro lato del campus.",
    tip: "Metti Magazzino, QC e aree pausa vicino ai reparti produttivi e usa Transpallet o Carrello compatto per accorciare le consegne.",
    numbers: "Il Transpallet fa risparmiare 3 passi sui nuovi ordini; il Carrello compatto taglia un altro 3% di tempo sulle tratte entro 6 passi (9 con padronanza).",
    related: ["collegamento", "manutenzione-guasti"],
  },
  {
    id: "materiali",
    term: "Materiali e flaconi",
    aliases: ["API", "Solvente", "Eccipiente", "Flaconi"],
    category: "produzione",
    summary: "Gli ingredienti fisici che servono per produrre: principi attivi (API), solventi ed eccipienti stanno in Magazzino; i flaconi per i biologici stanno al fresco nella Cella frigo.",
    tip: "Se un ordine non parte per mancanza di spazio, potenzia o aggiungi Scaffali in Magazzino (o Freezer in Cella frigo). Con il Pianificatore arrivi risparmi sugli ordini programmati.",
    numbers: "Scaffale: 25 × liv. scaffale × liv. Magazzino (+10% con Transpallet). Freezer: 18 × liv. freezer × liv. Cella frigo (+15% con padronanza Catena del freddo). Senza Allarme temperatura rischi di perdere il 20% dei flaconi.",
    related: ["sigla-api", "livelli-stanza", "mantenimento"],
  },
  {
    id: "ingressi-controllati",
    term: "Ingressi controllati",
    category: "produzione",
    summary: "Il passaggio ordinato dallo Spogliatoio prima di entrare nell’Impianto GMP o nella Suite sterile: riduce la sporcizia portata da fuori e protegge i lotti.",
    tip: "Installa gli Armadietti nello Spogliatoio appena apri la produzione industriale, e aggiungi il Monitoraggio accessi per proteggere fino a due linee a settimana.",
    numbers: "Riduce il rischio scarti di 2 punti percentuali sulle linee coperte. Armadietti: 1 ingresso/sett.; con Monitoraggio accessi: 2 ingressi/sett.",
    related: ["rischio-scarti", "sigla-gmp"],
  },
  {
    id: "manutenzione-guasti",
    term: "Guasti e manutenzione",
    aliases: ["Interventi coordinati", "Terminale manutenzioni", "Officina"],
    category: "produzione",
    summary: "Più una linea lavora, più rischia di guastarsi e fermarsi. L’Officina manutenzione manda un tecnico a prevenire i guasti in anticipo o a riparare le macchine bloccate.",
    tip: "Apri l’Officina appena inizi a fare lotti di valore: prevenire un fermo costa molto meno dei ritardi su una grossa commessa.",
    numbers: "Con il Terminale puoi unire due guasti entro 6 passi (7 con padronanza). Ricambi per linea 4.000 € (2.000 € con Armadio ricambi). Prevenzione automatica dopo 20 turni di lavoro (16 con padronanza). Il Carrello diagnostico dimezza i passi dedicati al lavoro (da 8 a 4).",
    related: ["tratte", "lotto"],
  },

  // Personale e benessere
  {
    id: "energia",
    term: "Energia del personale",
    category: "personale",
    starter: true,
    summary: "È la carica fisica di ogni dipendente durante il turno. Quando si stanca va da solo a fare pausa; più veloce è il posto dove si riposa, meno tempo resta lontano dalla postazione.",
    example: "I numeri come 100, 115 o 155 non sono il limite della barra, ma la velocità di ricarica: una pausa in Caffetteria (155) rimette in piedi molto prima di un divano base (100).",
    tip: "Tieni una Sala relax vicino ai reparti; quando il campus cresce aggiungi Mensa, Caffetteria o un Centro benessere per chi è molto affaticato.",
    numbers: "Velocità di ricarica equivalente: Divano 100, Poltrona Alba 115, Caffè/Mensa 120, Caffetteria 155 (175 con padronanza), Angolo lettura 80 (ma alza il morale). Centro benessere: recupero completo lasciando scoperto il reparto.",
    related: ["morale", "comfort"],
  },
  {
    id: "morale",
    term: "Morale",
    category: "personale",
    summary: "Indica quanto la squadra sta bene al lavoro (da 0 a 100). Persone serene rendono meglio e reggono meglio i periodi con tante consegne.",
    tip: "Cura il comfort delle stanze e offri pause piacevoli come Angolo lettura, Sala giochi o sedute di recupero nel Centro benessere.",
    numbers: "Comfort stanza ≥56/64: +1/+2 morale/sett. Angolo lettura: +3 (+5 padronanza). Sala giochi in coppia: +8 (+12 padronanza). Centro benessere: +6/+12 (+10/+18 padronanza).",
    related: ["comfort", "energia"],
  },
  {
    id: "comfort",
    term: "Comfort stanza",
    category: "personale",
    summary: "Quanto è accogliente e curata una stanza (da 0 a 100). Per alzarlo davvero conviene variare gli oggetti scelti invece di riempire tutto con lo stesso tipo di arredo.",
    example: "Mettere una pianta, una lampada e un quadro rende la stanza molto più piacevole che mettere tre piante uguali una accanto all’altra.",
    tip: "Superare quota 56 e 64 in una stanza attiva regala morale gratis al personale assegnato ogni settimana; in Sala relax e Mensa potenzia anche le pause.",
    numbers: "Soglie comfort stanza attiva: 56 (+1 morale/sett.) e 64 (+2 morale/sett.). Bonus pausa nelle aree comuni/relax: fino a +4 morale. Ogni categoria ripetuta vale progressivamente meno.",
    related: ["morale", "arredi-supporti"],
  },
  {
    id: "abilita",
    term: "Abilità e Tratto",
    category: "personale",
    summary: "Ogni dipendente ha un livello di bravura (da 1 a 6) e un carattere che lo rende portato per qualcosa (Preciso, Svelto, Curioso, Calmo, Chiaro o Negoziatore).",
    tip: "Scegli tratti adatti al reparto (es. Preciso in produzione o QC, Curioso in laboratorio) e forma in Aula chi deve fare un salto di qualità.",
    numbers: "L’abilità sale con esperienza sul campo o corsi in Aula, ma aumenta anche lo stipendio settimanale. Il tratto resta attivo gratis per sempre.",
    related: ["specializzazione", "veterano"],
  },
  {
    id: "specializzazione",
    term: "Specializzazione di reparto",
    aliases: ["Qualifica di reparto"],
    category: "personale",
    summary: "Un breve corso in Aula che trasforma un dipendente in un esperto di un preciso reparto, facendolo rendere di più senza aumentarne lo stipendio.",
    tip: "Assegnala agli operatori e agli analisti che passano più tempo nello stesso reparto. Non confonderla con la Padronanza tecnica delle tecnologie.",
    numbers: "Richiede Banco qualifiche e 2 lezioni. Bonus: +10% contributo individuale nel reparto scelto (+15% con padronanza). Livello e stipendio restano invariati.",
    related: ["abilita", "padronanza", "veterano"],
  },
  {
    id: "veterano",
    term: "Specializzazione veterana",
    category: "personale",
    summary: "Un riconoscimento speciale riservato a chi cresce davvero lavorando sul campo fino ai livelli più alti.",
    tip: "I corsi in Aula velocizzano la crescita di livello, ma per ottenere la qualifica veterana serve esperienza reale nelle settimane di lavoro.",
    numbers: "Può comparire solo alle promozioni per esperienza verso il livello 5 o 6.",
    related: ["abilita", "specializzazione"],
  },

  // Contratti e finanza
  {
    id: "classi-contratto",
    term: "Classi di contratto",
    aliases: ["Pilota", "Standard", "Scala", "Premium", "Sterile"],
    category: "contratti",
    summary: "Dicono che tipo di impianto ti serve per produrre l’ordine: si parte da Pilota (il reattore piccolo), poi si sale a Standard, Scala/Premium e infine Sterile per i farmaci biologici.",
    tip: "Non serve saltare subito ai contratti più grandi: costruisci la base prima di firmare ordini che chiedono nuovi impianti o più energia.",
    numbers: "Pilota: reattore base. Standard: Reattore 50 L o Impianto GMP. Scala/Premium: Stabilità o GMP liv. 2 + HPLC. Sterile: Suite sterile + Loop PW + flaconi in Cella frigo.",
    related: ["tipi-contratto", "copertura", "sigla-gmp"],
  },
  {
    id: "tipi-contratto",
    term: "Tipi di contratto",
    aliases: ["Ordinario", "Urgente", "Specialistico"],
    category: "contratti",
    summary: "Dicono che tipo di sfida ti aspetta: Ordinario (tempi comodi), Urgente (paga di più se corri e consegni in tempo) e Specialistico (paga molto ma vuole controlli rigorosi).",
    example: "Se il tuo campus è ancora piccolo, accetta prima gli Ordinari; passa agli Urgenti quando hai margine libero sulla linea.",
    tip: "Controlla sempre l’affidabilità e i tempi stimati sulla scheda dell’offerta prima di firmare.",
    numbers: "Urgente: bonus +25% perso se consegni in ritardo. Specialistico: +30% compenso, soglia qualità/copertura più alta e vietato in corsia rapida.",
    related: ["classi-contratto", "corsia-rapida", "copertura"],
  },
  {
    id: "rinnovo",
    term: "Rinnovo riservato e Fiducia",
    category: "contratti",
    summary: "Se lavori bene senza scarti, i clienti si fidano di più di te. Con l’Agenda rinnovi in Direzione puoi già bloccare il loro prossimo ordine sulla stessa linea con un premio extra.",
    tip: "Usa i rinnovi per assicurarti entrate regolari mentre pianifichi investimenti grossi come la ricerca o l’Impianto GMP.",
    numbers: "Premio rinnovo: +5% sul compenso (+10% con padronanza Clienti ricorrenti). I rinnovi riservati hanno la precedenza in pianificazione.",
    related: ["reputazione", "classi-contratto"],
  },
  {
    id: "reputazione",
    term: "Reputazione",
    category: "contratti",
    summary: "La buona fama della tua azienda nel settore (da 0 a 100). Sale quando consegni lotti puliti o superi un audit di controllo qualità, e scende se qualcosa va storto negli studi clinici.",
    tip: "Difendi la reputazione con un buon Laboratorio QC e, quando inizi la clinica, installa la Farmacovigilanza per ridurre eventuali danni.",
    numbers: "Audit QC: +3 reputazione. Stop in uno studio clinico: −4 reputazione (−2 con Farmacovigilanza attiva).",
    related: ["rinnovo", "pipeline", "finanza-quote"],
  },
  {
    id: "mantenimento",
    term: "Mantenimento fisso",
    aliases: ["Upkeep", "Costi fissi"],
    category: "contratti",
    starter: true,
    summary: "I soldi che escono automaticamente ogni settimana per stipendi, stanze, corridoi e macchine accese — anche quando la fabbrica è ferma senza ordini.",
    example: "Costruire troppi corridoi vuoti o potenziare subito un grande impianto fa salire le spese fisse anche prima di incassare.",
    tip: "Prima di espandere il campus o assumere, verifica nel Bilancio che gli incassi dei tuoi ordini coprano con margine i costi settimanali.",
    numbers: "Stanze: +20% sul costo base per ogni livello oltre il 1°. Macchinari: costo mantenimento base × livello. Corridoi: 400 €/casella.",
    related: ["livelli-stanza", "finanza-quote"],
  },
  {
    id: "finanza-quote",
    term: "Quota fondatore e Quota di mercato",
    category: "contratti",
    summary: "La Quota fondatore è quanto possiedi ancora della tua azienda dopo eventuali round di finanziamento. La Quota di mercato è la fetta di vendite dei farmaci creati nel tuo campus.",
    tip: "Non diluire troppo la Quota fondatore se non serve davvero cassa; per i tuoi farmaci tieni d’occhio il prezzo per non perdere clienti.",
    numbers: "Tetto quota di mercato: 48% con Lancio globale (54% con padronanza). Il Logger GDP protegge la quota fino a prezzo 130 invece di 120.",
    related: ["pipeline", "licenza", "sigla-gdp-tmf"],
  },

  // Ricerca e tecnologie
  {
    id: "conoscenza",
    term: "Conoscenza",
    aliases: ["Punti conoscenza", "Scienza"],
    category: "ricerca",
    summary: "I punti ricerca che servono per sbloccare nuove tecnologie e padronanze. Si accumulano consegnando lotti puliti e tenendo gli scienziati liberi da progetti.",
    tip: "Se sei fermo nell’albero tecnologico, metti temporaneamente il Laboratorio di ricerca su conoscenza invece che su un nuovo farmaco.",
    numbers: "Bonus: LC-MS (+0,35 base/liv.), Archivio studi (+20% locale, +30% con padronanza), padronanza Laboratorio di ricerca (+12%).",
    related: ["padronanza", "proposta-idee", "pipeline"],
  },
  {
    id: "padronanza",
    term: "Padronanza tecnica",
    category: "ricerca",
    summary: "Un secondo potenziamento facoltativo per le tecnologie che hai già sbloccato: prima devi usarle davvero in gioco, poi puoi approfondirle per ottenere numeri migliori.",
    example: "Non puoi comprare subito la padronanza di Analisi rapida: prima devi completare almeno un vero controllo con l’Analizzatore rapido.",
    tip: "Apri il riepilogo Padronanze del campus nella pagina Tecnologie per vedere quali miglioramenti sono già pronti da acquistare.",
    numbers: "Porta la scheda allo stato Approfondita. Investimento separato dallo sblocco base e distinto dalla Specializzazione del personale.",
    related: ["conoscenza", "specializzazione"],
  },
  {
    id: "pipeline",
    term: "Pipeline molecolare",
    aliases: ["Scoperta", "Lead", "Preclinica", "Fase I", "Fase II", "Fase III", "Dossier"],
    category: "ricerca",
    summary: "È il lungo viaggio per inventare un farmaco tutto tuo: si parte dall’idea in laboratorio, si prova prima in provetta e poi sugli esseri umani, si prepara il dossier e lo si fa approvare per venderlo.",
    tip: "Non serve fare tutto in una volta: puoi finanziare la ricerca usando i guadagni del conto terzi, oppure cedere in licenza la molecola dopo il brevetto.",
    numbers: "Tappe: Scoperta → Lead (Lab ricerca) → Preclinica (Lab preclinico) → Brevetto → Fasi I/II/III (Unità cliniche) → Dossier (Affari regolatori) → Revisione AIFA/EMA/FDA → Lancio.",
    related: ["licenza", "proposta-idee", "sigla-autorita"],
  },
  {
    id: "licenza",
    term: "Brevetto e Licenza",
    category: "ricerca",
    summary: "Il brevetto protegge la tua scoperta dai concorrenti. Una volta brevettata, puoi scegliere se portare avanti il farmaco da solo oppure cederlo in licenza per incassare subito senza rischi.",
    tip: "La licenza è un’ottima mossa quando hai poca cassa o non vuoi ancora costruire le costose stanze cliniche.",
    numbers: "Banco brevetti: −25% costo deposito (−12% extra con padronanza). Durata brevetto: 48 sett. (60 con padronanza Lancio globale). Padronanza Licensing: +8% sul ricavo.",
    related: ["pipeline", "finanza-quote"],
  },
  {
    id: "proposta-idee",
    term: "Lavagna idee",
    category: "ricerca",
    summary: "Permette a uno scienziato di preparare in anticipo una proposta alternativa per il prossimo progetto, così quando inizi non parti da zero.",
    tip: "Utile nei momenti in cui il laboratorio non ha ancora fondi per lanciare una nuova molecola ma vuoi comunque guadagnare terreno.",
    numbers: "Impiega 1 turno di laboratorio e fa partire la nuova scoperta al 25% (37,5% con padronanza Ideazione).",
    related: ["conoscenza", "pipeline"],
  },

  // Campus ed energia
  {
    id: "energia-kw",
    term: "Energia elettrica (kW)",
    aliases: ["Sovraccarico", "Quadro consumi"],
    category: "campus",
    starter: true,
    summary: "La corrente disponibile per tenere accese macchine e laboratori. Se installi troppi macchinari rispetto ai kW disponibili, il campus va in sovraccarico e qualcosa si spegne.",
    example: "In caso di mancanza di corrente, un macchinario importante potrebbe spegnersi da solo: con il Quadro consumi scegli tu chi ha la priorità.",
    tip: "Costruisci la Centralina prima di aprire l’Impianto GMP e usa Trasformatore o Gruppo elettrogeno per avere sempre un piccolo margine di sicurezza.",
    numbers: "Trasformatore: 10 kW × liv. strumento × liv. Centralina (fino a 90 kW). Gruppo elettrogeno: 8 kW × liv. strumento (fino a 24 kW). Padronanza Monitoraggio: +1 kW. Il Simulatore viene spento per primo.",
    related: ["livelli-stanza", "collegamento"],
  },
  {
    id: "collegamento",
    term: "Collegamento alla rete",
    aliases: ["Corridoio", "Scollegata"],
    category: "campus",
    summary: "Ogni stanza deve avere la porta attaccata a un corridoio che arriva fino alla Direzione: è la strada che usano persone, corrente e materiali.",
    tip: "Se vedi il cartello Scollegata, apri la scheda della stanza e usa il pulsante rapido per costruire il tratto di corridoio mancante.",
    numbers: "Una stanza scollegata non produce né dà bonus di qualità o comfort, ma paga comunque il mantenimento settimanale.",
    related: ["tratte", "mantenimento"],
  },
  {
    id: "livelli-stanza",
    term: "Livelli stanza e attrezzature",
    category: "campus",
    summary: "Puoi potenziare sia l’involucro della stanza (livelli 1–3) sia le singole macchine dentro di essa, con vantaggi diversi a seconda del reparto.",
    example: "Alzare il livello del Magazzino moltiplica la capienza di tutti gli Scaffali dentro; alzare la Direzione aumenta quante persone puoi assumere.",
    tip: "Leggi sempre il riepilogo sotto il pulsante di potenziamento: alcune stanze chiedono prima una macchina precisa (es. Cappa o Allarme temperatura).",
    numbers: "Linee: ~+5–6% velocità/liv. e +1 posto al 3°. Magazzino, Cella frigo e Centralina moltiplicano Scaffali, Freezer e Trasformatore. Ogni livello stanza aggiunge +20% al suo mantenimento base.",
    related: ["mantenimento", "tetto-personale", "materiali"],
  },
  {
    id: "tetto-personale",
    term: "Tetto del personale",
    category: "campus",
    starter: true,
    summary: "Il numero massimo di persone che puoi assumere nello stesso momento. Dipende dal livello della Direzione.",
    tip: "Se hai già assunto il massimo consentito e ti serve un nuovo operatore o analista, potenzia la Direzione dalla mappa.",
    numbers: "Formula: 4 + 3 × livello Direzione (7 al liv. 1, 10 al liv. 2, 13 al liv. 3).",
    related: ["livelli-stanza", "mantenimento"],
  },
  {
    id: "arredi-supporti",
    term: "Arredi, indicatori e decori",
    category: "campus",
    summary: "Gli arredi possono rendere una stanza più confortevole, mostrare informazioni utili o semplicemente darle un tocco personale.",
    tip: "Controlla l’etichetta della scheda. Comfort incide sul morale, Indicatore o Supporto mostra informazioni e Solo estetico cambia l’aspetto della stanza.",
    numbers: `Il catalogo comprende ${DECOR_CATALOG.length} oggetti. Ci sono ${comfortCount} arredi di comfort, ${supportCount} supporti e indicatori da 1.500 € e ${aestheticCount} decori estetici da 750 €. Solo la Lavagna SOP inox alza anche la qualità obiettivo (+1 per GMP/Lab attivo, massimo +2).`,
    related: ["comfort", "qualita"],
  },

  // Sigle del settore
  {
    id: "sigla-gmp",
    term: "GMP · Buone Pratiche",
    aliases: ["GMP", "Good Manufacturing Practice"],
    category: "sigle",
    summary: "Sono le regole di ordine, pulizia e controllo richieste per produrre medicinali sicuri in scala industriale.",
    tip: "In gioco indicano il passaggio dalla piccola officina pilota al vero Impianto GMP e allo Spogliatoio.",
    related: ["qualita", "ingressi-controllati", "classi-contratto"],
  },
  {
    id: "sigla-qc",
    term: "QC · Controllo Qualità",
    aliases: ["QC", "Quality Control"],
    category: "sigle",
    summary: "Il laboratorio che controlla ogni lotto finito prima che esca dalla fabbrica, per assicurarsi che sia puro ed efficace.",
    tip: "Senza un Laboratorio QC con personale e strumenti accesi, i lotti non vengono mai rilasciati e non incassi.",
    related: ["copertura", "capacita-qc", "lotto"],
  },
  {
    id: "sigla-api",
    term: "API · Principio Attivo",
    aliases: ["API", "Active Pharmaceutical Ingredient"],
    category: "sigle",
    summary: "È l’ingrediente vero del farmaco — cioè la sostanza che cura — distinta da solventi ed eccipienti che servono solo a prepararlo.",
    tip: "Conservalo sugli Scaffali del Magazzino: è quasi sempre la materia prima più costosa di un ordine.",
    related: ["materiali"],
  },
  {
    id: "sigla-hplc",
    term: "HPLC · Analizzatore chimico",
    aliases: ["HPLC"],
    category: "sigle",
    summary: "Uno strumento molto preciso del Laboratorio QC che misura la purezza e la composizione di un campione.",
    tip: "È il modo più rapido per far salire insieme capacità di rilascio, Qualità obiettivo e Copertura QC.",
    numbers: "Ogni livello: +1,25 u./sett. di controllo, +7 Copertura QC e +4 Qualità obiettivo.",
    related: ["copertura", "capacita-qc", "qualita"],
  },
  {
    id: "sigla-cip",
    term: "CIP · Lavaggio automatico",
    aliases: ["CIP", "Clean-in-Place"],
    category: "sigle",
    summary: "Un sistema che lava i serbatoi dell’Impianto GMP dall’interno senza doverli smontare ogni volta.",
    tip: "Installalo appena apri l’Impianto GMP: taglia il rischio di scarti ed è richiesto per portare la stanza al livello 2.",
    numbers: "Consuma 2 kW e riduce il rischio scarti di 4 punti percentuali sulla propria linea.",
    related: ["rischio-scarti", "livelli-stanza"],
  },
  {
    id: "sigla-acque",
    term: "PW e WFI · Acque purificate",
    aliases: ["PW", "WFI", "Loop PW", "Loop WFI"],
    category: "sigle",
    summary: "Due gradi di acqua ultra-pulita usata nei farmaci sterili. La PW (acqua purificata) è il minimo obbligatorio; la WFI (per preparazioni iniettabili) è ancora più pura.",
    tip: "Costruisci la stanza Acque prima della Suite sterile: senza il Loop PW la suite non parte, mentre il Loop WFI la fa girare più veloce.",
    numbers: "Loop WFI attivo: +10% velocità Suite sterile (+5% aggiuntivo con padronanza Acque).",
    related: ["velocita-linea", "classi-contratto"],
  },
  {
    id: "sigla-autorita",
    term: "AIFA, EMA e FDA · Autorità",
    aliases: ["AIFA", "EMA", "FDA"],
    category: "sigle",
    summary: "Gli enti pubblici che controllano il dossier finale di un farmaco prima di lasciarlo vendere: AIFA (Italia), EMA (Europa) e FDA (Stati Uniti).",
    tip: "AIFA è veloce ma più piccola; FDA è la più severa e richiede la Serializzazione, ma se approva aumenta molto la tua quota di mercato.",
    numbers: "Revisione base: AIFA 6 sett., EMA 10 sett., FDA 12 sett. Archivio dossier liv. 2 riduce di 2 sett., padronanza Affari regolatori di 1 sett.",
    related: ["pipeline", "finanza-quote"],
  },
  {
    id: "sigla-gdp-tmf",
    term: "GDP, IMP e TMF · Logistica e archivi",
    aliases: ["GDP", "IMP", "TMF"],
    category: "sigle",
    summary: "Tre sigle della fase avanzata: GDP riguarda il trasporto sicuro dei farmaci pronti; IMP sono le scorte riservate ai test clinici; TMF è l’archivio ordinato di tutte le prove della fase III.",
    tip: "Non preoccuparti di queste sigle all’inizio: ti serviranno solo quando entrerai nella clinica avanzata e nel lancio globale.",
    numbers: "TMF obbligatorio per Fase III; IMP consuma 1 API/sett. in Fasi II/III; Logger GDP protegge la quota fino a prezzo 130 invece di 120.",
    related: ["pipeline", "finanza-quote"],
  },
  {
    id: "partnership",
    term: "Partnership (Sala incontri)",
    aliases: ["Accordo a obiettivi", "Tavolo negoziale"],
    category: "contratti",
    summary: "Dopo Clienti ricorrenti puoi aprire la Sala incontri: un commerciale negozia con un cliente un accordo a obiettivi con clausole a scelta, separato dagli ordini ordinari in Sala contratti.",
    example: "Scegliendo Zero scarti e Consegna accelerata il premio sale, ma devi consegnare tutto in meno tempo e senza errori per incassare il bonus pieno.",
    tip: "Usa le partnership quando le linee e il QC sono stabili: il premio finale si somma al compenso dei lotti.",
    numbers: "Costo incontro 6.000 €. Base: 3 lotti, premio +18% (+28% con padronanza), +6 fiducia (+9 con padronanza). Clausole: Zero scarti (+8%), Accelerata (−3 sett., +10%), Volume (+1 lotto, +12%).",
    related: ["rinnovo", "reputazione", "classi-contratto"],
  },
  {
    id: "riserva-elettrica",
    term: "Riserva elettrica (Accumulatore)",
    aliases: ["Accumulatore", "Picco di consumo", "Rete campus", "Centro gestione energetica", "Ripartitore"],
    category: "campus",
    summary: "Dopo Monitoraggio, l’Accumulatore occupa il terzo posto in Centralina: accumula la potenza elettrica libera nei turni tranquilli e la rilascia su un reparto scelto durante un picco di consumo.",
    example: "Se accendi un nuovo reattore e la richiesta supera la rete, l’Accumulatore protegge il Laboratorio QC finché ha carica, evitando di bloccare i rilasci.",
    tip: "Proteggi un reparto o attiva Rete campus per dividere la carica secondo le priorità della Centralina. Se la console perde corrente torna la protezione locale. Per consumi elevati ogni settimana potenzia il trasformatore.",
    numbers: "Capacità 12 kW·sett. (18 con padronanza), ricarica 3 kW/sett. (4), erogazione massima 6 kW (9).",
    related: ["energia-kw", "collegamento"],
  },
  {
    id: "prototipi",
    term: "Prototipi (preventivi progetto)",
    aliases: ["Laboratorio di prototipazione", "Comparatore"],
    category: "ricerca",
    summary: "Dopo Ideazione, il Laboratorio di prototipazione permette a uno scienziato di preparare in 1 settimana due preventivi alternativi per una molecola in scoperta, lead o preclinica.",
    example: "Con Economico risparmi sui costi delle fasi future accettando tempi più lunghi; con Rapido acceleri lo sviluppo spendendo di più.",
    tip: "Usa Economico quando hai cassa limitata e Rapido quando un rivale ti tallona o vuoi lanciare prima.",
    numbers: "Analisi 8.000 €. Economico: costi all’82% (76% con padronanza), velocità 90%. Rapido: velocità 125% (130% con padronanza), costi 112%.",
    related: ["padronanza", "pipeline"],
  },
  {
    id: "sviluppo-prodotto",
    term: "Sviluppo prodotto (profilo commerciale)",
    aliases: ["Studio sviluppo prodotti", "Mercato ampio", "Nicchia"],
    category: "ricerca",
    summary: "Dopo Prototipi e Preclinica, lo Studio sviluppo prodotti assegna a una molecola un posizionamento commerciale: Mercato ampio (più sicuro e più quota al lancio) o Nicchia specialistica (più ricavi e licenza, ma più rischio clinico).",
    example: "Una molecola di Nicchia incassa di più ogni settimana dopo il lancio e regge prezzi più alti, ma rischia di fermarsi più spesso nei trial clinici.",
    tip: "Scegli il profilo prima di entrare nelle fasi cliniche più costose e ricorda che la cessione in licenza resta sempre disponibile.",
    numbers: "Analisi 12.000 €. Mercato ampio: −4% rischio clinico, +3 quota lancio, ricavi 86% (96% con padronanza). Nicchia: +5% rischio (+3% con padronanza), ricavi 134%, licenza 122%.",
    related: ["prototipi", "padronanza"],
  },
  {
    id: "scorte-prodotti",
    term: "Scorte prodotti propri (Interna vs Terzista)",
    aliases: ["Produzione interna", "Terzista esterno", "Stockout"],
    category: "ricerca",
    summary: "I farmaci lanciati dalla Ricerca consumano scorte reali ogni settimana. Puoi scegliere con un tocco se rifornirli sulle tue linee GMP e nel QC condiviso (margine pieno) oppure tramite terzista esterno (margine ridotto al 62%, zero consumo di linee).",
    example: "Se lasci un prodotto in Produzione interna con 0 unità in magazzino, per quella settimana incassi 0 € e perdi leggermente quota di mercato.",
    tip: "Passa a Terzista esterno nei picchi di ordini CDMO così non blocchi i contratti a scadenza; torna in Interna appena hai capacità libera.",
    numbers: "1 lotto interno = +32 unità (3 API, 3 solventi, 2 eccipienti; +2 fiale se biologico). Soglie rapide: 32 / 64 / 96 u. Terzista: 62% del ricavo sulle unità scoperte.",
    related: ["sviluppo-prodotto", "lotto", "capacita-qc"],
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

// Rank the actual name and acronym before an incidental mention in a tip.
// Keep catalog order for ties, including the curated beginner sequence.
const searchIndex = GLOSSARY.map(entry => ({
  entry,
  title: normalizeText(entry.term),
  aliases: (entry.aliases ?? []).map(normalizeText),
  text: normalizeText([entry.term, ...(entry.aliases ?? []), entry.summary, entry.example, entry.tip, entry.numbers].join(" ")),
}));

export function filterGlossary(
  query: string,
  filter: GlossaryFilter,
): readonly GlossaryEntry[] {
  const term = normalizeText(query).replace(/\s+/g, " ");
  const words = term.split(" ");
  const matches = searchIndex.filter(({entry, text}) => {
    if (filter === "starter" && !entry.starter) return false;
    if (filter !== "all" && filter !== "starter" && entry.category !== filter) return false;
    return words.every(word => text.includes(word));
  });
  const rank = ({title, aliases}: typeof searchIndex[number]) => {
    if (title === term || title.startsWith(term + " ·")) return 0;
    if (aliases.includes(term)) return 1;
    if (title.startsWith(term)) return 2;
    if (words.every(word => title.includes(word))) return 3;
    if (aliases.some(alias => alias.includes(term))) return 4;
    return 5;
  };
  if (term) matches.sort((a,b) => rank(a) - rank(b));
  return matches.map(item => item.entry);
}
