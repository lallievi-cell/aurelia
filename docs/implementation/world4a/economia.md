# Inverno in Riviera · Quanto comprare e a chi dare la precedenza

2 gennaio 2027 · [WORLD.4a](../WORLD.4a.md) · [Risultati per mercato](simulazioni.json) · [Domanda dei prodotti](domanda.md)

**Guarderei prima quanti lotti devo ancora servire.** Con una linea pilota impegnata, sei unità comprate subito riducono la spesa per i materiali in tutti i 20 mercati provati. Quando si accettano soltanto nuove urgenze da un lotto, le stesse sei unità lasciano meno denaro a fine episodio in 11 mercati su 20. Le scorte avanzate restano utilizzabili.

## Quanto vale l’avviso

Il materiale base costa normalmente 7.800 €. Da S43 a S54 il prezzo invernale è 9.360 € negli otto inverni miti e 10.530 € nei dodici intensi. Vale il maggiore fra rincaro invernale e rincaro generale. In 18 mercati si sovrappongono per almeno una settimana. Il resoconto attribuisce all’inverno solo la differenza dovuta alla stagione sulle unità effettivamente acquistate.

Le colonne sono mediane sui 20 mercati a linea impegnata. Le due differenze sono calcolate prima per ogni partita rispetto ai soli acquisti automatici, poi riassunte. L’anticipo è la spesa aggiuntiva al momento della scelta. Il risparmio riguarda tutti i materiali pagati fra la scelta e S60, compreso l’anticipo.

| Scelta                   |  Anticipo | Scorte a S43 | Extra invernale | Risparmio materiali | Differenza di cassa a S60 |
| ------------------------ | --------: | -----------: | --------------: | ------------------: | ------------------------: |
| Solo acquisti automatici |       0 € |            0 |        10.140 € |                 0 € |                       0 € |
| Sei unità a S38          |  46.800 € |            3 |         5.460 € |           +10.920 € |                 +10.920 € |
| Tentativo a S42          |  46.800 € |            5 |             0 € |           +10.530 € |                 +10.530 € |
| Magazzino pieno a S38    | 288.600 € |           34 |             0 € |          −182.325 € |                −204.934 € |

- **Aspettare si può.** Nei 13 mercati in cui il prezzo resta favorevole fino a S42 si risparmiano altri 5.460 € mediani rispetto a S38. Negli altri sette il prezzo è già salito, il comando di preparazione si blocca e restano attivi gli acquisti automatici. Qui anticipare a S38 avrebbe risparmiato 17.160 € mediani, anche grazie al rincaro generale evitato.
- **Comprare 37 unità impegna la cassa.** A S60 ne avanzano 26 in mediana. Se si attribuiscono 7.800 € a ogni unità residua, il vantaggio mediano sui materiali consumati è 19.110 €. È un confronto a prezzo base, senza rivendita. In gioco gli acquisti possono spostare anche una promozione aziendale. Nel mercato 42 il premio da 100.000 € arriva a S48 con gli acquisti automatici, mentre a magazzino pieno manca ancora a S60.
- **Lasciare la linea disponibile cambia la scelta.** In una seconda prova si completano le commesse in corso a S38 e si accettano soltanto urgenze da un lotto. Il volume mediano scende a 3,5 lotti nel periodo S43–59. Rispetto agli acquisti automatici con la stessa selezione, la scorta a S38 lascia 4.095 € in meno a S60 e un’unità residua in mediana. Nel mercato 338 rimangono cinque unità e 39.000 € in meno in cassa.

## Quando cambiare ordine

Dopo la preparazione a S38, in cinque mercati arriva un’urgenza firmabile mentre si lavora su almeno tre lotti per Nara e ne restano almeno due. Si prova la prima occasione utile per mercato fra S43 e S54. Si firma la stessa urgenza e si confrontano due programmi fino alla fine delle commesse, senza accettarne altre. Le date indicano la consegna dell’ultimo lotto, prima Nara e poi il secondo cliente. Le penali sono quelle registrate nei conti settimanali.

| Mercato e firma | Cliente urgente | Scadenze  | In coda   | Dopo il lotto corrente | Penali in coda → con cambio |
| --------------- | --------------- | --------- | --------- | ---------------------- | --------------------------: |
| 190 · S49       | Lumen           | S60 / S52 | S53 / S58 | S62 / S54              |       152.037 € → 152.037 € |
| 227 · S50       | Quill           | S61 / S55 | S57 / S59 | S60 / S53              |              49.340 € → 0 € |
| 264 · S46       | Quill           | S56 / S52 | S51 / S55 | S59 / S53              |         71.852 € → 71.852 € |
| 597 · S44       | Oster           | S55 / S51 | S48 / S52 | S52 / S49              |              92.155 € → 0 € |
| 634 · S43       | Ilex            | S49 / S50 | S46 / S49 | S50 / S48              |              0 € → 64.954 € |

Nel **227**, Biologici in Sfida, dare la precedenza a Quill salva entrambe le scadenze. Un acquisto cade però durante il rincaro generale e costa 1.330 € in più sugli altri materiali. A S60 la cassa è 2.240.720 € contro 2.192.710 €, un vantaggio di 48.010 €. Il bilancio invernale indica 7 lotti puntuali su 7 con il cambio e 7 su 8 senza. L’ultimo lotto di Nara arriva a S60 con il cambio, ancora puntuale ma oltre la finestra S43–59.

Nel **634** le consegne erano già possibili in sequenza. Anticipare Ilex di una settimana fa scattare la penale con Nara. Nel **190** e nel **264** il cambio lascia l’urgenza in ritardo e compromette anche la promessa iniziale. Prima di firmare conviene controllare entrambe le date.

## Ripetere la prova

Dalla radice del repository, `node scripts/world4a-economia.mjs` stampa il confronto in JSON. `node scripts/world4a-fixture.mjs` ricrea in `test-results/world4a` gli stati del mercato 227 per il browser. Si può specificare un’altra cartella come primo argomento. Il file `rush.json` precede la firma di Quill, `accepted.json` e `switched.json` conservano le due decisioni, `late.json` e `after.json` i rispettivi esiti.

I 20 mercati riprendono il [campione M5b.3a](../m5b3a/economia.json), cinque per ogni combinazione di Sintesi o Biologici e Standard o Sfida. Le partite iniziano in Classica con lo stesso nome e gli stessi comandi di apertura. Si migliora la velocità dopo la prima consegna. Si firma a linea libera, prima per numero di lotti e poi per compenso, fra le offerte pilota disponibili e realizzabili. Niente prestiti, nuove costruzioni o prodotti propri. Gli imprevisti usano la gestione abituale della [prova ECO.1a](../../../scripts/eco1a-fixture.mjs).

Si riparte dallo stesso salvataggio a S38 e si ricarica a S54. Il confronto verifica commesse, scadenze, date di consegna, puntualità e stato del generatore casuale a parità di politica commerciale. Con la linea impegnata le quattro strategie producono ciascuna 155 consegne fra S43 e S59, di cui cinque in ritardo. I conteggi sono per lotto. La cassa finale comprende anche S60. Nel JSON `materialDelta` isola la differenza nelle spese per materiali, `otherDelta` riporta le altre variazioni di cassa e `materialDeltaAtBase` valorizza la differenza di scorte al prezzo base.

Sono percorsi simulati su un solo impianto con liquidità iniziale abbondante. Con due linee, vendite proprie o nuove assunzioni cambiano sia i consumi sia il valore di avere cassa disponibile. Le cinque sovrapposizioni mostrano decisioni possibili in partita. Il loro numero dipende dalla strategia di firma.
