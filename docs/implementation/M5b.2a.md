# M5b.2a · Chi passa dopo questo lotto?

## Specifica prima dello sviluppo

Sul ramo gameplay `feat/m5b2a-cambio-lotto` da [ECO.1c #362](https://github.com/lallievi-cell/aurelia/pull/362), riallineare prima di consegnare. Prima di estendere il catalogo, isolare su venti mercati l’effetto di investire nella linea, nella formazione o nel laboratorio. Provare la supervisione a ordini e dotazione invariati. La scelta deve cambiare con scadenze, riserva e carico. P3 e P4 restano da integrare con grafica e costruzione.

**Decisione giocabile.** In Contratti → Linee, un ordine su più lotti occupa la linea. Il giocatore può decidere una volta chi far passare dopo la consegna del lotto in corso. Prima di confermare mostrare chi aspetterà e il costo in tempo. Nessun arresto automatico del calendario e nessuna azione obbligatoria. Il comportamento predefinito resta completare l’intero ordine. Il cambio manuale costa tempo produttivo. Il futuro selettore offrirà una politica persistente con un fermo ridotto. Nessuna produzione extra da un edificio ancora assente.

**Vincoli.** Un solo cambio prenotato sulla linea. Mai saltare la guida, gli impegni riservati o le condizioni operative. Nessun salto su scarto o consegna parziale di fase. Il turno deve contabilizzare il lotto effettivo, senza prelievo anticipato di materiali del successivo. Conservare ordine, incassi, progresso, scadenza e identità dei lotti anche dopo ricarica. Annullamento gratuito prima del passaggio. Previsione coerente con il fermo. Nessuna modifica al comportamento dei vecchi salvataggi in assenza di ordini espliciti.

**Collaudo.** Motore e salvataggi, casi limite, simulazione di confronto fra condotte, prove in Chromium di un cambio, di un ripensamento e di una prima consegna su telefono emulato e desktop. Verificare turni senza personale o corrente, ritardo e rinnovi. UI contestuale, nessuna nuova voce nelle barre. Conservare il ritmo di 12 secondi, la scena ANIM.4 e le risorse della chat grafica.

## Cosa cambia nella partita

![Scelta tra Lumen e Nara a S17](m5b2a/cambio.webp)

Apri **Contratti → Linee**. Quando il cliente attivo ha ancora più lotti, scegli un ordine in attesa. La scheda confronta entrambe le date con le rispettive scadenze. Puoi lasciar lavorare la linea, dare la precedenza o annullare gratuitamente prima della consegna. Nessuna nuova pausa. La scelta si esaurisce dopo un passaggio. Il futuro P4 servirà per impostare una regola su più passaggi.

**Esempio giocabile.** [Inizio di prova](../../scripts/m5b2a-fixture.mjs), mercato 227, Sintesi Standard. Alla settimana 17 Nara ha tre lotti da consegnare entro la 28, Lumen uno entro la 22. Inizialmente la stima è S22 per Nara e S24 per Lumen. Con la precedenza passa a S24 e S20. La prima consegna di Nara a S18 vale 134.471 €. Lumen occupa la linea e utilizza un quarto del primo turno utile per il cambio. A S20 incassi 172.795 € e guadagni 8 punti di fiducia con Lumen. Uno scarto porta la chiusura di Nara a S25. Senza la precedenza Nara finisce a S23 e Lumen arriva in ritardo a S25. A parità di scelte agli eventi, la cassa alla fine di S25 passa da 2.481.004 a 2.514.233 €, **+33.229 €**.

**Il caso opposto.** Mercato 634, Sintesi Standard. A S40 Nara ha quattro lotti da consegnare entro S49. Si può aver firmato con due diversi clienti. Per ciascuna coppia ripartire dalla stessa partita, provare con e senza cambio, poi confrontare a S52. Nessun altro ordine firmato.

| Secondo ordine | Se finisci prima Nara | Se lo anticipi | Differenza di cassa |
|---|---|---|---:|
| Quill, un lotto entro S45 | Nara S46, Quill S48 | Quill S43, Nara S48 | +28.240 € |
| Lumen, due lotti entro S51 | Nara S46, Lumen S49 | Lumen S45, Nara S50 | −71.334 € |

I valori sono esiti di partite complete per il periodo osservato. Le entrate cambiano anche con gli eventi e con l’ordine di lavoro. Il gioco mostra stime, senza conoscere in anticipo scarti o nuove decisioni.

## Regole del motore

- Il comando `planLineSwitch` salva sull’ordine attivo il solo riferimento `handoff.jobId`. Il destinatario resta in coda e non viene assegnato altrove. La preferenza esistente resta intatta. Salvataggio e importazione eliminano riferimenti impossibili o duplicati. Una macchina temporaneamente rimossa si può reinstallare. Nessuna azione richiesta ai vecchi salvataggi.
- I controlli includono compatibilità della macchina, operatore, corrente, postazione di controllo adatta e materiali. Un guasto o un operatore assente può ritardare la consegna. In caso di scarto o controllo ancora in corso il piano resta valido. L’avviso di rischio sostituisce le date se il subentro non è pronto. Alla consegna si ricontrollano i requisiti. In caso di impedimento si annulla e si spiega il motivo.
- Il motore conclude il passaggio dopo aver elaborato tutte le linee del turno. L’ordine cedente rientra in coda con le condizioni originali. Anche la previsione lo rimette in coda alla prima consegna, rispettando ordini riservati, preferenze, scadenze e disponibilità delle altre linee. Con Quill aggiunto alla partita di S17, la stima di Nara è S28 già prima del passaggio.
- L’indicatore `switchSetup` resta fino al primo lavoro utile con attrezzatura compatibile e scorte. `manualSwitchShare` vale 0,25 della frazione di turno disponibile. Il rapporto distingue il passaggio alla consegna (`lineChanges`) dal tempo effettivamente impegnato (`switchTime`). Un solo addebito. Niente secondo turno per chi subentra. Il ritorno del primo cliente segue la normale assegnazione e non richiede un altro comando.
- La scelta non riserva materiali. Due linee che puntano alla stessa ultima unità seguono l’ordine di lavorazione. La seconda può attendere. I pannelli della stanza e delle scorte mostrano il destinatario quando i materiali del lotto attivo sono già stati prelevati.

## Confronto delle linee

[Sei condotte per ciascuna di 40 posizioni](m5b2a/prova.json) su 20 mercati, due indirizzi, due difficoltà. All’interno di ogni confronto i due ordini sono già firmati. Una linea pilota, stessa dotazione, 12 settimane, nessuna nuova firma, decisione meno costosa agli eventi. I gruppi ordinari e urgenti possono partire in settimane diverse. Ogni gruppo contiene 20 posizioni e 40 ordini.

| Condotta | Puntuali con secondo ordine ordinario | Puntuali con secondo ordine urgente | Coppie urgenti con entrambi puntuali |
|---|---:|---:|---:|
| Completare il primo cliente | 36/40 | 21/40 | 1/20 |
| Dare sempre precedenza | 35/40 | 30/40 | 11/20 |
| Dare precedenza se il secondo scade prima e la stima raggiunge la scadenza | 36/40 | 30/40 | 11/20 |
| Solo supervisione ipotetica | 39/40 | 28/40 | 8/20 |
| Solo selettore ipotetico | 36/40 | 30/40 | 11/20 |
| Entrambi ipotetici | 39/40 | 30/40 | 11/20 |

La precedenza sistematica cambia la cassa al netto del debito di **−15.690 €** in mediana negli ordini ordinari e di **+15.812,50 €** nelle urgenze rispetto al completamento del primo cliente. Nel gruppo urgente migliora la puntualità in 10 posizioni, la peggiora in una. La regola condizionale è una condotta di prova. Il gioco non sceglie al posto del giocatore.

**Solo nello script.** P3 ipotizza +15% di ritmo sulle fasi produttive della linea operativa con almeno 1 kW libero. Controlli invariati. Anticipa la fine dei due ordini di 24 settimane complessive nel gruppo ordinario e 17 in quello urgente. P4 usa la regola condizionale e riduce il tempo di cambio dal 25% al 10%. Su 20 urgenze evita 20 comandi e riduce da 5 a 2 i turni equivalenti di cambio. A parità di puntualità guadagna appena una settimana complessiva sul manuale. Si tratta di un passaggio per partita su una linea pilota. L’effetto su cambi ripetuti nell’Impianto GMP resta da misurare.

Solo una posizione sulle 40 copre i 125.000 € di sola ricerca P3 rispetto al manuale entro 12 settimane. Nessuna copre i 175.000 € di P4 o i 300.000 € insieme. La prova esaurisce gli ordini e lascia inattivo il tempo guadagnato. Non misura il rendimento di una linea sempre occupata. Gli investimenti, la stanza, la potenza assorbita e gli stipendi dell’automazione sono ancora esclusi. Nel caso separato 227 un prestito iniziale di 300.000 € con il cambio produce 2.993 € di interessi nel periodo. La cassa finale al netto del debito è 2.278.316 € contro 2.281.309 € senza prestito. Con una richiesta di 2 kW la supervisione del caso 227 non si attiva.

## Ricerca contro investimenti nella linea

[180 percorsi fino a S260](m5b2a/economia.json). Nove strategie per mercato, stessi 20 mercati del confronto ECO.1c. In tutte il primo incasso arriva a S4. Nessun debito o fallimento. Le condotte prudenti mantengono almeno 250.000 € dopo gli acquisti facoltativi. Partite Classiche senza prodotto proprio. Il decimo ordine puntuale esclude l’introduzione.

| Strategia | Primo potenziamento pilota, mediana | Secondo potenziamento, mediana | Decimo ordine puntuale | Riserva minima mediana | Cassa mediana S260 |
|---|---:|---:|---:|---:|---:|
| Linea, corrente quando serve | S45 | S146 | S38 | 1.720.178 € | 18.394.178 € |
| Linea, Centralina subito | S48 | S146 | S38,5 | 1.479.666,50 € | 17.766.564,50 € |
| Anche laboratorio, stesse date della riga precedente | S48 | S146 | S39 | 913.770,50 € | 14.502.301 € |
| Laboratorio, acquisti appena possibili | S11,5 | S28 | S35 | 831.336 € | 21.553.514 € |

- Laboratorio con acquisti liberi contro linea con corrente quando serve. Più cassa in 2/20 a S52, 20/20 a S104 e 19/20 a S260. La linea da sola conserva una riserva minima migliore in 20/20. Il laboratorio anticipa il decimo ordine puntuale in 13 casi, due pari. A S260 supera insieme utile operativo, numero e quota di ordini puntuali in 16/20. Sostituendo il numero con la velocità al decimo ordine puntuale, le vittorie simultanee scendono a 12/20.
- Con Centralina e date dei potenziamenti identiche nelle 20 coppie, il laboratorio vincolato perde cassa in tutte. Differenza mediana −3.177.946 € a S260. Anticipando gli stessi acquisti guadagna invece 7.167.108,50 € in mediana rispetto alla versione vincolata. Le differenze sono mediane delle differenze per coppia. Le date coincidono, ma le firme successive possono divergere dopo le prime tre in mediana.
- Anche la formazione cambia valore. Nei mercati 79 e 227, entrambi Biologici Sfida, formare operatore e analista fino a 6 cambia la cassa a S260 di −897.164 € e +239.487 €. Formare lo scienziato cambia il risultato rispettivamente di +476.136 € e −92.535 €.

**Decisione.** Resta attiva l’allerta sul laboratorio. Misurare in M5b.2b una via competitiva per chi preferisce investire nella produzione. A parità di calendario, confrontare il costo complessivo di P3 con un’altra linea e con il laboratorio, includendo energia, addetto, percorsi, costi fissi, ordini disponibili, guasti e settimane di rientro. Verificare l’effetto a corrente insufficiente e la possibilità di cambiare linea. Concordare con grafica ingombri e segnali prima della nuova stanza. M5b.2c richiede una partita con più cambi sulla stessa linea. Nessun rincaro globale deciso con questi dati.

## Riproduzione

```sh
node --test scripts/m5b2a*.test.mjs
node scripts/m5b2a-prova.mjs > /tmp/linee.json
cmp /tmp/linee.json docs/implementation/m5b2a/prova.json
node scripts/m5b2a-economia.mjs run 0 1 > /tmp/economia.jsonl
node scripts/m5b2a-economia.mjs report /tmp/economia.jsonl > /tmp/economia.json
cmp /tmp/economia.json docs/implementation/m5b2a/economia.json
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/m5b2a-browser.mjs
```

[Prove sugli ordini](../../scripts/m5b2a.test.mjs), [interruzioni, ripartenze e limiti](../../scripts/m5b2a-limiti.test.mjs), [interazione completa](../../scripts/m5b2a-browser.mjs). Nel browser usare la build Pages con percorso `/aurelia/`. Importa la partita S17, prenota, annulla, riprenota, ricarica e arriva alle due consegne. Le prove in Chromium emulato non verificano fluidità su dispositivi fisici né comprensione da parte di nuovi giocatori. Per il test umano chiedere chi verrà servito dopo il lotto, cosa si rischia e quando si può ancora annullare, prima di spiegare la funzione.
