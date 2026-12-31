# TECH.7 · Animazioni, suoni e conferme

Alla conferma valida di una ricerca o di una padronanza, l’albero tecnologico mostra una fascia compatta in smalto costiero, riproduce un segnale sonoro dedicato e anima una sola volta il nodo sbloccato e i collegamenti appena resi disponibili. Nessuna animazione parte su acquisti respinti, riaperture della scheda, cambi di vista o ricariche della pagina.

## Confronto prima e dopo

Il vecchio avviso di [TECH.6](TECH.6.md) copriva la barra degli strumenti e i nodi **GMP di base** e **Analitica**, elencando i passaggi successivi come testo non cliccabile. In TECH.7 la fascia a due righe riassume solo gli sblocchi principali, sposta le nuove tecnologie disponibili in pulsanti scorrevoli da almeno 44 × 44 px CSS e resta leggibile per 15 secondi senza impedire la lettura del nodo appena acquisito.

### 390 × 844 (mobile verticale, WebGL SwiftShader)

![Confronto prima e dopo 390x844](../art/tech7/390-compare-unlock.webp)

### 1366 × 768 (desktop, senza WebGL)

![Confronto prima e dopo 1366x768](../art/tech7/1366-compare-unlock.webp)

## Sequenza una tantum, padronanza e movimento ridotto

- Al momento dello sblocco compaiono dieci scintille radiali ambra e verde acqua sul nodo (`data-celebration="unlock"`), un impulso animato sui collegamenti in uscita (`path.reveal-pulse`) e il pulsante rapido per saltare al nodo successivo. Dopo `1,65 s` l’animazione si ferma (`data-motion="done"`), senza ripartire allo zoom.
- L’approfondimento (`mastery`) usa una fascia viola reale e oro, sigillo dedicato (`Award`), nessun collegamento in uscita animato e tono sonoro distinto.
- `prefers-reduced-motion: reduce` (rilevato anche in tempo reale) sopprime scintille, impulsi e transizioni, lasciando visibili la conferma testuale e i pulsanti di salto o chiusura (`Esc` o `×`).
- I segnali `soundTechUnlock` e `soundTechMastery` passano dal canale `cue()` di `src/tycoon/audio.ts`: con audio disattivato o volume a zero non viene creato alcun oscillatore.
- `commitCelebrationOnce` e `reconcileCelebrationSeen` impediscono repliche nella stessa sessione senza aggiungere nuovi campi al salvataggio né modificare regole, costi o simulazione.

| Sequenza animata (390 × 844 WebGL) | Padronanza (viola e oro) | Movimento ridotto |
| --- | --- | --- |
| ![Sequenza sblocco animata](../art/tech7/390-unlock-anim.webp) | ![Conferma padronanza](../art/tech7/390-mastery.webp) | ![Conferma con movimento ridotto](../art/tech7/390-reduced.webp) |

## Copertura e verifiche ripetibili

- **Motore e statica**: **485 test unitari superati** su 8 suite (inclusa `scripts/tech-celebration.test.mjs`), `npm run typecheck`, ESLint sui file modificati/nuovi senza errori o avvisi, build Pages e build di produzione riuscite.
- **Browser**: superate anche `scripts/technology-journey.mjs 390`, `scripts/tech-dossier.mjs 390 --light` e `scripts/tech-paths.mjs 390`.
- **Nota sul video**: in questo container non è installato il binario `ffmpeg` di Playwright per il `recordVideo` `.webm`; la sequenza animata sopra è una WebP animata da 10 fotogrammi reali acquisiti su Chromium WebGL (`SwiftShader`).

Con il bundle Pages in anteprima sulla porta 8080, eseguire dalla radice del progetto:

```sh
node --test scripts/tech-celebration.test.mjs
node scripts/tech-confirm.mjs test-results/tech-confirm 390
for width in 320 390 667 1366
do
  node scripts/tech-confirm.mjs test-results/tech-confirm "$width" --light
done
```

| Prova in Chromium | Schermata | Risultato |
| --- | --- | --- |
| 320 × 680 senza WebGL | [Conferma 320](../art/tech7/320-light-confirm.webp) | [JSON](../art/tech7/320-light-confirm.json) |
| 390 × 844 senza WebGL | Conferma (layout verificato) | [JSON](../art/tech7/390-light-confirm.json) |
| 390 × 844 con SwiftShader | [Confronto](../art/tech7/390-compare-unlock.webp) · [Animazione](../art/tech7/390-unlock-anim.webp) | [JSON](../art/tech7/390-confirm.json) |
| 667 × 375 senza WebGL | [Orizzontale](../art/tech7/667-light-confirm.webp) | [JSON](../art/tech7/667-light-confirm.json) |
| 1366 × 768 senza WebGL | [Confronto desktop](../art/tech7/1366-compare-unlock.webp) | [JSON](../art/tech7/1366-light-confirm.json) |

La prova di ascolto e fluidità su smartphone fisico resta per [TECH.8](../ROADMAP_TECH.md).
