# UX8.6 · Una consegna, una stella e un guasto

## Criterio di prova

Giocare con i comandi e i contatori della campagna fino al turno che genera i tre fatti. Ripartire da quello precedente, conservando carriera e partita. Il lotto deve essere pagato una volta, la stella registrata una volta e la linea fermarsi. Dopo la riapertura il giocatore deve ancora capire perché la linea è ferma e quale ordine rischia di attendere. Nessuna modifica alle soglie, ai salvataggi o all’usura per far coincidere i tre fatti.

Verificare anche la scelta di riparare subito o attendere, il comportamento della Radio e l’eventuale precedenza delle decisioni. Tenere separati i risultati del motore dalle verifiche visive.

## Tre partite ripetibili

[La preparazione](../../scripts/ux86-fixture.mjs) riusa la [partita di campagna di UX8.5](../../scripts/ux85-fixture.mjs). L’Officina parte in modalità Classica, sul campus esteso, indirizzo Sintesi. Si fissa il seme iniziale. Si comprano gli strumenti, si assume, si scelgono i contratti e si gioca fino a ottenere «Conti in ordine», la terza stella. Prima dell’ultimo turno si registra una copia nel primo spazio di un archivio temporaneo. Alla riapertura, il risultato del turno successivo deve coincidere con quello della partita continuata senza interruzione, inclusi saldo, consegne e stato del generatore casuale.

| Seme | Settimane | Incasso del primo lotto | Fatti concomitanti | Cosa ha la precedenza |
| ---: | --- | ---: | --- | --- |
| 112 | 47 → 48 | Nara · 179.586 € | Stella e guasto del Locale pilota | Aprire la linea, con il secondo lotto in scadenza alla 55 |
| 197 | 49 → 50 | Ilex · 144.041 € | Stella, guasto del Locale pilota e Radio | Aprire la linea, con il secondo lotto in scadenza alla 57 |
| 79 | 43 → 44 | Quill · 141.375 € | Stella e decisione «Guarnizione in sciopero» | Risolvere la decisione, anche dopo aver ricaricato |

Il terzo caso distingue un dilemma su una guarnizione da una linea effettivamente ferma per usura. La partita non deve proporre una seconda riparazione. In tutti i casi si ha diritto a un solo distintivo. Un nuovo salvataggio della stessa partita non lo assegna di nuovo.

## Cosa conviene fare

Con Nara e Ilex la linea ha lavorato per 24 turni da quando è iniziato il conteggio dell’usura. Il primo lotto è pagato, il secondo è ancora da produrre. Una riparazione esterna costa 18.000 € e consente di consegnare dopo due settimane. Aspettare il ripristino gratuito richiede tre settimane in più. Il test continua entrambe le partite risolvendo le eventuali decisioni intermedie secondo lo stesso criterio e confronta l’identificativo e il pagamento del lotto successivo.

| Cliente | Con riparazione esterna | Con ripristino gratuito | Scadenza |
| --- | ---: | ---: | ---: |
| Nara | 50 | 53 | 55 |
| Ilex | 52 | 55 | 57 |

In queste due partite l’attesa lascia ancora due settimane di margine. Pagare permette di liberare la linea prima. Il pannello offre un accesso alla linea e lascia la decisione al giocatore.

## Riscontro e riproduzione

Prima della modifica, sulla build statica UX8.5 a 390 × 844, Chromium con movimento ridotto e velocità 4× ha mostrato «Conti in ordine» mentre l’avviso di incasso scadeva dietro il premio. Gli avvisi della sessione riportavano la Radio e la consegna. Ricaricando il salvataggio restava nel diario il guasto, dopo l’annuncio e senza il riepilogo di stella e incasso nello stesso messaggio.

Eseguire `node --test scripts/ux86-collision.test.mjs` per [le prove del motore](../../scripts/ux86-collision.test.mjs). Verificano la priorità dell’azione e del segnale, il riepilogo ritrovabile nel diario, il pagamento, la precedenza sul messaggio Radio e i due esiti della riparazione. Il test controlla la richiesta di un singolo segnale. La sua riproduzione richiede il controllo nel browser descritto nella [verifica generale](UX8.6.md).

[La prova di pausa](../../scripts/ux86-pause.mjs) parte da una partita rapida in Chromium a 390 × 844. Con il preventivo della prima stanza aperto, Spazio e Avanza lasciano il salvataggio invariato. Esc torna al campus in pausa.
A 4× il test simula la scheda nascosta con `document.hidden` e `visibilitychange`. Nessun turno trascorre nei tre secondi di assenza o nei tre dopo il ritorno. Solo premendo di nuovo Play passa una settimana.
