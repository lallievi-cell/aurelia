# MG7.3 — Sunlit Atelier Boards & Satirical Events Polish

2026-12-19. Branch `aurelia-ux/mg7-3-twopoint-sunlit-boards-events` off `main` `578140a` (Pages run `50543913971` in corso al momento della stesura).

## Obiettivo
Eliminare l'effetto "bunker scuro / AI slop" sui quattro pannelli gestionali (`Contratti`, `Ricerca`, `Personale`, `Tecnologie`) portandoli nello stesso linguaggio luminoso, caldo e tattile del campus 3D e dell'ispettore stanza, e riscrivere i 18 dilemmi di `src/tycoon/events.ts` con umorismo italiano originale, coerente e trasparente sugli effetti reali.

## Modifiche
- **Palette diurna condivisa (`src/components/contractBoard.css`, `personnelDeck.css`, `researchMap.css`, `technologyAtlas.css`)**:
  - Sostituito il fondo scuro `#142f33` con tavolo da disegno salvia-pergamena (`#f0f2e7 → #dfe7dc → #d3ded1`) e griglia leggera.
  - Mantenuta una sola barra smaltata in alto (`#30524b → #23403a` con bordo ottone `#c3a668`), alleggerendo barre filtri/contatori/stepper in lino-salvia chiaro.
  - Vaschette colorate in pergamena chiara (ambra, salvia, ottanio cielo, lavanda) con biglietti porcellana avorio e ombre morbide calde.
  - Ripristinata anche la palette diurna sulle schermate Benessere (`aurelia-welfare-*`).
- **Fix bug preesistente (`src/components/technologyAtlas.css`)**:
  - `.aurelia-technology-workbench[data-view="atlas"]` ereditava `align-items: start` da `.atelier-console`, restringendo la barra `.aurelia-atlas-command` a ~420px su `1440px`. Corretto con `align-items: stretch` e `width: 100%` (`cmdW: 1440 / parentW: 1440`).
  - Resi distinti i pallini legenda `Disponibile` e `Approfondita` (`box-shadow` interno chiaro sull'oro approfondito).
- **Dilemmi aziendali (`src/tycoon/events.ts`)**:
  - Riscritti i 18 eventi in italiano caldo, asciutto e leggermente satirico, senza gergo corporate né testo gonfiato.
  - Rimossi i costi duplicati `(XX.000 €)` dalle etichette (già mostrati dal badge `Costo:` di `DecisionModal`).
  - Corretti refusi e imprecisioni (`"offerta esteriore"`, `"Accellera"`, `"30 unità di API"` → `25`, e descrizione onesta degli effetti reali di `union_strike`, `energy_crisis`, `university_spin_off`, `fda_priority_voucher`, `hospital_network_pact`).
  - `id`, `category`, `canTrigger`, `cost`, chiamate a `postCash`, `nextRandom`, `addFloating` e tutta la matematica di `apply` restano invariati.

## Verifica locale
- `node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs`: **155/155 pass** (dopo riscrittura `events.ts`).
- `npm run typecheck` e `npx vite build --config vite.pages.config.ts`: **pass** (rieseguiti dopo il fix `technologyAtlas.css`).
- Audit Chrome reale (`channel: "chrome"`) su `1440x900`, `390x844`, `844x390` e `667x375`: **16/16 combinazioni tab × viewport con `wsOverflowX: 0`, `wsOverflowY: 0`, `pageOverflow: 0`, `trackOverflowY: 0`**, più cattura dal vivo di `DecisionModal` (`"Bussano gli ispettori"`).
- Screenshot ispezionati visivamente (inclusi render 3D delle stazioni in `Contratti`, `Ricerca` e `Tecnologie`, e barra piena `1440px` su `Tecnologie`).

## Prossimi passi aperti
- Attendere completamento `pages.yml` `50543913971`, quindi valutare merge/push di `MG7.3` su `main`.
- `M3.2c`: decori e arredi 3D nelle stanze (piante, sedute, orologi, cartellonistica) per dare più vita al campus.
- Catture avanzate post-lotto di nodi tech sbloccati/approfonditi e progetti di ricerca attivi; verifica su telefono fisico e profilazione FPS (`M7.4`).
