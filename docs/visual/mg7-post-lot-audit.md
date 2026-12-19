# MG7.2e — Post-first-lot real visual audit, singular/plural polish & PCFShadowMap fix

Status: candidate, 2026-12-19. Branch `aurelia-ux/mg7-post-lot-audit` off `main` `41f6dcb` (MG7.2d). Zero simulation, balance, save schema or economy changes.

## Scope
1. **Three.js r186 warning fix (`src/tycoon/art/catalogPreviews.ts:100`)**
   - Replaced deprecated `THREE.PCFSoftShadowMap` with `THREE.PCFShadowMap` inside the shared 3D preview renderer.
   - Observed in full Chrome post-first-lot run: `PCFSoftShadowMap` warnings dropped from `4` to **`0`**, with all 3D station, room, gear and staff bust previews rendering properly.
2. **Real post-first-lot Italian grammar fixes (`src/components/AureliaGame.tsx`)**
   - Contratti delivery shortcut: `"1 consegne"` → **`"1 consegna"`** when `deliveries.length === 1`.
   - Room inspector diagnostics disclosure: singular/plural forms for **`blocco/blocchi`**, **`avviso/avvisi`**, and **`suggerimento/suggerimenti`** (fixing `"1 suggerimenti"` observed in `Laboratorio QC`).
3. **PR `#171` (`M3.2b.5a/b`) compatibility check**
   - Verified read-only `git merge-tree --write-tree main origin/aurelia-v2/m3-layout-productivity`: `MERGE_TREE_EXIT=0` (clean merge onto `41f6dcb`). Not merged yet.

## Verification observed (2026-12-19, Windows, Node v24.11.1, Chrome 158)
- Real end-to-end UI flow through `http://localhost:8080/` (build Pilot → install Reactor → assign operator → build QC → install Balance → hire QA → sign `Quill` intro offer → step to Week 4 first delivery `batches: 1`, `cash: 2291253`):
  - `10` screenshots visually inspected: populated room shop, populated gear shop, ready offers board (`✓ Pronto`), ready offer drawer, active job arriving in `Produzione` (`42%`), post-delivery board + brass `TRAGUARDO · PRIMA CONSEGNA` certificate, `Rapporto consegne` with `RILASCIATO` shield seal, furnished campus + `Laboratorio QC` inspector, staffed ID badges with attire + XP (`Sara Conti 11% XP`, `Marco Vitale 9% XP`), and Finance with Week 4 history & `Traguardi (1/18)`.
  - `SHADOW_WARNINGS: 0`, `ERRORS: 0`.
- `node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs`: 152/152 pass.
- `npm run typecheck`: pass.
- `npx vite build --config vite.pages.config.ts`: pass (`dist-pages/` built in 1.32s).

## Not yet verified
- Live `DecisionModal` event trigger screenshot, unlocked/mastered Tech Atlas & active research program screenshots, full GitHub CI on this branch, physical Android FPS/touch QA, human novice playtest and Pages deployment for `MG7.2e`.

## Next
Publish `MG7.2e`, merge & validate `PR #171` (`M3.2b.5a/b`), then continue with `MG7.3` (audio/feedback polish) or `M3.2c` (decor & room character).
