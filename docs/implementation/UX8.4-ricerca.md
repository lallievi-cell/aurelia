# UX8.4 · Capire ricerca e prodotti

## Criteri prima delle modifiche

- Un giocatore alla prima partita distingue il costo per avanzare dalla possibilità di iniziare subito. R5 richiede una previsione coerente con la priorità e con la capacità di lavoro attuali.
- Ogni scelta spiega in italiano cosa cambia, cosa si rischia e come rimuovere un blocco. Le sigle utili restano riconoscibili nei dettagli.
- Per un prodotto si distinguono ricavo, spese e guadagno. Una percentuale va letta insieme alla quantità cui si riferisce.
- Conservare i salvataggi e i comandi. Le correzioni al funzionamento degli impianti sono descritte nel [rapporto generale](UX8.4.md). Confrontare la previsione con l'avanzamento reale in un test deterministico. La verifica di comprensione richiede anche una prova con persone estranee al settore.

## Cosa cambia

- **R5.** Nella scheda di ricerca il via libera alla spesa resta separato dall'avvio dei lavori. Per la Selezione, la previsione usa la stessa assegnazione del turno successivo. Evidenzia la priorità Tecnologie, la coda e il turno riservato alla Lavagna idee.
- **Decisioni.** La scheda indica cosa perdi se fallisci uno studio o devi ripresentare la domanda. I nomi di tecnologia e attrezzatura nei blocchi vengono dal catalogo.
- **Prototipi e mercato.** Le fasi nei menu usano i nomi italiani. Le variazioni sono relative al progetto senza opzioni, con costi e durate stimati. Si distinguono punti di rischio, quota di mercato, ricavi ed eventuale licenza. Dopo l'approvazione il confronto esclude gli effetti che non valgono più.
- **Fornitura.** Il terzista copre solo le unità mancanti. Il 62% indica quanto incassi su quelle vendite, prima delle spese. Le scorte disponibili conservano il ricavo pieno. La scheda distingue il lotto che prosegue da quello annullato perché ancora in coda.

## Verifiche

Eseguire `node --test scripts/ux84-research.test.mjs scripts/ux83b-ops-research.test.mjs scripts/ux8-research.test.mjs`. Le prove R5 confrontano il messaggio previsto con l'avanzamento effettivo dopo la spesa e verificano l'integrità della partita. Restano da verificare con giocatori la scelta fra profili e la comprensione della quota di ricavo.

## R6 · Anteprima del lancio

Aprire due volte la scheda di un farmaco approvato e richiuderla deve lasciare intatti cassa, diario, premi, casualità e messaggi già sullo schermo. Alla conferma devono comparire un solo lancio e un solo insieme di premi. Confrontare scorta e domanda previste con il prodotto effettivo, sia con una linea interna sia con produzione esterna.

La prova ha riprodotto il problema prima della correzione. A ogni apertura comparivano i messaggi di lancio, degli obiettivi e dei traguardi, anche se la partita originale restava invariata. L’anteprima ora esegue il comando sulla copia con `withoutFloating`, come gli altri preventivi del campus. Dopo la correzione la coda conserva soltanto il messaggio preesistente fino alla conferma. La prova passa nelle due modalità di produzione, compresa una seconda conferma senza effetto.
