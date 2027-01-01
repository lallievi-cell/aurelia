# UX8.4 · Capire ogni scelta

## Impegno di progetto

Il giocatore deve poter prevedere la conseguenza di una scelta senza conoscere l'industria farmaceutica. Ogni blocco deve dire cosa manca e dove si risolve. Dare prima il nome comune, poi la sigla se torna utile per riconoscere una stanza o un requisito. Separare il ricavo dall'utile, le stime dagli importi dovuti, i rischi dagli esiti certi. Conservare il dettaglio tecnico consultabile.

Copertura prevista dalla prima partita alla campagna avanzata, comprese notifiche, ricerca nell'Atlante, personale, eventi, scenari, scelte di ricerca, gestione dei prodotti, finanza, salvataggi e testi per lettori di schermo. Inventariare i candidati dal codice raggiungibile, verificare le frasi contro le regole e provare i passaggi critici a schermo. Nessun conteggio di stringhe statiche certifica tutte le combinazioni di una partita.

## Compatibilità e verifica

Conservare identificativi, salvataggi e percorsi di navigazione. Per ogni vantaggio inattivo misurare un caso di controllo, un caso attivo e l'assenza del requisito. Limitare gli effetti cumulativi. Controllare scadenze, previsioni, partite precedenti e difficoltà. Separare i risultati delle simulazioni dai riscontri di giocatori reali.

Branch gameplay dedicato. Nessuna modifica ai modelli 3D, ai dati di impronta o alle risorse grafiche.

## Cosa legge chi gioca

Dal menu si può chiedere «Come mai perdo soldi?». La prima risposta spiega quali spese continuano anche a produzione ferma. Dal bilancio si vede l’effetto di un rimborso prima di confermarlo. Una persona che conosce già il settore può continuare a cercare le sigle.

| Durante la partita | Scelta resa esplicita | Verifica |
| --- | --- | --- |
| [Glossario](UX8.4-glossario.md) | 47 schede riviste e 6 nuove. Spiegazione mediana da 27 a 17 parole. | 22 domande su 22 trovano in testa la voce attesa. In UX8.0 nove ricerche erano vuote. |
| [Ordini e scorte](UX8.4-ordini.md) | Separati compenso, guadagno stimato, ritardo e materiali in arrivo. | Scadenza inclusa e primo turno di penale in tutte e tre le difficoltà. Rinnovo sulla linea prenotata. |
| [Bilancio](UX8.4-bilancio.md) | Si distinguono l’interesse fissato e la stima dopo il ricalcolo. | Prestito di 200.000 € e rimborso immediato di 50.000 €. Nel browser gli addebiti sono 155 € e poi 340 €. |
| [Ricerca e prodotti](UX8.4-ricerca.md) | Vedi se, dopo la spesa, il progetto partirà davvero. Il ricavo ridotto al 62% riguarda solo le unità fornite da terzi. | Priorità, coda e idee confrontate con il turno. Approvazione e requisiti condividono il messaggio di blocco. Zero premi o messaggi di lancio aprendo l’anteprima. |
| [Eventi](UX8.4-eventi.md) | Riscritti i 29 eventi e le 58 risposte. Il tasto finale ripete l’azione scelta. | Confrontati costi, rischi, limiti e diario. Lunghezza mediana delle descrizioni da 140 a 88 caratteri. |
| [Campagna](UX8.4-campagna.md) | Tre campus, nove stelle, 18 traguardi, due periodi di utile e regole per corsi e pause. | Una pausa conta solo con recupero effettivo. Tre stelle in 44 o 71 settimane nei due percorsi di Campus in crescita. |
| Catalogo | Riviste le descrizioni delle 51 tecnologie, delle 31 stanze, delle lezioni e dei ruoli. Test di presenza per le 102 attrezzature. | Il prerequisito compare anche fuori filtro. Tornando da Lancio globale o Brevetti si ritrovano ricerca e scheda di partenza. |

### Come è stata misurata la leggibilità

[Inventario per file](ux8/ux84-linguaggio.csv) ricavato con [lo stesso controllo](../../scripts/ux84-language.mjs) sulla base `87e54e8` e su questa revisione. Partendo dalla pagina di gioco si seguono gli import statici e quelli dinamici con percorso letterale. Si cercano testi, modelli di frasi, etichette accessibili e messaggi anche in moduli del motore. I campi identificativi vengono esclusi quando riconoscibili.

