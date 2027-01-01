# UX8.5 · Dal primo cantiere al secondo ordine

## Criteri prima dello sviluppo

La proposta guidata per il primo Locale pilota e il primo Laboratorio QC permette di scegliere se costruire la stanza vuota o aggiungere il solo strumento essenziale. Accostare i due prezzi, i saldi dopo gli eventuali premi e il costo settimanale. Chi sceglie la stanza vuota conserva l’intero percorso precedente. L’assegnazione del personale, l’assunzione, la firma e l’avvio restano scelte esplicite.

Riutilizzare i comandi di costruzione e installazione a prezzi normali. L’anteprima non modifica il salvataggio, i premi, il diario o i messaggi a schermo. L’acquisto deve essere atomico. Se la postazione è occupata, la collocazione è cambiata, il reparto non è collegato o la cassa è insufficiente, evitare addebiti parziali. Nessun campo nuovo da migrare. La guida, le stanze esistenti, il catalogo libero e la partita dopo la prima consegna conservano i propri percorsi.

## Prove previste

- Confrontare partita, cassa, costi e premi con la sequenza manuale per entrambi i reparti, incluse mappa precedente, misure modificate, credito insufficiente e riapertura di un salvataggio.
- Registrare tap reali in Classica e L’officina, dallo stesso menu alla bacheca, fino alla firma del secondo ordine. Verificare anche la ricarica. Confrontare con UX8.4 a 390 × 844. Controllare i due pulsanti su telefono stretto, orizzontale e desktop.

## Cosa cambia nella proposta

Chi sceglie **Con reattore** o **Con bilancia** costruisce la stanza e installa lo strumento mostrato nel posto indicato. Risparmia l’apertura della scheda di installazione e la relativa conferma, due tocchi per reparto. Con **Stanza vuota** può invece decidere in seguito quale strumento comprare e dove metterlo. Può anche scegliere una strada diversa per ciascun reparto.

Il confronto compare nella proposta guidata per il primo reparto di quel tipo, prima della prima consegna. Per un progetto modificato si può tornare alla proposta compatta. L’acquisto insieme è disponibile solo se la posizione è valida e collegata, c’è un posto per lo strumento, la corrente basta e si possono pagare entrambi i passaggi. Restano separati l’operatore, il costo di assunzione e lo stipendio dell’analista. Il percorso di acquisto dal catalogo resta invariato.

Ecco cosa succede all’avvio di Classica con 2.400.000 €.

| Locale pilota | Prezzo | Premi immediati | Restano | Nuovi costi per settimana |
| --- | ---: | ---: | ---: | ---: |
| Stanza vuota | 90.000 € | 15.000 € | 2.325.000 € | 6.000 € |
| Con reattore | 175.000 € | 45.000 € | 2.270.000 € | 9.000 € |

I premi spiegano perché talvolta resta più cassa acquistando uno strumento. Con 2.290.000 € prima di costruire il laboratorio, la stanza vuota da 45.000 € lascia 2.245.000 €. La stanza con bilancia costa 57.000 € e sblocca un premio di 15.000 €, quindi restano 2.248.000 €. Si ottiene lo stesso risultato comprando la bilancia separatamente. Se quel traguardo è già stato raggiunto, non viene pagato di nuovo.

| Prima di costruire il Locale pilota | Prima di costruire il laboratorio |
| --- | --- |
| [![Confronto fra stanza vuota e stanza con reattore](ux8/ux85-avvio-preview.webp)](ux8/ux85-avvio-preview.webp) | [![Premio per la bilancia e assunzione separata](ux8/ux85-avvio-qc.webp)](ux8/ux85-avvio-qc.webp) |

## Dalla nuova partita al secondo ordine

Gli importi e le azioni sono stati verificati con Playwright su Chromium, con partita nuova dal menu e salvataggio locale. Il conteggio parte dal primo tocco su Nuova partita (clic su desktop). L’apertura della bacheca dopo l’incasso non firma nulla. Servono ancora una scelta e la firma. La prova ricarica la pagina e verifica la presenza del secondo ordine, senza ripresentare il messaggio della prima consegna.

| Modalità | Schermo | Acquisto | Primo incasso | Offerte successive | Seconda firma |
| --- | --- | --- | ---: | ---: | ---: |
| Classica | 390 × 844 | Separato | 17 | 18 | 20 |
| Classica | 390 × 844 | Con strumenti | 13 | 14 | 16 |
| L’officina | 390 × 844 | Con strumenti | 12 | 13 | 15 |
| L’officina | 320 × 640 | Con strumenti | 12 | 13 | 15 |
| L’officina | 844 × 390 | Con strumenti | 12 | 13 | 15 |
| L’officina | 1280 × 800 | Con strumenti | 12 | 13 | 15 |

[Misure per schermata](ux8/misure-ux85-avvio.csv) e [riferimento UX8.4](ux8/misure-ux84.csv). Nel CSV `paid` è il primo incasso e `second` l’apertura della bacheca. La firma successiva e la ricarica sono verificate dallo script dopo l’ultima schermata misurata.

### Limiti e prossima prova con persone

In Classica a 390 px i comandi visibili nell’anteprima passano da 18 a 19. Il conteggio approssimativo di parole e numeri passa da 53 a 57 per il Locale pilota e da 51 a 57 per il laboratorio. La riduzione riguarda i tocchi della sequenza completa. Chiedere a chi prova per la prima volta di prevedere cosa troverà nella stanza, quanto denaro resterà e chi deve ancora assumere. Verificare che sappia scegliere anche la stanza vuota.

I due pulsanti sono visibili insieme e hanno una superficie di almeno 44 × 44 pixel CSS. A 320 px la maniglia preesistente «Ridimensiona scheda» resta alta 22 px nelle due schede del personale. A quella larghezza la bacheca occupa 1,5 schermate in verticale, in orizzontale a 844 × 390 ne occupa 2,2. Nessuno scorrimento orizzontale della pagina. Le misure usano schermi emulati e non valutano la comprensione da parte di persone reali.

## Riproduzione

I sette casi in `scripts/ux85-opening.test.mjs` confrontano l’intera partita con i due comandi manuali sulle due mappe e includono un laboratorio ridimensionato. La simulazione della proposta non mostra premi. La conferma ricontrolla la posizione e la cassa attuali. Un euro in meno della somma necessaria, l’assenza di corrente o una posizione diventata occupata impediscono la spesa. Si verifica anche il secondo tentativo sullo stesso salvataggio.

Con il gioco servito all’indirizzo indicato da `AURELIA_TEST_URL`, usare una cartella diversa per ogni percorso.

```sh
node --test scripts/ux85-opening.test.mjs scripts/ux82-quote.test.mjs scripts/ux82-first.test.mjs
node scripts/ux8-audit.mjs test-results/ux85/separato classica
for profilo in classica avvio avvioStretto avvioOrizzontale desktopAvvio
do
  node scripts/ux8-audit.mjs "test-results/ux85/$profilo" "$profilo" --kit
done
```
