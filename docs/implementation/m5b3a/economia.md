# Sala verifiche · Quando conviene il secondo analista?

[Progetto M5b.3a](../M5b.3a.md) · [Risultati per mercato](economia.json) · 2 gennaio 2027

Su due linee impegnate, **partirei dal personale**. Controllerei quante volte entrambi i lotti restano al controllo e quanti ordini specialistici entrano davvero. Se i clienti chiedono soprattutto lavori ordinari, il secondo posto nel laboratorio esistente costa poco e serve ogni tipo di ordine. La Sala verifiche accelera un lavoro preciso e lascia il laboratorio libero per gli altri. Il Banco esiti è un acquisto successivo se la sala lavora spesso.

La Stazione porta la velocità della sola fase di controllo specialistico a 1,4 volte quella di base. Con il Banco si arriva a 1,7 volte. Spostamenti, altre fasi e disponibilità della squadra continuano a incidere sulla data di consegna. Lo stipendio iniziale mediano del nuovo analista è 8.085 € a settimana. A questo si aggiungono 3.000 € per il laboratorio allargato o un secondo QC, 2.750 € per la sala con Stazione o 3.200 € per la sala completa. Sospendere la delega libera energia, ma stipendio e manutenzione restano. Come negli altri reparti, la persona assegnata continua a maturare esperienza ogni settimana anche mentre la delega è sospesa, se la stanza è collegata e non è ferma e la persona non è in formazione o recupero. Per la padronanza di Controlli specialistici serve invece lavoro effettivo in sala.

## Una settimana giocabile

Mercato 42, Sintesi, Standard. A S65 c'è un candidato disponibile. Si assume Pietro Gallo e si finanzia la tecnologia. Appena pronta, si costruisce la sala vicino alla seconda linea, si installano Stazione e Banco e si appende il Vassoio documenti. Per isolare l'effetto della delega si tiene la sala in pausa finché si trova un caso in cui aiuta entrambi i reparti. A S89 sono già al controllo Monteluce, ordinario al 28%, e Siena Labs, specialistico al 6%. Nei quattro percorsi restano gli stessi lotti, gli stessi dipendenti e le stesse scadenze.

| Decisione a S89 | Lotti consegnati a S90 | Dove arriva Siena Labs |
| --- | ---: | --- |
| Lascia la delega in pausa | 1 | Controllo al 92% |
| Allarga il laboratorio a 4×2 e sposta lì Pietro | 2 | Filtro del lotto successivo al 32% |
| Riattiva la sala e rimuovi il Banco | 2 | Filtro del lotto successivo al 56% |
| Riattiva la sala completa | 2 | Filtro del lotto successivo al 65% |

Con delega attiva Monteluce passa dal laboratorio e Siena Labs dalla sala. Con la sala completa, a S90 la cassa supera di 231.085 € quella con delega sospesa. La seconda consegna anticipa un incasso. Per valutare il rendimento dell'acquisto serve un periodo più lungo. L'allargamento costa 45.000 € e smontare il Banco dà un rimborso, quindi il confronto sui quattro percorsi usa lo stato dei lavori. Il test salva e ricarica ciascun caso e controlla che il rapporto di produzione e la cassa coincidano dopo l'avanzamento.

## Cinque scelte su 20 mercati

Si gioca un anno dal momento della decisione, includendo il tempo di attivazione della tecnologia. Qui la sala accetta incarichi appena la postazione è operativa e arriva l'analista. Le prime cinque colonne numeriche sono mediane. L'ultima riporta i totali di tutti i mercati. Il saldo indica i ricavi operativi meno le spese e gli investimenti dei 52 turni chiusi, in milioni di euro. La colonna «Due al controllo» conta le settimane in cui entrambe le linee terminano il turno con un lotto ancora in fase di controllo. La fase può essere già iniziata.

| Configurazione | Spesa iniziale con assunzione | Lotti | Specialistici | Due al controllo | Saldo M€ | Ordini in ritardo / conclusi |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| QC esistente, un analista | 0 € | 60 | 21,5 | 9,5 | 4,21 | 2 / 453 |
| QC allargato, due analisti | 80.000 € | 62 | 21 | 7,5 | 3,82 | 4 / 478 |
| Due QC, un analista per stanza | 92.000 € | 63,5 | 21,5 | 6,5 | 4,54 | 4 / 489 |
| QC e sala con Stazione | 325.000 € | 63,5 | 21,5 | 4 | 4,06 | 2 / 488 |
| QC e sala con Stazione e Banco | 353.000 € | 64,5 | 20,5 | 5 | 4,00 | 3 / 488 |

### Confronto mercato per mercato

