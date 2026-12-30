# TECH.5 · Percorsi e minimappa

[Roadmap TECH](../ROADMAP_TECH.md) · [Stati e miniature](TECH.4.md) · [Base 82d146f](https://github.com/lallievi-cell/aurelia/commit/82d146f08e219c5cd633d17dfd15ae409a8b8fc6) · [Anteprima della mappa](../art/tech5/390-scaleup-map.webp)

## Come seguire un percorso

1. Trascina la minimappa per spostare la vista. Se nessuna tecnologia è selezionata, tocca un punto per raggiungerlo.
2. Scegli una tecnologia. Il pulsante **Percorso** sulla minimappa apre un diagramma delle tappe. La linea continua unisce due tecnologie dello stesso ramo. Quella tratteggiata collega rami diversi. Il numero segue l’ordine della scheda e il simbolo indica lo stato.
3. Tocca una tappa. Partendo dalla panoramica, la vista torna al 100%. Negli altri livelli conserva lo zoom. La bandiera rimane sulla meta e la freccia con il suo nome riporta lì in un tocco.
4. Esc o la croce chiudono il diagramma senza cambiare selezione. Nei percorsi lunghi si può scorrere tra le tappe mantenendo visibili la meta e il totale. Usare il selettore di ramo per abbandonare il percorso.

| Scale-up | Analitica | Ritorno a Scale-up |
| --- | --- | --- |
| ![Due rami con un requisito comune](../art/tech5/390-scaleup-stops.webp) | ![Analitica centrata con il comando di ritorno](../art/tech5/390-scaleup-step.webp) | ![Meta centrata](../art/tech5/390-scaleup-goal.webp) |

Nella prima partita di prova servono GMP di base, Reattore 50 L e Analitica per raggiungere Scale-up. Il totale di 348 mila € e 39 conoscenza comprende anche Scale-up e conta GMP una sola volta. Nella seconda partita GMP è già sbloccata. Per Processo asettico restano sei tecnologie, per 670 mila € e 60 conoscenza. La spunta verde identifica GMP, esclusa da numerazione e spesa. La navigazione lascia invariati cassa, conoscenza e tecnologie della partita.

## Criteri e verifiche

- **Collegamenti.** In ogni disposizione si controllano la corrispondenza con i 60 archi del catalogo, le entrate e le uscite distinte, lo spazio per le punte e la distanza dalle altre carte. La posizione dei nodi non dipende dal percorso selezionato.
- **Percorso completo.** La vista usa technologyTrail per risalire dagli obiettivi ai requisiti condivisi, comprese le tappe acquisite. Una dipendenza che attraversa più livelli ha spazi riservati fra le carte. Il calcolo della spesa e l’ordine delle ricerche mancanti restano affidati a technologyRoute. Nessuna modifica a simulazione, salvataggi o identificativi.
- **Navigazione.** Test su due partite indipendenti in Chromium, con input touch emulato sui telefoni e mouse sul desktop. Il test confronta le frecce evidenziate con le dipendenze del catalogo, prova tutti i pulsanti dei due diagrammi e verifica centratura e ritorno. Il limite di scorrimento è incluso nel calcolo della centratura.
- **Catalogo.** A 320 e 667 px si apre anche il diagramma di ciascuna delle 51 tecnologie con Invio e si esce con Esc. Controlli su stato, testo, dimensione minima di 44 px e assenza di sovrapposizioni. I test del diagramma usano le miniature leggere senza WebGL. I test separati [dei gesti](../art/tech5/result.json) e [dello zoom](../art/tech5/390-zoom.json) usano WebGL via SwiftShader.

| Formato emulato | Esempio | Misure |
| --- | --- | --- |
| 320 × 680 | [Tre rami e una tappa acquisita](../art/tech5/320-asettico-stops.webp) | [Percorsi e catalogo](../art/tech5/320-paths.json) |
| 390 × 844 | [Panoramica con bandiera](../art/tech5/390-scaleup-map.webp) | [Percorsi](../art/tech5/390-paths.json) |
| 667 × 375 | [Percorso orizzontale](../art/tech5/667-asettico-stops.webp) | [Percorsi e catalogo](../art/tech5/667-paths.json) |
| 1366 × 768 | [Requisito selezionato](../art/tech5/1366-scaleup-step.webp) | [Percorsi](../art/tech5/1366-paths.json) |

Con Chromium installato e la build Pages servita su http://127.0.0.1:8080/aurelia/ oppure con CHROMIUM_PATH e AURELIA_TEST_URL impostati, eseguire dalla radice del progetto.

```sh
node --test scripts/tech-links.test.mjs scripts/tech-trail.test.mjs
for width in 320 667
do
  node scripts/tech-paths.mjs test-results/paths "$width" --catalogue
done
for width in 390 1366
do
  node scripts/tech-paths.mjs test-results/paths "$width"
done
node scripts/tech-atlas.mjs test-results/gestures
node scripts/tech-zoom.mjs test-results/zoom 390
node scripts/technology-journey.mjs test-results/journey 390
```

**Integrazione.** Il workflow HUD distribuisce la stessa suite su due esecutori. Desktop e orizzontale grande girano insieme ai controlli specifici dell’albero. Verticale e orizzontale piccolo girano sull’altro esecutore. Entrambi conservano le proprie prove. Senza argomenti lo script HUD esegue ancora tutti e quattro i profili.

**Prossimo passo.** TECH.6 porta nelle schede le anteprime degli sblocchi e separa il costo di ricerca dalla spesa per costruire o acquistare sul campus. Restano aperti il collaudo su dispositivo fisico e la misurazione delle prestazioni mobili di TECH.8.
