# UX8.5 · Un brevetto, due scelte

## Regole e criteri prima della prova

Dallo stesso salvataggio ottenuto giocando, cedere il progetto per un incasso immediato oppure investire fino alla vendita. Nel primo caso controllare l’importo accreditato, la chiusura del progetto e l’assenza di vendite proprie. Nel secondo verificare un lancio, una consegna interna e una vendita che usi davvero la produzione del campus. Confrontare cassa, settimane e costi sullo stesso orizzonte.

Usare i comandi del gioco, lasciare che siano gli ordini a finanziare la crescita, rispettare la pausa prima di ogni decisione. Controllare scorte e conti a ogni turno. Rilevare anche eventuali insuccessi. La [verifica generale](UX8.5.md) distingue la prova del motore dalla comprensione della scelta nel pannello Ricerca. Nessun campo nuovo e nessuna migrazione dei salvataggi.

## Come ripetere la prova

Dalla radice del repository, con le dipendenze installate, eseguire uno di questi comandi.

```sh
# Due progetti successivi e quattro salvataggi per la verifica nel browser
node scripts/ux85-paired.mjs --quick --second --saves /tmp/aurelia-ux85

# Tutte le coppie, una riga JSON per confronto
node scripts/ux85-paired.mjs
```

Con `--saves` usare una cartella di prova. Il comando scrive o sostituisce `patent.json`, `approved.json` e `stock.json` per «Aurelia 42», indirizzo Sintesi. Con `--second` aggiunge `second-approved.json`. Senza `--saves` il test non salva file.

## Metodo

Partite in difficoltà Classica, campus esteso. Il gioco ricava i semi dal nome dell’azienda e dall’indirizzo. I suffissi 42, 79, 116, 153, 190 e 227 sono parte del nome «Aurelia …». Si provano entrambi gli indirizzi con lo stesso progetto di chimica per «Infezioni». La differenza fra gli indirizzi riguarda l’azienda. La prova non copre la ricerca di un prodotto biologico.

- Si apre la linea iniziale tramite `setupPilot`. Si accettano al massimo due lavori in coda, dando precedenza al primo ordine e poi al margine previsto. La prima consegna finanzia il miglioramento della velocità. Se un concorrente cerca di assumere un dipendente, si fa una controfferta. Per gli altri eventi si sceglie l’opzione meno cara.
- Si investe in energia, ricerca, qualità e capacità produttiva. Prima di aprire il progetto si raccolgono più di 6,1 milioni di euro e almeno 130 punti scienza. È una scelta prudente del test, senza implicazioni sulla soglia minima per giocare. Si paga la ricerca mirata del personale, si rivendono stanze e attrezzature inutilizzate ai valori del gioco e si continua a pagare il personale.
- Appena ottenuto il brevetto in fase I, con le licenze già sbloccate, si serializza la partita. Due caricamenti indipendenti devono produrre stati identici e conservare cassa e stato del generatore casuale. Il primo cede subito il progetto. Il secondo prosegue fino all’esito della valutazione o al fallimento, senza ricaricare per migliorare il risultato. Dopo il lancio sceglie la produzione interna anche se una linea temporaneamente ferma ha suggerito il terzista.
- Entrambe le partite continuano ad accettare ordini con gli stessi criteri per 52 settimane dal brevetto, restando entro la settimana 260. Cambiando le decisioni possono cambiare gli eventi e i ricavi dei clienti. La differenza fra le casse comprende tutte le operazioni dell’azienda. Non misura da sola il rendimento del progetto.

Il test arresta la simulazione se un comando è respinto, se passa una settimana con una decisione obbligatoria ancora aperta, se si finisce in rosso o se il saldo finale della settimana diverge dal registro. Una consegna per il proprio prodotto aumenta le scorte senza generare un pagamento da cliente. Il test controlla a ogni settimana il saldo delle unità e richiede un incasso dopo aver superato la dotazione iniziale.

## Partita da verificare nel browser

I primi tre file permettono di riprendere la stessa partita in momenti diversi. Per una prova con una persona alla prima partita, prima di dare suggerimenti chiederle quale strada sceglierebbe e perché. Annotare se distingue spontaneamente l’incasso certo dalle spese previste e se sa dire cosa succederà alle scorte. Le cifre sotto servono a chi osserva.

| File | Settimana | Cassa | Cosa deve poter capire il giocatore |
| --- | ---: | ---: | --- |
| `patent.json` | 119 | 6.207.363 € | Quanto incasso adesso se cedo il progetto? Cosa devo ancora pagare e cosa rischio se continuo? |
| `approved.json` | 150 | 7.400.704 € | Posso iniziare a vendere. Come farò a rifornire il mercato? |
| `stock.json` | 159 | 9.759.228 € | Quante unità ho venduto questa settimana? Quante me ne restano? |

