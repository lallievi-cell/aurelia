# MG7.2d — Guide, Build Catalog, Room Diagnostics & Event Dossier polish

Status: candidate, 2026-12-19. Branch `aurelia-ux/mg7-guide-catalog-polish` off `main` `cb5b3dc` (live Pages run `50514090407`). Zero simulation, save schema, economy or route changes.

## Scope
1. **Event modal (`src/components/DecisionModal.tsx`)**
   - Fixed untranslated English label `"Cost:"` → `"Costo:"`.
   - Restyled from generic Tailwind modal (`bg-card rounded-3xl`, `opacity-50` disabled) to Atelier enamel+brass dossier header (`Settimana X`, category badge), warm-ivory body, tactile choice cards with `0 3px 0` lip shadows and high-contrast disabled state when cash is insufficient.
   - Preserved `role="dialog"`, `aria-modal="true"`, `data-testid="campus-event"`, `data-testid="event-choice"`, and all handlers.
2. **Guide & audio settings (`src/components/aureliaHud.css`)**
   - Enamel+brass `Fraunces` header, warm-ivory resource tiles, mint/amber `nextHint` callout card, framed `1–8` objective progression tiles, and tactile enamel audio toggles.
3. **Room service context, diagnostics, lower Finance & shop cards (`src/components/aureliaHud.css`, `src/components/atelier/atelier.css`)**
   - Unified warm-ivory tactile surfaces, `Fraunces` subheadings, crisp 4px severity left stripes (`blocked`/`warning`) and bottom lip shadows on `.aurelia-service-context`, `.aurelia-diagnostic`, `.aurelia-finance-dashboard`, `.aurelia-finance-history-panel`, `.aurelia-finance-quicknav`, `.atelier-build-card` and `.atelier-gear-card`.

## Verification observed (2026-12-19, Windows, Node v24.11.1, Chrome 158)
- `npm run typecheck`: pass.
- `npx vite build --config vite.pages.config.ts`: pass (`dist-pages/`).
- Real Chrome screenshots captured against the actual built static bundle (`dist-pages/`, served via `vite preview` on `127.0.0.1:8089`) at `1440x900`, `390x844` and `667x375`: `0` console/page errors, `0` horizontal/vertical document overflow.

## Not yet verified
- DecisionModal live event trigger screenshot, post-first-lot build/equipment shop populated cards, full GitHub CI (`aurelia-hud.yml`, `aurelia-engine.yml`, `aurelia-starter-art.yml`, `aurelia-visual.yml`), physical phone QA and Pages deployment for this branch.

## Next
See `docs/visual/MG7-MG8-STUDIO-POLISH-PLAN.md` (`MG7.2e` post-first-lot visual audit + `catalogPreviews.ts:100` `PCFShadowMap` cleanup + `PR #171` `M3.2b.5` integration).
