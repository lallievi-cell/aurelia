# MG7.2c.2 — Contract operations board inner hierarchy

Status: candidate, 2026-12-19. Base `main` `ed202bb` (PR #170). Branch `aurelia-ux/mg7-contract-board`. Zero gameplay, balance, save schema, economy or route changes.

## Design goal
Keep Aurelia's approved original Atelier identity (deep botanical enamel, warm ivory paper, brass trim, Fraunces display headings and Outfit/system sans) while raising operational readability, hierarchy and tactile feedback toward Two Point-inspired clarity:
- Warm ivory physical job/offer tickets replace flat dark-brown slabs; thick station-colored left accent stripe, chunky bottom lip shadow with press offset, prominent dark-enamel payout/lot pill, crisp tag (`Primo ordine`, `Urgente`, `Specialistico`), icon+text status pill (`Pronto` / `A rischio` / `Non pronto`), and recessed progress bar for active jobs.
- Connected 4-stage stepper nav (`Offerte › In coda › Produzione › Controllo`) with true station colors (`gold` / `sage` / `teal` / `lavender`).
- Enamel command tools (`Linee`, `Scorte`, subtly brass-rimmed `Gestione`) with icons so `Gestione` no longer overpowers primary tickets and actions.
- Recessed summary gauge pills (`linee`, `in QC`, `in ritardo`, warning tint when late > 0) and ivory+brass `consegne` shortcut pill.
- Balanced drawer cards (`Letter`, `ContractMaterials`, `ContractDeliveries`): high-contrast disabled `Accetta` button, LED toggle plate for automatic restocking, balanced `Scarti nel rapporto` full-width row, framed delivery ticket seals.
- Friendly recessed empty-lane slots with station glyphs.

## Concrete issues caught and fixed during screenshot review
1. Italian singular grammar bug on offer tickets: `"1 lotti"` → `"1 lotto"`.
2. CSS collision with `.aurelia-shell .aurelia-nav-dot` in `aureliaHud.css`: renamed board stage dot to `.aurelia-station-dot` so all four station colors render properly.
3. Short-landscape clipping at `844x390` and `667x375`: merged summary gauges and command tools onto a single 48px grid row and tightened card/header spacing so the full `Quill` ticket card (including status pill and due week) renders unclipped at `667x375`.
4. Narrow portrait/landscape gauge legibility: preserved short readable labels (`lin.`, `QC`, `rit.`) via `data-short` instead of hiding labels completely.
5. `desktop-deliveries-drawer` orphan half-width third KPI box: spanned `.aurelia-delivery-scrap` across both columns.

## Compatibility and contract preservation
- Preserved all existing `data-testid`, `data-station`, `data-offer-id`, `data-job-id`, `data-tone`, `aria-label`, `role`, keyboard navigation (`Home`, `End`, `ArrowLeft`, `ArrowRight`, `Escape`), pointer drag, focus restoration and 44px minimum touch targets.
- Kept accessible button names exact (`"Gestione"`, station tabs starting with `Offerte`/`In coda`/`Produzione`/`Controllo`).
- Only edited `src/components/AureliaGame.tsx` (surgical markup inside `ContractMaterials`, `ContractDeliveries`, `ContractsBoard`, `Letter`, away from PR #171's line in `RoomPerformance`) and `src/components/contractBoard.css`.

## Verification observed (2026-12-19, Windows, Node v24.11.1, Chrome 158)
- `node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs`: 152/152 pass.
- `npm run typecheck`: pass.
- `npx vite build --config vite.pages.config.ts`: pass (`dist-pages/` built cleanly).
- Headless Chrome screenshots inspected before and after on `1440x900`, `390x844`, `844x390` and `667x375` against live dev server (`http://localhost:8080/`): `0` console/page errors, `0` horizontal/vertical overflow on workspace, track and document.

## Not yet verified
- Full GitHub CI suite (`aurelia-hud.yml`, `aurelia-engine.yml`, `aurelia-starter-art.yml`, `aurelia-visual.yml`), including active/queued job ticket visual capture after completing a first lot.
- Physical mobile touch/FPS/art review and human novice playtest.
- No Pages deployment yet.

## Next visual step
Run/verify PR CI for `aurelia-ux/mg7-contract-board`, merge and verify Pages, then continue with `MG7.2c.3` (Research route and Personnel deck inner hierarchy cohesion plus tactile polish on the global command deck/objective strip).
