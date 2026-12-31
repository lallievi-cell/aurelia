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

## WG8 · Luce e acqua della Riviera

### Obiettivo e vincoli

A parità di orientamento, distinguere meglio i volumi del campus e dare profondità alla superficie del lago. Conservare una sola luce con mappa delle ombre. Mantenere il contatto fra oggetti e pavimento anche sul profilo economico. Il lago deve seguire la linea della riva e gli elementi già presenti. Evitare una seconda ripresa della scena e qualsiasi aggiornamento continuo quando il gioco è in pausa o il movimento è ridotto.

La modifica riguarda solo la rappresentazione del mondo. Nessuna nuova regola, finestra, valuta o migrazione. Non interferire con i tocchi sulla mappa, le sagome dei reparti o la lettura delle porte.

### Verifiche previste

Confrontare le stesse viste di insieme e di dettaglio su desktop e touch. Provare le rotazioni con il campus popolato. Controllare le due taglie della mappa, il cambio di qualità e la stabilità durante la pausa. Misurare il costo delle nuove superfici prima della pubblicazione.

### Dal campus al lago

Apri **Panoramica terreni** e tocca il molo di legno o l'isola del faro. La camera si avvicina al punto scelto e rimane libera di ruotare. Con **Ricentra vista 3D** si torna ai reparti. Le scorciatoie sono disponibili da lontano e lasciano la precedenza alla selezione delle persone, dei terreni e agli strumenti di modifica.

La luce del sole arriva sempre dallo stesso lato del mondo. Il prato sfuma il bordo esterno delle ombre dinamiche. Piedi e arredi conservano una piccola ombra orientata anche senza la mappa delle ombre. Vetro e metallo raccolgono il colore del pavimento, una finestra calda e due aperture fredde.

Una trama periodica da 128×128 pixel filtra le increspature in base allo zoom. Il colore segue la sabbia e gli scogli. Le vele, il pontile, gli isolotti e il battello si riflettono in acqua tramite copie semplificate e capovolte delle loro sagome, raccolte in una sola geometria. La scia piega gradualmente in curva. Due scogli sono stati allontanati dalla rotta per lasciare libera anche la parte più larga della scia.

Durante i cambi di vista in pausa, le chiome e i tronchi devono coincidere con le ombre già nella prima immagine. Dopo il calcolo delle ombre, se cambia il gruppo di alberi visibile, la nuova vista riutilizza le stesse matrici e gli stessi colori con un secondo oggetto Three.js. Uno solo dei due viene disegnato. Si evita così che la memoria temporanea del fotogramma precedente mostri solo le basi degli alberi.

Il profilo economico mantiene i bassi fondali e le onde, omettendo le sagome riflesse e i disegni di luce sul fondo. Se tutta l'inquadratura è sulla terraferma, il lago viene escluso. L'animazione rispetta la pausa e il movimento ridotto. La profondità della camera segue l'altezza dell'inquadratura per evitare tagli sul bordo degli schermi verticali.

[Panoramica WG7](art/riviera/lago-wg7.webp) · [Panoramica WG8](art/riviera/lago-wg8.webp) · [Pontile](art/riviera/pontile-wg8.webp) · [Faro](art/riviera/faro-wg8.webp) · [Vista touch](art/riviera/pontile-touch-wg8.webp)

![Riva, vele, riflessi e passeggiata dal gioco](art/riviera/pontile-wg8.webp)

### Costo misurato

Chromium a 1280×800, rapporto pixel 1, profilo bilanciato. I primi tre confronti seguono gli stessi trascinamenti e livelli di zoom in `node scripts/lake.mjs`, prima di usare le nuove scorciatoie. Gli altri provengono dal campus pilota di `node scripts/facades.mjs`. Le immagini dei reparti permettono di confrontare [WG7](art/riviera/reparti-wg7.webp) e [WG8](art/riviera/reparti-wg8.webp).

| Vista | Chiamate WG7 | Chiamate WG8 | Triangoli WG7 | Triangoli WG8 |
| --- | ---: | ---: | ---: | ---: |
| Panoramica | 408 | 410 | 206.121 | 208.647 |
| Molo | 263 | 265 | 94.470 | 96.006 |
| Faro | 45 | 47 | 45.945 | 48.091 |
| Quattro reparti, vista iniziale | 464 | 466 | 150.394 | 151.930 |
| Due tocchi su Zoom avanti | 426 | 426 | 132.108 | 128.956 |
| Prima rotazione | 635 | 635 | 229.713 | 226.561 |
| Seconda rotazione | 597 | 597 | 224.428 | 221.276 |
| Terza rotazione | 619 | 619 | 226.633 | 223.481 |

