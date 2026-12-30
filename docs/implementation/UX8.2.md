# UX8.2 · Dal terreno al primo incasso

30 dicembre 2026 · [Piano UX8](../ROADMAP_INTERFACCIA.md) · [Misure di partenza](ux8/misure.csv)

## Contratto di gioco e verifica

- U03, C01 e C02. Costruisci propone una stanza vuota in un punto collegato. Il giocatore può cambiare terreno, misure e stanza o annullare. Mostrare separatamente quanto costa la struttura, cosa resta da acquistare e quali importi sono ricorrenti. La conferma è l’unico momento di spesa. Verificare che un blocco impedisca l’addebito e che il riepilogo corrisponda ai movimenti della partita.
- C03 e PE05. Proporre la prima postazione utilizzabile e un addetto libero del ruolo giusto. Se manca, presentare una candidatura con costo e stipendio. Assunzione e destinazione si devono confermare insieme. Consentire sempre il confronto e l'assunzione libera. Non installare né assumere automaticamente. Verificare posti, candidature scadute e annullamento.
- E02. Far capire importo, scadenza, costi stimati e ostacoli prima della firma. Segnalare cosa succede all'ordine protetto se ne scegli un altro. Dopo l'incasso consentire di esaminare un investimento o le offerte. Il secondo ordine deve funzionare anche chiudendo la guida.
- Nessun nuovo dato persistente o cambiamento a cassa, difficoltà, premi, durata o salvataggi. Contare ogni tocco dalla schermata iniziale alla ricevuta, senza contare come azioni attese o acquisizioni. Rilevare a parte Classica, confrontabile con i 28 tocchi dell'audit, e L’officina. Obiettivo sperimentale di 20 tocchi o meno con le conferme. Verifica fisica e con nuovi giocatori ancora necessaria.

## Uso

1. **Costruisci** apre la proposta in mappa. Trascina la sagoma oppure apri **Modifica** per misure, rotazione, spostamento a passi ed esempio di arredo. La freccia riapre il terreno con corridoi e catalogo. Il costo esatto nel pulsante è per la stanza vuota. La stima del saldo usa la stessa azione del motore su una copia, senza produrre effetti visivi. Su un avvio Standard con 2.400.000 €, paghi 90.000 € e ricevi un premio di 15.000 € per il locale pilota. Restano 2.325.000 €. Il reattore costa 85.000 € a parte. I premi successivi dipendono dalle azioni confermate.
2. **Allestimento.** La scheda suggerisce un posto libero che supera i controlli di installazione. La conferma riporta posto, spesa, consumi, eventuale premio e saldo. Un posto occupato o inadatto non viene usato. Non suggerire un secondo strumento se uno equivalente è già presente. Rimangono disponibili le alternative e il posizionamento manuale. **Gestisci** riapre i comandi completi.
3. **Squadra.** Dare precedenza a una persona libera già in organico. Se manca, proporre il candidato con costo d'ingresso minore, poi paga settimanale minore, con identificativo come spareggio. È una proposta economica, senza valutazione del talento. **Assumi e assegna** verifica il profilo e il posto alla conferma. Se qualcosa cambia, non registrare neppure l'assunzione. Il percorso Staff permette ancora di confrontare le persone, assumerle senza destinazione o inserirle a mano.
4. **Primo cliente.** Quando entrambi i reparti sono pronti, **Vedi ordine** apre la scheda protetta se esiste. Il margine è stimato. **Altre offerte** riapre la bacheca, accessibile anche dal menu Contratti. La firma di un’alternativa fa decadere l’ordine protetto. Anticipata la correzione di E01 nel dettaglio economico delle offerte. Usare l’importo esatto della penale del motore alla difficoltà attuale, compresi i vecchi accordi.
5. **Dopo la consegna.** Con guida attiva, nella ricevuta scegli tra miglioramenti disponibili, nuove offerte se presenti o rientro. Esaminare un investimento o aprire le offerte lascia invariato il saldo. Con guida nascosta si possono usare direttamente i contratti. Dopo la consegna, o con la guida nascosta, le otto tappe sono ripiegate ma restano consultabili. I blocchi urgenti restano visibili.

## Collaudo ripetibile

