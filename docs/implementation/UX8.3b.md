# UX8.3b · Scorte minime, Finanza confermata, Energia/Officina e Ricerca

**Data:** 31 dicembre 2026  
**Branch:** `feat/ux83b-stocks-finance-research` (base `main` `8686c65`, dopo [UX8.3a](UX8.3a.md))  
**Ambito:** `E05`, `E06`, `E09`, `E10`, `E11`, `R3`, `R4`, `R5`, `R6` (+ `E07`) e proseguimento allineamento lessicale `U10`.  
**Vincoli rispettati:** Nessuna modifica a prezzi, moltiplicatori, regole di simulazione o formato salvataggi (`0` migrazioni).

## Interventi implementati

- **E05 · Scorte minime e arrivi prenotati** ([`ContractMaterials`](../../src/components/AureliaGame.tsx))
  - Aggiunto pulsante diretto **`Compra <N> per questo lotto · <prezzo>`** (`material-order-min-<key>`) con saldo previsto o importo mancante, così un lotto sbloccabile con 1 unità non resta bloccato dal taglio fisso da 8/6.
  - Esplicitato l'ambito globale del riordino automatico: **`Riordino automatico (tutto il campus)`**.
  - Mostrati i posti residui effettivi dopo eventuali consegne in arrivo (`r.inbound`), con avviso se il lotto standard supera lo spazio disponibile.
- **E06 · Centro gestione energetica e Officina** ([`EnergyCenterPanel`](../../src/components/atelier/CampusPolicies.tsx), [`LineCare`](../../src/components/atelier/RoomOperations.tsx))
  - In *Riserva* viene indicato subito **`Protetti ora · <reparto>`** (anche quando la condivisione è sospesa e opera il ripiego locale).
  - Il confronto alternativo appare anche a parità di numero di utenze spente quando cambiano i reparti effettivamente fermati.
  - Su una linea guasta sono mostrate sia la tappa doppia (`service-planned-stop`), sia l'alternativa interna singola (`service-planned-internal`) con costo ricambi e passi A/R, sia lo stato sintetico dell'Officina.
- **E09 · Prestiti con conferma unificata e rating** ([`financeCapital.ts`](../../src/tycoon/engine/financeCapital.ts), [`FinanceView.tsx`](../../src/components/FinanceView.tsx))
  - I tagli rapidi (`+10 mila €`, `+50 mila €`, `+200 mila €`, rimborsi) selezionano l'importo nel simulatore `DebtPlanner` invece di eseguire subito il movimento: una sola conferma esplicita.
  - Rimossi i pulsanti di rimborso duplicati quando il debito è `≤ 10.000 €` o `≤ 50.000 €`.
  - `debtPreview()` calcola anche il merito creditizio post-operazione (`ratingBefore → ratingAfter`) e gli interessi dal secondo turno (`interestNextTurn`, es. `A → B`: `206 €` poi `454 € / sett.`).
- **E10 · Crisi e Sandbox** ([`guidance.ts`](../../src/tycoon/engine/guidance.ts), [`session.ts`](../../src/tycoon/engine/session.ts), [`CampusDistress.tsx`](../../src/components/atelier/CampusDistress.tsx))
  - Nessun allarme di «Rischio chiusura» né pausa automatica in modalità *Sandbox*.
  - Introdotta `shouldPauseForDistress()` per mettere in pausa una sola volta al primo ingresso concreto nel conto alla rovescia (`negativeWeeks: 0 → 1`) in *Standard* / *Sfida*.
  - Nel riepilogo di chiusura aggiunta in modo neutrale la maggiore voce di spesa cumulata osservata in `ledger`.
- **E11 · Investitori e Acquisizioni veritiere** ([`model.ts`](../../src/tycoon/model.ts), [`financeCapital.ts`](../../src/tycoon/engine/financeCapital.ts), [`FinanceView.tsx`](../../src/components/FinanceView.tsx))
  - Conferma esplicita via `useCampusConfirm` sia per i round azionari sia per le acquisizioni rivali.
  - Rimossa la promessa inesatta di «incorporare impianti»: l'anteprima (`acquireRivalPreview`) e la voce di diario di `acquireRival()` riportano l'aumento di quota **effettivo** entro il tetto del campus (`shareCap`) e il guadagno di reputazione.