La licenza accredita 517.500 € una volta sola. Dopo 26 settimane la cassa è di 8.489.027 € con la licenza e 6.666.613 € se si prosegue. In questa seconda partita si spendono 1.580.000 € per le fasi successive e 540.000 € per le tecnologie mancanti. La voce ricerca arriva così a 2.120.000 €, oltre alle spese per stanze, attrezzature e personale.

Alla settimana 159 le 16 unità iniziali più 32 prodotte, meno 18 vendute, ne lasciano 30. Le due unità vendute in quella settimana portano 207.900 €. A 52 settimane dal brevetto le unità prodotte sono 64, quelle vendute 46 e il ricavo dalle vendite proprie ammonta a 4.615.380 €. Le commesse dei clienti hanno fruttato altri 9.397.769 € in questa partita e 9.767.885 € in quella con licenza.

## Risultati per coppia

Le settimane sono assolute. La colonna «Oltre scorta» indica la prima settimana in cui le vendite cumulative superano la dotazione di lancio. Le due casse sono rilevate esattamente 52 settimane dopo la scelta, anche se il progetto è fallito. Valori monetari in euro.

| Indirizzo e suffisso | Brevetto | Licenza | Lancio | Oltre scorta | Unità vendute | Cassa se cedo | Cassa se continuo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sintesi 42 | 119 | 517.500 | 150 | 159 | 46 | 10.261.104 | 12.775.769 |
| Sintesi 79 | 133 | 562.500 | 163 | 172 | 44 | 10.413.580 | 13.411.432 |
| Sintesi 116 | 118 | 562.500 | 149 | 158 | 42 | 11.295.847 | 13.679.678 |
| Sintesi 153 | 123 | 562.500 | 153 | 162 | 56 | 11.099.540 | 14.602.552 |
| Sintesi 190 | 133 | 427.500 | 163 | 172 | 44 | 11.236.918 | 13.084.146 |
| Sintesi 227 | 133 | 562.500 | 164 | 171 | 58 | 11.076.585 | 14.563.661 |
| Biologici 42 | 118 | 562.500 | 149 | 158 | 44 | 10.484.728 | 12.812.515 |
| Biologici 79 | 133 | 562.500 | Fallito | – | 0 | 11.043.251 | 9.983.111 |
| Biologici 116 | 133 | 562.500 | 164 | 171 | 58 | 11.627.075 | 14.486.615 |
| Biologici 153 | 133 | 427.500 | 164 | 171 | 58 | 10.979.945 | 14.318.424 |
| Biologici 190 | 133 | 562.500 | 164 | 171 | 58 | 11.503.273 | 13.909.989 |
| Biologici 227 | 121 | 472.500 | 152 | 161 | 42 | 10.567.400 | 13.312.152 |

A 26 settimane dalla scelta la licenza lascia più cassa in tutte le 12 coppie, con uno scarto fra 1.102.380 e 2.194.104 €. A 52 settimane dalla scelta gli 11 progetti lanciati superano la licenza di un importo fra 1.847.228 e 3.503.012 €. Ciascuno degli 11 prodotti riceve due o tre lotti interni, cioè 64 o 96 unità in più rispetto alle 16 iniziali. Le vendite vanno da 42 a 58 unità per prodotto.

In Biologici 79 lo studio si ferma, la ricerca dopo il brevetto costa 347.000 € e la cassa finale è inferiore di 1.060.140 €. Non ci sono vendite di un prodotto fallito.

## Cosa cambia nella lettura della scelta

Il confronto è sensibile al tempo. Anche un progetto che avrà successo può lasciare l’azienda con meno liquidità per molti turni. Conviene mostrare insieme l’incasso certo della licenza, le spese ancora da sostenere e il rischio di non vendere mai. Dopo l’approvazione conta distinguere le unità disponibili subito da quelle da produrre.

Si può arrivare a vendere ciò che si produce nel campus. Anche l’azienda il cui progetto è fallito ha evitato di andare in rosso. La prova usa una singola politica di gestione con una riserva elevata. Dodici casi di gioco non bastano per stimare la probabilità di riuscita, fissare una riserva consigliata o cambiare premi e costi. Per verificare la comprensione serve ancora osservare giocatori alle prese con la scelta.

## Una terza scelta per Aurelia 42 · potenziare la linea

Con `node scripts/ux85-paired.mjs --quick --lines` il test riapre una terza copia del brevetto della settimana 119. L’azienda cede il progetto per 517.500 €, libera la stanza di fase I come nel primo percorso e investe nel Locale pilota. La Cappa costa 20.000 €, i passaggi ai livelli 2 e 3 costano 90.000 e 180.000 €. Si pagano subito 290.000 € e poi 2.400 € in più a settimana per mantenere la stanza. Restano gli stessi operatori e gli stessi criteri per scegliere le commesse.

