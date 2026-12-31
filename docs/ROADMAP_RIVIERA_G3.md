# Roadmap G3 · Riviera Naturale

31 dicembre 2026 · Base `main` `e3a1153` (ciclo `TECH.1–TECH.8` completato e online) · Approvata da Luca

## Obiettivo

Portare l'ambientazione esterna attorno al Campus da un'isola geometrica e regolare a una **Riviera mediterranea viva e naturale**, ispirata alla chiarezza di *Two Point Campus*, senza aumentare il carico grafico né rallentare il motore su mobile.

## Audit di partenza (`G2.8` / `e3a1153`)

Dall'analisi visiva in gioco (desktop e telefono reale) e del codice sorgente in `src/tycoon/art/` emergono otto criticità:

1. **Isola a rettangolo smussato e piatta** (`park.ts`, `lakeWater.ts`): contorno costruito da un rettangolo arrotondato (`r = 20`) parallelo alla griglia con micro-ondulazione minima (`±0,35` u) solo sulla fascia sabbiosa; tutto il prato perimetrale resta piano a `y = -0,32`.
2. **Incrocio stradale a X e quattro terminali ciechi** (`threeCampus.ts`, `avenue.ts`, `avenueMotion.ts`, `roadDetails.ts`): i due assi dritti sporgono di `12` u oltre il campus e chiudono in capsule a U nel prato; all'angolo Sud-Est l'incrocio forma due monconi corti attorno al Belvedere.
3. **Alberi disposti a passo fisso e colori a pois** (`landscape.ts`, `park.ts`): sui lati Sud, Est e Ovest gli alberi seguono cicli a passo costante (`5,6–6,0` u) senza jitter X/Z; circa il 30–40% delle chiome è rosa/arancio distribuito uniformemente invece che concentrato in fioriture naturali.
4. **Borgo allineato col righello** (`lakesideVillage.ts`): case in fila dritta sulla stessa quota e profondità, con alberelli conici ripetitivi in fioriere identiche.
5. **Isolotti esterni ottagonali a tetto piatto** (`riviera.ts`, `shoreIslands.ts`): poligoni secchi a 13 facce con cima erbosa orizzontale e 3 alberi rigidi.
6. **Acqua con trattini bianchi periodici** (`lakeWater.ts`): ripetizione visibile delle creste bianche in panoramica verticale e fascia turchese che disegna un rettangolo smussato uniforme.
7. **Parcheggio, Area Tecnica e Lungolago rigidi** (`exteriorArchitecture.ts`, `lakefront.ts`): raccordi squadrati col prato e diga rettilinea a Ovest.
8. **Prato esterno uniforme** (`park.ts`, `parcelLandscape.ts`): scarsa variazione cromatica naturale tra zone soleggiate vicino alla sabbia, ombra dei boschi e margini del campus.

## Decisioni approvate da Luca

