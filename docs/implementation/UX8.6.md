# UX8.6 · Una settimana nel campus

## Criteri stabiliti prima dell’intervento

- **U12 e PE12.** Durante il turno in cui una linea si guasta, un ordine viene pagato e si ottiene una stella, mettere in primo piano un solo invito utile. Mostrare il reparto coinvolto, la causa, il tempo di fermo, il cliente e la cifra effettivamente incassata. Si può scegliere se aspettare o aprire il reparto. Per la riparazione a pagamento rimane una conferma esplicita.
- Conservare nel diario del salvataggio il riepilogo anche dopo la riapertura, distinguendo gli eventi passati da ciò che richiede ancora attenzione. Evitare doppi incassi, annunci ripetuti e suoni sovrapposti. Conservare la prima consegna, l’accesso agli ordini, le decisioni in sospeso e il filtro del diario. Provare avanzamento manuale, 4×, audio disattivato, movimento ridotto, scheda nascosta e costruzione.
- **PE09–10.** Rendere riconoscibili le persone coinvolte nelle decisioni. Verificare che preventivo, conseguenze effettive e ricevuta coincidano e che la partenza di un collega non lasci bloccato l’altro. In Ricerca distinguere la cronologia della sessione dai progetti conservati.
- **PE11.** Usare battute brevi e coerenti con il campus. Una stanza vuota non prova che qualcuno vi abbia lavorato, fatto una pausa o giocato. La Radio è facoltativa.
- Nessun cambiamento a soglie delle stelle, costi, intervalli degli eventi, flusso casuale o scena 3D. Non introdurre conferme aggiuntive per giocare un turno.

## La stessa partita prima e dopo

| UX8.5 · settimana 50 | UX8.6 · settimana 50 | Diario dopo la ricarica |
| --- | --- | --- |
| ![Il premio copre l’avviso di incasso](ux8/ux86-prima.webp) | ![Ilex ha pagato e il Locale pilota è fermo](ux8/ux86-turno.webp) | ![La voce del guasto apre il reparto](ux8/ux86-diario.webp) |
| **Locale pilota** | **Offerta a Chiara** | **Esito della scelta** |
| ![Sara in attesa della riparazione](ux8/ux86-linea.webp) | ![Confronto fra aumento e rischio di partenza](ux8/ux86-offerta.webp) | ![Chiara lascia la squadra in questa partita](ux8/ux86-esito.webp) |

Le schermate provengono dalla build statica a 390 × 844. Per Ilex si parte dalla stessa carriera, giocata fino alla settimana 49. Il caso di Chiara parte da una partita preparata per ricreare l’offerta.

## Perché cambiare il turno

- **[Stella e guasto](UX8.6-collisione.md).** Prima l’avviso dell’incasso poteva scadere dietro la stella. Ora un unico pannello indica linea ferma, ordine e scadenza, alternativa gratuita e costo, somma ricevuta e distintivo. Un guasto nuovo interrompe lo scorrimento. Riprendere il tempo permette di attendere. Il comando «Apri linea» non spende denaro. Con più linee ferme ha precedenza l’ordine attivo con scadenza più vicina.
- **Un solo motivo per intervenire.** Se c’è una decisione obbligatoria va risolta prima di mostrare la stella. Un progetto che blocca il tempo viene prima del rosso di cassa e dei fermi. La prima ricevuta guidata ha uno spazio riservato. L’incasso esclude le scorte proprie e distingue il valore dei contratti con pagamento a scadenza. La scelta del segnale sonoro avviene una volta per settimana, anche quando si hanno più risultati.
- **[Personale e Ricerca](UX8.6-scelte.md).** Chi ha già raggiunto la linea guasta non ha un problema di percorso. La macchina ferma per usura non segnala una mancanza di corrente. Una partenza spontanea chiude la lezione di coppia senza liquidazione. Gli esiti di Ricerca appartengono alla sessione e l’archivio mostra i progetti conclusi.
- **[Radio e Sala incontri](UX8.6-radio.md).** I fatti hanno precedenza sulle battute. In Radio campus → Avvisi si possono nascondere le battute sullo schermo per quel dispositivo. Restano nel diario. Il preventivo di un accordo sceglie un livello che almeno un macchinario installato può gestire. Una linea occupata può ancora accettare lavoro in coda. Nessuna revisione retroattiva degli accordi firmati.

## Salvataggi e limiti

Il diario continua a contenere le ultime 40 voci. Le nuove voci possono includere un tipo, il reparto e un dettaglio. Le vecchie rimangono leggibili. Nessuna ricostruzione delle notizie passate da testo libero. Un collegamento alla linea richiede un guasto ancora attivo dello stesso turno di origine. Un intervento concluso lascia la ricevuta e toglie il comando. Avvisi ed esiti della sessione conservano 20 elementi ciascuno. La ricarica della partita non accredita incassi o premi.

I casi Nara e Ilex non bastano per ritoccare il costo di assistenza o la frequenza dei guasti. Si consegna in tempo anche aspettando. Ripetere il confronto con una seconda commessa in coda e con Officina attiva. Le probabilità degli eventi e le soglie della campagna restano invariate.

## Riproduzione

- `node --test scripts/ux86-*.test.mjs` · 31 prove fra giornale, segnali, scelte, attività del campus, offerte e tre carriere riproducibili.
- Sulla build Pages, con `AURELIA_TEST_URL` puntato alla radice del gioco, eseguire `node scripts/ux86-browser.mjs`. Incasso, guasto, azione, ricarica, addebito e nuovo stato di Sara a 390 × 844. Attesa gratuita a 320 × 640. A 1280 × 800 una decisione precede il premio di Quill, poi si legge la conseguenza. Audio disattivato e movimento ridotto.
- `node scripts/ux86-choices.mjs` · persone, avvisi economici, ispezione e ricerca. `node scripts/ux86-pause.mjs` · preventivo aperto, tastiera e visibilità simulata a 4×. Il controllo GitHub `progression` esegue le tre prove sulla build del ramo.
- **Collaudo umano pendente.** Non misurati tempi di comprensione, risposta a un vero cambio di applicazione sul telefono o percezione dei suoni. Seguire il [protocollo UX8.7](../ROADMAP_INTERFACCIA.md#protocollo-di-collaudo-con-persone).
