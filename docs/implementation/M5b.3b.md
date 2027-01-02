# M5b.3b · R7 e WORLD.3c · Scenari di mercato

2 gennaio 2027. Ramo `feat/m5b3b-scenari-di-mercato` riallineato alla stessa base verificata di Q3 in main (`016d3b9`) dopo [#368](https://github.com/lallievi-cell/aurelia/pull/368). Finestra condivisa per simulazione, Studio, TECH, grafica e collaudi. Nessun'altra PR recente sul campus.

## Prima dello sviluppo

«Se cambio prezzo, mi basteranno le scorte?» Da Bilancio → Mercato, con un prodotto già lanciato, confronta le richieste a più prezzi e scegli se dedicare una settimana di uno scienziato a stimare le prossime sei. Lo Studio sviluppo prodotti riusa il personale e tre strumenti esistenti e apre un quarto posto per il Proiettore comparativo. Sullo schermo divergono due curve. L’Archivio ipotesi a parete ricorda il confronto. Il segnale gratuito e le vendite restano disponibili senza la tecnologia. Nessun nuovo obbligo per consegnare.

Dopo Sviluppo prodotto (comprende Prototipi) e Monitoraggio, 115.000 € e 13 punti. Il preventivo deve esplicitare il prezzo dell’attrezzatura e il costo di occupare lo Studio. Uno studio per volta, accesso e corrente reali, niente doppio lavoro. Collegare il risultato alle decisioni di prezzo e scorta. Registrare ipotesi iniziali e osservazioni datate. Separare domanda da vendite e confrontare anche il prezzo scelto in origine se la situazione cambia. Nessuna interrogazione dei turni futuri per produrre una stima.

Verificare vecchi salvataggi, interruzione e ripresa, cambi del listino, quota e portafoglio, fine delle scorte, gratuità e invarianza della consultazione. Misurare ampiezza ed errore su più mercati, confrontare con il segnale gratuito e cercare casi in cui cambia la decisione. Controllare i modelli e il percorso su mobile e desktop. Riportare separatamente gli esiti della prova di carico di Q3.

## Come giocare

Dopo **Sviluppo prodotto** e **Monitoraggio**, finanzia **Scenari di mercato**. Il requisito diretto di Sviluppo prodotto include Prototipi e rende disponibile la stanza che ospita l’attrezzatura. La ricerca aggiunge una postazione allo Studio sviluppo prodotti, lasciando le prime tre al loro posto. Il costo con Studio già attivo è di 115.000 € e 13 punti per la ricerca, 42.000 € per il Proiettore, poi 700 € a settimana e 1 kW. La padronanza azzera il consumo del Proiettore dopo un confronto completo e l’acquisto del perfezionamento. [Arte e ingombri](m5b3b/arte.md).

| Attrezzatura | Studio in attività | Prezzi e richieste |
| --- | --- | --- |
| ![Proiettore](m5b3b/proiettore.webp) | ![Studio](m5b3b/studio.webp) | ![Stime](m5b3b/stime.webp) |

Dallo Studio o da **Bilancio → Mercato**, scegli il prodotto e avvia il confronto. L’analisi richiede una settimana operativa. Nessun costo a richiesta. Con personale assente, percorso interrotto, attrezzatura rimossa o corrente insufficiente l’incarico resta in attesa. Puoi annullarlo. Lo Studio torna libero quando pubblica le stime. Può studiare un altro prodotto mentre osserva il primo. Un nuovo rapporto sostituisce quello concluso sullo stesso prodotto.

A S174 Chiara confronta tre prezzi. Quando consegna il risultato a S175 restano 25 confezioni. La stima iniziale di 26–28 è sopra la scorta. Al 100% scende a 24–25. Toccare una scheda non cambia il prezzo. Se decidi di tenerlo all’85% puoi far ripartire il lotto fermo assegnando Marco al laboratorio o ricorrere a un terzista. [Cinque esiti della stessa partita](m5b3b/partita.md).

| Prima di confermare | All’85% senza rifornire | Al 100% senza rifornire |
| --- | --- | --- |
| ![Prezzo](m5b3b/prezzo.webp) | ![Vendite](m5b3b/vendite.webp) | ![Alternativa](m5b3b/scelta.webp) |

## Regole e verifica

Il [modello di previsione](../../src/tycoon/engine/marketStudy.ts) riceve solo dati disponibili all’inizio del turno di lavoro. Prezzo iniziale, quota, numero di prodotti, indice locale e date sono consultabili nelle ipotesi. Si considerano la scadenza dei brevetti, la soglia dei rincari, la variazione della quota a domanda interamente servita e la parte già annunciata di un’emergenza. Quando il segnale cambia ciclo la direzione futura è incerta. La fascia è uno scenario di gioco, senza garanzia statistica. Nei campus estesi privi di tendenza locale si parte dal mercato generale. La lettura settimanale e la ricevuta di vendita restano libere.

Ogni settimana salva richieste, vendite, pubblico e domanda al prezzo iniziale. Dopo un cambio di prezzo o un lancio, la ricostruzione usa il pubblico effettivamente raggiunto in quel turno. Se un altro prezzo simulato rimane in vigore per l’intero periodo, si misura lo scarto anche per quello, distinguendolo dal riferimento. Le osservazioni vanno da S176 a S181, senza contare la vendita di S175. L’archivio è limitato all’ultimo rapporto per prodotto.

- [Misure di precisione](m5b3b/economia.md) su 49.920 confronti ordinari e 28.080 con evento annunciato. Risolti due errori emersi nel collaudo. La richiesta di stima semplice usava la modalità avanzata e l’emergenza poteva venire ignorata se il ciclo locale dominava il titolo della notizia.
- [Costo e resa del primo studio](m5b3b/ritorno.md) su dieci partite abbinate. I ricavi aggiuntivi medi sono 30.819 € su un investimento e manutenzione di 172.400 € nel periodo considerato. [Riuso per un anno](m5b3b/riuso.md).
- [Pressione sulle scadenze](m5b3b/carico.md) con tre, quattro o cinque ordini, seguita dalla [prova di scorte, assenze e urgenze](m5b3a/pressione.md). Nessun taglio alle scadenze.
- [Regressioni](../../scripts/m5b3b.test.mjs) per importazione, attrezzatura, pausa, prezzo oltre il normale limite dopo estensione, scorte, vendita e padronanza. [Percorso browser](../../scripts/m5b3b-browser.mjs) a 320 × 680, 390 × 844 e 1280 × 800. Le prove iniziano da un salvataggio guadagnato. Avvio, annullamento, selezione senza applicazione, prezzo confermato, ricarica a metà, sei punti e nuova richiesta. Verificati anche apertura e annullamento nello Studio a 390 con WebGL. Restano da provare leggibilità, prestazioni e comprensione sul telefono fisico.

Per ripetere il percorso sulla build statica già servita in locale, con Chromium installato, dalla radice del progetto eseguire

```sh
node --test scripts/m5b3b.test.mjs
node scripts/m5b3b-fixture.mjs test-results/m5b3b
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/m5b3b-browser.mjs test-results/m5b3b
```
