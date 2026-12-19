# M3.2c.2 — Buyable Room Decor with GMP Zone Enforcement & Diminishing Comfort

2026-12-19. Branch `aurelia-ux/m3-2c2-buyable-decor-comfort` off `main` `e01bddb` (Pages `50547042460` in corso al momento della stesura).

## Obiettivo
Consentire al giocatore di personalizzare le stanze con un catalogo compatto di 6 decori reali, rispettando **rigorosamente i vincoli GMP/laboratorio** (niente piante, legno o stampe porose in aree sterili/lab/GMP) e applicando la formula a rendimenti decrescenti definita in `docs/CONTENT_DESIGN.md §C`.

## Modifiche
- **Nuovo modulo puro [`src/tycoon/engine/roomComfort.ts`](../../src/tycoon/engine/roomComfort.ts)**:
  - Catalogo di 6 decori:
    - Solo uffici e aree comuni (`hq`, `lounge`, `canteen`, `regulatory`): `Ulivo in vaso`, `Stampa botanica`, `Piantana in ottone`, `Libreria bassa`.
    - Idonei ovunque incluse aree GMP/laboratorio/camere bianche: `Lavagna SOP inox`, `Stazione inox doppia`.
  - Cap `MAX_ROOM_DECOR = 4`, moltiplicatori decrescenti per categoria `[1.0, 0.35, 0.1, 0]`, formula `clamp(base + 20 * (1 - exp(-weighted / 6)), 0, 100)`.
  - Bonus morale pausa limitato (`0..4`) solo per `lounge`/`canteen`/`hq`/`regulatory`.
- **Motore e contabilità ([`src/tycoon/model.ts`](../../src/tycoon/model.ts))**:
  - Campo opzionale `Room.decor?: RoomDecorId[]` (100% compatibile coi vecchi salvataggi).
  - Transazioni atomiche `canBuyRoomDecor`, `buyRoomDecor` (`capex`), `sellRoomDecor` (`assetSale` 50%) e rimborso del `50%` integrato anche in `removeRoom`.
  - `loungeSeats(g)` include `roomComfort(room).moraleLift` sul morale di `divano` e `tavolo-mensa`.
- **Rendering 3D ([`src/tycoon/art/roomDecor.ts`](../../src/tycoon/art/roomDecor.ts), [`src/tycoon/threeCampus.ts`](../../src/tycoon/threeCampus.ts))**:
  - Ogni decoro acquistato viene renderizzato fisicamente in 3D (`lamp` piantana in ottone, `bookshelf` libreria in quercia, `plant` ulivo in terracotta, `botanical` stampa botanica, `sop` lavagna SOP inox, `bins` stazione inox doppia), rispettando porte, targhe e ingombri.
- **Ispettore stanza ([`src/components/AureliaGame.tsx`](../../src/components/AureliaGame.tsx))**:
  - Nuova sezione chiusa di default `Ambiente e decoro` (`room-decor-toggle`) con badge di zona e blocco esplicito `"Non ammesso in area GMP/laboratorio"`.

## Verifica locale
- `node --test scripts/aurelia-engine.test.mjs scripts/aurelia-campus-layout.test.mjs`: **156/156 pass** (incluso nuovo test GMP/rendimenti decrescenti/rimborsi).
- `npm run typecheck` e `vite build --config vite.pages.config.ts`: **pass** (`2.89s`).
- Chrome reale (`1440×900`): verificato in `Locale pilota` che `Ulivo in vaso` è disabilitato con `"Non ammesso in area GMP/laboratorio"` e `Lavagna SOP inox` è acquistabile; verificata la piantana in ottone accesa in `Direzione` e il tacky-mat blu + cestini inox in `Locale pilota` (`0` errori).

## Nota onesta / follow-up (`M3.2c.3`)
- In stanze `2×2` molto arredate (es. `Direzione` con scrivania + credenza + cooler + pianta + lampada), gli oggetti più larghi come `Libreria bassa` (`0,72m`) vengono saltati dal planner 3D se manca spazio sicuro libero: collegare la validazione di acquisto anche alla disponibilità fisica effettiva in `planRoomDecor` è il prossimo piccolo miglioramento mirato.
