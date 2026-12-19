# MG7.2c.4 — Finance tab balance & Technology Atlas Atelier polish

Status: candidate, 2026-12-19. Branch `aurelia-ux/mg7-finance-tech-atlas` off `main` `9dcd1e2` (includes MG7.2c.2 + MG7.2c.3). Pure CSS presentation pass: zero JSX, simulation, save schema, finance rules or atlas fit-math changes.

## Scope
1. **Bilancio (`src/components/aureliaHud.css`)**
   - Fixed the `3 + 1` orphan tab wrap on desktop: `.aurelia-finance-tabs` now uses 4 even columns for 4 tabs (`:has(> button:nth-child(4):last-child)`), 5 for 5 tabs, 3×2 for 6 tabs, and balanced `2×2` on narrow portrait phones (`<= 650px`).
   - Upgraded `.aurelia-finance-hero` (`Fraunces` heading, botanical enamel gradient, brass border), `.aurelia-finance-cash` recessed LCD, warm-ivory `.aurelia-finance-metrics` KPI cards, `.aurelia-finance-tabs` tactile lip buttons with brass active bar, and `.aurelia-finance-advanced` button.
2. **Atlante Tecnologie (`src/components/technologyAtlas.css`)**
   - `Fraunces` display title on `.aurelia-atlas-title strong`, matching Contratti / Ricerca / Personale enamel+brass command bar, recessed switcher and tactile `0 2px 0` control/branch buttons.
   - Distinct high-contrast node progression states (warm ivory/brass for `ready`, emerald-ivory for `owned`, gilded ivory for `mastered`, subdued slate for `blocked`) without changing node size, coordinates, transform or fit-to-screen geometry.
   - Polished inspector drawer enamel+brass header.

## Verification observed (2026-12-19, Windows, Node v24.11.1, Chrome 158)
- `npm run typecheck`: pass.
- `npx vite build --config vite.pages.config.ts`: pass (`dist-pages/`).
- Real Chrome screenshots (`1440x900`, `390x844`, `667x375`) inspected on live dev server (`http://localhost:8080/`):
  - Desktop Finance tabs all sit on one row (`y: 557`); portrait Finance tabs form a clean `2×2` grid (`y: 477`/`527`).
  - `0` console/page errors and `0` horizontal overflow on all tested views.

## Not yet verified
- Full GitHub CI (`aurelia-hud.yml`, `aurelia-engine.yml`, `aurelia-starter-art.yml`, `aurelia-visual.yml`), unlocked/owned/mastered Tech Atlas state screenshots, physical phone QA and Pages deployment for this branch.
