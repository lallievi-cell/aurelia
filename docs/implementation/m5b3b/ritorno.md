# Il primo confronto ripaga il Proiettore?

[Scenari di mercato](../M5b.3b.md) · [Campagna 42](partita.md) · [Previsioni su 20 mercati](economia.md) · [Dati delle 10 coppie](ritorno.json) · 2 gennaio 2027

**In nessuna delle dieci campagne il primo rapporto recupera l’investimento.** Dopo le sei settimane osservate, i ricavi aggiuntivi sono in media 30.819 € e la cassa resta sotto di 141.581 €. Nel mercato migliore mancano ancora 18.348 €. In sei campagne il segnale settimanale porta allo stesso prezzo dello Studio. Negli altri quattro casi si passa dall’85% al 100%, con tre guadagni e una perdita. Ogni volta la quota finale scende di 0,90 punti rispetto all’alternativa.

Questi risultati suggeriscono di comprare il Proiettore quando si prevede di riutilizzarlo. Prima di abbassare il prezzo misurerei quanto rende un secondo confronto su un prodotto diverso. Il valore delle scorte rimaste, della quota ceduta e della tecnologia disponibile per le decisioni successive resta fuori dal saldo di cassa.

## Quanto costa la prima decisione

Si parte dallo stesso salvataggio con un prodotto sul mercato, uno Studio già operativo e una ricercatrice già assunta. Una copia compra Scenari di mercato per 115.000 € e 13 punti, poi il Proiettore per 42.000 €. L’altra tiene il denaro e usa il dato settimanale. Il confronto esclude l’Archivio facoltativo da 1.500 €.

Nel percorso della [partita 42](partita.md), la ricerca parte a S155 e lo strumento entra in funzione a S159. Restano 15 settimane fino all’ordine a S174, una di lavoro e sei di osservazione. I 22 turni di manutenzione costano 15.400 €. Alla fine di S181 si devono quindi recuperare **172.400 €**, inclusi i 157.000 € iniziali. Installarlo appena prima dell’ordine farebbe risparmiare 10.500 € di manutenzione a parità di tutto il resto. È una stima contabile, il diverso calendario degli acquisti non è stato simulato.

Entrambi i percorsi scelgono il 100%, vendono 24 unità su 25 e incassano 1.998.504 €. Con lo Studio restano 11.762.254 € contro 11.934.654 € in cassa.

### Quanto vale la settimana delle persone

- **Chiara Leone, ricercatrice.** I 13.690 € di stipendio settimanale sono già pagati in entrambe le copie. In questa partita il laboratorio di ricerca era stato venduto. In una prova separata a S174 si ricostruisce il laboratorio con il banco in entrambe le copie per 130.000 € ciascuna. Una assegna Chiara al rapporto, l’altra al laboratorio. Alla settimana successiva la seconda guadagna 2,3 punti di conoscenza in più. La cassa è identica. Questi punti si aggiungono ai 13 di ricerca solo se il laboratorio alternativo è disponibile.
- **Marco Vitale, analista.** Anche i suoi 9.259 € settimanali restano a carico dell’azienda. Senza acquistare la tecnologia, mantenendo il prezzo all’85% e riportandolo al controllo a S175 si vendono 28 unità anziché 25, con 212.341 € in più. Esattamente lo stesso recupero è possibile con il Proiettore. Il beneficio viene dalla disponibilità del lotto. Lo Studio può aiutare a individuare la carenza, ma lascia libero l’analista.

## Sei settimane dalla consegna del rapporto

Le ultime due colonne sottraggono il risultato ottenuto con il dato settimanale a quello con lo Studio. La differenza di cassa comprende l’acquisto e tutta la manutenzione. In ogni coppia ricavi commerciali e costi del Proiettore spiegano esattamente lo scarto di cassa.

| Mercato | Rapporto | Scorte | Prezzo dal dato settimanale | Prezzo dallo Studio | Ricavi in più | Cassa in più |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | S175 | 25 | 100% | 100% | 0 € | −172.400 € |
| 79 | S189 | 33 | 100% | 100% | 0 € | −172.400 € |
| 116 | S179 | 33 | 85% | 100% | +133.236 € | −39.164 € |
| 153 | S188 | 42 | 100% | 100% | 0 € | −172.400 € |
| 190 | S184 | 25 | 85% | 100% | +154.052 € | −18.348 € |
| 227 | S183 | 34 | 100% | 100% | 0 € | −172.400 € |
| 264 | S180 | 39 | 85% | 100% | −33.306 € | −205.706 € |
| 338 | S202 | 34 | 100% | 100% | 0 € | −172.400 € |
| 375 | S199 | 33 | 85% | 85% | 0 € | −172.400 € |
| 412 | S189 | 0 | 85% | 100% | +54.210 € | −118.190 € |

Il mercato 412 ha un terzista attivo. A magazzino vuoto le due copie vendono rispettivamente 27 e 24 unità, trattenendo il 62% degli incassi.

## Come si ripete

Il [programma di confronto](../../../scripts/m5b3b-ritorno.mjs) apre una campagna alla volta in Classica, Sintesi, Standard. Segue l’ordine dei mercati della prova sulle previsioni fino ai primi dieci lanci riusciti. Il mercato 301 si ferma prima del lancio. Tutti gli acquisti, i cambi di prezzo e le assegnazioni passano dai comandi di gioco. La procedura non modifica i salvataggi.

Si lancia all’85%. In ogni coppia si segue lo stesso calendario relativo al finanziamento. Si lascia l’analista senza incarico al momento dell’ordine in entrambe le copie per misurare la scelta con scorte limitate. Alla consegna si controllano quota, scorta, stato del generatore casuale e differenza di cassa. La partita 42 riproduce anche lo stesso rapporto del percorso con Archivio.

Fra 70%, 85% e 100% si sceglie una sola volta il prezzo col ricavo stimato più alto. A parità si preferisce il più vicino all’85%. Nella copia senza acquisto si proiettano su sei settimane le richieste del prossimo turno, nell’altra si usa la stima centrale dello Studio. In entrambe si moltiplicano le unità disponibili per il ricavo unitario corrente a quel prezzo, contando anche la quota spettante per eventuali forniture esterne. Si osservano poi sei turni reali. La regola misura l’incasso commerciale sul breve periodo. Cambiare prezzo ogni settimana, riattivare il controllo o dare priorità alla quota può produrre scelte diverse.

Dalla radice del repository si rigenerano i risultati con `node scripts/m5b3b-ritorno.mjs > docs/implementation/m5b3b/ritorno.json`.
