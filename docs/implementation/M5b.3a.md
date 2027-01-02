# M5b.3a · Q3 · Sala verifiche

2 gennaio 2027. Gameplay su `feat/m5b3a-sala-verifiche`, base `5a03d78` dopo [WORLD.3b](WORLD.3b.md). Finestra coordinata per simulazione, catalogo TECH e rappresentazione della nuova stanza. R7 e Q5 restano separati.

## Prima dello sviluppo

Quando due linee chiedono un controllo, il giocatore deve capire se manca un analista, una postazione adatta o soltanto tempo. Può continuare a usare il laboratorio universale oppure assegnare una persona e uno spazio agli ordini specialistici. I lavori ordinari restano al Laboratorio QC. La Sala verifiche ha precedenza per gli ordini specialistici quando è attiva e collegata. Un lotto in corso non riparte se il servizio si interrompe. Niente verifica extra obbligatoria per chi non investe, nessun intervento a ogni lotto.

Controlli specialistici dopo Gestione campioni e Stabilità, 130.000 € e 14 punti. Sala 3×2 con un analista, Stazione specialistica, Banco esiti facoltativo, Vassoio documenti a parete. Terzo posto riservato alla futura rete Q5. La padronanza richiede un utilizzo effettivo. Far vedere la destinazione sul campus, la coda e la conseguenza del lavoro nelle schede esistenti.

Verificare due linee con un solo posto, ordine ordinario e specialistico insieme, uso parziale, personale in viaggio e assente, interruzione e ripresa, energia, percorsi, priorità, salvataggi e rimozione. Il tempo dello stesso analista non può essere contato due volte. Stime e lavoro reale devono rispettare le stesse compatibilità. Confrontare costi e risultati su campagne effettive. Conservare accesso e scadenze dei contratti in corso e regole delle partite precedenti senza sala. Prove del motore, cataloghi, build, schermate e nuova partita mobile e desktop.

## Scelta e ritorno in gioco

Dal dossier Tecnologie si possono vedere costo totale iniziale, costo settimanale, energia necessaria e numero di ordini specialistici nel portafoglio. Con la ricerca completata si può proporre una posizione in mappa. La stanza occupa sei caselle. Il Laboratorio QC esistente resta l'alternativa più semplice. Un secondo analista può anche lavorare al suo interno se c'è spazio.

In **Contratti → Linee → Sala verifiche** si possono provare le due modalità. Il pannello indica la destinazione preferita di ciascun lotto in controllo e il suo avanzamento. Un tocco sulla riga porta alla linea interessata. Il confronto simula due volte l'inizio della prossima settimana su copie indipendenti della stessa partita, contando i controlli completati in tutto il campus. Le verifiche concluse comprendono gli eventuali scarti. Il resoconto della settimana distingue le consegne effettive.

| [Anteprima della sala](m5b3a/sala.webp) | [Solo laboratorio](m5b3a/laboratorio.webp) | [Con Pietro alle verifiche](m5b3a/delega.webp) |
| --- | --- | --- |
| ![Dossier della sala](m5b3a/sala.webp) | ![Monteluce e Siena Labs al laboratorio](m5b3a/laboratorio.webp) | ![Due reparti e due lotti](m5b3a/delega.webp) |

## Prova ripetibile

Mercato 42, Sintesi, Standard. A S89 Monteluce è al 28% e Siena Labs al 6% del controllo. Il giocatore può mantenere entrambe le verifiche al laboratorio oppure assegnare quella di Siena alla sala senza spostare il primo analista. Alla [fine del turno](m5b3a/esito.webp) il [rapporto consegne](m5b3a/consegne.webp) registra 181.863 € e 257.275 € incassati. Con la delega in pausa, Siena Labs arriva al 92% e il primo cliente viene servito ugualmente. Il vantaggio di 231.085 € sulla cassa di fine settimana tiene conto anche di altre spese. La differenza di incasso al momento della consegna è 257.275 €.

Nella stessa partita, ampliare il laboratorio e spostare Pietro permette di consegnare entrambi i lotti. Il lotto seguente avanza meno. La [prova economica su 20 mercati](m5b3a/economia.md) confronta cinque scelte per un anno. La sala completa supera due laboratori per saldo dopo investimenti in 8 casi su 20. La frequenza di specialistici può aiutare a decidere, ma dipende anche dalla strategia scelta. I candidati analisti si sono fatti attendere fra 0 e 18 settimane, mediana 7. I confronti iniziano quando una persona è disponibile per tutti e cinque i percorsi.

## Regole e limiti

- La Stazione costa 65.000 €, richiede 2 kW e 1.150 € alla settimana. Con stanza e ricerca il primo investimento è 290.000 €, prima di personale e terreno. Il Banco esiti costa 28.000 € e aggiunge 1 kW e 450 € alla settimana. I servizi essenziali precedono entrambi i carichi. Sospendere la delega libera la corrente della sala. Rimangono i costi fissi.
- La velocità aumenta del 40% in sala e del 70% complessivo con il Banco alimentato. Solo il lavoro finale nella sala beneficia dell’aumento. La capacità nominale della postazione passa da 1,96 a 2,38 lotti equivalenti per settimana. Il tempo dell'analista e quello della linea possono limitarla ulteriormente. Le pause e il tratto di turno ancora in viaggio riducono la disponibilità. Tempi di trasporto e lavorazioni precedenti conservano le proprie regole.
- Un solo analista e una postazione. Un lotto ordinario o un rifornimento interno non occupano mai la sala. Il percorso con meno passi rompe la parità tra laboratori compatibili. Una sola registrazione per la quota di lavoro di ogni addetto. Il registro della sala e il lavoro per persona alimentano il [campus](m5b3a/arte.md). Il banco è un accessorio, il vassoio a parete visualizza fino a tre pratiche. Il terzo posto è riservato a Q5.
- Una sola verifica finale per lotto. Se la sala diventa indisponibile o ha esaurito il tempo, la Bilancia o l'HPLC continuano sul lavoro residuo. Il rapido rimane incompatibile con gli specialistici. Senza postazione idonea il lotto aspetta. Le stime di lungo periodo considerano domanda distinta e capacità, mentre il confronto di una settimana esegue la simulazione. Nuove decisioni dopo il confronto possono modificare l'esito.
- Nessuna nuova versione di salvataggio. La preferenza di sospensione appartiene alla stanza e la prova d'uso alla partita. La padronanza richiede lavoro registrato e riduce il consumo della Stazione a 1 kW. La sola anteprima lascia intatti cassa, scadenze, progressi e stato casuale. Gli scenari di mercato R7 restano separati.

## Controlli

- [Nove prove del motore](../../scripts/m5b3a.test.mjs). Fra i casi isolati ci sono saturazione con due specialistici, interruzione del servizio, ripresa dopo importazione, alimentazione insufficiente, laboratorio solo rapido e smontaggio. Il [percorso di campagna](../../scripts/m5b3a-fixture.mjs) costruisce il caso con i comandi di gioco.
- [Percorso Chromium](../../scripts/m5b3a-browser.mjs) con importazione ed esportazione della partita, attivazione e sospensione, due ricariche, avanzamento alla settimana 90 e rapporto delle consegne. Si può ripetere con un server della build Pages e `AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/m5b3a-browser.mjs`.
- [Controlli delle geometrie e dei modelli](m5b3a/arte.md). Nessuna misura di fluidità su telefono fisico. Il confronto economico è condotto con una politica di firma comune. Il basso numero di ritardi richiede una prova separata prima di modificare la difficoltà.
