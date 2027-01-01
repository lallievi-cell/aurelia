# ECO.1c · Il campus sa lavorare da solo?

## Prima dello sviluppo

Ramo gameplay `feat/eco1c-stelle-ritmo` da [ECO.1b #361](https://github.com/lallievi-cell/aurelia/pull/361). Riallineare a main prima della consegna. Luca ha scelto 12 secondi a velocità normale. L’orologio, gli spostamenti e la descrizione dei comandi devono usare 12, 6 e 3 secondi. Pausa, ripresa, tap e cambio di velocità conservano il comportamento di ECO.1a. Nessuna modifica al tempo simulato dei contratti o alle scene della chat grafica.

**Decisioni da provare.** Per la terza stella di Crescita premiare il lavoro della squadra che torna a consegnare dopo la seconda stella, con più strade valide. Evitare di premiare l’attesa o la data di incasso più fortunata. Confrontare con il percorso corrente, verificando clienti ricorrenti, ordini a più lotti, linee ferme e ripresa dopo un guasto. In Fabbrica indicare quando la liquidità è corta senza aggiungere una condizione per la stella. In Tecnologia rendere utile scegliere quali strumenti mettere in funzione ora anche dopo aver accumulato conoscenza. Non disperdere punti e non imporre una spesa periodica.

**Interfaccia e compatibilità.** Usare le schede degli obiettivi e delle tecnologie, con spiegazione dei progressi e dell’azione successiva. Conservare premi, salvataggi, tecnologie, contratti, squadre già finanziate, Officina e Sandbox. Nessun passo aggiuntivo per sbloccare una decisione che mette il tempo in pausa. Verificare salvataggio e ricarica a metà obiettivo, rinnovo, completamenti multipli, recupero da cassa bassa e nessuna doppia assegnazione. Controlli locali su motore, costruzione e primo incasso, mappa e finestra mobile e desktop, oltre ai controlli del repository.

## Esito del 2 gennaio 2027

[Base #361](https://github.com/lallievi-cell/aurelia/pull/361) integrata in `752ee65`. Stesso contenuto del riferimento per le prove `26b854b`. Ramo riallineato prima della pubblicazione.

### Una promessa vale quando l’ordine è completo

![Due percorsi per la terza stella di Crescita](eco1c/obiettivi.webp)

In una nuova partita di Crescita con mappa V2 e mercato variabile la settimana **successiva** alla seconda stella apre la prova. Gli ordini già firmati restano utili. Serve consegnare l’ultimo lotto entro la scadenza, anche nella settimana limite. Si può servire un secondo cliente oppure chiudere tre ordini per uno solo. Con due ordini per lo stesso cliente va bene chiunque per il terzo. Nel mercato 79, Biologici Sfida, Quill riceve l’ordine a S54 e Lumen a S57. Nel mercato 42, Biologici Standard, si chiude tre volte con Quill, a S53, S57 e S65.

- Gli altri requisiti restano 15 lotti, tre pause con recupero, due corsi, morale almeno 75 e otto lotti puntuali sugli ultimi dieci. Se ne manca uno, il gioco conserva le consegne valide. La prossima chiusura puntuale con tutti i requisiti assegna la stella. Il premio rimane acquisito.
- Non contano lavoro interno, introduzione, lotti intermedi, ritardi o attesa. Il calcolo confronta ordine precedente, ultimo lotto, cliente, scadenza e settimana del rapporto. Il salvataggio conserva solo i primi identificativi sufficienti e la settimana dell’ultima chiusura valida in `scenario.commitments`. Nessun requisito retroattivo. Le partite già avviate senza questo campo seguono la regola storica. Officina e Sandbox conservano gli obiettivi esistenti.
- In Fabbrica una cassa sotto due settimane di stipendi e mantenimento genera un consiglio. La stima lascia fuori interessi, materie e incassi futuri. Non aggiunge una condizione di vittoria.

### Confronto delle stelle

[Partite e metodo](eco1c/stelle.json) · Da 80 posizioni identiche a due stelle, 20 mercati incrociati con due difficoltà e due indirizzi. Sette condotte, 560 percorsi. Altre 160 ripetizioni nel motore con la nuova regola confrontano data della stella, ricarica e premio unico su gestione ordinaria e cliente esclusivo.

| Condotta | Terze stelle entro 24 settimane | Mediana fra le stelle per chi riesce |
| --- | ---: | ---: |
| Ordini ordinari, una commessa alla volta | 80/80 | 8 settimane |
| Priorità a clienti diversi | 79/80 | 8 |
| Ricerca con laboratorio e studio | 80/80 | 8 |
| Priorità alle urgenze | 79/80 | 8 |
| Rifiuto di tutti gli altri clienti | 12/80 | 16 |
| Otto settimane senza nuove firme, poi ripresa | 43/80 | 22 |
| Nessuna nuova firma | 0/80 | — |

Nella gestione ordinaria la vecchia mediana era sei settimane. In 67 casi il premio arrivava senza chiudere un ordine in tempo quel turno, in 64 di questi si era consegnato un lotto. Adesso tutte le 80 stelle coincidono con una chiusura puntuale. La data cambia in 69 casi, con ritardo mediano di due settimane sull’intero gruppo e massimo di otto. Fermandosi del tutto si osservano tre fallimenti entro 24 settimane. Alla ripresa dopo otto settimane senza firme si arriva a 79 stelle entro la settimana relativa 39 e a 80 entro la 54. La fedeltà funziona quando il cliente torna. Rifiutare il resto del mercato è rischioso.

**Limite economico.** [Il controllo preliminare](eco1b/dopo-stella.json) mostrava che 18 delle 21 gestioni in perdita nelle ultime quattro settimane recuperavano. Con la nuova regola i saldi negativi su quattro settimane scendono da 21 a 5, ma nelle 24 successive al premio passano da 19 a 20. Spostare la data sposta anche la finestra osservata. La stella dimostra continuità nelle consegne. Non certifica utili futuri.

### Quando conviene aspettare

Nei salvataggi con squadra dei progetti, fuori da Sandbox, le prime due migliorie intermedie della settimana si attivano subito. Per le altre si può aspettare o usare uno dei tre posti della squadra, con due unità di lavoro. Il turno di attivazione dipende dai lavori davanti e dal laboratorio operativo, che porta il ritmo da una a due unità per settimana. La coda completa lascia sempre la possibilità di aspettare. Per le migliorie intermedie il catalogo segnala prima eventuali prerequisiti e fondi mancanti. I progetti avanzati conservano la segnalazione della squadra al completo.

- L’elenco esplicito copre le 26 tecnologie intermedie. Otto iniziali, sette avanzate protette e dieci progetti mantengono i tempi precedenti. Prezzi, conoscenza e premi invariati. Le vecchie partite prive della squadra conservano gli sblocchi immediati.
- `adoption.quick` contiene gli identificativi attivati subito nel turno corrente. Ricaricare o riordinare non libera posti. Il cambio di settimana ripristina le due disponibilità. Un progetto già pagato resta in coda, conserva il lavoro e non si paga due volte. Rinnovi e Riserva aprono i posti aggiuntivi all’attivazione.

[Investimenti, carriere e recuperi](eco1c/investimenti.json) · 20 mercati, cinque per ogni combinazione di indirizzo e difficoltà. Quattro condotte per mercato più due prove con cassa bassa, per ciascuno dei due motori. Totale 164 percorsi avanzati. Il confronto separato da S104 usa le stesse 18 posizioni sopravvissute in cinque varianti, senza aggiungere strutture per 16 turni.

| Dopo aver risparmiato fino a S104 | Prima | ECO.1c |
| --- | ---: | ---: |
| Massimo di tecnologie finanziate in un turno, comprese le prenotazioni | 29 | 8 |
| Di cui immediatamente attive | 26 | 5 |
| Settimana mediana con 38 tecnologie | 112 | 120 |
| Conoscenza residua mediana a S260 | 1.353,05 | 1.353,05 |

Il limite di due riguarda solo le intermedie. Nel mercato 42, Sintesi Standard, la riserva a S104 basta per otto conferme, cinque immediate e tre prenotate. Nelle 18 posizioni, senza costruire altro, acquistare tutto rende meno che tenere i fondi in tutti i confronti a S120. Il netto mediano nel periodo passa da +734.135 € conservando i fondi a −1.524.865 € comprando. La sola padronanza del Reattore 50 L supera l’attesa in due casi su 18, mercati 42 e 523. Sul 42 si passa da +497.953 € a +724.813 €, sul 79 da +686.490 € a +654.990 €.

**Rischio e recupero.** Nel mercato 264, Biologici Standard, con acquisti progressivi e laboratorio si passa da 19 conferme a S79 a sei. La prima condotta fallisce a S90, la seconda arriva a S260 senza debito con 209 lotti. Nel 42 Sintesi, interrompendo gli acquisti dopo aver aperto il laboratorio, in Standard la cassa risale da 356.504 € a S44 a 1.808.041 € a S68, in Sfida da 334.325 € a S49 a 1.391.341 € a S73. Aspettando fino a S52 si arriva invece al fallimento rispettivamente a S62 e S60. Sono esempi di condotte concrete, non soglie universali.

**Campagna.** 20 coppie di carriere, nove stelle in tutte e 40 senza prodotto proprio, prima consegna a S4 in tutti i 120 campus. Mediana della terza stella di Crescita da S49 a S52. Officina a S47,5 e Fabbrica a S108,5 in entrambe le versioni. Le mediane delle carriere e quelle delle 80 posizioni a due stelle si riferiscono a campioni diversi.

**Da affrontare prima di estendere l’albero.** Le 17 partite con lancio riuscito possono ancora attivare tutte le 51 tecnologie, in mediana a S221. A S260 nella strategia prodotto si osservano in mediana 15 tecnologie con tracce d’uso, 17 con condizione operativa di padronanza raggiunta e due padroneggiate. I benefici passivi possono sfuggire alla misura. La linea pilota perde simultaneamente su netto, tempo al decimo sblocco e quota puntuale contro risparmio con laboratorio in 18 mercati, acquisti progressivi con laboratorio in 17 e prodotto in 17. I confronti validi sono rispettivamente 18, 17 e 20. Tutti superano la soglia di allerta di 16 su 20. Per M5b.2 ripetere anche col tempo al decimo ordine puntuale, misurando interventi manuali, consumo e fermi. Correggere la convenienza di potenziamenti specifici solo dove cambia davvero il lavoro.

### Controprova sulla sola produzione

[Confronto per settimana](eco1c/linea.json) ricalcolabile con `node scripts/eco1c-linea.mjs`. Si riprendono le stesse partite, confrontando il netto operativo, il numero di ordini chiusi in tempo e la loro percentuale sul totale. La velocità della ricerca non entra fra i criteri. Servono tre vantaggi stretti nella stessa coppia. Il denominatore include solo le coppie ancora osservabili.

| Strategia confrontata con la linea pilota | S52 | S104 | S260 |
| --- | ---: | ---: | ---: |
| Laboratorio, poi risparmio | 1/19 | 18/18 | 18/18 |
| Laboratorio, acquisti progressivi | 1/20 | 2/17 | 17/17 |
| Obiettivo prodotto proprio | 3/20 | 20/20 | 17/20 |

A S52 la linea pilota tiene più cassa al netto del debito in molte partite. A S260 conserva una cassa minima storica superiore in **tutte** le coppie valide. È un vantaggio per chi vuole contenere il rischio iniziale, ma il divario sulle consegne resta aperto a fine partita. Le condotte cambiano anche formazione e potenziamenti di linea e controlli. Per distinguere il contributo del laboratorio, nella prossima prova occorre tenere fermi questi acquisti e variare solo la supervisione.

### Calendario e riproduzione

[Misure e comandi](eco1c/ritmo.json) · `BALANCE.session.weekMs` vale 12.000 per tutte le partite. A 1× sono 12 secondi, a 2× sei e a 4× tre. Un anno di 52 settimane senza pause dura 10 minuti e 24 secondi a 1×. La simulazione continua a usare settimane intere. Nelle 24 letture di salvataggio, settimana, cassa, lotti e decisione coincidono con il riferimento a 10 secondi. In Chromium con grafica software, due intervalli per velocità in ciascuno dei formati 390 × 844 e 1280 × 800. Osservati 12,115–12,514 s, 5,822–6,097 s e 2,819–3,537 s. Confermate frazione al cambio di velocità, pausa, guida, passo singolo e arresto su decisione.

La prova separata delle pose a 30 Hz confronta 17 turni su tre partite per quattro durate. A S41 il gesto finale di conferma occupa da 10,1 a 11,3 secondi, con 0,7 secondi liberi. Confermare la leggibilità su telefono reale e con gli sviluppi di grafica. Un turno più lungo da solo non rende visibili due fasi che si risolvono nello stesso aggiornamento.

- [Sei prove di regressione](../../scripts/eco1c.test.mjs) con `node --test scripts/eco1c.test.mjs`. Comprese nella suite principale.
- [Browser](../../scripts/eco1c-browser.mjs) con la build Pages locale indicata in [ritmo.json](eco1c/ritmo.json). Eseguire `AURELIA_TEST_URL=http://127.0.0.1:4782/aurelia/ node scripts/eco1c-browser.mjs test-results/eco1c`. Controlla scelta dell’ordine, premio, salvataggio, ricerca, coda e dimensioni delle schede.
- [Stelle](../../scripts/eco1c-stelle.mjs) e [investimenti](../../scripts/eco1c-investimenti.mjs) riportano in apertura i comandi per riprodurre dati e aggregati a partire dal riferimento e dal ramo. I salvataggi intermedi restano fuori dal repository.

### Verifica grafica successiva alla PR

Il [controllo iniziale G2.2](https://github.com/lallievi-cell/aurelia/actions/runs/53217706906) cercava il campo di velocità 5,76 anche con la settimana da 12 secondi. A parità di 24 passi per settimana e 2,4 unità per passo, la scena restituisce rispettivamente 4,8, 9,6 e 19,2 alle tre velocità. `node --experimental-strip-types --test scripts/g22-*.test.mjs` controlla le dodici corporature a 60 Hz ai ritmi attivi **e** ai riferimenti storici 5,76, 11,52 e 23,04. Restano le soglie su numero di appoggi, altezza e scivolamento. Tutte e 14 le prove superate in locale. La verifica aggiuntiva si attiva solo con `--reference-10s`.

Nella prova di ripresa con calendario controllato, la decisione a S118 mantiene il gioco fermo e il rinvio lo fa ripartire. Dopo la riapertura un passo manuale e un turno a 4× portano a S120 su entrambi i formati. Due decisioni consecutive su 320 × 640 tengono il gioco fermo finché resta una scelta da fare. Con visibilità simulata la pagina nascosta resta in pausa anche al ritorno.
