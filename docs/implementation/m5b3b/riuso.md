# Conviene tenere aperto lo Studio per un anno?

[Primo rapporto](ritorno.md) · [Prova ripetibile](../../../scripts/m5b3b-riuso.mjs) · [Risultati per mercato](riuso.json) · 2 gennaio 2027

**Su dieci mercati, in tre lo Studio lascia più cassa dopo un anno.** Sono gli stessi tre sia richiamando l’analista sia usando il terzista. In sei mercati aumentano i ricavi commerciali, ma l’aumento copre l’investimento solo in parte. Il risultato riguarda una strategia che insegue l’incasso dei prossimi sei turni. I dati sulla domanda sono più precisi di quelli gratuiti e il giocatore può usarli anche per scegliere quando produrre.

| Rifornimento | Più cassa | Differenza mediana di cassa | Differenza media di cassa | Differenza media di quota |
| --- | ---: | ---: | ---: | ---: |
| Ritorno dell’analista | 3/10 | −166.373 € | −367.995 € | +1,29 punti |
| Terzista | 3/10 | −170.342 € | −255.217 € | +1,29 punti |

I segni indicano il valore con lo Studio meno quello con il solo segnale settimanale. Gli importi sono arrotondati all’euro e includono l’investimento. La cassa finale non attribuisce un valore alle scorte residue, agli strumenti o alla quota conservata.

## Perché due mercati divergono

- **Mercato 79.** Con l’analista di nuovo al lavoro lo Studio porta a scegliere il 100% nei primi cinque confronti. La strategia gratuita arriva al 130% nel sesto. A fine anno la quota è 7,34% contro 5,24%, con 22 vendite e 1.076.729 € di cassa in più per la partita con lo Studio.
- **Mercato 116.** Lo Studio spinge la strategia di incasso a scegliere subito il 100%. Il giocatore con il dato settimanale mantiene l’85% per i primi tre cicli. Nei primi sei turni di vendita incassa circa 133.000 € in meno, ma costruisce una clientela più ampia. A fine anno raggiunge il 10,90% di quota contro il 7,75% e vende 226 unità contro 165. La differenza di cassa a favore della strategia gratuita supera i 3,3 milioni. Questo caso pesa molto sulla media.

**Decisione di bilanciamento.** Tenere i costi di R7 e le scadenze per la prova stagionale. Nel prossimo collaudo confrontare esplicitamente la protezione della quota, l’uso di due prodotti e le scelte di riordino durante il picco. Verificare se il giocatore capisce già nella schermata di confronto che un prezzo più alto può rallentare la crescita. Un taglio al costo iniziale da solo non risolverebbe la perdita del mercato 116.

## Metodo e limiti

Dieci aperture riuscite identiche alla [prova breve](ritorno.md), sempre in Classica, Sintesi, Standard. Per ciascuna si provano due modi di rifornirsi, con e senza R7, per un totale di 40 percorsi. Le due condizioni produttive di uno stesso mercato non sono indipendenti. In tutti i casi lo Studio esiste e lo stipendio della ricercatrice è già pagato.

- L’acquisto di tecnologia e strumento precede la prima decisione. Si arriva al primo incarico con 157.000 € di investimento e 15 settimane di manutenzione, poi seguono 52 turni. Costo aggiuntivo complessivo di 203.900 € e 13 punti, salvo le conseguenze delle decisioni. Gli altri effetti di cassa comprendono per esempio il costo di un lotto aggiuntivo.
- Si eseguono sette cicli di una settimana di preparazione e sei osservazioni, poi si mantengono i prezzi per altre tre settimane. Il periodo annuale va da S174 a S226 nel mercato 42. Alla prima pubblicazione si richiama l’analista o si passa al partner e si mantiene la scelta. Le offerte di prezzo sono relative al listino di ciascuna copia, quindi possono divergere dopo la prima scelta.
- Si seleziona il prezzo che massimizza i ricavi stimati sulle unità già in magazzino più la copertura del terzista al 62%, se attiva. A parità si resta il più vicino possibile al listino corrente. La politica gratuita moltiplica per sei le richieste del turno imminente. Quella con R7 usa la stima centrale. Entrambe ignorano nella decisione i lotti che potrebbero essere rilasciati, i benefici futuri di quota e il valore di una linea libera. Il motore applica comunque i rispettivi effetti.
- Lo Studio serve un solo prodotto in questa prova. Il campione non consente di stimare quanto renda lo stesso Proiettore se usato su più prodotti.

Ripetere dalla radice del repository con `node scripts/m5b3b-riuso.mjs > docs/implementation/m5b3b/riuso.json`.
