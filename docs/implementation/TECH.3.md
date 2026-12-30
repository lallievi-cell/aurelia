# TECH.3 · Tre distanze per scegliere la prossima tecnologia

Obiettivo della [roadmap TECH](../ROADMAP_TECH.md) dopo [TECH.1 e TECH.2](TECH.1-2.md). Prima di acquistare, chi gioca deve poter distinguere il costo di un obiettivo dal costo del percorso e trovare il prossimo requisito.

## Contratto di vista

- **Panoramica.** Con Inquadra tutto o sotto il 60% vedere i sette nomi, le quantità acquisite, i ritratti dal gioco e una bandierina sull’obiettivo se è stato scelto. L’obiettivo resta distinguibile mentre si ispeziona un prerequisito.
- **Percorso.** Dal 60% fino a prima del 115% leggere nome, disponibilità e collegamenti. Separare i rami che non servono alla scelta attuale, mantenendo accessibili tutti i nodi. Il budget del percorso comprende ogni ricerca mancante una sola volta.
- **Dettaglio.** Dal 115% in poi vedere i modelli, il prezzo dei singoli nodi ancora da ricercare e, alla selezione, il requisito attuale e il primo sblocco o beneficio. Il prezzo non comprende acquisti successivi. Evitare di riproporre un costo per le tecnologie acquisite. La scheda completa resta disponibile.
- **Continuità.** Nessun riposizionamento dei nodi alle soglie. Il punto sotto le dita e il nodo selezionato devono restare stabili nei limiti del bordo. Il movimento senza cambio di livello non deve ridisegnare i 51 pulsanti in React. Tenere il ritorno alla ricerca, la navigazione da tastiera e i gesti di TECH.1.

## Come cambia la lettura

Nella partita pilota con Acquisti e Utilities, Scale-up richiede quattro ricerche. In [panoramica](../art/tech3/390-overview.webp) si vede la destinazione. Seguendo [il percorso](../art/tech3/390-route.webp) si leggono 348 mila € e 39 punti conoscenza in totale. In [dettaglio](../art/tech3/390-detail.webp) il nodo costa invece 160 mila € e 14 punti. Serve Reattore 50 L e il primo sblocco è Reattore 200 L. Il pulsante giallo apre la scheda. Se si visita [GMP di base](../art/tech3/390-goal.webp) resta disponibile il ritorno a Scale-up.

Le coordinate dei nodi sono indipendenti dallo zoom. Il contenuto cambia al passaggio di soglia, mantenendo nello stesso spazio il budget del percorso e le informazioni del singolo nodo. La vista usa i dati correnti di technologyDossier e techGate. Anche le varianti di mappa e i nodi già acquisiti usano i dati della partita. Nessuna modifica a simulazione, salvataggi o costi.

## Risultati su build Pages locale

Prova con 51 ritratti, sette contatori, due tecnologie già acquisite e 49 prezzi visibili al dettaglio. Ogni prova controlla selezione, obiettivo, pulsanti, limiti dei testi, andata e ritorno. Il salvataggio conserva cassa, conoscenza e tecnologie. I dati sono nei collegamenti della prima colonna.

| Chromium emulato | Altezza utile con Scale-up | Inquadra tutto | Dettaglio |
| --- | ---: | --- | --- |
| [320 × 680](../art/tech3/320-zoom.json) | 202 px | [12%](../art/tech3/320-overview.webp) | [125%](../art/tech3/320-detail.webp) |
| [390 × 844](../art/tech3/390-zoom.json) | 366 px | [22%](../art/tech3/390-overview.webp) | [125%](../art/tech3/390-detail.webp) |
| [667 × 375](../art/tech3/667-zoom.json) | 138 px | [13%](../art/tech3/667-overview.webp) | [125%](../art/tech3/667-detail.webp) |
| [1366 × 768](../art/tech3/1366-zoom.json) | 318 px | [32%](../art/tech3/1366-overview.webp) | [125%](../art/tech3/1366-detail.webp) |

- A 390 px con WebGL via SwiftShader, il pizzico decentrato 100% → 55% → 125% → 100% conserva la stessa area e selezione. Su 12 misure la deriva massima del punto sotto le dita è 0,53 px CSS e al rilascio è zero. Verifiche anche al 75% e al 175%. Lo scenario entra nella CI HUD.
- Con WebGL disattivato, i quattro profili usano le miniature di TECH.1. In orizzontale i contatori e il selettore Albero/Catalogo passano al lato. La vista intermedia a tre colonne evita di sprecare spazio nelle finestre larghe. Nei primi rilievi a due colonne la panoramica da 1366 px arrivava al 23%, su telefono orizzontale la mappa lasciava 95 px in altezza.
- Prima della consegna di TECH.3, correzione del primo tocco sui comandi dopo un pizzico nella [PR #323](https://github.com/lallievi-cell/aurelia/pull/323). La [prima verifica HUD](https://github.com/lallievi-cell/aurelia/actions/runs/52855799052) aveva trovato il 25% invece del 50%. Riprodotto cinque volte prima della modifica. Dopo la correzione cinque sequenze corrette su cinque. Il test esige tutti i passaggi 100%, 75%, 50%.

## Ripetere le prove

Dalla radice del progetto, con preview Pages su http://127.0.0.1:8080/aurelia/ e Chromium installato, oppure con AURELIA_TEST_URL e CHROMIUM_PATH.

```sh
node --test scripts/tech-atlas-facts.test.mjs scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs
node scripts/tech-zoom.mjs test-results/zoom 390
for width in 320 390 667 1366
do
  node scripts/tech-zoom.mjs test-results/zoom-light "$width" --light
done
node scripts/tech-atlas.mjs test-results/gestures
node scripts/technology-journey.mjs test-results/technology 390
node scripts/study-journey.mjs test-results/study 390 blocked
```

**Limiti e seguito.** Alla minima scala di 320 e 667 px lo spazio per etichette e tocchi è ridotto. Per i nomi completi e una scelta precisa usare il selettore dei rami o aumentare lo zoom. TECH.4 affronta gerarchia e contrasto delle schede, comprese le etichette lunghe. Restano da provare un telefono fisico, in particolare Pixel 10 Pro, e il catalogo ampliato previsto da TECH.8.
