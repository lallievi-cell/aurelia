# M5b.2b · Centro di automazione

## Scelta e vincoli

Sul ramo `feat/m5b2b-centro-automazione`, a partire da [M5b.2a](M5b.2a.md). Riallineato a `a8562d2` dopo la [PR #363](https://github.com/lallievi-cell/aurelia/pull/363). Motore e interfaccia al gameplay, grafica del Centro in file dedicati della stessa modifica. Nessun cambiamento al ritmo di ECO.1c e al comportamento delle partite prive del Centro.

**Decisione.** Un operatore disponibile può aiutare stabilmente una linea pilota o GMP a lavorare più in fretta. Scelta della linea, cambio e spegnimento dal Centro. La precedenza del cliente rimane manuale. Mostrare il cliente e la data o lo stato di attesa, il carico elettrico e la causa di un eventuale fermo. Segnale sulla mappa durante il lavoro vero. Nessun comando ripetitivo.

**Catalogo.** P3 Automazione dopo Postazioni modulari e Monitoraggio, 125.000 € e 13 punti, progetto. Un Centro da 3×2 a 120.000 € più 1.500 a settimana dopo la prova a 4.000, un operatore. Console automatica 55.000 € e 1.100 a settimana, 2 kW. Ripetitore di linea e Banco supervisione 18.000 € e 350 a settimana ciascuno. La console e il ripetitore servono per il collegamento. Il banco migliora il contributo ed è facoltativo. Mappa segnali come supporto a parete. Una sola linea alla volta. Nessun effetto sui controlli.

**Stato e prove.** Riferimento facoltativo all’identità della linea, eliminato se sparisce. Un fermo temporaneo mantiene la scelta, sospende l’aiuto e lascia il lavoro manuale se possibile.

## Percorso giocabile

Scelta disponibile da **Tecnologie → Catalogo → Automazione**. Il preventivo separa progetto e strumenti. Finanziato il progetto, il laboratorio può dimezzare le quattro settimane di adozione. Terminata l’attivazione, si può aprire il cantiere sulla mappa. Un solo Centro per campus esteso, senza livelli aggiuntivi.

| Configurazione | Acquisto cumulativo con P3 | A settimana oltre allo stipendio | Velocità di produzione |
|---|---:|---:|---:|
| Solo progetto | 125.000 € e 13 punti | 0 € | invariata |
| Centro vuoto | 245.000 € | 1.500 € | invariata |
| Console e ripetitore | 318.000 € | 2.950 € | +20% |
| Anche Banco supervisione | 336.000 € | 3.300 € | +28% complessivo |

Vanno aggiunti eventuali prerequisiti, assunzione, corridoi e terreno. Il ripetitore occupa uno spazio nel Centro. È possibile cambiare linea senza acquistare altri ripetitori. La Mappa segnali a parete costa 1.500 € e indica con una o due spie il lavoro sulla linea pilota o GMP. L’arredo è facoltativo.

![Tre strumenti disegnati per il Centro](m5b2b/strumenti.webp)

In **Contratti → Linee → Centro di automazione** la scheda mostra l’incarico attuale, la scadenza del cliente e la stima con e senza aiuto. Passando all’altra linea si rinuncia al vantaggio sulla prima. Chi comincia un ordine su una linea già collegata ritrova l’aiuto senza dover premere un altro tasto. La precedenza manuale di M5b.2a rimane disponibile.

| S42 · Decisione | S43 · Lavoro sulla mappa | S44 · Ricevuta |
|---|---|---|
| ![Fine prevista a S44 invece di S45](m5b2b/previsione.webp) | ![Operatrice alla console](m5b2b/centro.webp) | ![Secondo lotto di Quill consegnato](m5b2b/consegna.webp) |

Mercato 79, partita di prova con banco. La prima consegna cade a S43 in entrambi i casi. Dopo aver aiutato la linea per il 52,51% del turno, Chiara può già lasciare il secondo lotto a ritmo ordinario e la stima resta S44. Se il Centro rimane collegato, l’ultimo lotto arriva a S44 invece di S45 con 186.866 € alla consegna. La scadenza era S48. Il guadagno qui è una settimana libera per un altro cliente.

## Regole verificabili

- Il collegamento è facoltativo e reversibile. `setAutomationLine` accetta solo la stanza di controllo del campus e un Locale pilota o Impianto GMP, oppure il distacco. `automationStatus` ricalcola operatore, accesso, energia, attrezzature e stato della linea. Importazione e rimozione eliminano i riferimenti senza destinazione.
- Console scollegata a 0 kW. Finché è collegata richiede 2 kW, ridotti a 1 con padronanza. In caso di sovraccarico è un carico facoltativo. La linea procede a velocità ordinaria quando ha le proprie risorse. Un fermo temporaneo conserva la scelta.
- In produzione il tempo prima dell’arrivo dell’operatore scorre a velocità ordinaria. Solo il lavoro effettivo alla console alimenta il resoconto e abilita la padronanza. Il banco migliora il valore di base una volta sola. Tempi di avvio del cambio, spostamenti e controlli restano separati. La stima per settimane intere dipende dalle condizioni presenti e può cambiare con guasti, arrivi o code.
- La mappa segue il turno lavorato. Il tracciato appare selezionando una delle due stanze in vista normale, a condizione che il collegamento sia ancora operativo. Il resoconto resta storico anche dopo un distacco. Distribuzione degli oggetti, ingombri e pose derivano dai [modelli Blender](../../tools/blender/automation.py). La settimana resta di 12, 6 o 3 secondi.

## Confronto a S260

[160 percorsi e sei controlli mirati](m5b2b/economia.json). Venti mercati con due indirizzi e due difficoltà. Prima consegna S4, stessi mercati iniziali e regole di scelta, ordini Pilota e Standard fino a due incarichi aperti. Le offerte successive possono divergere in base alle decisioni e al calendario. Tutte le partite della prova principale arrivano a S260 senza debito. Le mediane sono differenze appaiate. I confronti con laboratorio usano una linea potenziata e un laboratorio di ricerca già attivo.

| Investimento | Confronto | Più cassa a S260 | Differenza mediana di cassa | Differenza mediana di ordini puntuali |
|---|---|---:|---:|---:|
| Centro con banco a 4.000 €/sett. di stanza | Solo laboratorio | 2/20 | −748.237 € | +2,5 |
| Centro con banco a 1.500 €/sett. di stanza | Solo laboratorio | 6/20 | −285.737 € | +2,5 |
| Impianto GMP | Solo laboratorio | 20/20 | +7.034.789 € | +33,5 |
| Impianto GMP | Centro al canone finale | 20/20 | +7.729.608 € | +30,5 |

Il Centro al prezzo finale migliora il numero di ordini puntuali in 15 coppie. Supera temporaneamente la cassa del solo laboratorio in 16, ma solo in quattro rimane avanti nelle ultime dodici settimane. In queste quattro il rientro mediano è di 117 settimane dall’apertura. Il nuovo prezzo è stato provato nel motore per tutti e venti i mercati. In due partite una semplice correzione contabile avrebbe dato un risultato diverso.

Allestimento mediano con banco e assunzione 243.000 €, oltre ai 215.000 € di ricerca aggiuntiva per arrivare al Centro in questo percorso. Incidenza settimanale mediana 10.244 € con personale. Aiuto registrato in 136 settimane, per 75 turni equivalenti. La seconda linea richiede 1.010.000 € di allestimento e 39.744 € a settimana. Il Centro ha un minimo di cassa migliore in 14 mercati, con differenza mediana di 179.410 €. A S52 precede la seconda linea in cassa 13 volte, a S104 una sola.

Il confronto col banco assente e quello col Centro inattivo usano il canone iniziale. L’anticipo di P3 prima dell’ultimo potenziamento può rinviare la crescita della linea. In 15 mercati su 20 passano più di 26 settimane fra acquisto della ricerca e costruzione con operatore disponibile. Controllare l’assunzione mirata dell’Ufficio personale. A parità di ruoli sbloccati, la selezione spontanea dei ruoli usa la settimana e ignora il mercato.

## Se gli ordini si diradano

[Altre 60 partite negli stessi mercati](m5b2b/firme.jsonl). Dalla settimana 52 il giocatore può firmare al massimo un contratto nuovo ogni quattro settimane. Le offerte restano quelle del gioco. È una prova di utilizzo ridotto, distinta da una crisi generata dal mercato. Tutti gli investimenti usano il canone definitivo. Nessuna vendita di stanze, ristrutturazione o riduzione dell’organico per compensare le settimane vuote.

| Strategia | Arrivate a S260 | Fallimenti | Cassa mediana fra le superstiti |
|---|---:|---:|---:|
| Laboratorio e linea potenziata | 20/20 | 0 | 8.073.652 € |
| Anche Centro con banco | 20/20 | 0 | 6.365.375 € |
| Anche seconda linea GMP | 9/20 | 11 | 1.916.845 € |

Nelle nove coppie in cui entrambe le alternative arrivano alla fine, il Centro precede la seconda linea di 4.846.979 € in mediana. Nelle altre undici il confronto di cassa finale non è possibile. Il solo laboratorio batte il Centro in 18 mercati. La seconda linea rende quando resta occupata, ma un acquisto anticipato si può pagare per molte settimane. Nel mercato 79 si fallisce a S132 con due linee. Con il Centro si arriva a S260 con 7.015.468 €, tenendo solamente il laboratorio con 7.216.151 €.

**Decisione per P4.** Conservare i costi della seconda linea in questa revisione. Prima di premiare i cambi, verificare quanto spesso la partita reale produce carico sufficiente per due linee e quante persone rinviano l’investimento vedendo il costo della capacità vuota. Ripetere con recupero da carenza di cassa. Rendere visibile il rischio in fase di acquisto se non è già chiaro ai giocatori.

Rigenerazione con `node scripts/m5b2b-economia.mjs quota > docs/implementation/m5b2b/firme.jsonl`. I nomi `lab`, `labAuto` e `labPlant` identificano le tre righe in ordine. In questa prova `labAuto` usa il prezzo del gioco, equivalente a `labFinal` nel primo rapporto.

## Riproduzione e limiti

- `node --test scripts/m5b2b.test.mjs` verifica costi, corrente, organico, linea vuota, assenza di bonus sui controlli, doppia linea, dati alterati, vendita e salvataggi.
- `AURELIA_TEST_URL=http://127.0.0.1:4793/aurelia/ node scripts/m5b2b-browser.mjs` con build statica servita sull’indirizzo indicato. Due formati, backup importato ed esportato, scelta e annullamento, ricarica, viaggio fra le stanze, due consegne. [Partita di prova](../../scripts/m5b2b-fixture.mjs) ricavata da comandi del gioco.
- [Script dei confronti](../../scripts/m5b2b-economia.mjs) con istruzioni per rigenerare il rapporto. I casi mirati sono controlli esplorativi. I valori misurano strategie automatiche. La difficoltà percepita richiede prove con persone.
- Nel prossimo collaudo far scegliere tra assumere, ingrandire o conservare la riserva. Chiedere cosa cambia passando la console all’altra linea e quale spesa si rinvia. Riaprire P4 solo dopo il confronto su cambi ripetuti, con lo stesso carico, priorità manuale e rinuncia alla regola.
