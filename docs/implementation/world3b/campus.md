# Quando si ripaga il secondo prodotto?

Nella partita 42 il secondo prodotto recupera l’investimento in **76 settimane** tenendo entrambi a prezzo pieno. Servono **80 settimane** se il primo è già scontato all’85%. Il confronto parte dalla prima spesa e include il lavoro che il campus continua a fare per i clienti. In entrambi i casi il secondo lancio conviene entro S260. Con lo sconto il vantaggio cresce più lentamente dopo la scadenza del secondo brevetto.

## Quanto cambia rispetto a tenere solo il primo prodotto

| Prezzo di AUR-140 e AUR-141 | Regole di vendita | Prima settimana di rientro stabile | Saldo aggiuntivo a S260 | Saldo aggiuntivo a S312 |
| --- | --- | ---: | ---: | ---: |
| 100% e 100% | Salvataggio 3a | S232 | +12.812.399 € | +32.711.975 € |
| 100% e 100% | Nuova partita 3b | S247 | +2.754.921 € | +9.944.031 € |
| 85% e 100% | Salvataggio 3a | S232 | +18.265.971 € | +39.411.788 € |
| 85% e 100% | Nuova partita 3b | S251 | +1.047.708 € | +2.505.004 € |

Il saldo dell’attività include vendite, licenze, pagamenti dei clienti, costi operativi e investimenti al netto delle rivendite. Si sottrae quanto ottenuto tenendo solo il primo prodotto **allo stesso prezzo**. Si escludono premi, contributi ed eventi straordinari. Il rientro stabile è il primo saldo di fine settimana dopo il lancio che rimane almeno a zero fino a S312. Il registro verifica anche tutti i movimenti di cassa.

La valutazione commerciale usa la quota complessiva una volta sola. Con due prodotti e l’11% di quota, prima del moltiplicatore di reputazione, il valore commerciale passa da 260,26 milioni di euro nelle partite precedenti a 130,13 milioni nelle nuove. A parità di vendite con le regole 3b, correggere la sola valutazione evita un premio di 2 milioni di euro entro S312 nella prova a prezzo pieno.

**Perché separare i premi?** A prezzo misto la cassa del campus con due prodotti supera l’altra già a S236 grazie a 2 milioni di premi in più. A S244 la cassa è avanti di 887.076 €, ma per ripagare l’investimento con l’attività mancano ancora 1.112.924 €.

## Le alternative nella nuova partita

| Prezzo del primo | Strategia | Cassa S260 | Lotti per clienti da S171 a S260 | Quota S260 | Cassa S312 |
| --- | --- | ---: | ---: | ---: | ---: |
| 100% | Tenere solo il primo | 28.482.459 € | 72 | 4% | 36.115.282 € |
| 100% | Cedere il secondo brevetto | 28.188.862 € | 73 | 4% | 36.710.201 € |
| 100% | Lanciare entrambi | 31.237.380 € | 68 | 11% | 46.059.313 € |
| 85% | Tenere solo il primo | 41.340.128 € | 65 | 17,35% | 73.176.677 € |
| 85% | Cedere il secondo brevetto | 40.718.392 € | 65 | 17,35% | 70.193.567 € |
| 85% | Lanciare entrambi | 44.387.836 € | 64 | 21,54% | 75.681.681 € |

- A S260, con lo sconto, il nuovo prodotto ha già venduto 118 unità per 9.825.978 €. Il primo è sceso da 370 a 310 vendite. Per valutare il lancio occorre sottrarre anche gli incassi persi sul primo prodotto, le spese aggiuntive e il valore delle commesse sacrificate.
- A S270, alla scadenza del secondo brevetto, il vantaggio a prezzo misto è di 2.236.321 €. A S312 è di 2.505.004 €, con una quota del 22,62% contro il 24,76% di chi ha continuato a scontare l’unico prodotto. Nel frattempo quel campus ha perso cinque richieste, quello con due prodotti nessuna.
- Cedere il brevetto rende subito 562.500 €. Nel confronto a prezzo pieno, chi lo cede supera chi rinuncia al progetto a S312 grazie alle commesse dei clienti. La sola licenza lascia scoperti 856.300 € fra ricerca, acquisti netti e costi fissi aggiuntivi.

## Metodo e limiti

La [partita Classica 42](../../../scripts/world3a-fixture.mjs) riapre a S171 con AUR-140 in Infezioni, 12.010.538 € e quota del 7%. In ogni confronto si tengono fino a due lavori in coda, dando precedenza al margine atteso fra i contratti pilota e standard possibili. Si usa la stessa linea interna per i prodotti. Nessun finanziamento, ricaricamento per cambiare esito o modifica delle risorse. Ogni settimana il controllo confronta le ricevute dei prodotti con gli incassi del campus.

A S171 si spendono 200.000 € per ripartire con la ricerca in Infezioni. A S192 si cede il brevetto o si prosegue. A S222 viene lanciato AUR-141 al 100%. Arrivare al lancio costa in totale 2.180.000 € di ricerca e 915.000 € di acquisti netti, incluse le spese iniziali. Con i maggiori costi fissi il divario sul solo progetto arriva a 4.099.800 € a S222. Rispetto alla cessione, il lancio recupera il divario dell’attività a S244 a prezzo pieno e a S248 a prezzo misto.

Un’unica partita con personale già formato e due progetti riusciti misura un percorso possibile. Cambiando scelte possono cambiare anche eventi, commesse e guasti. In questa prova lo sconto sull’unico prodotto rende più di due lanci a prezzo pieno. Prima di aumentare i costi fissi conviene ripetere il confronto con meno liquidità iniziale, altri mercati, prezzi su entrambi i prodotti e progetti falliti.

## Riproduzione

Lo [script](../../../scripts/world3b-campus.mjs) senza argomenti ripete le sei strategie correnti. Per ricreare anche il [confronto storico completo](campus.json), produrre il salvataggio da una copia separata di WORLD.3a alla revisione `492a2fd` con le dipendenze installate.

```sh
# Nella copia 3a
node scripts/world3a-fixture.mjs /tmp/aurelia-world3a 42

# Nella copia 3b
node scripts/world3b-campus.mjs /tmp/aurelia-world3a/stock.json > /tmp/campus.json
cmp /tmp/campus.json docs/implementation/world3b/campus.json
```

Lo script confronta i salvataggi iniziali campo per campo, escluse le due aggiunte di 3b, e verifica che i quattro percorsi con un solo prodotto diano gli stessi risultati fino a S260, quando tutte le richieste sono state servite. In seguito anche i percorsi con un solo prodotto possono divergere. Nella nuova partita lo sconto aiuta a guadagnare quota in proporzione alle richieste servite e si perde quota anche quando si soddisfa solo una parte degli ordini. Nel JSON `project` isola prodotti, licenze, ricerca, investimenti netti e costi fissi. `business` aggiunge commesse e costi variabili dell’intero campus, compresi i materiali comuni. `cash` comprende anche le voci straordinarie.