| Fra le settimane 119 e 171 | Licenza | Licenza e linea | Sviluppo e vendite |
| --- | ---: | ---: | ---: |
| Lotti consegnati ai clienti | 43 | 43 | 42 |
| Ricavi da clienti | 9.767.885 € | 9.194.078 € | 9.397.769 € |
| Ricavo medio per lotto cliente | 227.160 € | 213.816 € | 223.756 € |
| Vendite del prodotto proprio | 0 € | 0 € | 4.615.380 € |
| Investimenti in stanze e attrezzature | 0 € | 290.000 € | 950.000 € |
| Ricerca e tecnologie | 0 € | 0 € | 2.120.000 € |
| Premi obiettivi | 100.000 € | 0 € | 3.020.000 € |
| Cassa finale | 10.261.104 € | 9.277.057 € | 12.775.769 € |

La linea più veloce consegna lo stesso numero di lotti nel periodo. Gli ordini effettivi cambiano e rendono 573.807 € in meno. Si aggiungono 290.000 € di investimento, 124.800 € di mantenimento e 100.000 € di premi in meno. Il risparmio di 104.560 € sui materiali riduce lo scarto finale a 984.047 € rispetto alla sola licenza. Prima di suggerire il potenziamento vale la pena verificare se ci sono ordini che aspettano proprio quella linea.

Anche i premi cambiano il confronto con il lancio. La cassa supera la licenza semplice di 2.514.665 €, ma la differenza nei premi raggiunge 2.920.000 €. Sottraendo i premi dai saldi osservati si ottengono 9.755.769 € per il lancio e 10.161.104 € per la licenza semplice. È una lettura contabile della stessa simulazione. Per misurare come cambierebbe la partita senza premi servirebbe una prova separata.

Le righe della tabella evidenziano le differenze principali. Il campo `ledgerByKind` riporta anche paghe, formazione, materiali, spese ordinarie, eventi e rivendite. Lo script verifica che ogni cassa finale corrisponda ai 6.207.363 € iniziali più tutti i movimenti successivi alla scelta.

## Secondo brevetto · cosa rimane dopo i premi

Con `node scripts/ux85-paired.mjs --quick --second` la partita prosegue dalla settimana 171 dopo il primo lancio di Aurelia 42. AUR-140 resta in vendita. L’azienda avvia AUR-141 nello stesso settore e riutilizza tecnologie, personale e ufficio regolatorio. Alla settimana 192 ha il secondo brevetto e 18.166.882 € in cassa. Da lì il test ripete il confronto per altre 52 settimane.

| Dal secondo brevetto | Cedo AUR-141 | Lancio AUR-141 |
| --- | ---: | ---: |
| Licenza immediata | 562.500 € | 0 € |
| Cassa dopo 26 settimane | 23.804.712 € | 20.512.923 € |
| Premi obiettivi nel periodo | 0 € | 0 € |
| Ricavi ordini clienti | 9.290.637 € | 7.876.969 € |
| Ricavi AUR-140 | 7.335.900 € | 11.511.720 € |
| Ricavi AUR-141 | 0 € | 6.343.920 € |
| Cassa dopo 52 settimane | 28.427.649 € | 34.202.441 € |

Il secondo prodotto entra in commercio alla settimana 223. Supera le 16 unità iniziali alla 229 e chiude alla 244 con 96 unità prodotte, 80 vendute e 32 rimaste. La ricerca dopo il brevetto costa 1.580.000 €. I movimenti di vendita sono privi di codice prodotto. Il test li abbina alle vendite nell’ordine usato dal motore, esclude i prodotti con zero unità vendute e verifica ogni settimana il numero di accrediti e a fine periodo la somma.

Il vantaggio di cassa di 5.774.792 € comprende 4.175.820 € di ricavi aggiuntivi **sul primo prodotto**. Al secondo lancio la quota di mercato passa dal 4% all’11% e il gioco usa la quota aziendale per ogni prodotto. Possono inoltre variare gli eventi e gli ordini. In UX8.7 conviene misurare su altri semi quanto questo effetto amplifichi i ricavi, soprattutto fra prodotti nello stesso settore. I premi del primo progetto restano nella cassa di partenza di entrambi i percorsi.

Con `--quick --second --saves test-results/ux85/saves` si salva anche `second-approved.json`. [Il percorso mobile](../../scripts/ux85-browser.mjs) apre questo progetto, legge la quota prevista e confronta la cifra con quella ottenuta subito dopo il lancio.

![Secondo lancio alla settimana 223, quota di mercato prevista dal 4% all’11%](ux8/ux85-secondo-farmaco.webp)
