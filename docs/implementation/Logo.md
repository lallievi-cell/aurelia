# Stemma di Pharma Campus Tycoon

30 dicembre 2026 · Base `e08c26f` · Branch `brand/crest-pharma-campus`

![Stemma del gioco](../../public/brand/emblem-compact.png)

Lo stemma riprende la beuta azzurra e la capsula del titolo illustrato. Il collo della beuta supera il bordo oro. Per conservarne il profilo usare il riquadro quadrato intero, senza maschera circolare né seconda cornice.

## Risorse per il gioco e per le prossime anteprime

| Destinazione | Risorsa | Uso |
| --- | --- | --- |
| Barra del campus, logo compatto e icona del browser | [emblem-compact.png](../../public/brand/emblem-compact.png) | PNG trasparente da 128 px |
| Testate, video, logo grande e immagini di condivisione | [emblem.webp](../../public/brand/emblem.webp) | WebP trasparente da 512 px |
| Menu iniziale e fondazione | [campus-title.webp](../../public/brand/campus-title.webp) | Titolo illustrato esistente, invariato |

Gli strumenti di anteprima esterni, inclusi quelli di G2, devono leggere il WebP al posto di `public/brand/emblem.svg`. Nei video verticali M5b.1 da 900 × 1440 px lo stemma occupa un riquadro di 96 px a partire da 68 px dal bordo superiore. Il margine lascia spazio alle icone del telefono, che variano in base al lettore.

Il generatore in `scripts/generate-brand-renders.mjs` compone [la scheda](../../public/og.jpg) e [il banner](../../public/x-banner.jpg) con lo stesso WebP. La build Pages include entrambi i formati del simbolo in `/aurelia/brand/`. L'icona PNG sostituisce le due copie di `favicon.svg`.

## Verifica e coordinamento

- Chromium sulla build Pages locale con un campus salvato. A 320 × 720, 390 × 844, 844 × 390 e 1280 × 800 lo stemma misura rispettivamente 22, 28, 34 e 40 px. Nessun errore di pagina o scorrimento orizzontale. Decodifica di icona e WebP verificata.
- La prova HUD controlla anche la decodifica, il profilo intero e l'assenza di cornice CSS. Restano ai workflow della PR la prova completa dell'interfaccia e il percorso di gioco.
- Superati 626 test locali in nove file, verifica degli ingombri, TypeScript, build Pages, sviluppo e produzione. Migrazione saltata in assenza di database locale.
- Modifica grafica indipendente da G2.0 e dalla carriera in [#304](https://github.com/lallievi-cell/aurelia/pull/304). Nessun cambiamento a modelli, simulazione, salvataggi o file a lock esclusivo. Riportare l'esito di PR e deploy nel registro condiviso quando viene rilasciato il lock.
