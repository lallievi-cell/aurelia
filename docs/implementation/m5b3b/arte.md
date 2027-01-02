# R7 · Come leggere lo Studio

[Scenari di mercato](../M5b.3b.md) · [Prova in campagna](partita.md) · 2 gennaio 2027

Il **Proiettore comparativo** occupa la quarta postazione dello Studio sviluppo prodotti. Sullo schermo curvo le due tracce si allontanano e tornano vicine mentre il ricercatore confronta i prezzi. Il movimento dura quattro secondi per ciclo e si ferma se il lavoro si interrompe. Le tracce segnalano l’attività. Per leggere le stime relative ai tre prezzi si apre **Bilancio → Mercato**.

L’**Archivio ipotesi** è una decorazione da parete facoltativa da 1.500 €. Non modifica la domanda, le previsioni o il morale. Lo stato si legge anche contando le schede.

| Schede | Significato |
| --- | --- |
| Nessuna | Lo Studio non ha ancora archiviato una previsione. |
| Una con linguetta ambra | Uno studio è in corso, anche se esiste già un confronto precedente. |
| Due con linguette verdi | È disponibile un confronto archiviato. |

## Spazio e accessi

Lo Studio resta di 3 × 2 caselle. La quarta postazione viene cercata dopo aver riservato l’ingresso, le tre postazioni esistenti e gli arredi a terra collocati a mano. Così la ricerca conserva anche le macchine spostate automaticamente per lasciare libera la porta. Se un allestimento manuale occupa tutti i centri liberi, occorre scegliere una collocazione compatibile o spostare un oggetto.

La [prova di disposizione](../../../scripts/aurelia-production-art.test.mjs) copre 24 ordini di installazione per quattro orientamenti del Proiettore, con i tre strumenti di base e l’Archivio. Controlla anche i sei possibili punti d’ingresso e il passaggio da tre a quattro postazioni con una macchina già spostata manualmente sul nuovo posto.

## Modelli e verifica

Il [generatore Blender](../../../tools/blender/market_projector.py) produce la scocca, le due tracce e l’archivio. Il [modello in scena](../../../src/tycoon/art/marketProjector.ts) misura 1,54 × 0,99 × 1,61 unità di gioco, margine incluso. La geometria riunita in istanze ha 14 parti da disegnare. Le due tracce scorrono su guide separate e conservano la curvatura dello schermo. Il [test di animazione](../../../scripts/g24-network.test.mjs) controlla i due estremi, 129 istanti del ciclo, la sosta e le schede dell’Archivio.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/blender/market_projector.py
node scripts/aurelia-equipment-footprints.mjs
node --test scripts/aurelia-production-art.test.mjs scripts/g24-network.test.mjs
```