| Misura | Prima | UX8.4 |
| --- | ---: | ---: |
| Moduli raggiungibili | 392 | 392 |
| File con testi candidati | 161 | 162 |
| Frammenti candidati | 7.210 | 7.321 |
| Frammenti con termini da controllare | 483 | 271 |
| Frammenti oltre 24 parole | 76 | 48 |

Il controllo segnala anche nomi come «Staff», «Sandbox», «GMP» e «QC», identificativi e riferimenti utili nel Glossario. Più varianti di uno stesso messaggio possono stare su rami alternativi. Una frase costruita a schermo può unire più frammenti. Il calo del 44% riguarda le segnalazioni e non misura la comprensione. Restano da verificare in partita i messaggi rari, i testi storici dei diari e l’uso con lettore di schermo.

[51 misure nel browser](ux8/misure-ux84.csv) su quattro percorsi, con 390 × 844 e 1280 × 800. Nessuno sforamento orizzontale rilevato. Le colonne su caratteri piccoli e scorrimento restano importanti. Dopo la prima consegna, senza lavori in corso, il secondo ordine su telefono passa da 26 a 21 comandi e da 99 a 78 parole o numeri visibili. Le azioni per arrivare alla lista sono ancora 18 dall’avvio. Firma e riapertura provate su entrambi i formati. L’Atlante è stato provato anche a 320 pixel.

| Prima della revisione | Offerte dopo la prima consegna |
| --- | --- |
| ![Prima, fasi senza ordini attivi](ux8/ux84-prima.webp) | ![Dopo, tre offerte a confronto](ux8/ux84-dopo.webp) |

| Una domanda comune | Un costo verificabile | Un rischio prima della conferma |
| --- | --- | --- |
| ![Spese fisse](ux8/ux84-glossario.webp) | ![Simulazione del rimborso](ux8/ux84-prestito.webp) | ![Opzioni e probabilità](ux8/ux84-evento.webp) |

## Cosa applica il motore

**Personale.** Le [12 specializzazioni](../../src/tycoon/staff_xp.ts) di livello 5 hanno un effetto verificabile. Conta la persona disponibile nel ruolo e nel reparto giusti, con le dotazioni operative. La scheda indica se il vantaggio è attivo. Lo stesso effetto non si somma fra colleghi. I vecchi salvataggi recuperano la descrizione dall’identificativo della specializzazione.

| Ruolo | Prima specializzazione | Seconda specializzazione |
| --- | --- | --- |
| Produzione | −2 punti di probabilità di scarto, minimo 2% nei casi a rischio | +2% di velocità sulla linea assegnata |
| Qualità | +2 punti di copertura, massimo 100 | Multa per fermo da 80.000 a 40.000 € |
| Ricerca | +10% di conoscenza se il laboratorio è libero | −10% relativo del rischio clinico, minimo 3% |
| Clinica | +10% di avanzamento nell’unità | −2 punti di rischio nell’unità, minimo 3% |
| Autorizzazioni | Esame ridotto di una settimana, minimo tre | +12% alla preparazione della domanda |
| Commerciale | +4% del compenso base sulle nuove offerte | Spazio per cinque offerte al rinnovo anziché quattro |

Anche tre tratti individuali ora producono il risultato dichiarato. Calmo in qualità dà un punto di copertura. Preciso nella ricerca accelera il progetto del 4%. Chiaro nel commerciale recupera un punto di fiducia alla consegna dopo uno scarto.

| La specializzazione attiva | Il requisito fuori filtro |
| --- | --- |
| ![Scheda di Sara Conti](ux8/ux84-veterana.webp) | ![Lancio globale dal Catalogo](ux8/ux84-requisito.webp) |

**Impianti e contratti.** Stabilità estende di due settimane le nuove offerte Scala e i relativi rinnovi, tre con padronanza. La Blisteratrice aggiunge il 2% a livello, l’Astucciatrice il 2%, fino all’8% per le nuove offerte Standard e Scala. Prezzo e scadenza fissati restano validi. I vecchi contratti con calcolo variabile mantengono il proprio percorso. Il Magazzino clinico operativo dà +12% in fase II e III per un materiale base. Si assegna la disponibilità ai soli studi in corso, senza doppio consumo. Senza scorte si avanza alla velocità normale. I premi per il giudizio AAA e per il traguardo dei 350 milioni entrano nei conti alla chiusura corretta.

**Tempi di recupero.** Una linea più rapida faceva attendere la terza pausa fino alla settimana 79. Il gioco valuta una pausa facoltativa durante il tempo libero sotto 75 di energia prevista, la stessa soglia del recupero. Lavoro, percorso, posto libero e guadagno effettivo restano vincolanti. Il test iniziale del Filtro conserva il limite di 75 settimane e ora verifica anche l’alternativa della Bilancia.

