# UX8.5 · Come cambia la campagna

## Criteri prima delle prove

Seguire una campagna con la stessa carriera dall’Officina alla Fabbrica, con due indirizzi e semi ripetibili. Controllare le settimane delle tre stelle di ogni campus e i motivi delle pause. Alla riapertura di una partita il record migliore deve restare disponibile anche dopo una ripetizione. Proseguire dopo 9/9, provare tutti e quattro i salvataggi e verificare che Sandbox resti fuori dalla carriera. Conservare il formato dei dati e le regole del motore. Separare le prove dei comandi e dei salvataggi dalle verifiche visive e di comprensione.

## Risultati riproducibili

Eseguire `node --test scripts/ux85-career.test.mjs` dalla radice. I tre valori per campus indicano la settimana mostrata dopo ciascuna stella. Ogni campus parte dalla settimana 1. «Impianto» indica la settimana in cui il giocatore costruisce la seconda linea e le assegna un operatore.

| Indirizzo | Seme | Officina | Crescita | Impianto | Fabbrica |
| --- | ---: | --- | --- | ---: | --- |
| Sintesi | 42 | 8 → 26 → 54 | 27 → 43 → 49 | 95 | 98 → 100 → 103 |
| Biologici | 42 | 8 → 26 → 54 | 27 → 43 → 49 | 95 | 99 → 100 → 102 |
| Sintesi | 79 | 8 → 23 → 44 | 24 → 47 → 53 | 75 | 79 → 84 → 97 |
| Biologici | 79 | 8 → 22 → 47 | 42 → 53 → 68 | 75 | 78 → 79 → 88 |

Quattro carriere a 9/9, 36 stelle salvate e ricaricate senza premi doppi. In ciascuna carriera l’azienda continua dopo l’ultima stella. Il quarto salvataggio ospita Sandbox senza modificare i record. Rigiocare l’Officina fino alla prima stella nello stesso spazio conserva il primato di tre e gli altri salvataggi.

## Dove si aspetta

- **Officina.** La prima stella arriva sempre alla settimana 8. Per l’ultima, il test verifica l’utile delle due coppie di settimane separatamente, usando ricavi operativi e spese del resoconto.
- **Campus in crescita.** In tutti i casi ogni stella coincide con una pausa in cui qualcuno recupera energia. La prima arriva tra le settimane 24 e 42. In ogni partita, ripetendo quella settimana senza il divano, le consegne rimangono identiche e la prima stella resta da conquistare. È utile distinguere una sala senza sedute da una squadra che non ha ancora fatto una pausa.
- **Fabbrica.** Il tempo maggiore precede l’apertura della seconda linea. Dopo l’assegnazione dell’operatore bastano da 3 a 4 settimane per la prima stella. Conviene distinguere le indicazioni su come aprire la linea dalle indicazioni su come ottenere consegne da entrambe nello stesso periodo.

## Verifica su telefono simulato

Con la versione Pages in esecuzione, impostare `AURELIA_TEST_URL` sul suo indirizzo ed eseguire `node scripts/ux85-goals.mjs`. [La prova mobile](../../scripts/ux85-goals.mjs) usa Chromium a 390 × 844 e riprende la partita Sintesi 42. Controlla importi, pause, lotti per linea, coda dei controlli e destinazioni dei pulsanti senza far avanzare il calendario. Alla settimana 15 di Fabbrica il consiglio porta al Laboratorio di ricerca selezionato nell’albero. A settimana 99 compaiono due lotti del Locale pilota e uno dell’Impianto GMP.

Due varianti del Campus in crescita ricreano situazioni diverse. Togliendo il divano a settimana 25, il consiglio porta alle postazioni vuote della Sala relax. Spostando la sala alla casella (10, 6) a settimana 42 e ricollegandola, restano due posti attivi ma per Sara Conti il viaggio richiede 26 passi sui 24 disponibili. Il consiglio indica chi non riesce a tornare e propone di avvicinare i posti.

## Limiti

[La simulazione](../../scripts/ux85-fixture.mjs) usa i comandi del motore, la mappa estesa, difficoltà standard e memoria locale simulata. Fissa solo il seme. Nei primi due campus sceglie la Bilancia per il seme 42 e il Filtro per il 79. In Fabbrica sceglie sempre il Filtro, investe in energia e ricerca e attende oltre 1.680.000 di cassa e un candidato prima di espandersi. Questa riserva è una scelta della prova. Le settimane dipendono dalla strategia e dalle offerte. Il campione non misura i tempi di un principiante né la comprensione dell’interfaccia.