La panoramica costa due chiamate in più per superficie e riflessi. Nella vista ravvicinata dei reparti si risparmiano 3.152 triangoli grazie alla sostituzione delle vecchie fasce d'acqua e delle scaglie di luce. Questi dati non misurano il costo per pixel delle onde né la fluidità sul telefono.

In `scripts/wg8-*.test.mjs` le prove coprono le due mappe, il percorso del battello con la sua scia, l'arresto durante le curve, il cambio di profilo, il rilascio della trama e l'inquadratura fino alle panoramiche verticali più ampie. Il controllo nel browser richiede la build Pages in anteprima e Chromium. Impostare `SHORTCUTS=1` per provare direttamente i due tocchi saltando il confronto con le viste manuali.

## WG9 · Personale in movimento e costo della scena

### Obiettivo e vincoli

Luca ha chiesto di riprendere anche i modelli e le animazioni del personale. Migliorare i personaggi Blender visibili in partita e nei ritratti. Rendere distinguibili i gesti di lavoro, la camminata e le pause. Misurare il costo della scena con il personale, ridurre il lavoro grafico superfluo e conservare la selezione con un tocco.

Intervento visivo sui dati esistenti, senza aggiungere regole, controlli o dati di salvataggio. Conservare il cambio di abito, le protezioni, la compatibilità dei ritratti, la modalità a movimento ridotto e il modello di riserva. Verificare anche la pausa, le rotazioni, le persone sedute e i cambi improvvisi di attività.

### Resa e animazione

[Video in studio, 7,5 secondi](art/campus-staff/personale-wg9.mp4) · [Prima](art/campus-staff/action-wg8.webp) · [Dopo](art/campus-staff/action-wg9.webp) · [Passo](art/campus-staff/walk-wg9.webp) · [In partita](art/campus-staff/desktop-wg9.webp) · [Touch](art/campus-staff/touch-wg9.webp)

Il video usa i personaggi del gioco in una scena di ispezione con cinque identità fisse. La camera segue il gruppo per mostrare il cambio di appoggio. I due scatti in partita usano invece i comandi normali per selezionare e inquadrare Sara Conti.

- **Modelli**. Volti più leggibili, sette tagli rimodellati, occhi e sopracciglia aderenti al viso, bocca mobile, occhiali e barba. Nuovi profili per spalle, polsi e mani. Risvolti e cravatta seguono il busto. La tuta chiusa ha visiera curva, filtro e guanti. Il ritratto usa lo stesso modello con posa indipendente.
- **Movimento**. Rifatti riposo, passo, lavoro, ispezione e conversazione. Aggiunti il saluto e l'ascolto, per un totale di dodici animazioni. La mano con valigetta o cassetta resta bassa durante il dialogo. Le transizioni ripartono dai pesi correnti anche in caso di interruzione. La pausa congela anche occhi e bocca.
- **Passo**. Venti fotogrammi a 24 fotogrammi al secondo, con ciclo da 0,48 unità prima della scala individuale. Nei movimenti locali conta la distanza reale. Nel test a due corporature, con svolta a 90°, il piede di appoggio resta entro 0,002 unità. Sui trasferimenti compressi, 24 caselle da 2,4 unità in dieci secondi a 1× equivarrebbero a dodici cicli al secondo. Qui la cadenza ha un limite visivo che permette un po' di scorrimento. Il percorso e il tempo di arrivo restano quelli della simulazione.
- **Risorse**. Le parti attive di ogni abito vengono unite nel sistema di coordinate comune dell'armatura. Chi ha la stessa combinazione condivide la geometria. Lo scheletro, la tavolozza e la posa restano individuali. L'ultimo utilizzatore libera la geometria. Ogni scheletro rilascia la propria texture quando il personaggio cambia divisa, esce o viene chiuso il ritratto.

### Confronto WG8 e WG9

Il file GLB passa da 576.020 a 482.280 byte. In studio, sui cinque personaggi senza indicatori, 29 parti visibili diventano 5. Con pavimento, contatti e ombre le chiamate WebGL passano da 60 a 12. I triangoli dei corpi passano da 17.800 a 17.880.

La seconda prova isola 36 persone, tutte in campo con indicatori e ombre. Prima entrano in abito da campus, poi passano a camice o tuta, infine escono. Il conteggio delle texture di Three.js comprende la scena di prova. Dopo il cambio e l'uscita deve tornare al valore iniziale.

| Scena isolata | Chiamate WG8 | Chiamate WG9 | Texture WG8 | Texture WG9 |
| --- | ---: | ---: | ---: | ---: |
| Vuota dopo le cinque pose | 1 | 1 | 33 | 4 |
| 36 persone in ingresso | 491 | 109 | 296 | 76 |
| Cambio di divisa | 431 | 109 | 493 | 76 |
| Dopo l'uscita | 1 | 1 | 457 | 4 |

