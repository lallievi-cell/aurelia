# WORLD.4a · L’inverno della Riviera

2 gennaio 2027 · Ramo gameplay `feat/world4a-inverno-riviera` da `bb19805`, dopo l’integrazione di [R7](https://github.com/lallievi-cell/aurelia/pull/369). Finestra condivisa per simulazione, costi e avvisi. Nessun intervento sui modelli o sulla scena 3D.

## Prima dello sviluppo

«Mi conviene fare scorta e lasciare una linea libera?» Al primo avviso il giocatore vede quante settimane ha per prepararsi, confronta il costo del materiale base e può comprarne fino a sei unità. Nessun acquisto obbligatorio. Sul campus si vedono gli avvisi e le scorte, in Contratti le urgenze dei clienti già presenti, in Mercato le richieste dei prodotti. Le altre produzioni possono continuare. Il rientro porta a un resoconto di quanto è successo.

- Calendario comune a tutti i reparti. Preavviso S38–42. Materiale base più caro S43–54. Domanda locale in crescita da S43 con picco S49–54 e rientro fino a S59. Bilancio a S60. Periodo di 52 settimane, intensità diversa per anno e mercato. Nessuna gara o esclusiva anticipata. Nessun secondo calendario per R7.
- Il rincaro stagionale si confronta con gli altri e vale il più alto. I prezzi bloccati sugli arrivi già prenotati restano tali. La spinta a Respiratorio e Infezioni si confronta con il ciclo esistente ed è limitata. I prodotti di altre aree non ricevono domanda artificiale. Solo le informazioni già annunciate entrano nelle nuove previsioni.
- Partite con mercati locali e almeno una consegna all’apertura. Le vecchie partite prive di avviso attendono la prossima finestra. Nessun recupero retroattivo, nessun effetto su Sandbox o campus senza mercati locali. La crisi si esaurisce da sola. Nessuna commessa aggiunta alla bacheca per simulare la domanda. Evitare qualunque sovrascrittura dei dilemmi.
- Verificare scorte e prezzi manuali, automatici e prenotati, cliente urgente in concorrenza con una fornitura, conclusione senza un prodotto proprio, sovrapposizione con un secondo evento, caricamento al picco, archivio e ripetibilità. Registrare errori, importi e limiti della prova. Percorsi browser a 320, 390 e 1280 pixel.

## Dove giocare

Apri **Contratti → Offerte → Inverno in Riviera**. La scheda resta in evidenza fino a S63. In **Bilancio → Mercato** puoi riaprire l’ultimo inverno fino al successivo. Se non hai prodotti tuoi, mostra prima la finanza avanzata. I cinque avvisi entrano nel diario. Un’urgenza o una consegna importante ha la precedenza sull’avviso breve.

| Avviso | Ultima settimana per firmare | Cambio alla fine del lotto |
| --- | --- | --- |
| ![S38 con il preventivo di acquisto](world4a/390-notice.webp) | ![S50 con la proposta Quill](world4a/390-rush.webp) | ![Stime per entrambe le commesse](world4a/390-scambio.webp) |

Nel mercato 227, Classica, Biologici, Sfida, a S38 il campus spende 46.800 € per sei unità. A S43 tre sono già state usate e il prezzo passa da 7.800 a 10.530 €. A S50 Quill propone un lotto da consegnare entro S55. Nara aspetta tre lotti entro S61. Prima della firma, la coda fa prevedere Quill a S56. Le verifiche successive e le condizioni della linea possono cambiare la data reale.

| Dalla stessa firma | Quill | Fine Nara | Penali | Cassa a S60 |
| --- | --- | --- | ---: | ---: |
| Mantieni la coda | S59 | S57 | 49.340 € | 2.192.710 € |
| Fai passare Quill a fine lotto | S53 | S60 | 0 € | 2.240.720 € |

La differenza di **48.010 €** include 1.330 € in più pagati sui materiali con il cambio. Il report chiude S43–59. Il lotto di Nara consegnato a S60 è puntuale e il suo incasso entra in cassa, ma appartiene alla settimana successiva. Il resoconto espone la parte del rincaro effettivamente pagata per l’inverno. Non ricostruisce un risparmio ipotetico.

| Con il cambio, Contratti | Senza cambio, Bilancio a 320 px |
| --- | --- |
| ![Sette consegne puntuali nel periodo](world4a/390-after.webp) | ![Sette puntuali su otto](world4a/320-late.webp) |

**[Economia e limiti del campione](world4a/economia.md)** · 120 percorsi su 20 mercati e due esiti per ognuno di cinque conflitti. Una sola linea e liquidità iniziale ampia. Le sei unità rappresentano una proposta di acquisto immediato. Rimangono disponibili quantità diverse nel magazzino. Le offerte rimangono quelle del motore commerciale, senza aumenti artificiali dell’urgenza.

**[Domanda e previsioni](world4a/domanda.md)** · 14.520 confronti a condizioni controllate. Il dato non misura la probabilità di successo in partita. Con AUR-140 nel mercato 42, tre rapporti reali e due riaperture, si osservano 97 richieste e 97 vendite tra S199 e S215. R7 usa solo gli avvisi già noti al momento dell’incarico. I vecchi rapporti non si riscrivono.

## Compatibilità e correzioni

- La partita conserva un solo episodio facoltativo. L’intensità dipende dal mercato e dall’anno. Non si consuma alcuna estrazione delle offerte. Un episodio incoerente viene rimosso durante l’importazione senza cancellare i lavori. Le partite precedenti attendono il primo avviso utile.
- L’importo dell’arrivo si blocca alla prenotazione. L’eventuale quota stagionale conta solo se lo scarico riesce. Le anteprime delle linee e la consultazione delle offerte non generano acquisti. Lo spazio già promesso agli arrivi riduce la quantità acquistabile in anticipo.
- In Bilancio, gli stili degli elenchi finanziari spezzavano le date a 320 e 390 px. La barra delle fasi ora è indipendente. Il test misura anche la larghezza dei singoli elementi.
- Una campagna nuova attraversa gli inverni precedenti e arriva a decisioni diverse. Restano disponibili i due salvataggi originali che fissavano le prove su Fabbrica S134 e sull’approvazione di AUR-140 S150. Le asserzioni sulle vecchie previsioni rimangono immutate. Per la nuova carriera 338 la stessa decisione arriva a S135, con tre settimane di fermo previste per entrambe le offerte. [Confronto ECO.1b](../../scripts/eco1b-priority.test.mjs). Il nuovo lancio è provato a parte in [WORLD.4a](../../scripts/world4a-demand.test.mjs).
- Per rigenerare i riferimenti, partire da `bb19805`. Usare `node scripts/eco1b-fixture.mjs /tmp/eco 35 99 35` e `node scripts/world3a-fixture.mjs /tmp/mercato 42`. I file di riferimento sono `338-biologici-sfida-fabbrica.json` e `approved.json`, con spaziatura JSON compatta.

## Prove ripetibili

Dalla radice, con la build Pages servita sotto /aurelia/ e Chromium disponibile per Playwright.

```sh
node --test scripts/aurelia-engine.test.mjs
node scripts/world4a-economia.mjs > /tmp/riviera.json
node scripts/world4a-fixture.mjs test-results/world4a
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/world4a-browser.mjs test-results/world4a
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/world4a-rush-browser.mjs test-results/world4a 390
```

Prove automatiche in Chromium con WebGL. Avviso, acquisto, ricarica, riapertura delle scorte, offerta e resoconto sui due percorsi a 320, 390 e 1280 px. A 390 px anche firma, annullamento e riprenotazione, salvataggio, consegne e confronto di cassa fino a S60. [Prossimo lavoro](../ROADMAP_GAMEPLAY_V32.md#world4--stagioni-e-crisi-con-un-inizio-e-una-fine) su più prodotti e minore liquidità. Da provare con giocatori su telefono fisico la capacità di notare l’avviso e capire il rischio senza una guida.
