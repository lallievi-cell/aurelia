# TECH.4 · Nodi dell’albero tecnologico

[Roadmap TECH](../ROADMAP_TECH.md) · [Tre livelli di zoom](TECH.3.md) · Base [97ac729](https://github.com/lallievi-cell/aurelia/commit/97ac7295b0a9bda7574b7ec6fd5bafe5e0b76d70).

## Cosa si vede

| [Prima](../art/tech4/3-logistics.webp) | [TECH.4](../art/tech4/4-logistics.webp) |
| --- | --- |
| ![Logistica con TECH.3](../art/tech4/3-logistics.webp) | ![Logistica con TECH.4](../art/tech4/4-logistics.webp) |

Stessa partita con tre tecnologie sbloccate. Il fulmine indica una ricerca disponibile, il lucchetto una bloccata, la spunta una già sbloccata e la corona una approfondita. [Prova senza colore](../art/tech4/4-mono.webp). Selezionando una meta, i nodi estranei conservano etichette a pieno contrasto. Si attenuano il ritratto e il bordo.

- **Panoramica.** I simboli restano visibili quando scompare il testo. La bandiera della meta occupa l’angolo superiore destro e il numero del passaggio quello sinistro. La griglia, i collegamenti e le coordinate di TECH.3 restano fissi.
- **Percorso.** Il nome completo è sopra lo stato. Il ritratto occupa una superficie più ampia. L2 e L3 indicano il livello del modello. In alto, quando i rami non entrano tutti, la barra si ferma su pulsanti interi. Restano scorrimento e selettore completo.
- **Dettaglio.** Il prezzo delle ricerche mancanti sostituisce la dicitura dello stato e l’icona rimane. Confronta [il requisito disponibile](../art/tech4/4-first.webp) e [l’obiettivo bloccato](../art/tech4/4-detail.webp). L’etichetta accessibile include nome, stato, ramo, eventuale livello, costo residuo del singolo nodo, posizione nel percorso e obiettivo.

## Modelli e anteprime

TechnologyNode usa la stessa definizione del modello nella mappa e nella scheda. Il renderer condiviso in catalogPreviews supporta il canale alfa. Solo i ritratti delle tecnologie hanno uno sfondo trasparente. Gli altri gruppi conservano il colore di scena. La luce, il piedistallo e i modelli restano quelli dello studio del gioco. La miniatura rimane visibile fino alla decodifica dell’immagine completa e torna se WebGL non è disponibile.

Il foglio WebP generato dal gioco contiene 51 ritratti. Pesa 168.710 byte, rispetto a 134.878 byte nella versione precedente. Limite di 204.800 byte. Il controllo confronta ogni ritratto con il modello renderizzato, verifica anche la trasparenza e mantiene la soglia d’errore di 8. Errore medio assoluto massimo misurato 4,87. Rigenerare con `node scripts/tech-thumbs.mjs --write` se cambiano i modelli.

## Prove ripetibili

La partita usa le regole del simulatore per acquistare Ufficio acquisti, installare il transpallet e approfondire la tecnologia. Seguono GMP di base e Catena del freddo. Il risultato include 8 disponibili, 40 bloccate, 2 sbloccate e 1 approfondita. La prova verifica i testi, i frammenti di riga, i simboli, i prezzi e gli ingombri delle etichette nelle tre viste. Controlla la tastiera su desktop e l’integrità dei pulsanti visibili sulla barra dei rami.

| Formato emulato | Schermata | Misure |
| --- | --- | --- |
| 320 × 680 | [Laboratorio di ricerca](../art/tech4/320-longest.webp) | [51 nodi](../art/tech4/320-nodes.json) |
| 390 × 844 | [Panoramica](../art/tech4/390-overview.webp) | [51 nodi](../art/tech4/390-nodes.json) |
| 667 × 375 | [Livello, prezzo e bandiera](../art/tech4/667-detail.webp) | [51 nodi](../art/tech4/667-nodes.json) |
| 1366 × 768 | [Logistica](../art/tech4/1366-logistics.webp) | [51 nodi](../art/tech4/1366-nodes.json) |

Nessuna sovrapposizione rilevata nei quattro formati e tre livelli di prova. Contrasto minimo calcolato sui colori CSS pieni di simboli e fondi 5,06 a 1, di etichette stato e prezzo 7,42 a 1. La misura riguarda quelle coppie di colori. Non certifica la leggibilità di ogni elemento o l’accessibilità dell’intera schermata.

Con WebGL via SwiftShader a 390 px, [51 miniature distinte e trascinamento ripreso per 54 px](../art/tech4/result.json). Nel [pizzico a selezione attiva](../art/tech4/390-zoom.json), deriva massima di 0,53 px CSS. Verificata la corrispondenza delle immagini fra albero e scheda per Scale-up, Reattore 50 L e Analitica e degli aggiornamenti del reattore nelle rispettive anteprime.

Dalla radice del progetto, con preview Pages su http://127.0.0.1:8080/aurelia/ e Chromium installato, oppure con AURELIA_TEST_URL e CHROMIUM_PATH.

```sh
node scripts/tech-thumbs.mjs
for width in 320 390 667 1366
do
  node scripts/tech-nodes.mjs test-results/tech-nodes "$width"
  node scripts/tech-zoom.mjs test-results/zoom-light "$width" --light
done
node scripts/tech-zoom.mjs test-results/zoom 390
node scripts/tech-atlas.mjs test-results/gestures
node scripts/g211-tech.mjs test-results/portraits --nodes=scaleup,reattore50,analitica
node scripts/technology-journey.mjs test-results/technology 390
```

**Limiti.** In panoramica completa sui telefoni più piccoli i simboli sono riferimenti visivi di pochi pixel. Usare il selettore di ramo e lo zoom per scegliere con precisione. Resta il collaudo su dispositivo fisico, compreso Pixel 10 Pro. Nessuna modifica alle regole di gioco o ai salvataggi. TECH.5 riguarda il percorso e la minimappa.
