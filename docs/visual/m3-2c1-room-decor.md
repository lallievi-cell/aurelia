# M3.2c.1 — Lived-in Atelier 3D Room Decor

2026-12-19. Branch `aurelia-ux/m3-2c1-room-decor` off `main` `10540de` (`MG7.3` mergiato su `main`, Pages run `50545074563` in corso).

## Obiettivo
Portare vita quotidiana e calore stile *Two Point Hospital/Campus* dentro le stanze 3D di Aurelia, senza rompere salvataggi, collisioni, porte o targhe a parete e senza introdurre bonus numerici fittizi.

## Modifiche
- **Nuovo modulo [`src/tycoon/art/roomDecor.ts`](../../src/tycoon/art/roomDecor.ts)** con planner puri deterministici (`planRoomDecor`, `planWallDecor`) e geometrie originali a bassa complessità:
  - **Piante d'olivo/ficus in terracotta** in angoli liberi, con distanza minima `1,35m` tra piante gemelle.
  - **Erogatori d'acqua** con boccione azzurro traslucido, rubinetti e bicchieri impilati.
  - **Cestini doppi differenziati** (salvia + ocra) negli angoli di lavoro.
  - **Zerbini intrecciati** in soglia porta (`0,42m`), calpestabili e senza box ostacolo.
  - **Orologi smaltati con ghiera in ottone**, **bacheche in sughero con post-it colorati** e **poster geometrici Atelier** montati direttamente nel gruppo cutaway `upper` di `envelope.root`, evitando porte, finestre e targhe `roomSignPlan`.
- **Integrazione minima in [`src/tycoon/threeCampus.ts`](../../src/tycoon/threeCampus.ts)**:
  - Ogni oggetto a terra viene aggiunto al `roomRoot` e registrato individualmente in `rememberStaffObstacle(room, [prop])` (mai un unico AABB unito tra angoli opposti).
  - Riserva automaticamente l'ingombro di `starterInterior`, del banco integrato nelle altre stanze, dei corridoi interni, delle porte e di eventuali `floorPose` manuali.

## Verifica locale
- `npm run typecheck`, `vite build --config vite.pages.config.ts` (`1,23s`) e `155/155` test motore/layout pass.
- Catture Chrome 3D reali da più angolazioni su `Direzione`, `Pilota`, `QC`, `Magazzino` e `Sala relax`: zero errori JS/Three.js e zero shadow warning.
- Tre rifiniture nate dall'ispezione visiva reale: orologio spostato dalle targhe (`roomSignPlan`), distanza minima tra piante gemelle (`1,35m`) e zerbino centrato in soglia.

## Prossimi passi (`M3.2c.2`)
- Catalogo decori acquistabili/posizionabili dal giocatore con comfort a rendimenti decrescenti (vedi `docs/CONTENT_DESIGN.md` e `docs/implementation/M3-CONSTRUCTION.md`).
