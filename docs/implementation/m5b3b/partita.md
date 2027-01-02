# Scenari di mercato · Bastano 25 unità?

[Progetto M5b.3b](../M5b.3b.md) · [Partita riproducibile](../../../scripts/m5b3b-fixture.mjs) · 2 gennaio 2027

**Al prezzo dell’85% manca merce per tre richieste.** Salire al 100% basta per coprire le vendite delle sei settimane con le scorte esistenti. Ma c'è anche un lotto in attesa di controllo. Riportando Marco Vitale in laboratorio si può tenere il prezzo all’85%, servire tutti e guadagnare quota di mercato.

## Come si arriva alla scelta

Classica, Sintesi, Standard, mercato 42. Alla settimana 150 si lancia AUR-140, per le infezioni. Si fissa il prezzo all’85% e si finanziano Ideazione, Prototipi, Sviluppo prodotto e Monitoraggio. Alla settimana 155 Chiara Leone lavora nello Studio con i tre strumenti di base. L'azienda ha già 7.568.576 € in cassa. La prova misura una scelta commerciale in un'azienda avviata.

Si investono 115.000 € e 13 punti in Scenari di mercato. Alla settimana 159 si installano il Proiettore comparativo per 42.000 € e l'Archivio ipotesi facoltativo per 1.500 €. Il campus usa 11 dei 16 kW disponibili, uno in più. Alla settimana 174 si lascia libero l'analista Marco per mettere alla prova il caso di un rifornimento bloccato. Si chiede il confronto allo Studio con 29 unità in magazzino.

Mentre Chiara lavora al confronto, si vendono quattro unità. Quando arriva la stima alla settimana 175, restano **25 unità** e il prossimo lotto attende il rilascio. Per le settimane 176–181 lo Studio prevede 30 richieste al 70%, da 26 a 28 all’85% e da 24 a 25 al 100%. Solo il prezzo pieno copre tutta la fascia prevista con la merce disponibile.

## Cinque decisioni dalla stessa partita

| Decisione alla settimana 175 | Richieste | Vendite | Ricavi commerciali | Scorta finale | Quota finale |
| --- | ---: | ---: | ---: | ---: | ---: |
| Scendere al 70% | 30 | 25 | 1.457.245 € | 0 | 11,10% |
| Restare all’85% | 28 | 25 | 1.769.509 € | 0 | 11,24% |
| Salire al 100% | 24 | 24 | 1.998.504 € | 1 | 10,75% |
| Tenere l’85% e richiamare Marco | 28 | 28 | 1.981.850 € | 29 | 11,65% |
| Tenere l’85% e affidare le unità mancanti al terzista | 28 | 28 | 1.901.161 € | 0 | 11,65% |

Salire al 100% fa incassare **16.654 € in più** rispetto a tenere il prezzo all’85% e richiamare Marco. Riportare Marco in laboratorio lascia però 28 unità in più per le settimane successive e 0,90 punti di quota in più. Il lotto era già in corso e lo stipendio viene pagato in ogni caso. Al terzista servono solo le ultime tre unità, sulle quali all'azienda rimane il 62% del ricavo.

Il prezzo più basso attira due richieste in più rispetto all’85%. Con il rifornimento fermo, il magazzino si svuota prima. Alla fine si vendono le stesse 25 unità e si perde parte del vantaggio di quota. È per questo che il rapporto tiene separate le richieste dalle vendite.

## Ripetere la prova

Dalla radice del repository eseguire `node scripts/m5b3b-fixture.mjs`. La cartella predefinita è `test-results/m5b3b`. Il percorso prosegue la campagna di WORLD.3a con i comandi di gioco e salva le tappe prima della tecnologia (`start`), prima dell'ordine (`ready`), durante il lavoro (`before`) e alla consegna (`report`). I cinque finali della tabella sono `lower`, `after`, `higher`, `recovery` e `partner`.

A ogni turno del confronto si riapre il salvataggio, si controllano le previsioni originali e si confrontano richieste, vendite e incassi con i movimenti della settimana. La verifica al prezzo di partenza usa la quota effettiva di ciascuna settimana. Con il prezzo al 100% si registrano 24 richieste reali. Il rapporto ne calcola 26 al vecchio prezzo dell’85% con la quota rimasta al 10,75%. Mantenendo davvero il prezzo all’85% la quota cresce e le richieste arrivano a 28.