- **R3 · Ricerca per problema e persistenza** ([`technologyAreas.ts`](../../src/tycoon/engine/technologyAreas.ts), [`TechTree`](../../src/components/AureliaGame.tsx))
  - Aggiunte parole chiave del giocatore (`riparazione`, `meno scarti`, `secondo progetto`, `farmacia`, `corrente`, `blackout`, `stanchezza`, `scorte`, ecc.) e matching multi-parola.
  - Stato `TechSession` sollevato sopra `TechTree`: selezionare un nodo non azzera più la ricerca, passare tra *Albero* e *Catalogo* conserva l'obiettivo, e una breve visita a un reparto preserva filtro/ricerca/selezione.
- **R4 · Coda automatica vs pausa manuale in Laboratorio** ([`researchLabMap.ts`](../../src/tycoon/engine/researchLabMap.ts), [`ResearchLabs.tsx`](../../src/components/atelier/ResearchLabs.tsx))
  - Aggiunti `queueKind` e `scienceSacrificed`: distinta la coda automatica (`In coda automatica`) dalla sospensione scelta dal giocatore (`In pausa (priorità Conoscenza)`), con pulsante rapido **`Torna a Progetti`** e stima dei punti di conoscenza/sett. coinvolti.
- **R5 · «Puoi entrare» vs «Puoi lavorare»** ([`researchPath.ts`](../../src/tycoon/engine/researchPath.ts), [`ResearchDecisions.tsx`](../../src/components/atelier/ResearchDecisions.tsx))
  - `workReadiness()` verifica stanza online, attrezzature alimentate e personale assegnato per la fase successiva prima del pagamento, consentendo comunque l'avanzamento anticipato volontario.
- **R6 + E07 · Fornitura prodotti, regola 62% e ARIA scorte** ([`ProductSupplyCard.tsx`](../../src/components/atelier/ProductSupplyCard.tsx), [`launchSupplyPreview`](../../src/tycoon/engine/researchPath.ts))
  - Anteprima pre-lancio su modalità iniziale, riserva iniziale e ordini già presenti sulle linee.
  - Chiarita la regola *«Vendi prima le tue scorte al 100%. Sulle unità mancanti incassi il 62% del ricavo lordo»* e gli effetti su lotti in coda/in linea.
  - Collegamento diretto dal prodotto al rifornimento interno attivo o in coda in *Contratti*.
  - Corretto `aria-valuemax={Math.max(info.targetStock, info.stock, 1)}` con `aria-valuetext` esplicito quando le scorte superano la soglia.
- **U10 · Linguaggio coerente**
  - Uniformate le diciture residue a *«punti di conoscenza»* nei flussi ricerca/tecnologie/formulazioni toccati.

## Verifiche eseguite

- Unitari: `scripts/ux83b-ops-research.test.mjs` (**8/8**, integrato in `.github/workflows/aurelia-engine.yml`), `scripts/ux83a-staff-lines.test.mjs` (**4/4**), `scripts/aurelia-engine.test.mjs` (**352/352**).
- Statici & Build: `npm run typecheck` (`0` errori), `npx eslint` sui 14 file sorgente toccati (`0` errori), `npm run build:dev`, `npx vite build --config vite.pages.config.ts`.
- Browser su `dist-pages/` (`390×844`): `campus-alerts.mjs` (`sandbox`, `rescue`, `closure`), `contract-journey.mjs`, `finance-records.mjs`, `aurelia-policies-smoke.mjs` (`390-rete`, `390-officina`; race solo sul conteggio 3D di `1280-rete` in attesa del frame post-camera), `study-journey.mjs`, `lab-journey.mjs`, `tech-dossier.mjs`, `campus-operations.mjs` e Cattura/validazione mirata mobile per `E05`, `E09`, `E11`, `R3`, `R4`, `R6` (`0` errori console, `0` overflow orizzontale, touch target `≥ 44px`).

## Tavole visive

- [`docs/art/ux83b/stocks-and-finance.webp`](../art/ux83b/stocks-and-finance.webp)
- [`docs/art/ux83b/research-and-supply.webp`](../art/ux83b/research-and-supply.webp)
