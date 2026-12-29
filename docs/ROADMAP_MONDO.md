# La Riviera di Pharma Campus Tycoon

## Prima consegna · 29 dicembre 2026

Il campus si riconosce da lontano. Ruotando la mappa, il giocatore può orientarsi fra la torre del borgo, il molo e l'ingresso. Anche nella vista di lavoro i lotti in vendita devono sembrare parte di un paesaggio. La revisione del mondo precede la Cella frigo. Restano aperte le verifiche di UI7 su telefono fisico.

- **Regole e salvataggi**. Intervento visivo sul mondo esistente, senza nuovi comandi, dati, attività o modifiche ai lotti acquistabili. Nessuna migrazione. Gli oggetti di scena restano esclusi dalla selezione.
- **Rischi**. Rispettare strade, parcheggio, servizi, confini e cartelli. Controllare i quattro orientamenti, la mappa 20×16, quella 32×24 e il formato verticale. Le decorazioni dei lotti devono sparire all'acquisto. Preservare la visibilità del suolo anche senza ombre dinamiche.
- **Accettazione**. Confronti dalle stesse viste di gioco, verifica degli ingombri, controlli delle geometrie e del costo in chiamate di disegno. Budget della panoramica sotto le 900 chiamate come nel test Pages. Campagna di prova con acquisto, primo incasso e ricarica. Nessun requisito di hardware nuovo.

## WG0 · Cosa ha mostrato il confronto

[Two Point Campus, vista dall'alto di SEGA](https://cdn.sega.co.uk/twopointstudios/public/styles/max_1300x1300/public/content/media/images/raster/tpc-campus-birdseye.jpg?itok=coTpMuW0) separa il cortile, i grandi volumi del contorno e gli interni in attività. [Two Point Hospital, inquadratura Nintendo](https://www.nintendo.com/eu/media/images/06_screenshots/games_5/nintendo_switch_6/nswitch_twopointhospital/NSwitch_TwoPointHospital_04.jpg) rende leggibili i corridoi con bordi continui e usa il colore per distinguere le stanze. Per la nostra [Riviera](LORE.md) l'obiettivo è riconoscere ogni lato del campus anche dopo una rotazione. Manteniamo il centro dei lotti sgombro e usiamo il cotto, il rame e le tende a righe per distinguere l'abitato dalle stanze attive. I modelli e le geometrie sono originali.

Nella [panoramica precedente](art/riviera/prima.webp) il primo lotto occupava un angolo di una griglia circondata da alberi ripetuti. Il margine di costa era tagliato e i due rami della strada terminavano senza una destinazione visibile. La luce delle stanze disponeva già di ombre dinamiche, contatti e riflessi per i metalli. Il problema all'esterno era soprattutto il passaggio dalla zona illuminata con ombre al resto del paesaggio.

## Prima versione giocabile · Il borgo e il mare

[Panoramica della Riviera](art/riviera/panoramica.webp) · [Avvio vicino alla Direzione](art/riviera/avvio.webp)

- **WG1–2, luce e materiali**. Luce solare calda, riempimento del cielo più freddo, ombre di contatto persistenti e tinte per vertice sui tetti e sulle rocce. Il borgo usa una luce calcolata sui volumi statici. Ombre dinamiche e metalli interni mantengono i profili esistenti. Nessuna seconda passata a schermo intero.
- **WG3–4, suolo e verde**. Prati meno rigati, filari diradati intorno alla piazza, cespugli fioriti e piccoli gruppi di alberi sui lotti liberi della mappa estesa. I cespugli appartengono al terreno e non sono oggetti acquistati. I paletti e le strisce pedonali condividono le geometrie. L'incrocio non sovrappone più due piani di asfalto alla stessa quota.
- **WG5, scenario**. Al nord la torre con quattro quadranti, la fontana e sei o dodici case secondo la dimensione del campus. A ovest il pontile, tre barche e la passeggiata. A sud-est i due terminali servono un belvedere con gelateria. Il faro e gli isolotti segnalano la costa anche quando si ruota la mappa. La spiaggia varia in larghezza lungo la riva.
- **WG6, primo movimento**. Un battello percorre un circuito chiuso a velocità costante, rallentamenti della simulazione e soste in pausa non causano salti. Con movimento ridotto il battello resta fermo. Nessun timer aggiuntivo.
- **WG8–9, camera e prestazioni**. La panoramica estesa inquadra la costa. L'arretramento della camera ortografica evita il taglio del primo piano senza modificare la scala di lavoro. Le fasce lunghe usano i limiti della vista sul terreno. Durante gli spostamenti il motore aggiorna le sole istanze di verde da disegnare, conservando matrici e colori originali. La panoramica usa le trasformazioni originali, separate da quelle aggiornate durante lo zoom. I due insiemi condividono geometrie e materiali. Il passaggio avviene a 65 unità verticali e solo un insieme è visibile per volta.

## Prove ripetibili

Eseguire il test geometrico in `scripts/aurelia-starter-art.test.mjs` e, sull'anteprima Pages, `node scripts/riviera.mjs`. Quest'ultimo apre una nuova partita a 1280×800, 390×844 e 844×390 e fotografa le quattro rotazioni desktop. Per riprodurre le viste a mano, usare **Camera → Panoramica terreni**, ruotare di 90° e ricentrare sulla Direzione. Per il confronto numerico usare il profilo balanced con rapporto pixel 1.

I numeri misurano il lavoro inviato a WebGL. I tempi di SwiftShader non indicano la fluidità di uno smartphone. La panoramica viene confrontata usando lo stesso comando, ora con un campo più ampio. La vista iniziale conserva angolo, centro e zoom.

## Lavori successivi

1. **WG6**. Collegare l'arrivo di un mezzo all'ingresso e il lavoro della portineria. Definire soste, precedenze all'incrocio e attraversamento pedonale. Nessuna coda fittizia che il giocatore possa scambiare per un blocco della simulazione.
2. **WG7**. Migliorare ingresso, facciate, raccordi e marciapiedi. Conservare spaccati e lettura delle stanze ai quattro angoli e a ogni livello.
3. **WG8–9**. Rifinire eventuali stacchi di luce, verificare la qualità a distanza con il campus popolato e misurare fluidità, consumi e input su dispositivo reale. Valutare l'effetto sul costo prima di aggiungere riflessi dell'acqua, più traffico o nuovi effetti. Chiudere anche le prove fisiche UI7.
4. **Cella frigo**. Riprendere i modelli dopo la revisione del mondo. Il [piano v3.1](PIANO_INTEGRAZIONE_V31.md) resta il riferimento per le modifiche di gioco.
