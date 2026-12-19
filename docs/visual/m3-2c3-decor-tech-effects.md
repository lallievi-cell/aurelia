# M3.2c.3 — Tech-Gated Decor, Real Gameplay Effects, Physical Fit Check & M7.4 Baseline

2026-12-19. Branch `aurelia-ux/m3-2c3-decor-fit-telemetry` off `main` `243886c` (`M3.2c.2` live su GitHub Pages, run `50548180515` `build` + `deploy` `completed/success`).

## Problema risolto
Dopo `M3.2c.2` restavano tre limiti concreti:
1. I 6 decori erano tutti sbloccati fin dalla Settimana 1 senza legame con l'albero tecnologico.
2. Fuori da `Sala relax`/`Mensa`, il punteggio `Comfort` non produceva alcun effetto reale.
3. I pulsanti di acquisto non verificavano in anticipo lo spazio fisico effettivo (`planRoomDecor`/`planWallDecor`), e le pareti finestrate scartavano bacheche/poster/lavagne SOP perché mancavano campate piene.

## Modifiche
- **Progressione tecnologica ([`src/tycoon/engine/roomComfort.ts`](../../src/tycoon/engine/roomComfort.ts), [`src/tycoon/engine/technologyDossier.ts`](../../src/tycoon/engine/technologyDossier.ts), [`src/tycoon/model.ts`](../../src/tycoon/model.ts))**:
  - Subito disponibili: `Ulivo in vaso` (uffici/aree comuni) e `Stazione inox doppia` (ovunque).
  - `gmp` (*GMP di base*): sblocca `Lavagna SOP inox` (`targa-qualita`).
  - `commerciale` (*Sala contratti*): sblocca `Stampa botanica` e `Piantana in ottone`.
  - `formazione` (*Formazione*): sblocca `Libreria bassa`.
  - L'Atlante tecnologico mostra i nuovi elementi nella sezione `Sblocchi del catalogo → Ambiente e decoro`.
- **Effetti reali e limitati (zero boost fittizi alla velocità dei lotti)**:
  - `decorQualityBonus`: **`+1` qualità target** per ogni stanza GMP/laboratorio **online e operativa** con `Lavagna SOP inox`, con tetto globale **`+2`** (collegato in `qualityTarget(g)`).
  - `workMoraleLift`: lo staff assegnato a stanze attive confortevoli recupera `+1` morale/sett. con comfort `≥56` e `+2` con comfort `≥64`.
  - Mantenuto il bonus morale pausa `0..4` per `Sala relax` e `Mensa`.
- **Validazione fisica reale & pilastri tra finestre ([`src/tycoon/art/roomDecor.ts`](../../src/tycoon/art/roomDecor.ts), [`src/components/AureliaGame.tsx`](../../src/components/AureliaGame.tsx))**:
  - `decorFitsInRoom(opts, id)` condivide esattamente la logica del planner 3D e disabilita il pulsante con `"Spazio fisico insufficiente"` se non c'è posto reale.
  - Sfruttati i **pilastri pieni tra campate finestra adiacenti** (`2 × flank = 0,86m` a `y = 0,99m`, sotto la targa `roomSignPlan`) per `board`, `poster`, `botanical` e `sop`, senza mai coprire vetri o porte.
  - Ridotti i decori automatici iniziali di `hq`/`lounge` da 3 a 2 e ampliati gli slot perimetrali sicuri: `hq 2×2` accetta tutti i 6 decori, `pilot 3×2` e `qc 2×2` accettano sia `Stazione inox doppia` sia `Lavagna SOP inox`.

## Verifica locale
- `node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs`: **156/156 pass** (aggiornati `technologyDossier` e test `decorQualityBonus` / `workMoraleLift` / tech gates).
- `npm run typecheck` e `vite build --config vite.pages.config.ts`: **pass** (`4.16s`).
- **Chrome reale (`1440×900`, `0` errori console)**:
  - `Locale pilota`: `Ulivo in vaso` bloccato (`"Non ammesso in area GMP/laboratorio"`), `Lavagna SOP inox` bloccata prima della tech (`"Richiede: GMP di base"`), `Stazione inox doppia` abilitata, acquistata e rimossa; dopo sblocco `gmp`, riepilogo mostra `"Comfort 51/100 · 1/4 · +1 qualità"`.
  - Atlante tecnologico `GMP di base`: mostra `"Lavagna SOP inox | Idoneo GMP e laboratori | 2600 € · costo base"`.
  - Catture 3D ravvicinate ispezionate su `Direzione`, `Sala relax`, `Magazzino`, `Pilota` e `QC`: bacheche/poster/lavagne SOP centrati sui pilastri pieni tra finestre, tacky-mat blu in GMP/lab, zero piante nei laboratori.

## Baseline telemetria M7.4 (campus 5 stanze, Chrome headless SwiftShader `1440×900`, `dpr: 1`, tier `balanced`)
- Base: `calls: 948`, `triangles: 138118`, `geometries: 499`, `textures: 22`, `rebuildMs: 171.8`.
- Dopo acquisto `Stazione inox doppia` → rimozione: `geometries: 501 → 501`, `textures: 22 → 22`, `calls: 1548 → 1536` (`-12`), `triangles: 256086 → 254790` (`-1296`).
- **Osservazione onesta**: `948–1548` draw call su 5 stanze è alto e va indagato/profilato (con `renderer.info` verificato senza accumulo tra build e hardware reale desktop/Android per FPS `p50/p95/p99`) nel prossimo passo `M7.4`. `makeCache()` resta intenzionalmente per-build perché `disposeHierarchy()` smonta le geometrie alla ricostruzione della stanza.
