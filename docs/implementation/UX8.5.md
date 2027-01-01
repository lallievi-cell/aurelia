# UX8.5 · Come arrivare alla prossima scelta

## Criteri prima dell’intervento

- **Avvio.** Ridurre le azioni fra la fondazione e le offerte del secondo ordine. Chi costruisce una stanza può continuare a scegliere strumenti e persone separatamente. Specificare costo e saldo prima di pagare. A parità di scelte il risultato deve coincidere con il percorso manuale. Conservare firma, ricevuta della prima consegna e riapertura dello stesso salvataggio.
- **Campagna.** Ogni consiglio deve dipendere dal campus attuale. Per L’officina mostrare i saldi dei due periodi valutati. In Campus in crescita spiegare se manca un posto o il tempo di riposo. In Fabbrica distinguere l’apertura della seconda linea dalla distribuzione degli ordini, mostrare le consegne per linea e l’attesa ai controlli. Riutilizzare i contatori delle stelle e le regole del motore. Controllare anche ripetizioni, record su più partite, salvataggi e Sandbox.
- **Brevetto.** Riunire nello stesso confronto il pagamento per la licenza e i costi rimanenti per arrivare al primo esame. Le spese già sostenute restano fuori. Rendere espliciti incertezza, scorte e rinuncia ai ricavi futuri. L’apertura del confronto lascia invariati denaro, casualità e percorso. Verificare che completare la fase III non riduca il prezzo della licenza solo per il cambio di nome della fase.
- **Prova sul gioco.** Dallo stesso progetto brevettato confrontare due decisioni. Per il prodotto proprio controllare approvazione, lancio, produzione fisica di nuove scorte e vendita. Tracciare più partite e dichiarare eventuali insuccessi. I risultati simulati non misurano la comprensione da parte di un giocatore.
- **Compatibilità.** Nessun nuovo campo persistente. Stesse soglie, costi e requisiti per le stelle. I contratti firmati e le licenze già riscosse restano acquisiti. Non modificare la scena 3D. Lavorare su un ramo separato e integrare solo dopo il completamento della PR #343 e dei controlli della nuova versione.

## Cosa vede il giocatore

| [Prima stanza](UX8.5-avvio.md) | [Stella di Crescita](UX8.5-campagna.md) | [Brevetto](UX8.5-ricerca.md) |
| --- | --- | --- |
| ![Due prezzi per il primo reparto](ux8/ux85-avvio-preview.webp) | ![Sara non ha il tempo di tornare al reparto](ux8/ux85-crescita-distanza.webp) | ![Cessione o spesa per completare lo sviluppo](ux8/ux85-licenza.webp) |
| **Officina** | **Fabbrica** | **Vendite** |
| ![Utile delle settimane 50–51 e perdita nelle 52–53](ux8/ux85-officina-periodi.webp) | ![Una linea ha consegnato due lotti e l’altra uno](ux8/ux85-fabbrica-linee.webp) | ![Due unità vendute, incasso e trenta unità a magazzino](ux8/ux85-scorte.webp) |

Le schermate vengono da Chromium a 390 × 844 sulla build statica. Per la prova di distanza è stata spostata la Sala relax nel salvataggio della settimana 42. Le schermate di ricerca sono due momenti del percorso di Aurelia 42.

## Risultati e decisioni

