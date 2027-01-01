# UX8.4 · Capire le scelte negli eventi

## Criteri prima delle modifiche

- **PE10.** Tutti i 29 eventi devono spiegare in poche parole cosa succede. Le 58 alternative indicano un'azione riconoscibile anche alla conferma.
- Rendere visibili subito esborso, incasso netto e rischio, compresa la possibilità di andare in rosso. Un addebito certo è diverso da una probabilità di perdita.
- Gli effetti mostrati devono coincidere con il risultato reale, anche in prossimità dei limiti del campus. Nessun sorteggio in anteprima.
- Conservare identificatori, condizioni di attivazione, costi, premi nominali e probabilità. Caricare una decisione scritta nel vecchio formato, confermarla una sola volta e rileggere il diario.

## Intervento e controlli

- Riscritte 29 storie, le relative 58 alternative e gli esiti nel diario. Nelle sole descrizioni, i caratteri complessivi scendono da 4.102 a 2.512, la mediana da 140 a 88 e il massimo da 169 a 104. Gli ispettori chiedono i registri di produzione. Il programma di ricerca dà punti di conoscenza senza promettere progetti più veloci.
- Il confronto mostra le conseguenze economiche per prime. Quando serve anticipare denaro, separa anticipo e guadagno netto. Il pulsante finale ripete l'azione scelta. Per un evento salvato con vecchi testi, il gioco legge titolo e storia dal catalogo tramite l’identificatore. Il diario già scritto resta invariato.
- Corrette incoerenze riproducibili ai limiti. L'accumulatore poteva guadagnare carica oltre la capacità corrente e perderla alla riapertura. Quattro premi commerciali usavano un massimo fisso di 50, riducendo anche quote superiori. Ora valgono i limiti effettivi del campus. Se un salvataggio contiene un valore già sotto la soglia di una penalità, il morale del personale e la quota del rivale non aumentano per effetto della penalità.
- Verifiche automatiche con `node --test scripts/ux84-events.test.mjs` e `node --test --test-name-pattern='decision|UI6.2' scripts/aurelia-engine.test.mjs`. Il secondo gruppo confronta anche le 58 anteprime con gli esiti reali su due sequenze casuali. Servono ancora prove di comprensione con nuovi giocatori.
