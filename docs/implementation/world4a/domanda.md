# Inverno in Riviera · La domanda e lo Studio

2 gennaio 2027 · [WORLD.4a](../WORLD.4a.md) · [Prove sul mercato](../../../scripts/world4a-demand.test.mjs)

## Prima dell’intervento

Per ogni prodotto di Respiratorio o Infezioni il giocatore può controllare il segnale gratuito della prossima settimana. Col Proiettore può anche confrontare tre prezzi sulle sei settimane del rapporto. Una previsione avviata prima dell’avviso conserva le ipotesi del giorno di lavoro, anche se l’inverno si annuncia alla consegna.

Il ciclo ordinario esiste già. Fra S53 e S65 sale a +24% a S59 e poi si esaurisce. L’episodio aggiunge una spinta da S43 a S59, senza contare due volte il ciclo o l’emergenza respiratoria. Fuori dalle aree coinvolte domanda e storico restano invariati. Il segnale conserva le ultime otto osservazioni anche dopo il rientro. Senza episodio annunciato il calcolo resta quello della versione precedente.

Verificare sul motore il segnale in crescita, il rientro, un’emergenza sovrapposta, la riapertura della partita al picco, le scorte esaurite e la separazione fra stime emesse prima e dopo l’avviso. Il modello di previsione deve ricevere soltanto informazioni pubbliche, senza leggere il seme di mercato o la sequenza futura.

## Come leggere il picco

La spinta dell’inverno raggiunge 22 punti negli anni miti e 34 negli anni rigidi. Con un mercato in calo recupera prima lo svantaggio. Per esempio, se l’indice è a 92 e la spinta vale 14, si arriva a 106. Se invece l’indice è già a 120, quei 14 punti non lo portano a 134. Il motore conserva l’effetto maggiore e mantiene il limite di 140 anche quando c’è un’emergenza respiratoria. A S59 il ciclo ordinario è più forte della coda stagionale. Le ultime richieste possono quindi ancora salire mentre l’episodio si esaurisce.

Lo [Studio](../../../src/tycoon/engine/marketStudy.ts) conosce la settimana dell’avviso e l’intensità annunciata. Se l’indice visibile nasconde un andamento locale positivo, più andamenti rimangono possibili. Lo Studio considera quell’incertezza e riapre la fascia quando il ciclo cambia. La lettura del [mercato](../../../src/tycoon/engine/areaDemand.ts) non passa allo Studio il seme né il ciclo successivo.

## Riscontri sul motore

Eseguire `node --test scripts/world4a-demand.test.mjs`. I cinque casi comprendono la precisione su 20 mercati, i dati delle sei aree estranee all’inverno, lo storico al rientro, il limite in emergenza, le scorte vuote e un percorso in campagna.

### Quanto aiuta lo Studio

Il mercato 29 e il 31 mostrano lo stesso avviso e lo stesso storico a S39 per Respiratorio. Lo Studio restituisce le stesse fasce. A S46 l’indice effettivo è 127 nel primo e 97 nel secondo. La previsione conserva l’incertezza sul cambio di ciclo.

Errore assoluto medio in unità richieste su sei settimane. La base è la stima semplice calcolata per tutti e tre i listini. La colonna «Settimana × 6» ripete la prima richiesta leggibile all’uscita del rapporto. La larghezza è la distanza media fra i due estremi dello Studio.

| Inverno             | Confronti | Base | Settimana × 6 | Studio | Larghezza |
| ------------------- | --------: | ---: | ------------: | -----: | --------: |
| Mite                |     1.056 | 3,87 |          2,99 |   1,23 |      5,10 |
| Rigido              |     1.584 | 4,17 |          4,09 |   1,08 |      4,79 |
| Mite ed emergenza   |     4.752 | 3,91 |          3,57 |   1,54 |      5,14 |
| Rigido ed emergenza |     7.128 | 4,19 |          4,20 |   1,29 |      4,82 |

Tutte le 14.520 somme di richieste sono rientrate negli intervalli in questa prova controllata. I confronti riguardano le 22 date di avvio da S38 a S59, prezzi al 90%, 105% e 120%, un prodotto con brevetto valido, quota stabile del 24% e disponibilità piena. Per Respiratorio si ripetono le prove con un’emergenza già annunciata che termina fra 0 e 8 settimane. Queste ripetizioni verificano le sovrapposizioni e non rappresentano la frequenza degli eventi in campagna. Le finestre si sovrappongono e non includono sorprese successive all’ordine. Un imprevisto o una carenza possono cambiare il risultato.

### Un prodotto seguito in partita

Nel mercato 42 il percorso [di lancio](../../../scripts/m5b3b-ritorno.mjs) porta AUR-140 sul mercato e permette di attrezzare lo Studio con le normali azioni di gioco. Il confronto ordinato a S193 arriva a S194 con le vecchie ipotesi, proprio quando viene annunciato un inverno rigido. Le stime ordinate a S200 e S207 includono il nuovo avviso. Per ognuno dei tre rapporti sei osservazioni concordano con le ricevute. Due riaperture, a S205 e S210, conservano stime, storico e conteggi.

Da S199 a S215 si registrano **97 richieste e 97 vendite**. Il campus spende 24.570 € in più in materiali durante l’episodio. Il conteggio riguarda tutti gli acquisti interessati dal rincaro. Non misura il costo imputabile al solo AUR-140 né il profitto dello Studio. Con magazzino vuoto e produzione interna, una prova separata registra la richiesta inevasa e zero incasso.