- [Avvio](UX8.5-avvio.md). In Classica si può pagare stanza e strumento insieme. Si passa da 18 a 14 tocchi fino alle offerte, da 20 a 16 fino alla seconda firma. Resta la scelta manuale. Un comando in più nell’anteprima elimina due passaggi successivi per ciascuna delle due stanze. L'assunzione rimane esplicita.
- [Campagna](UX8.5-campagna.md). Quattro carriere a nove stelle. Nelle settimane in cui i contatori differiscono, la consegna straordinaria dell’evento ospedaliero entra nel totale del campus. Per le stelle valgono gli ordini. Non si aggiungono premi o pause artificiali. Solo se un viaggio di andata e ritorno è impossibile nell’intero turno si segnala la distanza come ostacolo certo. Per tragitti più brevi restano importanti tempo libero e recupero.
- [Ricerca](UX8.5-ricerca.md). Si potevano perdere 700.000 € di valore base della licenza solo per il passaggio dalla fase III alla preparazione della domanda. La base passa da 420.000 a 1.120.000 € in preparazione e durante l’esame, prima dei modificatori. La cessione resta facoltativa, possibile fino al verdetto. Una licenza già pagata non produce altri accrediti.
- Nella prova alla settimana 159 la scheda mostrava un prezzo di 100 € e due unità vendute a fronte di 207.900 € di incasso. La formula applica un moltiplicatore del 100% ai ricavi di quel mercato. Ora prezzi, archivio, brevetto e guida usano la stessa unità. La domanda e le settimane di autonomia si aggiornano al cambio di prezzo. L’ultima vendita resta immutata. L’incasso del prodotto appare solo quando il registro aziendale consente di attribuirlo a un unico farmaco. Il fornitore esterno copre soltanto la domanda residua e non ha una soglia di riordino interno.
- A 26 settimane tutte le licenze lasciano più liquidità. A 52 settimane gli 11 lanci riusciti lasciano più cassa, mentre un progetto si ferma. Tenere separati incassi operativi e premi unici. Nella stessa azienda potenziare il locale costa 290.000 € senza aumentare le consegne osservate. Nessuna modifica generale a prezzi, domanda, premi, rischio o ritmo delle stelle sulla base di questa sola strategia.

Con un secondo brevetto della stessa azienda non si ripetono i premi del primo progetto. Fra le settimane 192 e 244 la cassa del percorso con due prodotti supera di 5.774.792 € quella del percorso con un prodotto e una licenza. La quota aziendale passa dal 4% all’11% al secondo lancio e vale anche per le vendite del primo prodotto. [Conti e limiti della prova](UX8.5-ricerca.md#secondo-brevetto--cosa-rimane-dopo-i-premi). La scheda del lancio espone ora anche questo effetto. Ripetere su aziende diverse prima di modificare la formula.

## Come ripetere le prove

Eseguire i comandi dalla radice. Per le prove su schermo servono la build statica servita all’indirizzo indicato da `AURELIA_TEST_URL` e Chromium di Playwright. La [verifica in CI](../../.github/workflows/aurelia-engine.yml) conserva le schermate e i quattro salvataggi creati giocando.

```sh
node --test scripts/ux85-*.test.mjs
node scripts/ux8-audit.mjs test-results/ux85/opening classica --kit
node scripts/ux85-goals.mjs test-results/ux85/campaign
node scripts/ux85-paired.mjs --quick --lines --second --saves test-results/ux85/saves
node scripts/ux85-browser.mjs test-results/ux85/market test-results/ux85/saves
node scripts/ux85-paired.mjs
```

[17 prove mirate](../../scripts/ux85-progression.test.mjs) complessive fra logica e scenari, incluse [7 sul cantiere](../../scripts/ux85-opening.test.mjs) e [4 sulla carriera](../../scripts/ux85-career.test.mjs). [Sette percorsi della campagna](../../scripts/ux85-goals.mjs) verificano importi, viaggi, disponibilità e collegamenti. [La prova di mercato](../../scripts/ux85-browser.mjs) conferma che il confronto non consuma il turno, riapre il salvataggio dopo l’incasso, lancia il farmaco nell’altro percorso e sposta il prezzo dal 100% al 105% a scorte già rifornite. Nel secondo lancio confronta la quota prevista con quella ottenuta e controlla che le scorte precedenti restino disponibili.

## Cosa rimane da verificare

In [UX8.6](../ROADMAP_INTERFACCIA.md) provare l’arrivo simultaneo di incasso, stella e guasto, con o senza audio e con movimento ridotto. In UX8.7 chiedere a chi non conosce il settore di prevedere cosa pagherà, spiegare perché una stella è ferma e scegliere tra licenza e lancio. Annotare dove cerca le informazioni, gli errori e le rinunce. Controllare su dispositivo fisico la maniglia di ridimensionamento del personale alta 22 px a 320 px. Queste prove automatiche verificano i percorsi disponibili, senza misurare la comprensione umana. Per M5b.2 resta valido il [criterio di riapertura](../ROADMAP_INTERFACCIA.md#quando-riaprire-m5b2).
