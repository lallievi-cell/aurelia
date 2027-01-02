# WORLD.3a · Quando conviene alzare il prezzo?

## Chi rifornire prima?

Venti mercati × otto aree × 260 settimane. In queste 41.600 osservazioni senza emergenze l’indice oscilla fra 72 e 128 rispetto alla base di ogni area e si sposta al massimo di cinque punti in un turno. A quota 24%, listino al 100% e scorte uguali, la priorità fra Infezioni e Metabolico si inverte da 13 a 28 volte per mercato, mediana 21, escludendo le parità.

Tre esempi scelti per rendere visibile l’inversione. Il motore riparte ogni volta con una linea pilota libera e 12 unità per prodotto.

| Mercato | Settimana | Richieste Infezioni | Richieste Metabolico | Primo lavoro effettivo |
| --- | ---: | ---: | ---: | --- |
| 42 | 65 | 8 | 6 | Infezioni |
| 745 | 65 | 8 | 11 | Metabolico |
| 42 | 72 | 6 | 8 | Metabolico |

A S65 nuovi fondi sostengono Metabolico nel mercato 745 mentre nel 42 scade un brevetto rivale. A S72 nel 42 un concorrente lancia un prodotto per Infezioni. Passa avanti quello con meno settimane di copertura.

## Il prezzo con l’incasso più alto in una settimana

Ogni riga conta 480 prove indipendenti, con quota 24% a S52, S104 e S260. Quattro prezzi a confronto. Le parità si contano a parte.

| Taratura e scorta | 85% | 100% | 120% | 160% | Parità |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Prima](prezzi-prima.json), 32 unità | 0 | 0 | 0 | 480 | 0 |
| Prima, 6 unità | 0 | 0 | 0 | 480 | 0 |
| [Finale](economia.json), 32 unità | 0 | 127 | 258 | 69 | 26 |
| Finale, 6 unità | 0 | 0 | 180 | 218 | 82 |

Il primo modello includeva già le tendenze, ma il ricavo potenziale ignorava le unità perse rincarando. Ora i clienti reagiscono di più ai rincari quando l’interesse cala e si incassa in proporzione alle vendite. Al 160% le richieste totali passano da 3.085 a 2.252. Con 32 pezzi, provando tutti gli scatti di cinque punti dal 70% al 160%, 2.730 rincari riducono le unità vendute sulle due quote iniziali del 4% e del 24%. In nessuno di quei casi si incassa di più.

## Tenere il prezzo per un anno

400 percorsi controllati da S105 a S156. Un prodotto Infezioni con scorta iniziale zero, fornitura esterna, soglia di prezzo al 120% e tetto di quota al 34%. Eventi e dilemmi rinviati per isolare la risposta al prezzo. Gli incassi sono al netto della trattenuta del fornitore. La tabella conta i mercati con l’incasso annuo più alto per ciascuna scelta.

| Quota iniziale | 85% | 100% | 120% | 160% |
| --- | ---: | ---: | ---: | ---: |
| 4% | 20 | 0 | 0 | 0 |
| 16% | 20 | 0 | 0 | 0 |
| 24% | 19 | 0 | 1 | 0 |
| 28% | 10 | 0 | 10 | 0 |
| 34% | 0 | 6 | 14 | 0 |

Partendo dal 28%, al mercato 42 conviene il 120% e al 745 l’85%. Lo sconto aiuta a conquistare quota finché c’è spazio per crescere. Rimane un limite economico. Al 34% con prezzo al 120% l’incasso mediano è 32,90 M€ in un anno. In WORLD.3b verificare il costo per arrivarci e l’effetto di più prodotti sulla stessa quota prima di stimare il profitto di una campagna.

[Rigenera i risultati](../../../scripts/world3a-economia.mjs). Le prove usano il motore su posizioni costruite per il confronto. Gli incassi dei prodotti sono separati dagli ordini dei clienti.
