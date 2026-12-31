# TECH.8 · Prestazioni e collaudo mobile

Ultimo passo del ciclo sull’albero tecnologico ([TECH.1–8](../ROADMAP_TECH.md)). La mappa riduce i layout forzati e i ricalcoli di stile durante trascinamento e pizzico, gestisce correttamente le interruzioni e la rotazione, scala senza sovrapposizioni fino a **75 tecnologie**, conserva piena compatibilità con i salvataggi precedenti e aggiunge un misuratore locale facoltativo **`?prestazioni=1`**. Regole, catalogo, prezzi, prerequisiti e salvataggi restano invariati.

## Confronto diretto prima e dopo (TECH.7 vs TECH.8)

Misure eseguite sulla stessa macchina Linux con Chromium headless su due bundle Pages reali: base **TECH.7** (`4019ac8`) e versione **TECH.8**, con gli stessi gesti di panoramica e pizzico su 51 nodi e 60 collegamenti. I dati completi sono in [TECH.8-misure.csv](../art/tech8/TECH.8-misure.csv), [before-summary.json](../art/tech8/before-summary.json) e [after-summary.json](../art/tech8/after-summary.json).

![Confronto prestazioni TECH.7 vs TECH.8](../art/tech8/perf-compare.webp)

| Profilo | Layout forzati (Δ) | Ricalcoli stile (Δ) | Ingresso freddo (ms) | Ingresso caldo (ms) | p95 gesti (ms) | Δ heap JS (6 cicli) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **390 × 844 WebGL** (`SwiftShader`) | 159 → **68** (−57%) | 193 → **108** (−44%) | 15.039 → **11.101** (−26%) | 1.742 → 1.971 | 1.299,9 → **650,0** (−50%) | 1,18 → 1,18 MiB |
| **320 × 680 light** | 155 → **65** (−58%) | 200 → **113** (−44%) | 345 → 403 | 185 → 197 | 33,4 → 50,0 | 0,76 → 0,79 MiB |
| **390 × 844 light** | 154 → **65** (−58%) | 200 → **112** (−44%) | 349 → 358 | 184 → 217 | 49,9 → 50,0 | 0,77 → 0,72 MiB |
| **667 × 375 light** | 159 → **64** (−60%) | 204 → **113** (−45%) | 359 → 357 | 202 → 216 | 50,1 → 50,1 | 0,69 → 0,78 MiB |
| **1366 × 768 light** | 62 → **28** (−55%) | 85 → **51** (−40%) | 430 → 473 | 255 → 279 | 33,4 → 33,3 | 0,75 → 0,79 MiB |

*Nota trasparente*: tutti i tempi in tabella provengono da emulazione software Linux (`SwiftShader` o `--disable-webgl`) su un singolo passaggio per bundle; non vanno interpretati come FPS reali su GPU mobile. La riduzione strutturale dei layout forzati (`−55%`–`−60%`) e dei ricalcoli di stile (`−40%`–`−45%`) è deterministica e indipendente dal driver grafico.

## Interventi tecnici

- **Grafo e percorsi** (`technologyOverview.ts`, `technologyRoute.ts`, `technologyTrail.ts`): cache del grafo statico di default con mappa `unlocks` O(N), mappe `laneByArea` / `TECH_BY_ID` / `DEPTH_BY_ID` O(1) e parametri opzionali per provare cataloghi estesi a 75 nodi senza toccare il catalogo reale.
- **Camera e gesti** (`useTechnologyCamera.ts`): cache di `rectLeft`/`rectTop` (eliminata la lettura sincrona `getBoundingClientRect()` da `pointermove`), deduplica delle scritture SVG sulla minimappa, `will-change: transform` attivo solo durante `pinch`/`glide`, arresto anticipato dell’inerzia contro i bordi, annullamento pulito su `visibilitychange` e callback memoizzate.
- **Albero React e CSS** (`TechnologyNode.tsx`, `TechnologyMinimap.tsx`, `technologyNode.css`, `AureliaGame.tsx`): `React.memo` su nodi, collegamenti e minimappa; `useMemo`/`useCallback` su mappe e gestori in `TechnologyMap`; `contain: layout style` senza tagliare scintille o sigilli. La coda condivisa delle anteprime (`previewQueue.ts`, limite `64` voci) è invariata e verificata da `g212-preview.test.mjs`.

