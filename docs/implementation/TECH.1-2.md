# TECH.1 e TECH.2 · Navigazione e geometria dell’albero

Base [G2.12 pubblicata](https://github.com/lallievi-cell/aurelia/actions/runs/52849843690) in `da0ec99`. Prima consegna della [roadmap TECH](../ROADMAP_TECH.md). La disposizione dell’albero è una proprietà della vista. Identificativi, rami storici, dipendenze, costi, prerequisiti operativi e salvataggi non cambiano. Nessuna migrazione.

## In gioco

- Apri Tecnologie. Se disponibile, GMP di base è il punto di partenza. Con **Pronte** si continua a scorrere tra le tecnologie acquistabili. Se arrivi da un progetto o dal catalogo resta prioritario il nodo richiesto.
- Trascina da una scheda, allarga o stringi due dita, quindi sollevane una e continua il trascinamento. Un nuovo gesto arresta l’inerzia, disattivata se è attiva la riduzione del movimento. Su computer si può trascinare con il mouse, scorrere normalmente e usare Ctrl o Cmd più rotella per ingrandire intorno al cursore.
- **Inquadra tutto** adatta il disegno ai due assi. Un tocco in panoramica mostra il percorso e conserva la vista complessiva tenendo conto dello spazio occupato dalla selezione. Con **Centra selezione** o scegliendo un ramo si torna al dettaglio se si era lontani. Il comando percentuale ripristina il 100%.
- Sotto il 65% si vedono direttamente i modelli e lo stato della cornice. Il nome rimane accessibile e compare nel pannello dopo il tocco. Al 65% e oltre si leggono le schede e si richiedono i render a piena risoluzione visibili. Il terzo livello informativo è il passo successivo.

## Confronto sullo stesso salvataggio

Chromium con SwiftShader, schermo emulato di 390 × 844 pixel CSS. Lo script usa i gesti del browser. Verifica sia la decodifica del file sia la presenza di una posizione distinta per ogni ritaglio visibile. Il numero di miniature che entrano a metà zoom dipende dalla nuova geometria.

| Prova | [Prima](../art/tech12/prima.json) | [Dopo](../art/tech12/dopo.json) |
| --- | --- | --- |
| Mappa verticale al 100% | 960 × 3356 | 1526 × 1650 |
| Panoramica nel riquadro di 390 × 476 | [14%, 0 miniature su 51](../art/tech12/prima-tutto.webp) | [25%, 51 miniature su 51](../art/tech12/dopo-tutto.webp) |
| Scarto orizzontale dal centro in panoramica | 128 px a sinistra | 0 px |
| Modelli al 50% | [0 su 17](../art/tech12/prima-lontano.webp) | [19 su 19](../art/tech12/dopo-lontano.webp) |
| Prima due dita, poi un dito per 54 px | 0 px | 54 px |
| Tocco su Reattore 50 L dalla panoramica | Salto al 100% | [22%, resta visibile tutto l’albero](../art/tech12/dopo-selezione.webp) |
| Rotazione con selezione attiva | Zoom al 100% | [Quattro colonne di rami, 51 miniature](../art/tech12/dopo-orizzontale.webp) |

Nella prova inversa, con aggiunta e rimozione del secondo dito durante il trascinamento, lo zoom ha seguito il movimento da 100% a 153%. Scarto del punto sotto le dita di 0,52 px, seguito da altri 54 px di spostamento. Verificati anche l’annullamento del gesto e il tocco successivo.

## Implementazione e manutenzione

**TECH.1.** `useTechnologyCamera.ts` usa Pointer Events sulla sola mappa. Mantiene uno scorrimento DOM reale per tastiera, minimappa e messa a fuoco. Durante il gesto aggiorna scala ed estensione senza ridisegnare i 51 pulsanti in React a ogni evento. I margini di centratura entrano nella conversione tra schermo e mappa. La posizione del punto è vincolata ai bordi disponibili. Il cambio di orientamento riprende la selezione, la panoramica oppure la tecnologia più vicina.

**Miniature.** `technologyThumbs.webp` contiene i 51 ritratti a 96 × 96 px con bordi di campionamento di 8 px. Il file pesa 134.878 byte. Un solo foglio copre anche i nodi mai visitati e resta sotto le immagini dettagliate. Dopo modifiche a modelli, livelli, camere o catalogo, rigenerarlo con `node scripts/tech-thumbs.mjs --write`. Eseguire senza opzioni per confrontarlo con i render correnti. La prova HUD include il controllo delle miniature e la prova dei gesti.

**TECH.2.** `technologyAtlasLayout` raggruppa i nodi per le sette aree esistenti, mantiene l’ordine locale delle dipendenze e distribuisce le colonne partendo dai prerequisiti del ramo. Le dipendenze provenienti da altri rami restano nel grafo ma non creano colonne vuote all’inizio di un pannello. I percorsi lunghi usano i corridoi fra le colonne e sotto i pannelli. Più linee possono ancora condividere un tratto. L’ordine nel selettore rimane quello del catalogo. Con due gruppi affiancati il requisito dei 320 px si verifica rispetto all’inizio di **ciascun** ramo. Lo script di viaggio ora legge il numero di nodi e archi dal modello anziché dalle vecchie costanti 49 e 56.

## Riproduzione

Servire la build di Pages su `http://127.0.0.1:8080/aurelia/` oppure impostare `AURELIA_TEST_URL`. Se necessario indicare il percorso di Chromium con `CHROMIUM_PATH`.

```sh
node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs
node scripts/tech-thumbs.mjs
node scripts/tech-atlas.mjs test-results/tech-atlas
node scripts/technology-journey.mjs test-results/tech-journey 390
node scripts/study-journey.mjs test-results/study 390 blocked
```

Per confrontare una build precedente usare `--before` soltanto nella raccolta della baseline. Il percorso dal catalogo cerca Reattore 200 L, apre Scale-up, verifica il costo e l’assenza di acquisti durante la navigazione. Confermando solo GMP restano tre passaggi anziché quattro.

**Ricerca e dispositivi stretti.** Con un progetto in attesa di Preclinica, il test da 390 px ha aperto il nodo, ruotato a 667 × 375 e riportato lo schermo in verticale. Il trascinamento ha spostato la mappa di 108 px senza aprire la scheda. Entrambi i ritorni al progetto sono riusciti, prima e dopo lo sblocco. Con WebGL disabilitato la verifica dei comandi HUD a 320 × 680 e 667 × 375 ha raggiunto tutti e sette i rami, Scale-up e la scheda. In questa prova le miniature arrivano dal foglio incluso nel gioco.

**Limiti.** In panoramica i bersagli sono più piccoli di 44 px, soprattutto in orizzontale con il pannello aperto. Per leggere o scegliere con precisione usare zoom e selettore dei rami. TECH.3 dovrà distinguere le informazioni dei tre livelli di zoom. TECH.5 tratterà i percorsi sovrapposti. La prova su telefono fisico, inclusi risposta, inerzia e memoria, resta da fare.
