# MG7.2c.3 — Research pipeline, Personnel ID gallery & Global HUD tactile polish

Status: candidate, 2026-12-19. Branch `aurelia-ux/mg7-research-personnel-hud`, stacked on `aurelia-ux/mg7-contract-board` (`94048c2`, MG7.2c.2) off `main` `ed202bb`. Pure CSS presentation pass: zero JSX, simulation, balance, save schema, economy or route changes.

## Scope
1. **Personale (`src/components/personnelDeck.css`)**
   - Warm ivory tactile ID badge cards for staff (`.aurelia-personnel-token`) matching Contratti tickets: left role/status accent stripe, `Fraunces` dark-ink name, beveled portrait frame, crisp rounded pose pill (`In attesa` / `Bloccato` / `Pausa`), gold rank readout (`Liv. X`), recessed glossy Energy & Morale meters, and physical bottom lip shadow.
   - Side-by-side enamel command tools (`Benessere` + subtly brass-rimmed `Gestione`) replacing stacked bright-gold blocks that consumed excessive vertical height on portrait and short landscape.
   - Recessed instrument gauge pills on `.aurelia-personnel-status`.
   - Cohesive polish across slide-over drawer, recruitment comparison cards, career medal deck, welfare stations and context dossier.
2. **Ricerca (`src/components/researchMap.css`)**
   - `Fraunces` headings for `Direzione scientifica` and lifecycle stage cards.
   - Distinct phase-group accent bands (`Scoperta` sage, `Validazione` teal, `Clinica` lavender, `Autorizzazione` brass, `Mercato` emerald) with beveled station portrait frames and glowing pipeline rails.
   - Warm ivory program cards (`.aurelia-research-station-tokens button`) matching Contratti tickets.
   - Clear vertical brass separator between actions and chapter-jump pills in short landscape.
3. **Global HUD (`src/components/atelier/atelier.css`)**
   - Subtle rounded tactile feel and press offset on `.atelier-deck` cash/transport controls, `.aurelia-objective` (`1/8` pill + `Costruisci` lip), and `.atelier-dock` nav buttons. Preserves exact 6-slot dock order, 3px `.aurelia-objective-rail` height, 44px touch targets and campus viewport share.

## Concrete bugs caught and fixed during screenshot review
1. `compact-staff.png` (`667x375`) and `portrait-staff.png`: `Benessere` and `Gestione` stacked vertically in gold, slicing off the bottom of Chiara/Sara's Energy & Morale meters on `667x375`. Fixed via side-by-side compact tools and tighter short-landscape card padding so full ID badges + meters display cleanly.
2. `compact-research.png` (`667x375`): initial `trackOverflowY: 5` (exceeds `<= 2` HUD test budget). Tightened track/station padding and station art sizing (`36px`, `overflow: hidden`, `min-height: 0` token slot), returning `trackOverflowY` to `0`.

## Verification observed (2026-12-19, Windows, Node v24.11.1, Chrome 158)
- `npm run typecheck`: pass.
- `npx vite build --config vite.pages.config.ts`: pass (`dist-pages/`).
- Real Chrome screenshots (`1440x900`, `390x844`, `844x390`, `667x375`) inspected before and after on live dev server (`http://localhost:8080/`): `0` console/page errors, `0` horizontal/vertical overflow on `workspace`, `track` and `document` for both Research and Personnel across all 4 viewports.

## Noted for next pass (`MG7.2c.4`)
- In `desktop-finance.png` (`1440x900`), the 4 Finance view tabs (`Bilancio`, `Prestiti`, `Traguardi (0/18)`, `Registro`) wrap into a `3 + 1` orphan row.
- Full GitHub CI (`aurelia-hud.yml`, `aurelia-engine.yml`, `aurelia-starter-art.yml`, `aurelia-visual.yml`), active-research-project visual review, physical phone QA and Pages deployment remain pending.
