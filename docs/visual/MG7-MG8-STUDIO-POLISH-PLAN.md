# AURELIA — Piano di implementazione per qualità studio (ispirazione *Two Point*)

2026-12-19. Base `main` `cb5b3dc` (`MG7.2c.2` + `MG7.2c.3` + `MG7.2c.4` live su GitHub Pages, run `50514090407`). Subordinato a `AGENTS.project.md`, `docs/GDD.md`, `docs/ROADMAP.md` e `docs/VISUAL_ROADMAP.md`.

## Nota di metodo
Non usiamo punteggi soggettivi ("AAA", "10/10") come prova di qualità: la distanza tra un buon prototipo browser e un gestionale rifinito in stile *Two Point Hospital/Campus* si colma con **quattro binari concreti**, ciascuno con gate verificabili (test, build, screenshot reali, telemetria su hardware fisico e playtest umani).

## Binario A — UI/UX, leggibilità e game feel (`MG7.2` → `MG7.3`)
Stato attuale: completati e online Contratti (`MG7.2c.2`), Ricerca + Personale + HUD base (`MG7.2c.3`), Bilancio + Atlante Tecnologie (`MG7.2c.4`).

1. **`MG7.2d` — Guida, Costruzione, Diagnostica stanza & Modali Evento** *(mergiato su `main` `41f6dcb`, Pages `50542400559`)*
   - Allineare `.aurelia-guide`, `.aurelia-audio-settings`, card catalogo costruzione/attrezzature (`.atelier-build-card`, `.atelier-gear-card`, `.aurelia-catalog-card`), blocchi diagnostica/rendimento stanza (`.aurelia-service-context`, `.aurelia-diagnostic`), pannelli inferiori Bilancio e `DecisionModal` (più fix stringa inglese `"Cost:"` → `"Costo:"`).
   - **Gate**: `typecheck`, build statica Pages, screenshot Chrome desktop/portrait/landscape/compact con `0` overflow/errori.
2. **`MG7.2e` — Stati avanzati reali e micro-copy audit** *(mergiato su `main` `4e27ced` → `578140a`, Pages `50543913971` in corso)*
   - Puliti warning `PCFSoftShadowMap` → `PCFShadowMap` e singolari/plurali italiani (`1 consegna`, `blocco/avviso/suggerimento`); catturata e verificata la sequenza reale post-primo-lotto fino all'incasso della Settimana 4.
3. **`MG7.3a` — Pannelli diurni stile Atelier & eventi satirici onesti** *(in corso su `aurelia-ux/mg7-3-twopoint-sunlit-boards-events`)*
   - Eliminati i fondali scuri `#142f33` da `Contratti`, `Ricerca`, `Personale`/Benessere e `Tecnologie` passando al tavolo da disegno chiaro salvia-pergamena con vaschette pastello e biglietti avorio.
   - Riscritti i 18 dilemmi di `src/tycoon/events.ts` senza gergo corporate, senza costi duplicati e con descrizioni fedeli agli effetti reali (`DecisionModal` verificato dal vivo).
   - Fix barra `Atlante tecnologico` ristretta a `420px` su `1440px` (`1440/1440`).
4. **`MG7.3b` — Audio, feedback diegetico e "game juice"**
   - Effetti brevi coerenti (costruzione, posa macchina, consegna, traguardo, avviso, click UI), ambiente soft con slider indipendenti musica/effetti, *reduced motion* rispettato ovunque.
   - Animazioni di ingresso/conferma brevi e non bloccanti (mai ritardare i comandi).