## Confronto di bilanciamento

[108 osservazioni](ux8/ux84-bilanciamento.csv) su due versioni, tre strategie, sei semi uguali e tre orizzonti di 52, 104 e 260 settimane. La tabella usa la mediana inferiore del simulatore, terzo valore ordinato su sei per ogni colonna. Gli importi sono la cassa finale, non l’utile. Cambiano anche le offerte accettate e il momento degli investimenti.

| Strategia alla settimana 260 | Cassa prima | Cassa UX8.4 | Lotti prima → dopo |
| --- | ---: | ---: | ---: |
| Produzione per clienti | 8.974.150 € | 10.350.213 € | 144 → 148 |
| Qualità e alleanze | 3.605.378 € | 3.721.981 € | 133 → 133 |
| Ricerca e prodotti | 1.945.183 € | 1.829.776 € | 147 → 153 |

Nella prima configurazione con velocità +8%, per i semi 42 e 79 la cassa di chi produce per clienti passava da 8,67 e 11,35 milioni a 13,05 e 15,74 milioni. Dopo aver ridotto anche gli altri vantaggi, il +2% di velocità conserva un guadagno percepibile. L’intero pacchetto porta la cassa mediana inferiore di quella strategia a +15,3%, le alleanze a +3,2% e la ricerca a −5,9%. Queste differenze richiedono attenzione nelle partite lunghe.

Nessun fallimento aziendale o disavanzo nella riconciliazione contabile. Tutte le sei partite di ricerca concedono almeno una licenza. Nessuna arriva al lancio entro 260 settimane, anche sulla base di confronto. L’anteprima e il lancio sono verificati da un salvataggio di prova con prodotto già approvato. In UX8.5 seguire un progetto dall’inizio alla vendita e confrontare il denaro disponibile nelle due strade.

### Perché le simulazioni concedono licenze

Contando le fasi presenti prima di ciascun turno, tutte le sei partite raggiungono la prima fase clinica tra le settimane 115 e 157. Nessuna raggiunge la seconda. La [strategia automatica](../../src/tycoon/engine/strategyCalibration.ts) concede la prima licenza e ripete la scelta se la cassa scende sotto 2,4 milioni. È una scelta del simulatore, non un requisito imposto al giocatore. Per il confronto UX8.5 servono due strategie che decidano diversamente davanti allo stesso brevetto.

| Seme | Prima settimana osservata in fase I | Licenze alla settimana 260 |
| ---: | ---: | ---: |
| 42 | 124 | 4 |
| 79 | 115 | 3 |
| 116 | 124 | 2 |
| 153 | 157 | 2 |
| 190 | 116 | 2 |
| 227 | 118 | 1 |

## Ripetere le verifiche

- `node scripts/ux84-language.mjs . /tmp/aurelia-testi.tsv` produce l’elenco per la revisione. Passare come primo argomento una copia della revisione precedente per avere lo stesso confronto.
- `node --test scripts/ux84-*.test.mjs`, `node --test scripts/aurelia-engine.test.mjs` e `node --test scripts/aurelia-strategy.test.mjs` coprono testi, effetti, valori limite e strategie. La suite completa è nella [verifica automatica](../../.github/workflows/aurelia-engine.yml).
- `npm run typecheck`, `npm run build:dev`, `npm run build` e `npx vite build --config vite.pages.config.ts`. Con l’anteprima aperta su `http://127.0.0.1:8080/aurelia/` eseguire `node scripts/ux84-browser.mjs` e `node scripts/ux8-audit.mjs test-results/ux84/avvio classica`. Ripetere in cartelle distinte per `desktopAvvio`, `campus` e `brevetto`.
- La [partita sintetica alla settimana 118](../../scripts/fixtures/ux8-s118.json) proviene da `87e54e8`. Conservarla evita di scambiare una simulazione ricalibrata per la vecchia partita. La ricerca torna in pausa dopo il caricamento, anche provando ad avanzare con la barra spaziatrice.

## Prossimo collaudo

Far provare il gioco a persone senza esperienza del settore. Prima della scelta, chiedere cosa succederà, quanto costerà e come si accorgeranno dell’esito. Annotare il primo punto in cui servono spiegazioni. Ripetere per firma, scadenza mancata, prima pausa, interesse, progetto fermo, licenza e consegna di un prodotto proprio. Confrontare poi la previsione con l’esito e misurare le azioni inutili.