In partita la differenza è più contenuta perché si disegnano anche gli edifici, gli arredi e la Riviera. Stessa partita pilota con tre persone, profilo bilanciato, Chromium con SwiftShader. Le misure di ogni riga sono chiamate dell'intera scena nello stesso stato della simulazione.

| Vista | 1280 × 800 | 390 × 844 | 844 × 390 |
| --- | ---: | ---: | ---: |
| Campus iniziale | 466 → 450 | 391 → 375 | 467 → 451 |
| Arrivo nei reparti | 701 → 669 | 626 → 594 | 702 → 670 |
| Inquadra dipendente 3D | 201 → 185 | 145 → 127 | 223 → 207 |

I conteggi della scena dipendono anche dall’esclusione dei corpi fuori dall’inquadratura e dal passaggio delle ombre. Non consentono di stimare fluidità, consumi o memoria in byte sul telefono.

### Come ripetere le verifiche

- Con Blender 4.3.2 eseguire `blender -b --factory-startup --python-exit-code 1 --python tools/blender/generate_staff_glb.py`. Verificare appoggi, ingombri, mani, materiale unico e limiti di peso e triangoli. L'export non richiede Draco.
- `node --experimental-strip-types --test scripts/aurelia-staff-glb.test.mjs scripts/wg9-*.test.mjs` controlla il file reale, i cambi d'abito, i due scheletri indipendenti, i ritratti, la selezione con ostacoli, gli appoggi, le transizioni, la pausa, il movimento ridotto e il dialogo.
- `node scripts/crew-studio.mjs` esegue il confronto in studio e le verifiche sulle 36 persone. Con `FRAMES=180` salva anche i fotogrammi del video a 24 fps. Le immagini non sono scaricate dal gioco. Il flusso Starter Art esegue anche la prova WebGL. I controlli di rilascio sono stati aggiunti dopo aver riprodotto il problema su WG8.
- `node scripts/crew.mjs` usa l'anteprima Pages indicata da `AURELIA_TEST_URL`. Controlla mouse, touch, arrivo, selezione, inquadratura e ritratto, poi fa ripartire il tempo e verifica l'arresto. Entrambi gli script accettano la cartella di destinazione come primo argomento e l'eseguibile Chromium tramite `CHROMIUM_PATH`.

## G2.8 · Riviera sulle due mappe

Il [confronto in partita e le prove](implementation/G2.8.md) coprono la classica 20 × 16 e l’estesa 32 × 24. Borgo, banchina, isole e viale danno riferimenti a ogni rotazione. La panoramica include i cartelli anche sul salvataggio classico. Traffico, vele e visitatori rispettano pausa e movimento ridotto. La cella frigo è già inclusa nel lavoro sugli [strumenti del catalogo](implementation/G2.4.md).

## Lavori successivi

1. **WG9, prova fisica aperta**. Misurare su dispositivo fisico la fluidità a regime, i consumi e la risposta ai gesti durante la costruzione, passando dalla panoramica ai reparti popolati. Confrontare i profili con attenzione al costo per pixel dell'acqua. Chiudere anche le prove fisiche UI7.
2. **[G2.12](implementation/G2.12.md), collaudo fisico da completare.** Il confronto sulle [106 viste](art/g212/G2.12-misure.csv) include la panoramica a −45°. In Chromium verificati primo accesso, riapertura, rilascio del contesto delle anteprime e ripresa del campus. Ripetere su desktop e telefono fisici a parità di partita, zoom e profilo, con sessione estesa e confronto fra avvio e regime. Il misuratore si attiva con ?prestazioni=1.

## G3 · Riviera Naturale (completato lato software — [collaudo G3.6](implementation/G3.6.md))

Ciclo `G3.0 → G3.6` completato ([ROADMAP_RIVIERA_G3.md](ROADMAP_RIVIERA_G3.md)): costa organica e micro-rilievi (`G3.1`), 3 rotonde alberate percorribili (`G3.2`), boschi mediterranei scolpiti in Blender (`G3.3`), borgo/lungolago/Belvedere integrati (`G3.4`), isolotti scolpiti in Blender e prati dei lotti liberi (`G3.5`), collaudo globale finale (`G3.6`). Bilancio `G2.8 → G3`: **`−3` call / `−24.779` tri** su `32×24` desktop (`266` / `192.481`), **`−3` / `−25.443`** mobile (`268` / `194.557`), `588/588` test verdi e zero perdite di memoria. Resta aperto il collaudo su dispositivo fisico via `?prestazioni=1`.