## Scalabilità a 75 tecnologie, interruzioni e salvataggi

- **75 tecnologie** (`scripts/tech-scale-save.test.mjs`): aggiunti i 24 nodi mancanti previsti da [CAMPAGNA_75.md](../CAMPAGNA_75.md) e [PIANO_INTEGRAZIONE_V31.md](../PIANO_INTEGRAZIONE_V31.md). Tutti i 4 layout (`portrait`, `regular`, `wide`, `short`) risolvono grafo, disposizione e instradamento in **5,8 – 15,6 ms** con **zero sovrapposizioni** e **zero frecce che attraversano schede**. I percorsi profondi (`c9_brand`, `p7_zero`, `r8_pipe`, `l6_dist`) risultano aciclici e privi di segmenti spuri.
- **Salvataggi precedenti**: verificati salvataggi legacy privi di `mastered`, `products`, `navigationVersion`, `scenarioId`, `activeScenario`, `policies` e `freeConnectionTiles`, oltre a partite intermedie e scenari. Nessuna mutazione di `Game` da parte degli helper di sola lettura, sblocco e ricarica verificati anche nel browser reale (`scripts/tech-perf.mjs`).
- **Interruzioni e rotazione**: `touchCancel` a metà pizzico azzera subito `data-gesturing`; `visibilitychange` annulla gesti e inerzia; la rotazione `390×844 → 844×390 → 390×844` conserva selezione (`Scale-up`) e zoom (`140%`) senza overflow.

| Quattro formati e rotazione | Misuratore `?prestazioni=1` | Sequenza di recupero |
| --- | --- | --- |
| ![Quattro formati verificati](../art/tech8/viewports-grid.webp) | ![Misuratore prestazioni albero](../art/tech8/390-meter.webp) | ![Sequenza recupero rotazione](../art/tech8/390-recovery-anim.webp) |

## Verifiche eseguite e collaudo fisico

- **Test unitari**: **493/493** su 9 suite engine/tech (inclusa la nuova `scripts/tech-scale-save.test.mjs`, 8/8) e **7/7** su `scripts/g212-preview.test.mjs`.
- **Statica e build**: `npm run typecheck`, ESLint sui file toccati (0 errori, 0 avvisi), `vite build --config vite.pages.config.ts`, `npm run build`.
- **Regressioni Playwright** (tutte verdi contro il bundle `TECH.8`): `tech-atlas.mjs` (`drift: 0,52 px`, 51/51 ritratti distinti in panoramica, selezione e orizzontale), `tech-zoom.mjs 390`, `tech-nodes.mjs 320` (0 rilievi su tutti e 3 i livelli), `tech-paths.mjs 390`, `tech-dossier.mjs 390 --light`, `tech-confirm.mjs 390` e `technology-journey.mjs 390`.
- **Collaudo su telefono fisico (incluso Pixel 10 Pro)**: aprire [l’albero con il misuratore locale](https://lallievi-cell.github.io/aurelia/?prestazioni=1), entrare in **Tecnologie**, premere **Misura albero**, eseguire panoramica e pizzico su rami diversi, poi premere **Termina misura**. Annotare FPS, mediana, p95, tempo di ingresso, nodi/ritratti pronti e memoria JS stimata (nessun dato viene salvato o inviato). Senza `?prestazioni=1` il misuratore non viene montato.

## Riprodurre localmente

```sh
node --test scripts/tech-scale-save.test.mjs
node --experimental-strip-types --test scripts/g212-preview.test.mjs
AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/tech-perf.mjs test-results/tech8/after
```
