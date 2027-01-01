# WORLD.2b · Quanto lavoro tenere per lo stesso cliente?

## Specifica prima dello sviluppo

Ramo separato `feat/world2b-portafoglio` a partire da `69e6d59` di [#357](https://github.com/lallievi-cell/aurelia/pull/357). Riallineare al merge prima della pubblicazione. Grafica e tecnologie condivise restano separate.

- **Rigiocare.** Verificare che cosa cambia veramente col nome, con lo scenario e a parità di scelte. All’apertura di una nuova partita dalla UI generare una sola volta un seme per le offerte successive alla prima consegna. Conservarlo nella partita. Una ricarica non modifica offerte o risultati. Conservare il primo ordine guidato e la sequenza precedente dei salvataggi senza seme. Misurare su prove native oltre alle serie di regressione.
- **Fedeltà o libertà.** Nell’Agenda mostrare prima di firmare il peso di quel cliente sul lavoro aperto, la linea, i lavori sorpassati e quali altre offerte si rischia di perdere. Confrontare il margine oggi e l’impegno a data fissa. Per i nuovi rinnovi poter restituire il premio di precedenza per liberare la linea finché il lavoro è in coda. Il contratto e la scadenza restano. Importo noto alla firma, nessuna seconda spesa, nessun rimborso su ricarica, nessun cambiamento ai vecchi contratti. Mostrare anche l’impatto degli accordi e il costo della data mancata.
- **Riconquista.** Dopo due impegni consecutivi mancati da chi aveva un rapporto stabile, sospendere nuove proposte spontanee, accordi e rinnovi. Non revocare offerte già quotate e lavori firmati. Riattivare con un impegno rispettato o un lotto di prova pagato su linea compatibile, accessibile dalla scheda del cliente anche se il banco è pieno. Nessun reclamo C9 necessario. Avvisare in ricevuta, profilo e lista. Provare anche errore, nuovo tentativo, doppia pressione, importazione e accordo scaduto.
- **Equilibrio.** Confrontare continuità, varietà e margine sugli stessi campus. Verificare quanto del catalogo è acquistabile con il denaro e quanto con le conoscenze e i requisiti reali. Distinguere varietà delle offerte, varietà della progressione e numero di strategie valide. Non imporre rincari generali o esclusioni senza una prova del loro effetto, mantenere aperta la modalità libera.
- **Consegna.** Verificare vecchie partite, guida, preventivi senza effetti collaterali, contabilità, funzionamento su telefono simulato e desktop, controlli CI e distribuzione separata per ogni versione. Restano da provare con persone esterne il grado di sfida e la volontà di ricominciare.

## Esito · 1 gennaio 2027

Base di integrazione `32d0bb4` dopo [#357](https://github.com/lallievi-cell/aurelia/pull/357). La scelta tra margine e continuità dipende dal mercato e dal tempo disponibile. Ampliare la clientela oggi riduce la concentrazione del lavoro ma paga troppo poco nelle prove a impianto fisso. Il percorso del prodotto proprio consente di completare l’albero. Il rischio più concreto è che le partite avanzate finiscano per somigliarsi anche dopo partenze diverse.

### Quanto cambia una partita

Ripetendo la stessa apertura, prima di questa modifica le prime 32 settimane dell’Officina erano identiche. Con lo stesso nome, indirizzo, difficoltà e azioni, persino Crescita e Fabbrica riproducevano lo stesso stato di gioco, se si escludono obiettivi e Diario. [Varietà e ricariche](world2b/varieta.json) comprende un controllo su 17 nomi, due indirizzi, due difficoltà e due primi investimenti. Il filtro permette più lotti della bilancia in 42 coppie su 68, meno in 5 e lo stesso numero in 21. Non è garantito che più lotti significhino più liquidità.

Nelle nuove partite dalla schermata di fondazione, la scelta dei clienti e del tipo di lavoro usa anche un seme indipendente dopo il primo lotto. Nel confronto dei 20 mercati, con Nuova Pharma, Sintesi, Standard e filtro, la prima consegna è sempre nella settimana 4. Fino alla settimana 32 cambiano le sequenze degli ordini firmati (20), degli eventi a scelta (14) e la cassa finale (2.260.009–2.526.874 €). Le prime due stelle restano a S8 e S22 in tutti i mercati. Ricaricare prima e dopo la consegna, a S3 e S16, riproduce il percorso continuo in 20 casi su 20. Un singolo cliente o una coppia di offerte possono comunque ripetersi.

Le 60 carriere a mercato classico completano le 540 stelle di controllo. In 59 carriere i risultati registrati restano identici a WORLD.2a. Cambiano soltanto la liquidità minima e la terza stella di Fabbrica per Sintesi Standard 197 sul percorso compatto (S126 → S135). Nelle 30 coppie Standard e Sfida della stessa strategia, la terza stella arriva nella stessa settimana 30 volte su 30 sia in Officina sia in Crescita. I confronti cambiano anche la sequenza degli imprevisti. Sono una prova di avanzamento automatico, non una stima della difficoltà percepita da un principiante.

### Quanto vale la continuità

[72 partite, 7.800 turni dopo la preparazione](world2b/portafoglio.json). Stessa configurazione per ogni terna. Si confrontano il guadagno stimato per lotto, la preferenza per i due clienti più puntuali e il servizio a clienti diversi. Sono ammessi rinnovi, accordi e recuperi. Si osservano 20 mercati dell’Officina fino a 104 turni, due dei quali fino a 260, e quattro Fabbriche dopo la terza stella per 52 turni. Sintesi Standard. Nessun fallimento. Il netto operativo esclude i contributi, i traguardi e i finanziamenti. Il tempo parte a impianto pronto.

| Officina dopo 104 turni | Netto operativo mediano | Mercati vinti sul netto | Lotti mediani | Quota mediana dei primi due clienti | Ordini in ritardo |
|---|---:|---:|---:|---:|---:|
| Due clienti abituali | 1.866.219 € | 11/20 | 68 | 85,65% | 74/512 |
| Margine per lotto | 1.640.903 € | 9/20 | 63 | 71,85% | 89/586 |
| Clientela ampia | 328.704 € | 0/20 | 63 | 28,60% | 125/493 |

Dopo 52 turni la continuità vince 12 volte, il margine 7, con una parità. Nel mercato 42 prevale il margine a 52 turni, la continuità a 104 e di nuovo il margine a 260. In Fabbrica il margine vince tre volte su quattro ma manca 18 date su 127, contro 4 su 92 per la continuità. In Officina a 104 turni la continuità batte la varietà su tutti o parte dei quattro criteri senza perderne alcuno in 17 mercati su 20. I criteri sono utile, cassa al netto del debito, lotti e puntualità.

**Limiti.** Questa prova tiene fisse squadra e linee. Non misura la perdita improvvisa dell’acquirente principale, l’adattamento del giocatore né tutte le combinazioni fra i tre comportamenti. In WORLD.2c ripetere negli stessi mercati con una crescita o un rinvio annunciati di Nara. Misurare i turni necessari per sostituire il fatturato, le linee inattive e la cassa minima. Provare un’alternativa commerciale concreta per chi ha tenuto attivi altri contatti, evitando di premiare il solo conteggio dei clienti.

### Si riesce a sbloccare tutto?

[40 partite sulla base di WORLD.2a](world2b/tecnologie.json). Tre nomi, due difficoltà e due indirizzi per ciascuna strada. Altre quattro prove variano l’accumulo e la riserva di cassa. Il catalogo costa 5.307.000 € e 562 punti conoscenza prima degli sblocchi iniziali. Biologici parte con GMP. Le mediane riportano i campus ancora operativi all’apertura di ciascuna settimana.

| Percorso | Tecnologie a S52 | A S104 | A S260 | Cassa a S260 | Conoscenza residua a S260 | Superano 260 turni |
|---|---:|---:|---:|---:|---:|---:|
| Linea e controlli essenziali | 5 | 7,5 | 14 | 8,97 M€ | 4,5 | 12/12 |
| Laboratorio prudente | 9 | 38 | 38 | 13,02 M€ | 1.351 | 11/12 |
| Prodotto proprio e investimenti successivi | 7 | 7 | 51 | 16,71 M€ | 307 | 12/12 |

Con il prodotto proprio le 51 tecnologie si completano tra S210 e S234, mediana S218. La prova segue lo stesso percorso chimico in entrambi gli indirizzi. I requisiti fisici e le fasi di sviluppo spiegano perché il solo laboratorio si ferma a 38. I 51 approfondimenti sono distinti. Sui campus del lancio, due sono già ottenuti e altri dieci risultano acquistabili dopo 260 turni. Sbloccare il catalogo non equivale ad averlo padroneggiato o usato.

La prova più critica è l’accumulo a S104. Il laboratorio di Sintesi 42 passa da 8 a 38 tecnologie spendendo 2.259.000 € e 258 punti senza far scorrere il tempo. Accade in Standard e Sfida. Anche senza aspettare deliberatamente, il massimo mediano in una settimana è 19 per il laboratorio. Entrambi i tentativi con riserva ridotta falliscono. Alzare tutti i prezzi rischia di colpire soprattutto la fase iniziale. [ECO.1](../ROADMAP_GAMEPLAY_V32.md#eco1--il-costo-di-cambiare-strada) confronta alternative prima di modificare l’economia.

### Due situazioni da giocare

| S40 · Prima della firma | Costo di uscita | S56 · Prova di rientro | S58 · Esito |
|---|---|---|---|
| ![Impegni di Siena e ritardo di Marrow](world2b/scelta.webp) | ![Conferma e cassa residua](world2b/costo.webp) | ![Un lotto per tornare a lavorare con Siena](world2b/prova.webp) | ![Consegna e riapertura](world2b/ritorno.webp) |

- **S40.** In Contratti → Produzione apri Siena Labs. Il rinnovo vale 328.096 € entro S51. Quattro dei sei lotti saranno per Siena. Marrow rischia uno slittamento di quattro settimane. Se lasci la precedenza a Siena, Marrow manca la data. In Coda → Siena Labs puoi liberare la linea per 15.624 € prima dell’avvio. Così entrambe rispettano la data nella prova. Il confronto in scheda stima lo slittamento sulla linea, senza promettere che il controllo finale o un guasto lascino invariata la data.
- **S56.** In un altro seguito della stessa carriera si è tolto l’operatore e si sono mancate due scadenze di Siena. Apri Contratti → Gestione → Clienti → Siena Labs. Un lotto di prova da 149.425 € scade a S62. Consegnandolo a S58 si ottengono otto punti di fiducia e si riapre il rapporto. L’evento sulle spese di ricerca alla stessa settimana si risolve separatamente.

### Ripetere i controlli

- [Regressioni del motore](../../scripts/world2b-portfolio.test.mjs) con `node --test scripts/aurelia-engine.test.mjs`. Includono nuova firma, addebito non ripetibile, preventivi, rientro riuscito e fallito, accordi scaduti e migrazione. La demolizione dopo aver liberato la linea e quella di un rinnovo precedente sono verificate separatamente.
- [Mercati](../../scripts/world2b-varieta.mjs) con `node scripts/world2b-varieta.mjs`. [Economia delle tecnologie](../../scripts/world2b-tech.mjs) con i comandi in testa allo script sulla base fissata. [Portafoglio](../../scripts/world2b-portafoglio.mjs) con i tre comandi in testa al rapporto JSON e opzione `--full` per estendere le prove lunghe. Le 60 carriere si ripetono con `node scripts/ux87-career.mjs`.
- [Salvataggi ottenuti in gioco](../../scripts/world2b-fixture.mjs) con `node scripts/world2b-fixture.mjs test-results/world2b`. Su build Pages in locale con `AURELIA_TEST_URL` impostato, eseguire `node scripts/world2b-browser.mjs test-results/world2b`. Importazione ed esportazione, rinnovo, annullamento e conferma, sospensione, prova e ricevuta su Chromium 390×844 e 1280×800. Restano la prova su telefono fisico e la seconda partita di giocatori esterni.
