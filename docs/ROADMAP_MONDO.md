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

## WG6 · La portineria e il viale

### Regole

Il traffico è solo una rappresentazione del campus. Il rapporto settimanale di una consegna o di un rifornimento riuscito accende la luce di servizio. Il furgone si ferma al primo passaggio utile. Più eventi ravvicinati condividono la stessa sosta. Nessuna attesa si ripercuote su merci, personale, cassa o contratti. Cambi di azienda e caricamenti non devono riprodurre le vecchie consegne.

### Interazione

Dalla panoramica un tocco sull'ingresso o sulle strisce inquadra la strada. Rimangono prioritari la selezione di persone, stanze e lotti e gli strumenti di costruzione. Per tornare si usa Ricentra. La pausa congela i movimenti e il movimento ridotto li evita. Nessun nuovo pannello, comando obbligatorio o modifica dei salvataggi.

### Criteri di prova

Su 20×16 e 32×24 verificare aderenza alla carreggiata nelle curve, precedenza al passaggio pedonale, distanze tra i mezzi, sosta, riapertura e ripartenza. Misurare i fotogrammi a gioco in pausa e il carico della panoramica. Provare il tocco in verticale e in orizzontale, la rotazione della telecamera, il primo pagamento e il ripristino della partita.

![Il furgone attende il passaggio del pedone davanti alla portineria](art/riviera/portineria.webp)

Il furgone bicolore e l'utilitaria seguono due corsie, girano le ruote, frenano all'attraversamento e danno la precedenza all'incrocio. Quando si passa a Contratti o Staff, le posizioni restano in memoria per la partita in corso. La portineria si illumina in attesa del furgone e la sbarra si alza durante la sosta.

I cinque casi WG6 in `scripts/aurelia-starter-art.test.mjs` controllano percorsi, distanze, precedenze e ripartenza su entrambi i formati di mappa, oltre al ripristino della scena. In `scripts/aurelia-browser-smoke.mjs` il primo pagamento deve corrispondere alla settimana del segnale anche dopo una visita alla bacheca. Eseguire `node scripts/avenue.mjs` sull'anteprima Pages per il passaggio dalla panoramica al cancello, la pausa durante l'attraversamento, il movimento ridotto e il ritorno alla mappa.

### Costo misurato

Chromium a 1280×800, primo lotto, profilo bilanciato e rapporto pixel 1. Stessa panoramica estesa usata per il borgo. I conteggi indicano il lavoro di disegno, non gli FPS del telefono.

| Vista | Chiamate di disegno | Triangoli |
| --- | ---: | ---: |
| Panoramica del borgo prima del traffico | 388 | 202.405 |
| Panoramica con il viale | 417 | 209.685 |
| Portineria durante l'attraversamento | 116 | 49.700 |

## WG7 · Facciate, soglie e passeggiata

### Obiettivo di gioco

Riconoscere il reparto, il lato della porta e il corridoio da seguire dopo ogni rotazione. Vedere persone e macchinari anche ai livelli superiori. La passeggiata esterna appartiene al paesaggio. Restano invariati i percorsi effettivi, i costi, gli strumenti, le superfici selezionabili e il formato dei salvataggi.

### Vincoli

L'apertura proviene da `campusNavigation`. Nessun finto accesso, tetto, pannello sospeso o chiusura del vano porta. Le finiture seguono il taglio della parete e rispettano arredi e stanze confinanti. Mantenere libere le strisce e le traiettorie del viale. Usare geometrie raggruppate e materiali già in scena.

### Verifiche

Quattro orientamenti, porte a filo del modulo, stanze adiacenti, cambio di livello, accessi scollegati, avvio e campus popolato. Provare gli stessi gesti su desktop e touch, controllare le geometrie nei due formati della mappa e confrontare il costo della scena con WG6.

### Orientarsi nel campus

I bordi in travertino seguono i lotti. Nell'angolo vicino alla Direzione una rosa dei venti distingue la piazzetta dalle corsie interne. All'interno, un intarsio indica le diramazioni dei corridoi. Davanti a ogni porta una freccia colorata conduce nel reparto. I due montanti bassi conservano le spie quando la camera nasconde l'architrave.

Gli uffici hanno finiture in legno e sopraluce a ventaglio. Ai livelli superiori si distinguono i vetri a fasce dei laboratori e le griglie dei locali tecnici. I monitor di servizio poggiano su un banco. Se l'apertura ricade sul banco, la parte decorativa si accorcia o viene omessa entro lo spazio già riservato. Nessun macchinario né arredo acquistato viene spostato.

Gli avvisi di attività tengono conto di porte, banchi, attrezzature e persone. Quando il lato di fondo è occupato possono allinearsi al bordo vicino. Come per gli altri avvisi della mappa, se nessuna posizione è libera, la scheda del reparto resta disponibile.

### Confronto in partita

La scena di prova riproducibile con `node scripts/facades.mjs` parte dalla configurazione pilota con quattro reparti e guida nascosta. Per mostrare le finiture dei tre livelli insieme, questa prova imposta la Direzione al livello 3 e il Controllo qualità al livello 2. Le nuove partite normali non ricevono questi potenziamenti.

[Prima del lavoro sulle facciate](art/riviera/reparti-wg6.webp) · [Dopo WG7](art/riviera/reparti-wg7.webp) · [Vista verticale](art/riviera/reparti-touch.webp)

![Direzione, Magazzino, Laboratorio pilota e Controllo qualità](art/riviera/reparti-wg7.webp)

Misure WebGL nella stessa inquadratura su Chromium a 1280×800, rapporto pixel 1 e qualità bilanciata. Ogni coppia riporta il conteggio prima e dopo WG7. La variazione dipende anche dagli oggetti visibili a ogni angolo. Il tempo di esecuzione del rendering software non permette di stimare gli FPS del telefono.

| Vista dei quattro reparti | Chiamate WG6 | Chiamate WG7 | Triangoli WG6 | Triangoli WG7 |
| --- | ---: | ---: | ---: | ---: |
| Inizio | 488 | 464 | 155.266 | 150.394 |
| Due tocchi su Zoom avanti | 450 | 426 | 136.980 | 132.108 |
| Prima rotazione | 677 | 635 | 240.457 | 229.713 |
| Seconda rotazione | 639 | 597 | 236.796 | 224.428 |
| Terza rotazione | 659 | 619 | 237.953 | 226.633 |

I test in `scripts/wg7-*.test.mjs` controllano le aperture delle pareti, le luci dei montanti, i banchi, gli avvisi, le combinazioni dei corridoi e i raccordi della passeggiata. Le prove del percorso iniziale nel browser si svolgono anche con il salvataggio normale su entrambe le mappe.

## Lavori successivi

1. **WG8–9**. Rifinire eventuali stacchi di luce, verificare la qualità a distanza con il campus popolato e misurare fluidità, consumi e input su dispositivo reale. Valutare l'effetto sul costo prima di aggiungere riflessi dell'acqua, più traffico o nuovi effetti. Chiudere anche le prove fisiche UI7.
2. **Cella frigo**. Riprendere i modelli dopo la revisione del mondo. Il [piano v3.1](PIANO_INTEGRAZIONE_V31.md) resta il riferimento per le modifiche di gioco.
