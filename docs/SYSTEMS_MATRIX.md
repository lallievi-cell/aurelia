# Systems audit and traceability — 2026-12-15
This is a source-level audit (not human or visual playtest). R0–R1.2 automated gate passed, public Pages deploy succeeded. Keep working functionality; replace bad designs in bounded increments. Status names: verified baseline / partial / legacy / absent / proposed.

| System | Current evidence / issue | Decision | Package | Acceptance evidence |
|---|---|---|---|---|
| Staff paths and right of way | [B16](GDD.md#b16--incroci-e-precedenze-30-dicembre-2026) | Keep simulated cells and service time. Animate separate lanes, door queues, crossing gestures and clear approaches in rooms. | B16 | scripts/b16-*.test.mjs, scripts/b16-campus.mjs and [before/after measurements](ROADMAP_GRAFICA.md#b16--incroci-e-precedenze) |
| Staff behaviour and room use | [B15](GDD.md#b15--personalità-e-vita-di-reparto-30-dicembre-2026) | Choose reachable shared rooms using needs, company and distance. Reserve seats individually, allow three-way conversations and let the assistant initiate a return signal. | B15 | scripts/b15-*.test.mjs, scripts/b13-campus.mjs --people, [visual checks](ROADMAP_GRAFICA.md#b15--personalità-e-vita-di-reparto) |
| Staff conversations and waiting cues | [B13.2](GDD.md#b132--interazioni-e-attese-visibili-30-dicembre-2026) | Rotate safe pairs and react to actual work state. Show a visiting courier only at a successful scheduled receipt. | B13.2 | b13-social, b13-life-fixture, b13-gestures, b13-contact and the campus --life run cover three-way rotation, interruptions, QC, outreach, deliveries and visitor selection. |
| Staff destinations, routines and interaction | [B13](GDD.md#b13--vita-del-personale-30-dicembre-2026) | Free staff can visit an eligible shared room. Reassignment starts at the actual cell. Assigned staff stay in their room. Team gestures require the same job. | B13 | b13-free, b13-routine, b13-contact, b13-gestures, b13-arcade and b13-campus cover travel, priorities, saves, reservations, physical hand placement and interruption. |
| Living game (calibration, events, PA ticker, audio) | [Gioco Vivo](implementation/M5.4.md) | 3 legal long-horizon bots (52/104/260w), 10 contextual M4–M5.3 events (29 total) with 7w cooldown, 22 non-modal PA announcements, 5 WebAudio cues + procedural music toggle | M5.4 | 18/18 strategy trials 0 bankrupt / 0 reconErrors, 448/448 unit tests, hydration-safe cursors, desktop/mobile visual audit |
| Own product supply | [Ponte Fabbrica ↔ Prodotti propri](implementation/M5.3.md) | Connect launched `Product` sales to real physical stock, auto-queued GMP/QC lots (`inhouse`, 100% margin) vs external contractor (`outsource`, 62% margin), safe legacy migration | M5.3 | Pure helpers (`productSupply.ts`), zero revenue on stockout + share drift, no CDMO double-payout, target clamping, orphan job cleanup, 1-tap toggle desktop/mobile |
| Prototyping & product profile | [R3 and R4](implementation/M5a.md) | Compare 1-week Economico vs Rapido R&D quotes in Laboratorio di prototipazione; assign Broad vs Niche commercial profile in Studio sviluppo prodotti | M5a | Prereqs, proto/devstudio rooms, 5 gear, 2 unique supports, 5 Sviluppo decor, researchCost/labPace/trialRisk/licenseValue/playerShare, mastery, guards, reload |
| Partnerships & power reserve | [C2 and I3](implementation/M4b.4.md) | Negotiate milestone agreements with optional clauses in Sala incontri; store surplus kW in Centralina to shield one chosen department from power peaks | M4b.4 | Prereqs, 3rd power slot, surplus charging, peak draw cap, mastery, zeroScrap penalty, expiry without double-charge, removal guard, reload |
| Scheduled recovery & paired social breaks | [S6 and S8](implementation/M4b.3.md) | Book 1–2 week staff recovery trading department coverage for energy/morale; pair coinciding breaks in arcade or fall back solo without waiting | M4b.3 | Booking/fee/absence/return, cancellation, outage suspension, paired matching, separate returns, solo fallback, scoreboard, power shed, reload |
| QC rapid lane & self-check | [Q2 and Q4](implementation/M4b.2.md) | Trade specialist eligibility or immediate analyst capacity for throughput or scrap reduction | M4b.2 | Analyst savings, specialist exclusion, sorter override, self-check cost/countdown/expiry, outage, removal, reload |
| Scheduled deliveries | [L2](implementation/M4b.1.md) | Trade time for a discount and reserve one campus delivery window | M4b.1 | Shared windows, cancellation, capacity, cash, reload and same-week production |
| Contract renewals | [C1](implementation/M4a.5.md) | Reserve the next line slot or stay available for spot orders | M4a.5 | Binding quote, priority, expiry of reservation on demolition, reload, delivery |
| Recruitment and coffee | [S5 and S7](implementation/M4a.4.md) | Pay for a targeted shortlist or wait for free applications. Trade a worker for a nearby break. | M4a.4 | Absence, reload, hiring, expiry, equipment, travel and limited capacity |
| Shifts and qualifications | [P2 and S4](implementation/M4a.3.md) | Reserve staff for one week or invest in a lasting department skill | M4a.3 | Seats, loan, cancellation, reload, replacement, rates and QC cap |
| Joint courses | [Tutoraggio e Didattica](implementation/M4a.2.md) | Trade department coverage for shared training | M4a.2 | Seats, fees, progression, withdrawal, reload, returns |
| Power and service | [Infrastructure](implementation/M4a.1.md) | Preview outages, prioritize departments, prevent or repair a fault | M4a.1 | Overload, fallback, paired service order, travel and cost, inspection isolation |
| Reading break | [Benessere](implementation/M3.4j.2.md) | One seat, slower energy recovery, morale bonus | M3.4j.2 | Paired visits, preference, sale, save, reading smoke |
| Idea reserve | [Ideazione](implementation/M3.4j.1.md) | One local lab turn, optional launch, one charge | M3.4j.1 | Restore, pause, project capacity, sale protection, comparison, mastery and neutral decorations |
| QC and logistics | [Local priority and short routes](implementation/M3.4i.md) | Choose a job for the first QC, save time on served shares | M3.4i | Reversal, restoration, offline state, mastery, distance, material conservation and legacy routing |
| Pilot changeover | [Carrello modulare](implementation/M3.4h.md) | One first phase after a completed order | M3.4h | Active cart, mastery, restore, forecast, unchanged supplies, retries and later lots |
| Research allocation | [Archivio studi](implementation/M3.4f.md) | Local knowledge bonus only on idle project capacity | M3.4f | Tech and gear costs, mastery, restore, project priority, halted room |
| Break capacity | [Armchair and missed visits](implementation/M3.4e.md) | Report denied useful visits after checking free alternatives | M3.4e | Same routes, second room, seat competition, power loss, reload, seated pose and 60 campaigns |
| Room previews | [Furnished examples](implementation/M3.4d.md) | Compare a furnished cutaway to the shell before placing it | M3.4d | 21 unique catalog images, equipment eligibility by type and quantity, measured clearance, price and empty slots |
| Staff routes | [Staff journey](implementation/M3.4d.md) | Read ongoing travel or the last completed path, including training and breaks | M3.4d | Planned cells, round trip, blocked path, cover, return, selection and camera in Chromium |
| Staff training | [Classroom](implementation/M3.4c.md) | Compare immediate training with paid time away, temporary cover and return | M3.4c | Save, interruption, power priority, replacement, salary, 20 paired runs, mobile and desktop browser tests |
| QC peaks | [Sample trolley](implementation/M3.4b.md) | Shift idle line time for one lot and keep QC work unchanged | M3.4b | Queue, rerouting, interruption, sale, reload, capacity comparison and paired campaigns |
| Research catalogue and decor | [Seven areas and nine illustrated items](implementation/M3.4a.md) | Show decor at unlock, charge on placement and preserve existing saves | M3.4a | 25 unique nodes, 11 cross-area links, geometry bounds, purchase, reload and sale |
| Expansion and progression | [Current inventory, target branches and decisions](PIANO_ESPANSIONE.md) | map all 25 tech IDs and stage new services | M3.4–M8 | migration, reachability, competing choices and stock conservation |
| Line routes | [3D map](implementation/M3.3b.3.md) | current doors, weekly activity and one suggested change | M3.3b.3 | split QC, broken routes, rotation, mobile and desktop |
| Room upgrades | [Perimeter trim](implementation/M3.3b.2.md) | keep camera cutaway and floor clear at every level | M3.3b.2 | geometry, four views, two upgrades and save reload |
| Supply routes | Connected shelves and local hand truck | time saving weighted by material, shared stock | M3.3b.2 | route priority, forecast, shortage, reload, two-way inspector links |
| QC transfer | [Route and limits](implementation/M3.3b.1.md) | ranked door routes and proportional time per QC share | M3.3b.1 | forecast, overflow, older contracts, outage and browser inspector |
| Controlled access | Shared changing queue and physical route for new assignments | opt in per advanced room on expanded maps | M3.3a.1 | five engine cases and scripts/aurelia-access-smoke.mjs |
| Core loop | UI-only first paid lot week 4, both viewports | retain | M1 | first upgrade, QC loss/recovery, tutorial skip |
| Time | 1× tick 1s, 4× 250ms; compressed for watching animations | redesign pace | M1 | pause and speed invariants, human timing |
| UI | simplified objective HUD, still legacy large tabs, landscape scene ~181px high | improve contextual flow | M1/M7 | screenshots + viewport checks |
| Contracts | immediate payout, forecast, legacy clauses, no clear guided choice across styles | simplify and diversify | M1/M4 | legal, achievable options; risk/reward tests |
| Production | finite shared QC, atomic lot reservation, delivery feedback | retain and extend | M1/M3 | no duplicate pay, blocked recovery, visible queues |
| QC | actual per-room workload, aggregate work budget | retain; station assignment later | M2/M3 | capacity and assignment invariants |
| Staff | skills, traits, XP/morale field; decorative patrols/poses, no full autonomous needs | rebuild behavior not entire engine | M2 | task/route/reservation/energy tests |
| Room graph | M2.1b shared corridor-only graph, selected doors, legacy repair, active services and visual paths | validate release, then task allocation and movement | M2/M3 | no wall shortcuts, repair suggestions |
| Construction | fixed footprints/slots, move/expand; limited creative design | retain first slice, rotate and personalize | M3 | preview/collision/undo/save tests |
| Power/materials | power budget, auto-buy, stocks | simplify UI, preserve invariants | M3 | visible outage/recovery, no negatives |
| Quality | target convergence, audit cooldown, probabilistic risk | keep simple reliability; remove grind | M4 | predictable risk, no repeated audit reward |
| Economy | ledger correct, optional advanced financial UI, legacy rank rewards | keep cash/loans; remove compulsory finance | M4 | steady income/idle failure, exploit tests |
| Research | real clinical stages, passive science from unassigned staff, shared capacity issue | redesign as unlocks + 3-stage project | M5 | finite staffed capacity, old save map |
| Market | product sales use shared global share without stock conservation | redesign demand/stock | M5 | no output without stock/capacity |
| Events | forced decision modal, legacy regulatory text | contextual, short, cooldown | M4/M6 | no repeated interruptions, recoverability |
| Campaign | generic goals/chapter, no full star/scenario system | build scenario 1 then expand | M6/M8 | persistence/unlock/reward once |
| 3D | state-driven equipment labels/poses and effects; full scene rebuild on updates, autonomous routes not yet implemented | preserve aesthetic, profile and improve | M2/M3/M7 | actual screenshots/FPS/memory |
| Audio | procedural chimes, no full mix/settings | coherent original feedback | M7 | mute, no repeated sound on reload |
| QA | 30 engine tests + UI smoke + static Pages release | expand coverage, do not bypass | all/M9 | regression matrix, paired seeds, human/device evidence |
| Saves | version 3 localStorage, no full campaign slots yet | migrate explicitly, backup, no resets | all/M6 | old fixture, round-trip, recovery |

## Reference design evidence
- Two Point Hospital: https://www.twopointstudios.com/it/giochi/two-point-hospital — build and decorate, employee management, prestige/happiness.
- Two Point Campus: https://www.twopointstudios.com/games/two-point-campus — campus customization, staffing and student-centered life.
- Two Point Campus creativity tools: https://www.twopointstudios.com/ko/node/1888 — flexible layout.
- Cities: Skylines II traffic: https://www.paradoxinteractive.com/games/cities-skylines-ii/features/traffic-ai — agent flows.
- Cities: Skylines II economy: https://www.paradoxinteractive.com/games/cities-skylines-ii/features/economy-production — interdependent resources.
- Cities: Skylines II progression: https://www.paradoxinteractive.com/games/cities-skylines-ii/features/game-progression — milestone unlocks.
- Stellaris: https://www.paradoxinteractive.com/games/stellaris/about — choices, discovery, strategic stories.
These are references for principles, not requirements to reproduce their complexity or copyrighted assets.
