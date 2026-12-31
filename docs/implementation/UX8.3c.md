# UX8.3c · Costruzione, corridoi, spostamenti, decoro e leggibilità touch (`U11`)

**Data:** 31 dicembre 2026  
**Branch:** `feat/ux83c-campus-layout-touch` (base `main` `69e0091`, dopo [UX8.3b](UX8.3b.md))  
**Ambito:** `C04`, `C05`, `C06`, `C07`, `C08`, `C09` / `U11` (chiude **`UX8.3 · Operazioni ricorrenti`**) e proseguimento lessicale `U10`.  
**Vincoli rispettati:** Nessuna modifica a prezzi, moltiplicatori, geometria 3D, regole di simulazione o formato salvataggi (`0` migrazioni).

## Interventi implementati

- **C04 · Modificabilità stanza, livelli vs ampliamento e cassa residua** ([`AtelierBuildCatalog.tsx`](../../src/components/atelier/AtelierBuildCatalog.tsx), [`MapPlacementHud.tsx`](../../src/components/atelier/MapPlacementHud.tsx), [`AureliaGame.tsx`](../../src/components/AureliaGame.tsx))
  - Aggiunta nota **`build-editability-note`** ad alto contrasto (`#e4f6f4`) allineata alle regole reali `v1`/`v2` (`flexibleRoomShell` in costruzione e `roomResizeAvailable` post-costruzione solo per `pilot`/`qc` in `v2`, ampliamento di 1 fascia dove presente `def.expand`).
  - In `RoomPanel → Sviluppo`, distinti *Livello stanza* (`Livello X → Y`, non cambia superficie né postazioni) e *Ampliamento rapido* (delta dimensioni e postazioni `def.anchors → def.anchorsExpanded`).
  - In `RoomPanel → Struttura`, aggiunta nota **`room-resize-note`** (`v2` vs `v1`) quando il perimetro non è ridimensionabile; in `RoomResizeHud` aggiunta la cassa residua dopo la spesa.
- **C05 · Pianificazione dell'intero percorso corridoi e fondi parziali** ([`CorridorPlanner.tsx`](../../src/components/atelier/CorridorPlanner.tsx), [`AureliaGame.tsx`](../../src/components/AureliaGame.tsx))
  - `room-connection` mostra costo totale (`connection.length * corridorCost`), avviso fondi parziali e pulsante **`Pianifica l’intero percorso`** (`plan-room-connection`) che apre `CorridorPlanner` precompilato tramite `initialStroke`.
  - Aggiunto **`path-partial-funds`** in `CorridorPlanner` quando la cassa copre solo parte del tracciato.
- **C06 · Spostamento gratuito vs acquisto e guardia `Space`** ([`MapPlacementHud.tsx`](../../src/components/atelier/MapPlacementHud.tsx), [`AureliaGame.tsx`](../../src/components/AureliaGame.tsx))
  - In `EquipmentPlacementHud` e `DecorPlacementHud`: badge ad alto contrasto **`placement-mode-badge`** (`Spostamento gratuito · Già acquistato` / `Nuovo acquisto · <prezzo>`), pulsante **`Vedi ostacolo in piantina`** (`placement-show-obstacle`) quando il movimento è bloccato in 3D, e conferma **`Conferma spostamento · 0 €`**.
  - Estesa la guardia del tasto `Space` a `activeEquipmentMove`, `activeDecorMove` e `movingRoomId` per evitare avvii/pause accidentali durante lo spostamento.
- **C07 · Confronto lotti e regole `v2` vs `v1`** ([`ParcelDossier.tsx`](../../src/components/atelier/ParcelDossier.tsx))
  - Aggiunti **`parcel-comparison`** (costo stimato per casella edificabile e collegabilità immediata) e **`parcel-rules-note`** (libertà del campus esteso `v2` rispetto ai vincoli di destinazione dei lotti `v1`).
- **C08 · Decadimento decoro per categoria e oggetti a `+0 comfort`** ([`RoomDecorPanel.tsx`](../../src/components/atelier/RoomDecorPanel.tsx))
  - Esplicitata la curva **`100%, 35%, 10%, poi 0%`** in `decor-diminishing-note`, aggiunto **`decor-inactive-note`** per stanza offline e chiariti per ciascun oggetto i casi `2º/3º categoria`, `Categoria satura (4º oggetto: +0 comfort)` e `Supporto/Indicatore/Solo estetico · +0 comfort`.
- **C09 / U11 · Leggibilità e maniglia mobile `44px`** ([`aureliaHud.css`](../../src/components/aureliaHud.css), [`roomOrders.css`](../../src/components/atelier/roomOrders.css))
  - Portati a **`12px`** effettivi i micro-testi della scheda stanza e i tab (`Operativa`, `Decoro`, `Sviluppo`, `Struttura`, `Info`), inclusi gli override specifici di `aureliaHud.css` (`11.5px → 12px`) e `roomOrders.css` (`11px → 12px`, invariato sotto `350px`).
  - Etichetta maniglia a `11px` e area touch `min-height: 44px` su smartphone verticali (`max-width: 767px`, `min-height: 740px`).

## Verifiche eseguite

- Unitari: `scripts/ux83c-campus-layout.test.mjs` (**4/4**, collegato in `.github/workflows/aurelia-engine.yml`), `scripts/ux83b-ops-research.test.mjs` (**8/8**), `scripts/ux83a-staff-lines.test.mjs` (**4/4**), `scripts/aurelia-engine.test.mjs` + `scripts/aurelia-campus-layout.test.mjs` (**373/373**).
- Statici & Build: `npm run typecheck` (`0` errori), `npx eslint` sui file TSX toccati (`0` errori; documentati i 6 blocchi `catch` vuoti preesistenti di `setPointerCapture`/`releasePointerCapture` in `MapPlacementHud.tsx`), `npm run build:dev`, `npx vite build --config vite.pages.config.ts`.
- Browser su `dist-pages/`:
  - `campus-layout-tools.mjs`: **verde su `390`, `667`, `320`, `1366`** (`porta`, `ostacolo`, `amplia`, `riduci`, `parete`, `arredo`, `strumento`, `smonta`).
  - `campus-construction.mjs` (`1366`): **`1366 complete`** (su `390`, `tools`, `staff`, `camera`, `demolish` verdi; il tap hardcoded pre-G3 `(198, 487)` sulla canvas 3D manca il pavimento QC ricentrato).
  - `aurelia-decor-smoke.mjs`: **verde su `mobile` e `desktop`**.
  - Verifica mirata `390×844` (`/tmp/ux83c-verify.mjs` e `/tmp/ux83c-c06-c08.mjs`): `C04`, `C05`, `C06`, `C07`, `C08` e `U11` (`gripHeight = 44px`, font tab/fact `[12,12,12,12,12,12]`, `0` errori console, `0` overflow).
  - Note preesistenti fuori ambito: `scripts/b11-placement.mjs` ha un assert stantio `ids.length === 54` (`DECOR_CATALOG` contiene `56` oggetti da pacchetti precedenti). `campus-touch.mjs` ha superato `map`, `views`, `camera`, `build`, `preview` (`bad: [], overflow: 0`) prima del timeout della catena shell da 10 minuti.

## Tavole visive

- [`docs/art/ux83c/construction-and-corridors.webp`](../art/ux83c/construction-and-corridors.webp)
- [`docs/art/ux83c/placement-decor-touch.webp`](../art/ux83c/placement-decor-touch.webp)
