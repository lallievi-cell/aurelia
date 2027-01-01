# UX8.4 · Capire le parole del campus

## Criteri prima della modifica

- Rileggere le 47 voci dell’Atlante, comprese ricerca avanzata e vendite. La prima frase spiega cosa cambia per chi gioca. Il consiglio indica un’azione verificabile senza richiedere familiarità con il settore.
- Usare i nomi delle schede per permettere di ritrovare i comandi. Rendere cercabili sigle, vecchi nomi, domande e sinonimi. Dare precedenza ai titoli e agli acronimi esatti. Lasciare esempi, varianti e valori in secondo piano.
- Ripetere le 22 ricerche di UX8.0 e controllare il primo risultato. Verificare anche filtri, query vuota o sconosciuta, segni di punteggiatura, accenti, ordine delle parole e riferimenti tra schede.
- Mantenere i collegamenti esistenti, i comandi da tastiera, il ritorno alla voce precedente e i dettagli facoltativi. L’Atlante è già consultabile dal menù. Nessuna modifica al salvataggio, alle regole, alle condizioni di accesso o alla simulazione.

## Esito della revisione

Sono state rilette e riscritte tutte le 47 schede originali nelle sette sezioni, conservando i loro identificativi. Si aggiungono sei voci per assunzione, cambio turno, prestito, consegna, stelle e lavoro per conto terzi (CDMO). Le ricerche usano anche le domande dei giocatori, le vecchie denominazioni e le sigle puntate. Le alternative restano nell’indice di ricerca senza riempire la scheda. Esempi e cifre si espandono su richiesta.

| Verifica | UX8.0 | UX8.4 |
|---|---:|---:|
| Voci totali | 47 | 53 |
| Per iniziare | 9 | 12 |
| Parole mediane nella spiegazione | 27 | 17 |
| Parole mediane includendo i dettagli | 80 | 70 |
| Ricerche senza risultati su 22 | 9 | 0 |

- **Qualità e produzione.** Se il controllo fallisce il lotto va rifatto. Il lotto introduttivo ha rischio zero. Il 40% non è uno sconto generalizzato. Distinte l’affidabilità e la quantità di lavoro che il laboratorio può svolgere.
- **Personale e campus.** Separati assunzione e assegnazione, energia delle persone e corrente, requisiti e vantaggi dei turni. La capienza della Direzione comprende anche chi aspetta un incarico.
- **Contratti e finanza.** Le macchine installate costano anche da spente. La Camera climatica può far comparire un’offerta Scala, per produrla serve comunque il Reattore GMP al livello 2 o superiore. Spiegate le differenze tra prestito, incasso e quota ceduta.
- **Ricerca e sigle.** La licenza riguarda progetti brevettati ancora in sviluppo. Il 62% è la quota di ricavo sulle sole unità fornite dal terzista. Spiegato il ruolo delle sigle attraverso le decisioni nel gioco.

Per ripetere le misure eseguire `node scripts/ux8-catalog.mjs`. Il test `node --test scripts/ux84-glossary.test.mjs` controlla il primo risultato atteso per tutte le 22 ricerche, anche quando prima si trovava una voce fuorviante. Verificati anche i test M4b.3.4, UI6.4 e G2.11 relativi al glossario. Le misure di lunghezza e ordinamento non sostituiscono una prova di comprensione con nuovi giocatori.
