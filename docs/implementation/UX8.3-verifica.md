# UX8.3 · Verifica del gameplay e prossime consegne

1 gennaio 2027 · [Versione esaminata](https://github.com/lallievi-cell/aurelia/tree/8bcd01e6a413a777fa333907a29251f3640381bd) · [Roadmap](../ROADMAP.md) · [Campagna](../CAMPAGNA_75.md) · [Criteri UX8](../ROADMAP_INTERFACCIA.md)

**Conservare il lavoro di UX8.3a–c. Riprendere da due ordini in concorrenza per le stesse scorte.** Il confronto tra linee è più chiaro, l’acquisto minimo è utile e il primo incasso resta raggiungibile in pochi passaggi. In alcuni casi il giocatore riceve ancora informazioni sbagliate prima di decidere. Correggerle prima di automatizzare le linee permette di valutare il beneficio dell’automazione.

Le tre PR sono pubblicate. Riapriamo i criteri elencati sotto. Questa revisione aggiunge prove e pianificazione. Regole, interfaccia e formato dei salvataggi rimangono invariati.

## Cosa è disponibile

| Pacchetto | Riscontro su GitHub | Cosa conservare |
|---|---|---|
| [UX8.3a](UX8.3a.md) | [#336](https://github.com/lallievi-cell/aurelia/pull/336) · 5 controlli riusciti · [Pages 8686c65](https://github.com/lallievi-cell/aurelia/actions/runs/52997316557) | «Solo questa linea» indica un vincolo effettivo. Con il pilota fermo Quill vincolato resta in coda, Lumen parte sull’impianto libero. Il ritorno dalla stanza usa l’identità della commessa. |
| [UX8.3b](UX8.3b.md) | [#337](https://github.com/lallievi-cell/aurelia/pull/337) · 5 controlli riusciti · [Pages 69e0091](https://github.com/lallievi-cell/aurelia/actions/runs/53008510031) | Con riordino spento, 0 unità e 7.800 € si può [acquistare solo l’unità mancante](ux8/ux83-stock-min.webp). Il pacco da 8 resta disabilitato. Dopo la ricarica restano 1 unità, 0 € e riordino spento. Sparisce il blocco materiali. Il prestito semplice da 200.000 € produce gli interessi attesi di 206 € e 454 €. |
| [UX8.3c](UX8.3c.md) | [#338](https://github.com/lallievi-cell/aurelia/pull/338) · 5 controlli riusciti · [Pages 8bcd01e](https://github.com/lallievi-cell/aurelia/actions/runs/53015805258) | Distinzione tra spostamento gratuito e nuovo acquisto, indicazione dei costi di collegamento, comandi più leggibili nella stanza a 390 px. |
| [Albero TECH.8](TECH.8.md) e [Riviera G3.6](G3.6.md) | [#329](https://github.com/lallievi-cell/aurelia/pull/329) e [#335](https://github.com/lallievi-cell/aurelia/pull/335) inclusi nella stessa build | Percorsi e anteprime dell’albero, nuovo paesaggio. La verifica software lascia aperta la prova su GPU fisica. |

Il [catalogo](../CONTENT_INVENTORY.md) contiene 51 tecnologie, 31 stanze, 102 attrezzature e 56 voci fra arredi e supporti. [M6.0](M6.0.md) offre tre scenari, nove stelle complessive e Sandbox. Il giocatore può già scegliere a quali clienti dare precedenza, come coprire un’assenza e quando destinare una linea ai prodotti propri. La profondità dipende dalla possibilità di leggere il costo di queste rinunce. Seconda linea, posti prenotati e priorità di ricerca sono i casi più indicativi.

## Prima partita e carico di lettura

Ripetuto il percorso di [UX8.2](UX8.2.md) senza aggiunte di denaro fino alla seconda firma e alla riapertura. [39 schermate misurate](ux8/misure-ux83.csv) sulla build Pages locale con Chromium, nessuno sforamento orizzontale. Confronti con [UX8.0](ux8/misure.csv) e [UX8.2](ux8/misure-ux82.csv).

| Percorso | Azioni fino al primo incasso | Comandi visibili alla scelta del secondo ordine | Parole o numeri visibili nella stessa vista |
|---|---:|---:|---:|
| Classica · 390 × 844 | 17, da 28 in UX8.0 | 26 | 99 |
| L’officina · 390 × 844 | 16 | 26 | 99 |
| L’officina · 1280 × 800 | 16 | 25 | 154 |

La riduzione di 11 tocchi in Classica risale a UX8.2. UX8.3 la conserva. Nella scheda del pilota in Classica gli elementi di testo sotto 12 px scendono da 21 a 16 rispetto a UX8.2. Nella vista del secondo ordine il testo mobile sale da 96 a 99 parole o numeri. Il conteggio comprende il contesto visibile. Non misura cosa viene letto o capito.

**Obiettivo per UX8.4–5.** Nella seconda scelta rendere immediatamente riconoscibili cliente, guadagno, scadenza e blocco. Lasciare il confronto dettagliato a richiesta. Provare anche «preferisco tenere la cassa». In UX8.7 misurare primo comando sensato, esitazioni e ritorni a vuoto senza suggerire la risposta.

## UX8.3d · Operazioni da correggere, in ordine

### 1. Linee e scorte della commessa · E03, E02, E05

| Prima del turno | Dopo un turno |
|---|---|
| [![Quill e Lumen entrambi indicati come pronti](ux8/ux83-orders-before.webp)](ux8/ux83-orders-before.webp) | [![Lumen è fermo allo zero per materiali mancanti](ux8/ux83-orders-after.webp)](ux8/ux83-orders-after.webp) |

**P1 · Browser e motore.** Campus v2, pilota e impianto GMP operativi. Quill vincolato al pilota, Lumen automatico. Ogni lotto richiede un’unità. Disponibile una sola unità, riordino spento. In Contratti → Quill → Confronta entrambi risultano pronti. Dopo un turno Quill avanza del 49,946% nella fase. Lumen ha una linea assegnata e progresso zero per mancanza di materiale. La scorta viene consumata una volta sola. L’errore riguarda la previsione.

[dispatchDesk](../../src/tycoon/engine/dispatchDesk.ts) valuta ciascun ordine con l’intera disponibilità. [ContractDispatch, JobCard e ContractMaterials](../../src/components/AureliaGame.tsx) distinguono solo in parte assegnazione e possibilità di avanzare. Il comando nella scheda bloccata riattiva il riordino globale. Per comprare a mano si esce e si apre Scorte. Dal codice, Scorte può ripiegare sul primo ordine della lista e mostra solo il cliente, ambiguo con due commesse omonime.

**Prima PR di gameplay.** Calcolare i fabbisogni nell’ordine effettivo del turno, inclusi vincoli, rinnovi, materiali già impegnati e acquisti automatici possibili. Un’unica previsione per confronto e alternativa. Niente addebiti, prenotazioni persistenti o nuove regole. Distinguere «Linea disponibile» da «Manca 1 unità». Portare a Scorte con l’identificativo della commessa, permettere l’acquisto minimo e il ritorno. Esplicitare l’ambito del riordino. Se la commessa sparisce, chiedere una nuova scelta.

**Accettazione.** Ripetere con 0, 1 e 2 unità, riordino attivo e spento, cassa sufficiente e insufficiente, consegna in arrivo, ordine vincolato a linea ferma e due ordini dello stesso cliente. Confrontare previsione e turno, costo e quantità effettivi. Verificare che un ordine non consumi due volte le sue scorte. Riprovare su salvataggio preesistente, conservare il ritorno allo stesso ordine e misurare le azioni su tre turni.

### 2. Costruzione · C04 e C05

**P1 · Motore confrontato con i testi della scheda.** Con sblocchi disponibili, costruire un Magazzino in (5,0) e ampliarlo. Sulle mappe v1 e v2 la scheda calcola 3×2 → 3×3. Il motore realizza 3×4 per 49.000 €. Su v2 un QC 4×3 con capacità estesa e quattro posti annuncia 2 → 3, ma mantiene quattro posti dopo la spesa di 31.500 €. [Scheda stanza](../../src/components/AureliaGame.tsx) e [motore di ampliamento](../../src/tycoon/model.ts) usano basi diverse. Derivare geometria, postazioni e spesa dallo stesso preventivo. Verificare anche locale arredato, lato occupato e annullamento.

**P1 · Percorso riprodotto nel motore.** Su v2 costruire il QC in (7,0) e il tratto in (5,1). [Il percorso](../../src/tycoon/engine/navigation.ts) restituisce le celle mancanti (4,1) e (6,1). [Il pianificatore](../../src/components/atelier/CorridorPlanner.tsx) le passa a `previewCorridors`, che le rifiuta perché separate. Mantenere la continuità attraverso la cella esistente e addebitare solo 16.000 €. Verificare con anteprima, conferma e ricarica. Verificare anche la rimozione dell’ultima proposta su terreno vuoto. La lettura del codice segnala un possibile rimborso apparente di 4.000 €.

### 3. Squadra · PE03, PE04, PE05

**P1 · Motore e composizione del messaggio.** Congedare l’unico operatore mentre segue un corso da 18.900 €. La conferma nomina l’Aula come reparto scoperto. L’origine è il Locale pilota e il corso non viene rimborsato. Mostrare origine, costo irrecuperabile e conseguenza prima della conferma. Ripetere con recupero, rientro e annullamento.

**P2 · Motore e codice.** Nel pilota a due posti con un sostituto e una prenotazione futura, [staffVacancies](../../src/tycoon/engine/staffVacancies.ts) restituisce zero posti assegnabili mentre `seatsFor` e `assign` consentono l’assegnazione. Con l’ultimo posto riservato [RoomRecruitment](../../src/components/atelier/RoomRecruitment.tsx) può disabilitare anche l’assunzione libera. Allineare il conteggio al turno effettivo. Provare ingresso, scadenza e rientro del titolare dalle viste Staff e Stanza.

## UX8.4 e verifiche successive

| Priorità | Riscontro | Come chiuderlo |
|---|---|---|
| P1 · E09 | **Browser.** Prestito di 200.000 € e rimborso di 50.000 € nella stessa settimana. [La stima passa da 454 a 340 €](ux8/ux83-repay.webp). Addebiti reali nei due turni successivi di 155 e 340 €. [debtPreview](../../src/tycoon/engine/financeCapital.ts) ricalcola l’offerta anche quando il tasso è già fissato per il primo turno. | Distinguere primo addebito e stima successiva. Provare anche rimborso totale e parziale dopo il cambio di settimana, annullamento e limite del credito. |
| P1 · R5 | **Motore e testo.** Scoperta finita, laboratorio attrezzato con scienziato, priorità Conoscenza. [researchPath](../../src/tycoon/engine/researchPath.ts) dà via libera e [la scheda](../../src/components/atelier/ResearchDecisions.tsx) promette lavoro immediato. Si spendono 90.000 € per Lead. Velocità e progresso restano a zero. | Separare possibilità di finanziare e possibilità di lavorare. Segnalare quale priorità cambiare, lasciando valida la scelta di investire in anticipo. Provare due progetti e il cambio di priorità. |
| P2 · R3 | **Browser.** [«secondo progetto»](ux8/ux83-secondo.webp) trova Piattaforma. Toccando Lancio globale il Catalogo resta sul risultato precedente. Anche «farmacia» → Clinica I → Brevetti. Il requisito è escluso dal filtro. | Coordinare con TECH. Mostrare il requisito e consentire il ritorno allo stesso filtro, termine e posizione. Riprovare anche con tastiera e touch. |
| P2 · E10 | **Motore e codice.** Standard, cassa di prova 130.000 €, assumere e congedare i tre candidati, avanzare sei settimane. [Il riepilogo di chiusura](../../src/components/atelier/CampusDistress.tsx) esclude altre spese di 121.288 €, maggiori di stipendi 95.760 € e strutture 86.400 €. | Riconciliare la voce dominante con il registro reale oppure dichiarare esplicitamente quali costi ricorrenti si stanno confrontando. |
| P2 · C08 | **Motore e testo.** In Direzione il terzo carrello aumenta il peso da 2,025 a 2,175. Il punteggio resta arrotondato a 58. [Il pannello](../../src/components/atelier/RoomDecorPanel.tsx) può attribuirlo al quarto oggetto. | Distinguere arrotondamento, contributo ridotto, saturazione ed estetica. |
| P3 · R6 | **Motore.** Due anteprime di lancio aggiungono due serie di messaggi alla coda interna. Nessun lancio effettivo o doppio incasso osservato. | Rendere l’anteprima priva di effetti collaterali. Verificare coda e cassa prima e dopo apertura, annullamento e conferma. |

**Da conservare.** La penale E01 della scheda usa già la difficoltà da UX8.2. Ripetere la verifica di tutte le viste, difficoltà e addebiti. **Da provare** in UX8.5–7 restano costo complessivo di lotto e accesso, confronto tra terreni, ritorno dalla mappa, touch su schermi bassi e orizzontali, progressione 1–3 stelle nei tre campus, 9/9, Sandbox, licenza e lancio, eventi simultanei, sessioni lunghe e prove con persone nuove. Le prove qui raccolte non misurano la frequenza dei difetti.

## Riproduzione e limiti

- **Verifiche locali su `8bcd01e`.** 416 test della fase motore di [Aurelia Engine](../../.github/workflows/aurelia-engine.yml), inclusi i 16 UX8.3, e 275 nelle sei suite aggiuntive per interni, rete, modelli e strategia. Tutti superati. Riusciti typecheck, build di sviluppo, produzione e Pages, controllo di 139 ingombri senza superamenti. Le prove esplorative qui descritte sono separate dai 691 test.
- **Browser.** [Script diagnostico](../../scripts/ux83-review.mjs) su profili temporanei con partite preparate, Chromium 390 × 844 e rendering software. Stampa testi e risultati reali, salva le immagini. Il completamento dello script certifica l’esecuzione delle prove. Per il verdetto confrontare i dati sopra. I risultati errati di oggi non sono valori da imporre ai futuri test.
- **Copertura da rafforzare.** [UX8.3a](../../scripts/ux83a-staff-lines.test.mjs) crea un secondo pilota oltre il limite di uno e sovrappone il QC. Aggiungere una partita pilota + GMP con avanzamento di un turno. [UX8.3b](../../scripts/ux83b-ops-research.test.mjs) prova l’acquisto diretto senza ordine né arrivi, il prestito senza rimborso e usa un ruolo anziché l’ID per assumere lo scienziato, già presente nel gruppo iniziale. Riprovare la coda con due progetti. Tenere aperti i limiti riportati in [UX8.3c](UX8.3c.md) per il tocco a coordinate fisse dopo G3, il conteggio 54 anziché 56 in B11 e il timeout touch. Sono limiti delle prove.
- **Dispositivo e persone.** Nessun collaudo fisico del Pixel 10 Pro, misura affidabile degli FPS su telefono o osservazione di nuovi giocatori in questa revisione.

Con dipendenze e Chromium Playwright installati, produrre la build Pages e avviare il server dal repository.

```sh
npx vite build --config vite.pages.config.ts
npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 8080 --strictPort
```

Da un secondo terminale, impostare `CHROMIUM_PATH` solo se si utilizza un eseguibile locale alternativo.

```sh
export AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/
node scripts/ux83-review.mjs
for profile in classica avvio desktopAvvio
do
  node scripts/ux8-audit.mjs "test-results/ux83/$profile" "$profile"
done
```
