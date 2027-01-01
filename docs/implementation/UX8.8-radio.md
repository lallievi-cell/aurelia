# UX8.8 · Radio Campus

## Criteri di accettazione

- Ogni notizia richiede una traccia della settimana in corso. L'apertura di una stanza, la presenza di un macchinario o un risultato rimasto consultabile da un turno precedente non bastano. Se manca la prova, salta anche la battuta collegata.
- Una consegna al cliente, il rifornimento interno e una vendita sono fatti diversi. La Radio non deduce un incasso dalla consegna, un guasto dal silenzio della linea o una vendita dalla presenza di scorte.
- Una battuta deve reggere anche in un campus senza ordini. I messaggi generici restano brevi e comprensibili senza conoscere il settore. Gli avvisi su scorte e corrente danno un'indicazione pratica.
- Alternare argomenti e battute usando il diario già presente. Un nuovo nome o una quantità diversa non bastano a rendere nuova una battuta.
- Mantenere la cadenza, i comandi e il posto della Radio nell'interfaccia. A parità di stato e tiro la scelta deve essere identica. Nessun tiro aggiuntivo, nessuna modifica a denaro, lavori, personale o decisioni.
- I salvataggi esistenti devono restare leggibili. Uno studio finito senza data resta consultabile, senza essere rilanciato in onda come novità.

## Cosa cambia

La [Radio di UX8.6](UX8.6-radio.md) aveva già corretto la partita inventata in una Sala giochi vuota e richiedeva una consegna effettiva per citare il cliente. Restava una lacuna negli studi. Finché il giocatore teneva aperta la scelta, la Radio poteva ripresentare il risultato a distanza di settimane.

Il [catalogo](../../src/tycoon/engine/campusAnnouncements.ts) passa da 22 a 51 argomenti, con **93 testi distinti**. I 21 argomenti legati al turno hanno tre finali ciascuno, comprese indicazioni pratiche per corrente e scorte. Le battute indipendenti passano da 9 a 30. Qualche esempio dal microfono del campus.

- «Niente tesserino al ficus. Poi ci chiede le ferie.»
- «La penna si presta. Il tappo resta qui come garanzia.»
- «Pausa caffè per Sara. Prima del secondo sorso, solo domande facili.»
- «Marco ha finito il corso. Ora si possono passare gli appunti.»

I nomi nelle notizie vengono dal turno. Otto nuove situazioni coprono anche le attività che si sbloccano dopo il primo ordine.

| Argomento | Prova richiesta |
| --- | --- |
| Lettura, Sala relax e Mensa | Visita conclusa con tempo di riposo e postazione coerente. Per la lettura vale la soglia già usata dal gioco. Per la mensa occorre il banco in funzione. |
| Fine corso | Presenza in aula con secondo modulo completato nel turno. Esclusi il tutor e il viaggio di ritorno. |
| Autoverifica | Esito positivo e persona corrispondente nel resoconto del laboratorio. Una normale autoverifica non implica che ci sia un lotto sotto esame. |
| Corrente di riserva | Distribuzione registrata dal Centro gestione energetica. Si contano le stanze che l'hanno ricevuta. |
| Carrello e portacampioni | Tempo effettivamente risparmiato sulla linea o ai controlli. La sola preparazione del portacampioni non basta. |

## Memoria e salvataggi

- Il [motore](../../src/tycoon/model.ts) data la conclusione dei due studi e l'esito delle vendite. Un vecchio studio senza data rimane aperto. Al primo avanzamento le vendite vengono ricalcolate prima dell'annuncio, anche se il valore è zero. La vecchia chiamata senza resoconto resta compatibile.
- La Radio usa fino a otto annunci presenti nelle ultime 40 righe del diario. Riconosce il finale già usato anche con un nome o un numero diverso. Per alternare gli argomenti confronta il tema con quello appena trasmesso, raggruppando anche soggetti vicini, per esempio ombrelli e pioggia. Fa eccezione un accordo che avanza grazie a un'altra consegna provata.
- Una riga di diario può ora conservare l'identificativo dell'annuncio. Per quelle precedenti vale il testo. Se il diario si riempie, resta il confronto con l'ultimo messaggio della Radio. La rotazione non garantisce di ricordare l'intera partita.
- Tra gli argomenti disponibili hanno precedenza i fatti. Il medesimo tiro sceglie prima l'argomento e poi il finale. Tre varianti non triplicano il peso di una notizia. Restano invariati il canale facoltativo e la precedenza delle decisioni, degli avvisi urgenti e delle ricompense.

## Come abbiamo verificato

Eseguire `node --test scripts/ux88-radio.test.mjs scripts/ux86-radio.test.mjs scripts/ux86-partners.test.mjs scripts/ux86-news.test.mjs scripts/ux86-collision.test.mjs`. Superate 43 prove, di cui 16 [nuove](../../scripts/ux88-radio.test.mjs).

Nel caso isolato fino alla settimana 150, senza ordini e con gli altri eventi esclusi dalla prova, la Radio ha trasmesso 29 volte dalla settimana 10, con 23 battute diverse e una ricarica alla settimana 65. In altri casi i turni hanno prodotto consegne, fine corso, visite, uso di attrezzature, studi completati, vendite e scorte esaurite. I test confrontano anche le settimane adiacenti e le partite riaperte.

Il calendario aggiornato sposta gli [incroci di UX8.6](UX8.6-collisione.md). I [nuovi replay](../../scripts/ux86-fixture.mjs) partono da partite reali dell'Officina sulla stessa mappa e con la stessa politica sugli ordini. Non assegnano direttamente soldi, danni o stelle.

| Seme | Turno | Incasso del primo lotto | Altri fatti nello stesso turno |
| ---: | --- | ---: | --- |
| 126 | 51 → 52 | Siena Labs · 137.211 € | Terza stella e guasto. Secondo lotto entro la settimana 58. |
| 342 | 54 → 55 | Lumen · 150.245 € | Terza stella, guasto e Radio. Secondo lotto entro la settimana 61. |
| 7 | 56 → 57 | Quill · 140.270 € | Decisione sulla consegna puntuale prima della terza stella. |

Nei due guasti, riparare subito costa 18.000 € e permette la seconda consegna due settimane dopo la prima. Attendendo il ripristino gratuito ne servono cinque. In entrambe le alternative la consegna resta nei termini e il premio viene registrato una volta sola.

Il [collaudo dell'interfaccia](../../scripts/ux86-browser.mjs) sulla build Pages ha superato i tre casi in Chromium. A 320 × 640 il guasto si risolve dopo l'attesa. A 390 × 844, alla velocità 4×, il diario conserva l'annuncio sotto il riepilogo di guasto, premio e incasso. La scelta di nascondere la Radio e la riparazione pagata sopravvivono alla riapertura. A 1280 × 800 la decisione precede il premio e il messaggio di conferma arriva dopo la chiusura. Le due misure più piccole simulano il tocco in un browser desktop.