- Motore e preventivi con `node --test scripts/ux82-*.test.mjs`, inclusi nella suite principale. Confrontare lo stesso costo in preventivo, movimento in cassa e stato ricaricato, comprese le dimensioni fuori standard. Verificare che l’anteprima non generi notifiche o doppie ricompense.
- Nel preview Pages impostare `AURELIA_TEST_URL` e, se necessario, `CHROMIUM_PATH`. Ripetere `node scripts/ux8-audit.mjs test-results/ux82/classica classica` e sostituire entrambe le occorrenze di `classica` con `avvio` per L’officina o `desktopAvvio` per la finestra 1280 × 800. Profilo temporaneo, azioni esplicite tramite UI, nessun denaro aggiunto. Il conteggio della riga `paid` si ferma all’incasso. La prova continua fino alla seconda firma e alla rilettura.
- La sequenza progettata richiede 3 tocchi per entrare in Classica o 2 in L’officina. In seguito 5 per il pilota, 6 per il controllo e 3 per leggere, accettare e avviare l’ordine. Il confronto storico è [Classica a 390 × 844](ux8/misure.csv), con 28 tocchi. Il conteggio non dice se un nuovo giocatore riconosce le azioni senza aiuto. Conservare il confronto umano per UX8.7.
- Percorso alternativo con la prima consegna di `scripts/aurelia-browser-smoke.mjs` su entrambe le mappe. Verifica anche il catalogo, il confronto e l’assunzione libera. Per la ricevuta usare `node scripts/campus-news.mjs test-results/ux82/news 390 orders`. Ripetere con `quiet` e `terms` per modalità discreta e pagamenti differiti.
- **Segue UX8.3**. Ripartire da due stanze simili e un ordine bloccato. Raggiungere l’azione dal problema, conservare contesto e selezione al ritorno. Controllare ancora la guida riaperta durante una partita avanzata e confrontare la penale nelle altre viste economiche in UX8.4.

## Risultati del 30 dicembre

Prova in Chromium sul pacchetto Pages di [744a3e7](https://github.com/lallievi-cell/aurelia/commit/744a3e7a17d0330d1c4f6494c8e7452c0c6c6bec), con G2.3. [Misure dei tre percorsi](ux8/misure-ux82.csv) e [riferimento precedente](ux8/misure.csv). Nel riferimento UX8.0 il profilo `avvio` indicava la Classica. Oggi `avvio` indica L’officina. Le colonne riportano le azioni cumulate dalla schermata iniziale.

| Percorso | Terreno in anteprima | Proposta di assunzione | Offerta | Firma | Incasso |
| --- | ---: | ---: | ---: | ---: | ---: |
| Classica UX8.0 · 390 × 844 | 4 | 19 | 26 | 27 | 28 |
| Classica UX8.2 · 390 × 844 | 4 | 12 | 15 | 16 | 17 |
| L’officina · 390 × 844 | 3 | 11 | 14 | 15 | 16 |
| L’officina · 1280 × 800 | 3 | 11 | 14 | 15 | 16 |

In Classica il percorso si accorcia di 11 tocchi (39%). A parità di schermo i comandi visibili nell’anteprima scendono da 26 a 18. La scheda del locale passa da 4,1 altezze di pannello a una. Nella stessa scheda le parole e i numeri visibili scendono da 57 a 41, mentre i comandi visibili sull’intero schermo salgono da 19 a 20. Restano 21 elementi di testo sotto i 12 px e una maniglia piccola. Tenere questi dati per U11.

In tutte le prove la ricevuta di Quill indica 133.383 € incassati alla settimana 4. Dal riepilogo, in tre azioni si raggiunge la seconda firma. Riaprendo la partita la commessa è presente e la ricevuta precedente è chiusa. Nessuno sforamento orizzontale nelle 39 catture. La prova automatizzata misura il percorso conosciuto. Restano da misurare comprensione spontanea, esitazioni e leggibilità su telefono fisico.

### Coordinamento e prossima prova

La combinazione locale con [G2.4 a 0bfc310](https://github.com/lallievi-cell/aurelia/pull/314) supera TypeScript e i 25 test mirati UX8.2 e G2.4. Il confronto non modifica il ramo grafico. Verificare nuovamente la pubblicazione dopo l'integrazione.

Per UX8.3 riprodotti E03 ed E05. Con due linee e un ordine riservato alla linea in pausa, la commessa libera parte sulla seconda e quella vincolata resta in attesa. Con riordino spento, 37 posti, zero materiali base e 7.800 € in cassa, il lotto bloccato richiede una sola unità. Acquistarla manualmente azzera la cassa e rimuove il blocco materiali sulle due mappe. Contratti propone ancora otto unità per 62.400 €. Calcolare il preventivo manuale con il prezzo dell’acquisto effettivo, perché il prezzo di riordino può variare con il mercato. Non promettere la solvibilità del turno successivo.
