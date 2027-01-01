# WORLD.2c · Il futuro di Nara

## Specifica prima dello sviluppo

Ramo gameplay `feat/world2c-nara` da `a54dfc6` di [#358](https://github.com/lallievi-cell/aurelia/pull/358), riallineato al merge. Grafica, atlante, ricerca e prezzi generali restano separati.

**La scelta.** Tenere una linea libera per Sofia o firmare un altro lavoro mentre aspetta la decisione sui fondi? La risposta arriva fra quattro settimane. Non si blocca la simulazione. Nessuna penalità di fiducia se si decide di passare.

- Una sequenza per campus a mercato variabile, dopo il primo ordine o rinnovo di Nara da almeno due lotti con promessa rispettata. Guida, prova di rientro e accordo non avviano la storia. Onorare prima eventuali impegni in corso. Mai ricostruire un evento da un punteggio di fiducia o da un vecchio storico.
- **Finanziamento.** Un invito per quattro lotti. Il prezzo comprende un premio per la data fissa. Chi occupa la linea durante il preavviso rischia il ritardo. Tre settimane di firma inclusa quella in corso. La data di consegna resta la stessa anche se si firma più tardi. Niente settimane extra né premi duplicati.
- **Rinvio.** Nara lascia temporaneamente il mercato. Sei settimane senza nuovi incarichi, poi torna con un solo lotto. Un altro cliente libero può anticipare due lotti se ricorda una promessa rispettata nelle ultime sedici settimane. Un solo invito, mai una rendita. Nessun premio sul numero di clienti. Conservare i termini del cliente, rispettare incompatibilità e sospensioni.
- **Continuità.** Una posizione temporanea per l’invito diretto, separata dalla normale capienza commerciale. Nessuna proposta già aperta viene sostituita. Proposte reali firmabili e rifiutabili dai Contratti, nessuna firma automatica. Una proposta scaduta o rifiutata non ricompare. Consegne, incassi, storico, data, esito e settimana del ritorno restano coerenti dopo la riapertura.
- **Compatibilità.** Solo i mercati con seme persistente ricevono la sequenza. Partite classiche senza seme conservano la progressione di Nara già pubblicata. Nessun nuovo vincolo per ottenere stelle. Un cliente assente per ragioni economiche resta distinto da uno che ha perso fiducia.
- **Interfaccia e controlli.** Avviso in Contratti, profilo di Sofia, Diario, proposta e ricevuta coerenti. Confrontare casi reali dalla stessa settimana. Misurare fermo linea, utile, liquidità minima, puntualità e tempo per sostituire i ricavi di Nara. Verificare importazione, entrambi gli esiti, rifiuto, scadenza, bacheca piena e campus privi di alternative. Prova in Chromium mobile e desktop. Validazione umana e telefono fisico separati.

## Comportamento verificato

Riallineamento senza divergenze a `39e7bab`, merge di [#358](https://github.com/lallievi-cell/aurelia/pull/358). Le [regole](../../src/tycoon/balance.ts) sono in `BALANCE.nara`. Il [motore](../../src/tycoon/engine/nara.ts) legge lo storico alla chiusura della settimana, dopo le consegne. Al salvataggio bastano la versione, la data iniziale, la data della risposta e, quando disponibili, l’esito e l’identificativo del cliente che anticipa. Offerte e incarichi usano le code esistenti. Ogni campus ha al massimo un progetto di Sofia.

- La risposta dipende dal mercato del campus. Il calcolo usa una chiave separata e non consuma i numeri casuali della produzione. La proposta può cambiare il numero e l’ordine delle offerte successive. Non attribuire le differenze di carriera al solo premio.
- Dall’avviso alla risposta Nara non offre altri lavori e non si possono anticipare accordi in Sala incontri. Negli altri contratti vedi la fine stimata a confronto con la data della risposta. La stima non riserva una linea. Un imprevisto o una diversa assegnazione può modificarla.
- L’ampliamento da quattro lotti paga il 12% in più. La penale in Standard vale quel premio, in Sfida segue la maggiorazione generale. Firma disponibile alla risposta e nelle due settimane successive. La data di consegna non si sposta con la firma. Nessun ulteriore sconto per allungarla.
- Durante il rinvio si cerca, nelle prime quattro settimane, un solo cliente libero con ultima promessa mantenuta entro sedici settimane. Conta la chiusura più recente, poi la fiducia, poi l’identificativo. Non si risale a un successo precedente dopo una promessa mancata. Sono esclusi la guida, la prova di recupero, chi richiede una Suite sterile, chi accetta solo urgenze e i clienti sospesi. L’offerta anticipata vale due lotti e un premio del 15%. Mantiene le condizioni commerciali del cliente. Se nessuno è disponibile, restano le offerte ordinarie. La finestra di firma si chiude sempre prima del ritorno di Nara.
- La ripartenza è un’offerta da un lotto. Nessun rinnovo automatico. Scaduto o concluso l’invito, sul profilo tornano le normali informazioni del cliente. Lo storico resta intatto. La pausa è temporanea. Una chiusura permanente e le contromosse dei concorrenti restano in WORLD.5c.

### Due prove giocabili

[Stesso percorso](../../scripts/world2c-fixture.mjs) con due mercati diversi. Guida, miglioramento della velocità e ordini per Quill, Lumen, Siena, Lumen, Siena, Nara. Alla settimana 24 la linea è libera e Sofia annuncia la risposta per la 28. I due salvataggi hanno mercati diversi, quindi altre offerte e cassa possono differire.

| Prova | Decisione | Cosa verificare |
| --- | --- | --- |
| [Attesa](world2c/avviso.webp) | [Monteluce](world2c/confronto.webp) prevede quattro settimane di lavoro | Il confronto indica S28. I rischi successivi restano reali |
| 81 · [Fondi](world2c/fondi.webp) | 603.518 € per quattro lotti, firma entro S30 | Termine S38 anche se firmi a S30. Penale unica di 64.663 € a S39 se ancora in ritardo |
| 19 · [Rinvio](world2c/rinvio.webp) | [Siena anticipa](world2c/siena.webp) due lotti per 328.816 € | Nella prova la firma a S28 produce incassi di 164.408 € a S32 e S33. [Rientro](world2c/ritorno.webp) a S34 |

In entrambi i percorsi senza altro lavoro durante l’attesa, l’ispezione a S29 costa 80.000 € e ferma la linea per due settimane. È una voce distinta dalla penale di Nara. La verifica del ritardo forza un fermo aggiuntivo e confronta gli addebiti con una copia della stessa partita in cui l’offerta è stata rifiutata.

## Quando conviene aspettare?

[20 mercati dell’Officina](world2c/mercati.json) in Sintesi Standard con tre aperture per mercato. Una linea, una squadra, un ordine per volta. Nelle prove di riferimento di WORLD.2b che prendono il primo lavoro ordinario disponibile, la mediana della prima consegna puntuale a Nara è S29, la seconda S50. Si è scelto di partire da un impegno mantenuto su più lotti. Con le nuove regole, in 56 delle 60 aperture l’avviso arriva entro S104. Sono 25 finanziamenti in nove mercati e 31 rinvii in undici. Ogni posizione si divide in quattro scelte e continua per venti settimane, quattro prima della risposta e sedici dopo. Nessuna insolvenza in questi 224 percorsi.

| Politica | Espansioni firmate | Consegnate in tempo | Ordini anticipati firmati | Consegnati in tempo |
| --- | ---: | ---: | ---: | ---: |
| Solo offerte ordinarie e piccolo rientro | 0 | — | 0 | — |
| Continuare a lavorare e prendere l’invito se liberi | 23/25 | 20/23 | 26/31 | 26/26 |
| Scegliere lavori previsti entro la risposta | 25/25 | 23/25 | 27/31 | 27/27 |
| Tenere la linea libera quattro settimane | 25/25 | 25/25 | 26/31 | 26/26 |

**Il costo della sicurezza.** Aspettare a linea vuota riduce il netto operativo mediano delle differenze abbinate di 217.084 € in caso di finanziamento e 280.554 € in caso di rinvio rispetto a continuare a lavorare. Delle 23 espansioni firmate continuando a lavorare, le dieci immediate sono puntuali. Delle tredici firmate più tardi tre arrivano in ritardo. La scelta di ordini brevi protegge meglio la scadenza rispetto a firmare il primo lavoro interessante. Non garantisce la puntualità.

**Il valore della relazione.** Si confrontano i 26 casi in cui, continuando a lavorare, si firma l’ordine anticipato e la stessa apertura con sole offerte ordinarie e piccolo rientro. Col premio al 5% il vantaggio mediano è −24.893,50 € con 11 risultati migliori su 26. Al 15% passa a +2.861,50 € con 13 migliori e 13 peggiori. I cento percorsi con finanziamento sono identici tra le due tarature. Entro le sei settimane di pausa gli altri clienti generano ricavi almeno pari all’ultimo ordine di Nara in 30 casi su 31 dando priorità all’invito e 28 su 31 con il solo banco. Questo confronto misura il netto nei venti turni e i ricavi sostituiti, non il valore a vita di un cliente.

## Rigiocabilità della campagna attuale

[16 coppie di carriere](world2c/carriere.json) sui mercati 42, 153, 79 e 227, entrambi gli indirizzi e due difficoltà. Si confrontano con WORLD.2b le stesse strategie e le stesse condizioni iniziali. Il test si arresta alla terza stella di ogni campus o al fallimento. In 13 campus su 48 il progetto non parte entro la fine della prova e in uno la risposta è ancora in sospeso.

| Terza stella rispetto a WORLD.2b | Prima | Uguale | Dopo | Fallimento |
| --- | ---: | ---: | ---: | ---: |
| Officina | 6 | 8 | 2 | 0 |
| Campus in crescita | 1 | 15 | 0 | 0 |
| Fabbrica | 10 | 0 | 5 | 1 |

**Un caso da conservare in ECO.1a.** Nel mercato 227, Fabbrica, Sintesi Standard, prima si chiudeva a S84. Ora Sofia ottiene i fondi a S56, l’ordine è firmato a S58 e consegnato a S64. Dopo le prime due stelle a S78 e S80, privilegiare i lavori grandi porta al fallimento a S103. Dallo stesso stato a S80, privilegiando i piccoli si ottiene la terza a S93 con cassa minima di 569.775 €. Il test verifica l’identità dell’intero stato prima del bivio. Il primo tentativo resta registrato come fallimento. Nove stelle in 16 carriere su 16 prima, 15 su 16 dopo, più un recupero separato.

**Limiti.** I semi sono scelti per coprire entrambi gli esiti. Tre aperture dello stesso mercato non sono osservazioni indipendenti. La variazione in Fabbrica può includere il diverso ordine delle proposte successive. Il secondo campus rimane molto stabile. Questa prova non dimostra che la strategia ottimale cambi sempre, che i costi tecnologici siano adeguati o che si desideri ricominciare. Resta da provare con giocatori e su dispositivi reali.

## Riproduzione

- [Limiti e compatibilità](../../scripts/world2c-nara.test.mjs) e [ciclo di gioco](../../scripts/world2c-flow.test.mjs) inclusi in `node --test scripts/aurelia-engine.test.mjs`.
- [Interfaccia](../../scripts/world2c-browser.mjs) con la build Pages servita su `AURELIA_TEST_URL` e `node scripts/world2c-browser.mjs test-results/world2c`. Per generare solo le due posizioni aggiungere `--prepare` come secondo argomento dopo la cartella di uscita.
- [Mercati](../../scripts/world2c-mercati.mjs) con comandi nel campo `commands` del risultato. [Carriere](../../scripts/world2c-carriere.mjs) con comandi in testa al file. Il riferimento `a54dfc6` ha lo stesso albero del merge `39e7bab`. I confronti economici usano processi distinti.
- `node scripts/world0-audit.mjs --verify` mantiene i [risultati classici](world1c/simulazioni.json). La replica delle 60 carriere UX8.7 senza mercato variabile coincide byte per byte con WORLD.2b.
