# M7.4a — Safe Static InstancedMesh Batching (Draw-Call Reduction)

2026-12-20. Branch `aurelia-perf/m7-4a-draw-call-batching` off `main` `f8e92b1` (`M3.2c.3` live su GitHub Pages, run `50550294960` `build` + `deploy` `completed/success`).

## Obiettivo
Ridurre il numero elevato di draw call rilevato dalla prima baseline `M7.4` (`976` draw call su un campus da 5 stanze) senza alterare silhouette, bevel, colori, ombre, cutaway, targhe o picking interattivo.

## Modifiche
- **Nuovo helper [`src/tycoon/art/staticBatch.ts`](../../src/tycoon/art/staticBatch.ts)** (`batchStaticTree`):
  - Raggruppa mesh statiche opache, non testurizzate, non interattive e senza emissivo reale (controllando `emissiveIntensity > 0 && emissive rgb > 0`, perché Three.js inizializza `emissiveIntensity` a `1` anche con emissivo nero `#000000`) in `THREE.InstancedMesh` con `instanceColor`.
  - Esclude automaticamente targhe (`aurelia-room-plaque`, `aurelia-site-sign`), nodi con `userData.type`/`roomId`/`equipmentSlot`, trasparenti e materiali con texture o emissivo acceso.
  - Libera i materiali singoli non più referenziati dentro il gruppo dopo la sostituzione.
- **Integrazione nei generatori architettonici e di arredo**:
  - [`src/tycoon/art/roomEnvelope.ts`](../../src/tycoon/art/roomEnvelope.ts): riutilizzo di una `BoxGeometry(1,1,1)` scalata per i pannelli senza bevel + batching di `low` e `high` per parete.
  - [`src/tycoon/art/exteriorArchitecture.ts`](../../src/tycoon/art/exteriorArchitecture.ts): batching su ingresso, parcheggio/auto e impianti esterni.
  - [`src/tycoon/art/roomDecor.ts`](../../src/tycoon/art/roomDecor.ts): batching per prop a terra e a parete.
  - [`src/tycoon/art/starterInteriors.ts`](../../src/tycoon/art/starterInteriors.ts): batching per arredi interni starter.

## Misurazioni reali prima/dopo
**Per modulo (Node, geometrie reali)**:
| Modulo | Mesh prima | Mesh dopo | Delta | Triangoli |
|---|---:|---:|---:|---:|
| `roomEnvelope` (`pilot 3×2`) | 142 | 58 | **-59%** | 11.448 (invariati) |
| `parking` | 118 | 26 | **-78%** | 10.984 (invariati) |
| `utilities` | 103 | 22 | **-79%** | 10.648 (invariati) |
| `entrance` | 28 | 14 | **-50%** | 4.060 (invariati) |
| `starterInterior` (`hq`) | 20 | 13 | **-35%** | 2.160 (invariati) |
| `aurelia-decor-bookshelf` | 16 | 8 | **-50%** | 1.728 (invariati) |

**Campus WebGL reale (5 stanze arredate, Chrome headless SwiftShader `1440×900`, `dpr: 1`, tier `balanced`)**:
- `calls`: **`976 → 684`** (**`-292` draw call, `-29,9%`**).
- `geometries`: **`507 → 491`** (`-16`).
- `textures`: **`22 → 22`**.
- `triangles`: `139.982 → 140.630` (`+0,46%`, lieve variazione del frame/animazione; identici a livello di singolo modulo).
- `rebuildMs`: `102,7 → 117,7` ms (una tantum alla ricostruzione scena, mai per frame).
- Picking stanza e ispettore verificati (`inspectorOpen: true`), zero errori console, screenshot `overview` e `closeup` prima/dopo ispezionati e indistinguibili.

## Test e build
- `node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs`: **156/156 pass** (eseguito prima del fix di 2 righe `hasEmissive`; nessun file motore modificato).
- `npm run typecheck` e `vite build --config vite.pages.config.ts`: eseguiti dopo il fix finale.

## Prossimi passi (`M7.4b`)
- Ridurre ulteriormente le ~`684` draw call unificando i bevel `RoundedBoxGeometry` per famiglia di parete / batching cross-stanza dove possibile (senza rompere cutaway né picking).
- Misurare FPS reali `p50/p95/p99` e memoria su campus grande (12+ stanze) su hardware fisico desktop e Android.