## Binario B — Campus 3D vivo, costruzione e performance (`M3` + `M7.3/M7.4`)
1. **Integrazione `PR #171` (`M3.2b.5a/b`)** — già verde su CI (`5e9b02f`): legame reale tra layout fisico reattore→filtro e velocità di filtrazione.
2. **Pulizia warning Three.js r186** — sostituire `THREE.PCFSoftShadowMap` in `src/tycoon/art/catalogPreviews.ts:100` con `THREE.PCFShadowMap` (verifica visiva delle anteprime 3D prima/dopo).
3. **Decoro e carattere stanze (`M3.2c`)**
   - `M3.2c.1` *(mergiato su `main` `e01bddb`, Pages `50547042460` in corso)*: decori 3D reali GMP-safe (`src/tycoon/art/roomDecor.ts` — piante/erogatori/sughero/zerbini solo in uffici e aree comuni; cestini inox, tacky-mat blu, orologi inox e poster SOP in GMP/lab; mobile Atelier al posto del vecchio neon blu cromato).
   - `M3.2c.2` *(mergiato su `main` `243886c`, live su Pages `50548180515`)*: catalogo di 6 decori acquistabili (`src/tycoon/engine/roomComfort.ts`) con blocco reale di zona GMP, comfort a rendimenti decrescenti, bonus morale pausa `0..4`, rimborso `50%` su vendita/demolizione e sezione `Ambiente e decoro` nell'ispettore stanza.
   - `M3.2c.3` *(mergiato su `main` `f8e92b1`, live su Pages `50550294960`)*: sblocchi decoro legati all'albero tech (`gmp`, `commerciale`, `formazione`) visibili anche nell'Atlante, effetti reali limitati (`+1` qualità target per GMP/lab online con `Lavagna SOP inox` max `+2`; `+1/+2` morale/sett. da comfort `≥56/≥64`), controllo fisico `decorFitsInRoom`, pilastri pieni tra finestre per bacheche/SOP/poster e prima baseline draw-call `M7.4`.
4. **Zone di accesso e logistica (`M3.3a/b`)** — corridoio normale / vestizione / area pulita su scenari avanzati opzionali, trasporto campioni e code visibili.
5. **Blueprint riutilizzabili e comfort costruttivo (`M3.4a/b`)** — copia stanza arredata con preventivo trasparente, ghost 3D coerente, drag & touch senza acquisti accidentali.
6. **Profilo performance reale (`M7.4`)**
   - `M7.4a` *(in corso su `aurelia-perf/m7-4a-draw-call-batching`)*: batching statico sicuro `InstancedMesh` con `instanceColor` su pareti, esterni, decori e arredi starter (`976 → 684` draw call, `-29,9%` su campus da 5 stanze, zero regressioni visive).
   - `M7.4b`: ulteriore riduzione draw call cross-stanza/bevel e misura `p50/p95/p99` frame time e memoria su campus denso (desktop + Android fisico, sessione 30 min, resize/rotazione/context loss).

## Binario C — Profondità gestionale e Vertical Slice Campagna (`M4` → `M6`)
1. **`M4` — Bilanciamento economia, affidabilità ed eventi**: calibrazione paired 20 seed (52/104/260 sett.) con almeno 2 strategie valide (volume vs affidabilità), 8 eventi contestuali originali con cooldown e scelte leggibili.
2. **`M5` — Ricerca, famiglie prodotto e mercato**: albero a 3 rami con unlock tangibili, progetti `Scopri → Sviluppa → Lancia`, vendite vincolate a stock e capacità reale.
3. **`M6` — Scenario 1 completo (`L'officina`)**: obiettivi a 1–3 stelle con ricompense una tantum, dialoghi brevi dei consiglieri, umorismo originale italiano, slot salvataggio e retry/sandbox. **Fermare l'espansione ad altri scenari (`M8`) finché `L'officina` non è davvero divertente.**

## Binario D — Evidenza esterna e release candidate (`M9`)
1. Rimuovere il workaround `npm install --package-lock-only` nei workflow CI rendendo `package-lock.json` pienamente riproducibile.
2. Audit accessibilità completo (contrasto, keyboard navigation, screen reader, touch target >=44px).
3. Almeno **5 playtest reali** con nuovi giocatori (misurare tempo a primo incasso, prima miglioria, prima stella, blocchi di comprensione).
4. Verifiche lunghe su dispositivo fisico prima di qualsiasi etichetta "rilascio commerciale".
