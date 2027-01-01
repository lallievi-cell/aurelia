# WORLD.2a · Vale la pena proteggere una promessa?

## Specifica prima dello sviluppo

Partenza da WORLD.1c, ramo separato `feat/world2a-relazioni`. Riallineare dopo i controlli di [#356](https://github.com/lallievi-cell/aurelia/pull/356). Conservare le regole delle offerte e i salvataggi. Nessuna modifica alla scena.

- La fiducia iniziale non dimostra una collaborazione. Mostrare primo contatto, occasionale, abituale, partner e partner strategico. Richiedere più impegni mantenuti distinti per l’abituale, un vero accordo rispettato per il partner e una seconda prova nel tempo per la qualifica strategica. Calibrare quantità, soglie e recupero su partite esistenti. Una scadenza mancata non deve togliere due livelli quando si consegna in ritardo.
- Dare un vantaggio prima della firma. Sulle nuove proposte ordinarie di più lotti, poter scegliere una settimana in più in cambio di una parte del prezzo. L’offerta normale resta la scelta iniziale. Mostrare il costo esatto e ricalcolare il margine. Premiare la continuità anche negli strumenti esistenti di rinnovo e negoziazione. Le alleanze esclusive e il cofinanziamento dipendono dai pacchetti successivi.
- Sostituire «Cliente abituale» assegnato dopo una sola consegna. La scheda indica il prossimo passo in parole. Ricevuta e Diario riportano il cambio. Per un nuovo ordine che aumenta la coda ai controlli, segnalare il rischio e aprire il reparto. Riprodurre il seme 6 in Fabbrica Sfida prima di consigliare una strategia.
- Conservare i cinque esiti, la cronologia parziale e le firme precedenti. Un vecchio salvataggio può dimostrare solo gli impegni documentati. Nessun pagamento al cambio di livello. Verificare scarto, ritardo, guida, ordini di un lotto, accordo scaduto, variazione di prezzo e scadenza, rifiuto, doppia firma, importazione, quadro vecchio o incompleto e simulazioni senza effetti sulla partita.
- Collaudare in Chromium su telefono e desktop. Il riconoscimento spontaneo dei livelli, la scelta del prezzo e il peso dei testi richiedono anche prove umane.

## Integrazione emersa dal collaudo di Oster

Sulla proposta con due lavori in coda la stima di 11 settimane non spiega il rischio della linea a 22 turni di usura su 24. Prima della firma, distinguere il tempo di produzione dai possibili fermi. Mostrare il numero di turni di lavoro rimasti e la durata del fermo senza interventi. Portare alla linea. Evitare l’avviso per guida, usura trascurabile, linea non utilizzabile o con manutenzione già prevista. Nessuna variazione di prezzo, termini, probabilità o salvataggio. Riprovare proposta di Oster e due scelte a S145, inclusa la coda con macchine in riparazione.

## Due scelte nella stessa partita

Aurelia 197, Biologici, Classica. Alla settimana 35 Siena Labs ha fiducia 46. La prima chiusura a S24 vale due lotti. L’offerta da 303.530 € va firmata entro S40. Accettando a S35, il primo lotto a S37 porta denaro e lascia invariato il livello. Il secondo a S39 porta la fiducia a 54. Bruno Bardi propone altro lavoro. La ricevuta e il Diario raccontano il passaggio ad Abituale. Dalla scheda si torna direttamente alla proposta.

| Scelta a S39 | Consegna entro | Ricavo | Margine previsto |
|---|---|---|---|
| Prezzo pieno | S49 | 328.096 € | 63.222 € |
| Settimana in più | S50 | 321.534 € | 56.660 € |

Qui la stima è quattro settimane. Con la linea libera conviene tenere il prezzo pieno. Se si prevede di dare la precedenza a un altro cliente, si può valutare il margine a cui rinunciare. L’opzione è reversibile fino alla firma e si azzera cambiando offerta. Il rinnovo in Agenda a S40 vale 328.096 € entro S51. Le due settimane in più provengono dal rinnovo con Siena e dalla continuità del rapporto. Firmare dà precedenza al rinnovo anche sulle urgenze.

| Scheda di Siena | Stessa offerta con più tempo | Un altro campus, Quill a S115 |
|---|---|---|
| ![Abituale](world2a/abituale.webp) | ![Margine aggiornato](world2a/settimana.webp) | ![Coda prima della firma](world2a/coda.webp) |

**Dalla stessa S35 fino a Partner strategico.** Una prova alternativa nel motore segue Siena dopo la chiusura a S39. Rifiutare il ritorno immediato, sbloccare Partnership e la tecnologia per il trasformatore, costruire il locale per il trasformatore e la Sala incontri, assegnare il commerciale e aspettarne l’arrivo. Il primo accordo a S40 porta a Partner a S46 con fiducia 60. Il secondo accordo a S51 porta a 74. La soglia è 75, quindi per ora resta Partner. Un terzo a S59 porta a 88 e alla qualifica strategica. Ricaricata la partita dopo ogni chiusura. La durata proposta sugli stessi 405.000 € sale da 12 a 13 e infine a 14 settimane. È un percorso possibile, non una frequenza stimata.

## Regole, migrazione e limiti

- [Regole del gioco](../GDD.md#world2a--quanto-vale-una-settimana) e [motore](../../src/tycoon/engine/clientRelationship.ts). La storia si aggiorna una volta per chiusura effettiva e a scadenza di un accordo non onorato. La successiva consegna dello stesso accordo scaduto resta nello storico senza duplicare la penalizzazione. Il livello si vede anche nell’elenco e sulla proposta. Il requisito successivo è nella scheda esistente. Nessun nuovo pannello obbligatorio.
- Il riepilogo è facoltativo in `ClientMemory`. Riporta livello, recupero aperto, massimo due accordi mantenuti, settimana dell’ultimo e numero di chiusure considerate. Le prove recenti derivano dagli ultimi cinque esiti. Se il riepilogo è assente o incoerente viene ricostruito solo con la storia documentata. Uno storico mancante o duplicato riparte come parziale. Nei vecchi salvataggi non si possono identificare tutte le clausole già scadute. Non si ricalcolano incassi, premi, scadenze o accordi passati.
- Il rinnovo C1 e l’accordo C2 restano accessibili alle condizioni precedenti. I vantaggi di relazione riguardano le proposte future. L’alternativa di prezzo viene memorizzata alla creazione e riconsiderata per il solo ritorno immediato nello stesso turno della chiusura. Nessuna opzione per le proposte precedenti, le prove da un lotto, le urgenze, gli ordini specialistici o la guida. Alla firma si conserva solo la scelta fatta.
- Partner richiede un accordo rispettato e fiducia 55 oltre alla base Abituale. Partner strategico richiede due accordi rispettati in settimane distinte, almeno quattro settimane di chiusure mantenute fra gli ultimi cinque ordini e fiducia 75. Il vantaggio sui nuovi accordi sale da una a due settimane. Verificati i limiti e le firme in Sala incontri. Restano da misurare la frequenza nelle partite libere e l’interesse a specializzarsi. Questi livelli non impegnano fondi o capacità in modo automatico.
- Quando una proposta fattibile affianca lavoro in corso, due copie della produzione confrontano le prossime quattro settimane con e senza ordine. Si avvisa al primo peggioramento con almeno due lotti in attesa e un laboratorio raggiungibile. Un lotto già pronto per i controlli conta anche se la macchina della sua linea si guasta. Le copie non avanzano il mondo. Nuovi eventi, altre firme, acquisti e cambiamenti successivi di personale possono cambiare l’esito. L’avviso segnala la coda, la stima di consegna valuta la data.

## Calibrazione

[Rapporto di simulazione](world2a/calibrazione.json) sui medesimi 20 semi con tre strategie. Campus pilota senza potenziamenti, una commessa per volta, fino a 260 turni. Su 11.664 turni e 2.520 chiusure dopo la guida, il controllo indipendente del livello e dell’avviso combacia con il motore in 116.640 osservazioni cliente-turno. La fiducia è letta alla chiusura, prima di eventuali rivali. Questo cambia il risultato di Monteluce alla settimana 42 del seme 449.

| Politica dopo la guida | Prima promozione mediana | Rapporti promossi entro 52 / 104 / 260 turni | Campus insolventi |
|---|---|---|---|
| Solo ordinari | S21 | 36 / 79 / 124 | 0 su 20 |
| Prima le urgenze | S32,5 | 26 / 74 / 128 | 0 su 20 |
| Solo proposte da un lotto | Nessuna | 0 / 0 / 0 | 20 su 20 |

Il conteggio è per coppia cliente e campus. La strategia estrema aspetta quando manca una proposta da un lotto. Serve a verificare che non convenga ripetere solo micro-ordini per ottenere la promozione. La soglia scelta è quattro lotti e fiducia 50, con almeno due settimane distinte di chiusura e un ordine da più lotti.

Con priorità alle urgenze, 20 avvisi, 15 recuperi alla prima occasione, due perdite seguite da riconquista e tre casi aperti a fine simulazione. La prossima chiusura arriva dopo una mediana di 14 settimane, solo 4 su 17 entro dodici. Per questo il recupero aspetta il prossimo impegno. In questi percorsi le soglie di discesa 40 e 45 producono gli stessi esiti. Scelto 40 per concedere più margine. I confini a 39 e 40 sono verificati a parte.

## Quando pagare per il tempo

[Prova su proposte con alternativa di prezzo](world2a/tempo.json). In Sintesi con una linea pilota, dopo la guida si scelgono solo ordinari oppure si dà precedenza alle urgenze. Firmando a prezzo pieno un ordine per volta, su venti semi e fino a 260 turni le 1.178 proposte flessibili concluse arrivano tutte in tempo. Tenere i soldi è una buona scelta.

Con tre impegni possibili sulla stessa linea, su otto semi e 160 turni, 39 delle 123 commesse flessibili concluse arrivano tardi. Quattordici mancano la scadenza di una settimana. Si ricarica lo stato precedente a ciascuna di quelle firme e si acquista più tempo, mantenendo la stessa politica per gli altri ordini. In tutti e quattordici i casi la consegna resta nella stessa settimana e il cliente considera rispettata la promessa. Gli altri 25 ritardi superano una settimana. I due campioni hanno durate diverse e le coppie sono selezionate dopo la consegna. Non sono una previsione della convenienza media.

**Esempio ripetibile, Oster.** Sintesi 42 con ordinari, S145, due lavori già impegnati e offerta o119. Firmando per 300.456 € il termine è S159. Per 294.447 € si sposta a S160. Anche senza ulteriori firme si finisce a S160 in entrambi i casi. Nel primo la fiducia scende da 50 a 47 e il rapporto è a rischio. Nel secondo sale a 58. La stima iniziale di 11 settimane esclude il fermo. La linea ha già lavorato 22 turni su 24. Si ferma a S147 e riparte dopo il ripristino gratuito di S150.

[Offerta di Oster sul telefono simulato](world2a/oster.webp). Se la linea della stima ha raggiunto la soglia di prevenzione e può fermarsi prima del termine del lavoro previsto, la scheda mostra i turni di lavoro residui e le tre settimane di fermo in assenza di interventi. Il pulsante apre la stanza. L’avviso si ritira quando l’Officina prevede già la visita. Anche le due copie che valutano la coda ai controlli fanno avanzare guasti e manutenzione. I termini e il margine stimato restano quelli di base. In 2b misurare lo scarto residuo fra previsione e consegna a linea carica, separando l’effetto delle firme successive.

## Fabbrica, secondo e terzo obiettivo

[Dieci semi di Sintesi in Sfida con terreno](world2a/fabbrica.json). Ogni strategia riparte dallo stesso stato alla seconda stella con al massimo due ordini in corso. Il seme 42 ottiene la terza insieme alla seconda. I confronti includono quel pareggio. I turni totali di ciascuna strategia terminano alla terza stella.

| Strategia | Mediana settimane aggiuntive | Più veloce / pari / più lenta rispetto a subito | Turni con almeno due in attesa | Ordini chiusi tardi | Seme 6, terza stella |
|---|---|---|---|---|---|
| Prima gli ordini grandi, firma subito | 21,5 | 0 / 10 / 0 | 66 su 216 | 3 su 128 | S179 |
| Una nuova firma a settimana | 11,5 | 5 / 3 / 2 | 38 su 141 | 3 su 76 | S130 |
| Prima gli ordini piccoli | 6 | 7 / 1 / 2 | 17 su 89 | 1 su 61 | S120 |
| Potenzia il laboratorio se sostenibile | 4,5 | 8 / 2 / 0 | 9 su 49 | 0 su 24 | S123 |

Analitica e HPLC costano nel caso di prova 250.000 €, 12 punti conoscenza e 4.000 € a settimana. La strategia lascia almeno tre settimane di spese fisse. Nei sei semi con almeno quattro turni comuni, le consegne nei primi quattro turni sono rispettivamente 26, 26, 25 e 30. Le settimane di coda sono 7, 6, 5 e 7 su 24. Investire aumenta il flusso ma lascia possibili picchi.

Sintesi 6 a S115 ha Marrow in coda. Aprendo Quill compare il rischio di due lotti ai controlli a S116. Aprire il laboratorio lascia l’offerta intatta. Tornando a firmare, l’attesa a S116 è di due. Nelle 28 verifiche su questo seme, 17 avvisi alla settimana corretta e 11 assenze confermate. Incluso un guasto da un turno e uno da due. Sono confronti controllati, con condizioni ordinarie, senza rinnovi e senza altre firme nel periodo di osservazione.

## Prove ripetibili

- [15 casi sui rapporti](../../scripts/world2a-relationships.test.mjs) inclusi nella suite del motore. Il confronto WORLD.0 su 624 turni è identico a [WORLD.1c](world1c/simulazioni.json). Le [60 carriere](world1c/carriere.json) con termini standard riproducono gli stessi risultati della versione precedente, 180 ripristini, 180 primi incassi a S4 e 540 stelle. Impronta SHA-256 dei dati JSONL della campagna `f040139e652284c8f690e2c64de0f172191a4a8aa155ce84deaae866266bd127`.
- [Calibrazione](../../scripts/world2a-calibration.mjs) contiene anche il comando per ripetere la simulazione sul motore precedente. [Fabbrica](../../scripts/world2a-fabbrica.mjs) accetta un singolo seme. [Chromium](../../scripts/world2a-browser.mjs) riproduce le due partite, importazione, esportazione, scelta, rinnovo e apertura del laboratorio a 390×844 e 1280×800. In locale impostare CHROMIUM_PATH se serve. L’ultimo comando richiede il bundle Pages in anteprima su porta 8080.

```sh
node --test scripts/world2a-relationships.test.mjs
node scripts/world2a-calibration.mjs --verify | cmp - docs/implementation/world2a/calibrazione.json
node scripts/world2a-extra.mjs | cmp - docs/implementation/world2a/tempo.json
node scripts/world2a-fabbrica.mjs | cmp - docs/implementation/world2a/fabbrica.json
node scripts/world0-audit.mjs --verify | cmp - docs/implementation/world1c/simulazioni.json
node scripts/ux87-career.mjs | sha256sum
node scripts/world2a-browser.mjs test-results/world2a
```

## Prossima prova

Far scegliere a persone nuove se tenere il prezzo pieno, riservare la linea o intervenire sui controlli. Chiedere perché la stessa offerta può essere puntuale e aumentare l’attesa. Verificare la leggibilità su telefono fisico. In [WORLD.2b](../ROADMAP_GAMEPLAY_V32.md) confrontare clienti stabili e vari, mostrare capacità occupata e alternative sacrificate, progettare un recupero dopo più errori anche prima di C9.