- **Angolo Sud-Est (`G3.2`)**: **piccola rotonda alberata percorribile dai veicoli** (ulivo/aiuola centrale, anello d'asfalto dimensionato su `avenueMotion.ts` per furgone, auto e navetta, precedenze e raggi di sterzata verificati da test meccanici).
- **Vegetazione (`G3.3`)**: filari ordinati *solo* lungo i viali formali; boschi e parco esterno organizzati in macchie mediterranee naturali (pini marittimi, ulivi, cipressi, arbusti e rocce) alternate a radure.
- **Vincoli assoluti**: zero modifiche a regole di gioco, griglia edificabile (`20×16` e `32×24`), confini dei lotti acquistabili, navigazione interna o salvataggi.

## Budget di prestazioni e qualità

Baseline misurata con `scripts/g28-campus.mjs` su `e3a1153` (Chromium SwiftShader, `deviceScaleFactor: 1`, `balanced`, pausa):

| Panoramica baseline (`G2.8`) | Chiamate | Triangoli | Budget massimo `G3` |
| --- | ---: | ---: | --- |
| `32×24`, `1280×800` | `269` | `217.260` | `≤ 275` chiamate · `≤ 230.000` tri |
| `20×16`, `1280×800` | `241` | `171.013` | `≤ 248` chiamate · `≤ 185.000` tri |
| `32×24`, `390×844` | `271` | `220.000` | `≤ 275` chiamate · `≤ 230.000` tri |
| `20×16`, `390×844` | `243` | `173.753` | `≤ 248` chiamate · `≤ 185.000` tri |

Ogni tappa mantiene **una sola shadow map**, nessuna passata GPU extra, culling attivo su costa/boschi/lago/distretti, supporto ai profili `low / balanced / high`, pausa e `reducedMotion`.

## Tappe (`G3.0 → G3.6`)

| Tappa | Stato | Ambito e file principali | Criteri di accettazione |
| --- | --- | --- | --- |
| **G3.0** | **Completata** | `ROADMAP_RIVIERA_G3.md`, `ROADMAP_MONDO.md`, `ROADMAP_GRAFICA.md` | Audit, decisioni di Luca, baseline `G2.8` salvata e budget bloccati. |
| **G3.1** | **Completata** ([report](implementation/G3.1.md)) | `coastProfile.ts`, `park.ts`, `lakeWater.ts`, `landscape.ts` (quota appoggio alberi), `scripts/g31-coast.test.mjs` | Costa organica condivisa tra isola e shader acqua: calette sabbiose, capi rocciosi con strati/muretti a secco e affioramenti irregolari, banchina ovest protetta (`R = 20`), micro-rilievi fuori dal campus (`y ≤ +0,93`), sfumature prato naturali, acqua senza trattini periodici. **0 draw call in più** (`269` desktop / `271` mobile su `32×24`). |
| **G3.2** | **Completata** ([report](implementation/G3.2.md)) | `roadNetwork.ts`, `threeCampus.ts`, `avenue.ts`, `avenueMotion.ts`, `roadDetails.ts`, `exteriorArchitecture.ts`, `belvedere.ts`, `coastProfile.ts`, `landscape.ts`, `scripts/g32-roads.test.mjs` | Eliminati incrocio a X e 4 mozziconi ciechi; **3 rotonde alberate percorribili** (`SE` ulivo raccordata in diagonale al Belvedere, `SO` cipresso, `NE` ulivo con ponticello verso il Borgo); parcheggio con camminamento/fioriere d'alloro e area tecnica con siepi schermanti. Loop C¹ verificato su 360 s senza stalli e **`−3` draw call** su tutte le panoramiche (`266` desktop / `268` mobile su `32×24`). |
| **G3.3** | **Completata** ([report](implementation/G3.3.md)) | `tools/blender/campus_grove.py`, `grove.generated.ts`, `park.ts`, `landscape.ts`, `scripts/g33-groves.test.mjs` | Nuove chiome scolpite in Blender (`canopy` 7 masse `380` tri, `cypress` curva a S `216` tri, pino `umbrellaPine` 6 ventagli `246` tri); 6 boschetti mediterranei organici + viali formali singoli; `89%` verde / `11%` fioriture focalizzate. `11` batch invariati, **`−27.830` tri** su `32×24` (`192.440` desktop / `195.180` mobile). |
| **G3.4** | **Completata** ([report](implementation/G3.4.md)) | `lakesideVillage.ts`, `lakefront.ts`, `belvedere.ts`, `scripts/g34-districts.test.mjs` | Case del borgo sfalsate con vicoli e archi fioriti, ulivi/cipressi scolpiti e raccordo pulito al ponte pedonale NE; lungolago ovest con cipressi snelli, aiuole multi-lobo e massi calcarei alle testate; Belvedere con 7 anfore, 2 panchine panoramiche e scogli. Invariate le 6 draw call dei distretti (`23.898` tri ≤ `24k`) e **`+0` tri** riflessi. |
| **G3.5** | **Completata** ([report](implementation/G3.5.md)) | `tools/blender/riviera_islets.py`, `islets.generated.ts`, `riviera.ts`, `shoreIslands.ts`, `parcelLandscape.ts`, `landscape.ts`, `scripts/g35-islets.test.mjs` | Isolotti esterni rimodellati in **Blender 4.0.2** con scogliere stratificate, cime erbose in pendenza (`0,474 × h`), faraglioni, pini marittimi, cipressi e macchia (`−1.922` tri isolotti, `−595` tri riflessi); prati dei lotti liberi scaldati in verdi mediterranei naturali con pulizia totale all'acquisto. **`0` draw call in più.** |
| **G3.6** | **Completata** ([report](implementation/G3.6.md)) | `scripts/g36-certification.test.mjs`, suite `g28-*`, `g212-*`, `campus-saves`, `g31-*..g35-*`, `?prestazioni=1` | **Ciclo `G3` chiuso lato software.** `588/588` test verdi, 4 rotazioni e 6 suite browser senza errori, zero perdite di memoria (`718/71/38` phone, `785/88/45` wide). Totale `G2.8 → G3`: **`−3` call / `−24.779` tri (`−11,4%`)** su `32×24` desktop, **`−3` / `−25.443` (`−11,6%`)** mobile, fino a **`−41.674` tri** sulle rotazioni. Resta aperto il solo test fisico via `?prestazioni=1`. |

## Continuità multi-AI

- Lavorare su un ramo dedicato per tappa (`art/g3-1-costa`, `art/g3-2-strade`, ...).
- Ad ogni pacchetto: catturare baseline prima e risultato dopo dalle stesse camere (`scripts/g28-campus.mjs`), salvare confronti leggibili in `docs/art/g3*/`, scrivere scheda in `docs/implementation/G3.*.md` e aggiornare in cima `docs/DEVELOPMENT_STATUS.md`.
- Non toccare `package-lock.json` né inserire `test-results/` nei commit.
- Dichiarare una versione online solo dopo PR con CI verde, merge su `main` e workflow GitHub Pages completata con `build` + `deploy` `success`.