Si sottraggono i risultati dello stesso mercato prima di calcolare la mediana. Per questo le differenze possono divergere dalla semplice sottrazione delle colonne sopra.

- Rispetto al solo QC di partenza, la sala completa guadagna 5 lotti e toglie 5 settimane con entrambi i lotti al controllo. In 19 mercati consegna di più, in uno lo stesso numero. Il saldo migliora in 11 su 20.
- Rispetto al laboratorio allargato con due analisti, la sala completa guadagna 2 lotti e toglie 2,5 settimane con entrambi i lotti al controllo. Il saldo migliora in 10 mercati su 20, con differenza mediana di −33.085 €.
- Rispetto a due QC la sala completa guadagna un lotto e toglie una settimana con entrambi i lotti al controllo. Il saldo migliora in 8 mercati su 20, con differenza mediana di −204.908 €. Negli scenari che alla fine hanno consegnato almeno un terzo di lotti specialistici con la sala completa, il saldo supera quello dei due QC in 8 casi su 9. Negli altri 11 non lo supera mai. È una relazione osservata a posteriori. La composizione delle consegne è anche una conseguenza delle scelte, quindi il terzo di lotti non è una soglia di convenienza garantita.
- Il Banco aggiunge 28.000 € e 450 € a settimana di manutenzione. Il saldo migliora in 7 mercati su 20 rispetto alla sola Stazione. Il guadagno mediano di lotti è zero. Il tempo risparmiato può restare in un lotto in corso, come a S90. In mediana la sala completa lavora 19 settimane, di cui 11,5 con anche un controllo ordinario o urgente in laboratorio.

### Bilanciamento

Terrei i costi e le velocità per questa iterazione. La scelta è sensibile agli ordini e il percorso economico resta competitivo. C'è invece poca pressione sulle scadenze in questa fase. Anche il percorso con un solo analista registra appena due ritardi su 453 ordini conclusi. Prima di ridurre i tempi dei clienti, proverei le commesse più grandi e gli imprevisti a ridosso della consegna. Queste campagne partono da un'azienda solida e non misurano il rischio di un'apertura con poca cassa.

## Come si ripete

- I 20 mercati di [M5b.2c](../m5b2c/candidati.json) coprono Sintesi e Biologici, Standard e Sfida, cinque mercati per combinazione. Si arriva alla seconda linea fra S40 e S65. Si pagano HPLC, potenziamento della Centralina, Gestione campioni e Stabilità. Si aspetta di poter finanziare Controlli specialistici con almeno 1 M€ in cassa, poi si aspetta il primo analista disponibile, da 0 a 18 settimane con mediana 7. La scelta avviene fra S60 e S85, mediana S65. Il secondo analista, quando assunto, costa fra 6.860 e 8.330 € a settimana.
- Ogni variante riparte dalla stessa partita del mercato. Il QC originale ha Bilancia di livello 2 e HPLC. L'allargamento a 4×2 conserva questi strumenti. Il secondo QC compra una Bilancia. Il secondo QC e la Sala verifiche si costruiscono nello stesso punto sopra la linea GMP. La tecnologia costa 130.000 € e 14 punti, la stanza 95.000 €, la Stazione 65.000 €. L'analista viene assunto alla decisione e pagato anche durante l'attivazione. Nessun prestito o modifica dei salvataggi.
- Si tengono fino a tre ordini Pilota e Standard. Si dà precedenza agli specialistici, poi al numero di lotti e al compenso. Si ricontrolla la fattibilità prima di ogni firma. La regola resta identica, ma offerte, tempi, eventi e portafoglio clienti possono divergere. Si contano anche le consegne degli ordini già firmati. Un ordine si conta una volta, alla consegna finale. Ogni settimana la contabilità viene riconciliata e il lavoro in sala viene verificato contro il tipo di ordine.
- Nel [file dati](economia.json), `one`, `wide`, `two`, `station` e `desk` seguono l'ordine della tabella. `net` sottrae a `revenue` le spese `costs` e gli investimenti netti `capital`. I bonus e i contributi sono esclusi. Ricerca e assunzione rientrano già nelle spese. `initial` riassume l'investimento di apertura e non va sottratto di nuovo. `twoWaiting` conta le settimane con due lotti al controllo, `workWeeks` quelle con lavoro effettivo della sala e `parallel` quelle con lavoro di tipo diverso nei due reparti.

Dalla radice del repository si può ripetere il singolo caso o rigenerare l'intero rapporto.

```sh
node scripts/m5b3a-fixture.mjs
node scripts/m5b3a-economia.mjs > docs/implementation/m5b3a/economia.json
```
