# UX8.3a · Posti staff univoci, linee esplicite, ritorno all'ordine e linguaggio `U10`

31 dicembre 2026 · Ramo `feat/ux83a-staff-lines-language` · Base `main` `11f72cd` (`G3.6` integrata con [PR #335](https://github.com/lallievi-cell/aurelia/pull/335))

## Ambito (`PE03`, `PE04`, `PE05`, `PE06`, `E02`, `E03`, `U04` + `U10`)

Prima tranche di **`UX8.3 · Operazioni ricorrenti`** con avvio della revisione lessicale **`U10`**. Zero modifiche a prezzi, moltiplicatori, regole di simulazione o formato dei salvataggi (`0` migrazioni).

- **`src/tycoon/model.ts`**:
  - Nuovo helper esportato `staffAssignBlock(g, member)` condiviso per prenotazioni *Tabellone turni*, corsi in *Aula* e recuperi al *Centro benessere*.
  - `seatsFor()` chiude le destinazioni (`open: false`) per tutto il personale bloccato; `dutyOf()` usa `campusRoomName()` per distinguere reparti omonimi (es. *Locale pilota 1 / 2*).
  - **Linguaggio `U10`**: allineate 11 stringhe del motore da *«scienza / punti scienza»* a **`«punti di conoscenza / conoscenza»`** (inclusi `LESSONS`, `masteryGate`, `houseGate`, `pushScience`, `extendPatent` e log di consegna).
- **`src/tycoon/engine/staffVacancies.ts`** e **`src/tycoon/engine/staffOverview.ts`** (`PE03`):
  - Escluso il personale bloccato da `available` e dal conteggio `unassigned` (*«Da assegnare»*), mantenendo invariato `benchCost`.
  - Esposti `blockedAvailable`, `reserved` e `assignableVacant` per segnalare i posti già riservati sul *Tabellone turni*.
- **`src/tycoon/engine/staffJourney.ts`** (`PE06`):
  - Distinti esplicitamente **`sostituto già al lavoro`**, **`sostituto in viaggio`** e **`turno scoperto`**.
- **`src/tycoon/engine/dispatchDesk.ts`** e **`src/components/AureliaGame.tsx`** (`E02`, `E03`, `PE03`, `PE04`, `U10`):
  - Sostituito *«Preferisci linea»* / *«Linea preferita»* con **`«Usa solo questa linea»`** / **`«Solo questa linea»`** / **`«Lascia scegliere al campus»`**, con avviso dedicato quando la linea vincolata è ferma e distinzione tra *«Linea assegnata · pronto»* e *«mancano materiali»*.
  - Collegato `onResolve` in `ContractDispatch` così *«Vai alla stanza»* mostra **`«Torna a <Cliente> ‹»`**; preservato `follow(selectedJob.id)` aprendo *Linee* dalla scheda commessa.
  - Gettoni offerta aggiornati a **`«Stima dopo costi»`**; `Letter` aggiornato a **`«Margine stimato (dopo i costi)»`**.
  - In `Team` e `StaffInspector`: collegamenti diretti alla stanza bloccante (`turno`, `aula`, `recupero`), `Panchina` disabilitata se bloccato, nota sui posti riservati, avviso ultimo livello *veterano* (`Lv.5 → Lv.6`) e riepilogo *Congeda* con eventuale partner di corso senza rimborso e reparto scoperto.
- **`src/components/atelier/Classroom.tsx`**, **`WellnessSocialPanel.tsx`**, **`RoomRecruitment.tsx`** e **`staffCampus.css`** (`PE04`, `PE05`, `PE06`):
  - Nomi reparto univoci (`campusRoomName`), avviso ultimo livello *veterano* su corso singolo e congiunto, conferma ritiro esplicita con entrambi i nomi e mancato rimborso.
  - Recupero nel *Centro benessere* con durata esatta (`1`/`2` settimane), settimana di rientro prevista, mancato rimborso e copertura reale (*già al lavoro* / *in viaggio* / *scoperto*).
  - In `RoomRecruitment`: doppio pulsante **`Assumi per <Stanza>`** (primario oro) e **`Assumi in squadra`** (secondario, entrambi `≥ 44 px` in verticale e orizzontale).
- **`scripts/ux83a-staff-lines.test.mjs`** (registrato in `.github/workflows/aurelia-engine.yml`) e aggiornamento selettore in `scripts/aurelia-browser-smoke.mjs`.

## Verifiche eseguite

| Controllo | Esito |
| --- | --- |
| Test automatici (`ux83a-staff-lines`, `ux81-save`, `ux82-*`, `aurelia-engine`, `campus-layout`, `tech-scale-save`) | **403/403** verdi (`0` falliti) |
| `npm run typecheck` · `npx eslint` (9 file TS/TSX modificati) | `0` errori (`45` warning preesistenti) |
| `npm run build:dev` · `vite.pages.config.ts` | Passati senza errori |
| `scripts/dispatch-desk.mjs 320` | `happy ok` |
| `scripts/campus-staff.mjs` (`320`, `390`, `667`, `844`, `1366`) | Tutto `ok` (pulsanti `≥ 44 px` verificati) |
| `scripts/contract-journey.mjs 320` | `happy ok` |
| Scatti mirati mobile `390×844` (`/tmp/ux83a-verify.mjs`) | Vincolo linea ferma, `Torna a Quill ‹`, *Stima dopo costi* e avviso veterano `Lv.5 → 6` verdi |

## Tavole visive

- ![Linee esplicite, ritorno all'ordine e linguaggio U10](../art/ux83a/lines-and-language.webp)
- ![Assunzione diretta, paesaggio mobile e avviso veterano](../art/ux83a/staff-and-recovery.webp)

## Prossimi pacchetti di `UX8.3`

- **`UX8.3b`**: riordino minimo scorte per il singolo lotto (`E05`), prestiti/acquisizioni con conferma esplicita e quota effettiva (`E09–E11`), priorità energia/officina (`E06`), ricerca per problema nell'albero e stato laboratori/prodotti (`R3–R6`) + completamento linguaggio `U10`.
- **`UX8.3c`**: ridimensionamento/ampliamento (`C04`), percorso corridoi completo (`C05`), bozze spostamento attrezzature/decori/porta (`C06`), terreni/comfort/ritorno camera (`C07–C09`), bersagli touch `≥ 44 px` (`U11`) e prova finale sui 3 turni.
