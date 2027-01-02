# AURELIA — Content Design Bible v1 (GDD companion)

## WORLD · Varietà prima del volume

**[WORLD.3b](implementation/WORLD.3b.md).** Una richiesta persa deve avere una causa osservabile. La differenza tra interesse e richieste dipende dal prezzo. La differenza tra richieste e vendite riguarda la disponibilità. Il resoconto cita solo il rifornimento di quello specifico prodotto. Le decisioni si prendono con i comandi esistenti.

**[WORLD.3a](implementation/WORLD.3a.md).** Ogni segnale indica il mercato coinvolto, la durata, la causa e la direzione. La percentuale si riferisce alla norma della singola area. La freccia confronta due settimane. Un mercato in ripresa può rimanere sotto la norma. Il prezzo cambia le unità richieste, mentre le scorte e il fornitore stabiliscono quante ne vengono servite. Non attribuire a un rivale identificato una scelta generata dal calendario generale.

Per ogni cliente documentare identificativo stabile, referente, frase breve, requisito inderogabile, preferenza, offerta iniziale, alternativa, costo, limite, conseguenza visibile, possibile ritorno e motivo di esclusione. Una percentuale diversa non basta a distinguere due profili. [Dieci prove narrative](LORE.md) prima di moltiplicare il catalogo. Non ampliare il gruppo iniziale finché non è verificato il primo campus.

Per ogni episodio indicare ambito, origine, durata, preavviso, segnale osservabile, scelta, effetto economico, via di recupero e condizione di ritiro. Prevedere un caso negativo senza requisiti, un concorrente uscito, un cambio di settimana a 4× e un ripristino. Provare due strategie sostenibili. Un fatto può alimentare ricevuta, Gazzetta e battuta senza triplicare l’effetto. [Sequenza e criteri v3.2](ROADMAP_GAMEPLAY_V32.md).

**Campaign scope · 21 December 2026.** [Campaign catalogue](CAMPAGNA_75.md) supersedes previous volume estimates. Track equipment, support objects and purely decorative items separately. One object has one inventory entry regardless of the number of eligible rooms or cosmetic variants.

2026-12-15. All proposals below are design targets, not shipped content. CONTENT_INVENTORY.md maps every existing room, gear and tech ID. Master GDD governs common mechanics; this document specifies content dependencies, pool, costs/calibration method and phased delivery. No bulk addition before first slice is validated. Preserve old saves.

## A. Content architecture
A room is an activity, not a prerequisite checkbox. A room definition declares availability, footprint and door, required workstation(s), eligible roles, task types, service capacity, optional upgrades and compatible decoration. A functional item has a real bounded effect and a visible interaction (animation, state, task, route or service); decoration can exist purely for expression. Never award operational benefit from idle/unpowered/inaccessible items. Technical unlocks (knowledge) can be global, equipment effects local. Do not mix family (what is made), contract category (commercial challenge), scale (how much), quality (reliability), and actual product (demand/identity).
Typed content manifests gradually extracted from model.ts: rooms, items, roles, tasks, supply classes, product families, contract templates, research nodes, events, objectives. Stable IDs and explicit old-ID aliases; declarative prerequisites use validated IDs, not copied text. A single source feeds build catalog, forecast, simulation, 3D interaction and help. Each item records cost, upkeep, footprint, allowed rooms, unlock, effect key and units, stack rule, max useful count, renderer asset ID, task anchor (if applicable), migration, test ID. Check duplicate IDs, missing dependencies, graph cycles, reachability from starting state, unused unlocks, effect/asset coverage. Generic placeholder only during internal development, never final asset for core equipment. All player-facing names Italian, short and recognizable. World identity, recurring fictional brands/clients/rivals and Italian editorial conventions (including *Padronanza tecnica* vs *Specializzazione*) live in [LORE.md](LORE.md).

## B. Target room catalog
First scenario introduces six core room types and basic corridor/outdoor decor; research/technical services staged as optional early unlocks once supported. Later scenarios add differentiated rooms. Target 15 functional room families (plus legacy rooms until migration), not a mandate to reach count. Each room supports basic operation with one or two essentials; optional choices improve a measurable problem. Proposed names and roles:
| Room | Required objects / staff | Optional objects / decision | Main service and dependency | Unlock |
|---|---|---|---|---|
| Direzione | Desk, existing HQ | client board, trophy shelf | hiring/contract access, no compulsory finance | S1 |
| Pilota | Bench reactor + operator | inline filter, upgraded reactor, workbench | small-molecule production; consumes supplies → QC | S1 |
| Controllo qualità | basic analysis bench + analyst | chromatography, rapid analyzer, sample rack | finite QC, lower risk or faster queue | S1 |
| Magazzino | shelf, automatic logistics | rack, trolley, receiving desk | storage volume and supply accessibility | S1 |
| Sala relax | sofa or chairs, break point | coffee, snack, game, plants | energy/happiness recovery; staff travel | S1/M2 |
| Servizi tecnici | transformer | backup generator, efficient modules | shared power supply; equipment reliability | S1/M3 |
| Aula formazione | trainer station/desk | simulator, whiteboard | staff training capacity, not click-grind | S2 |
| Officina | service bench, technician | tool cabinet, diagnostics | preventive/repair work, reduces downtime | S2 |
| Produzione industriale | larger reactor + operator | filtration, automation, second station | higher volume, more QC/supply demand | S3 |
| Confezionamento | packing station + operator | blister/box/label variants | real packaging capacity for own products | S3 |
| Spedizioni | loading station | dispatch bench, trolley | stock → shipped product, limited outbound flow | S3 |
| Ricerca | research bench + scientist | analyzer, simulator, synth station | finite science budget and projects | S4 (basic bench may appear in S1) |
| Sviluppo prodotti | assay station + scientist | pilot test bench, sample cabinet | advance discovery → development → launch; shared research time | S4 |
| Bioproduzione | bioreactor + trained operator | advanced filter, closed-system station | biological/advanced families, distinct cost/risk/work | S5 |
| Magazzino refrigerato | freezer | sensor, insulated rack | accessible cold supplies, disruption protection | S5 |
Lab affidabilità/stability initially optional advanced QC function; keep existing room when save requires. Spogliatoio as optional service/comfort module; separate room only if routing actually matters. Legacy quarantine/water/clinical/regulatory rooms remain loadable; redesign/migrate explicitly later, not silently deleted. S1 core count includes HQ, pilot, QC, warehouse, relax and technical services. All 15 proposed as target families, no requirement to unlock in one map. Toilets/food/climate are optional comfort variants, not separate meter obligations; add only if fun and readable.

## C. Item catalog: functional choices and expression
Target first playable slice 24–32 distinct items (roughly 12 functional, 12–20 support/decor) with original assets; campaign target ~65–90 well-differentiated items including reused decor, not 90 unique simulation rules. Count actual playable asset+effect combos, not skins/levels. Example initial catalog:
| Item | Cost target € | Room(s) | Effect / reason | Gate |
|---|---:|---|---|---|
| Desk | 0 legacy | HQ | existing staff/contract access | start |
| Bench reactor | 85000 | pilot | base line | start |
| Inline filter | 60000 | pilot | M1.1 filtration .85→1.15, +8% line, +2 kW | first delivery |
| Basic analysis bench | 12000 | QC | 1.4 QC work/wk | start |
| Calibration | 45000 | QC | +.35 capacity capped by analyst, +6 active coverage | first delivery |
| Rapid analyzer (new) | 85000–115000 | QC | proposed +.8 throughput, no extra reliability bonus | M3 |
| Chromatograph | 160000 legacy | QC | +1.25 QC work/level, +7 local coverage/level | advanced testing |
| Sample rack | 8000–15000 | QC | explicit waiting-space buffer, only when queue/storage implemented | M3 |
| Shelf | 25000 legacy | warehouse | +25 base units/level, proposed shared capacity | M3 |
| Receiving bench | 22000 legacy | warehouse | better access/handling, not magic discount | M3 |
| Transformer | 80000 legacy | tech services | +10 kW/level, available before shortage trap | M3 |
| Backup generator | 70000 legacy | tech services | temporary power during breakdown; upkeep/tradeoff | M3 |
| Sofa | 8000–14000 | relax | two simultaneous rest slots | M2 |
| Coffee point | 6000–10000 | relax | short energy recovery, bounded cooldown | M2 |
| Snack station | 7000–12000 | relax | happiness/recovery bonus, no hunger meter | M2 |
| Training whiteboard | 6000–12000 | training | one station training support | M2 |
| Tool cabinet | 10000–20000 | workshop | repair speed or parallel repair capacity | M3 |
| Plant / small tree | 1000–5000 | allowed indoor/corridor/outdoor | comfort/prestige or expression | M3 |
| Wall art / poster / award | 1000–8000 | allowed indoor | theme variety, diminishing comfort | M3 |
| Bench / chair | 2000–6000 | corridors/relax | seating if rest task supported | M2/M3 |
| Clock / noticeboard / lamp / floor finish / wall color | 1000–5000 | compatible rooms | wayfinding/visual expression; no invented productivity | M3 |
Further pools: research bench, analytical station, simulator, sample cabinet, pilot test system, packaging variants, cold rack, freezer, alarm, loading station, larger reactor, filter press, automation console, bioreactor, closed-system station, QC microbiology, reliability chamber; lounge decor and outdoor themes. Reuse decor across appropriate rooms with distinct placement types (floor, wall, surface, outdoor). Never require three separate lamps or five identical plants for optimal productivity. Decorative comfort = clamp( base + 20*(1-exp(-uniqueWeightedDecor/6)) - crowding, 0, 100 ); same category diminishing contribution, no bonus for clipping/blocked objects. Optional functional furniture can use floor slots but core door/clearance preserved. Price ranges are proposals; all shipped values calibrated/tested centrally.

## D. Production families and supply pools (fictional game units, no real manufacturing protocol)
Separate supply class from real chemicals. Proposed 4 visible shared classes: base materials (legacy api), processing supplies (legacy solvent+eccipient mapped by documented conversion), biological/cold supplies (new), packaging (legacy vials mapped only with explicit conversion). No detailed recipes, chemical names, or manual purchasing per batch. Current four existing keys remain in saves and signed jobs until migration. Auto purchase default; capacity/affordability failure one alert, stored inventory conserved. A batch reserves integer units atomically, consumed once; cancel/discard explicitly handles reservation; no negative inventory, deletion on power loss or automatic conversion without balance reconciliation.
| Family | First access | Example fictional products | Required route | Distinct gameplay challenge | Candidate work/cost relative to small baseline |
|---|---|---|---|---|---|
| Small molecules | S1 | Serevin, Alviora, Nivetta | pilot/industrial → QC → delivery | throughput/queue | work 1.0; supply 1.0; pay 1.0 |
| Packaged medicines | S3 | Solvella, Miralux | industrial → QC → packing → shipping (own products) | finishing/dispatch capacity | work 1.2; supply 1.15; pay 1.25 |
| Biologics | S5 | Lumabio, Feronova | bioproduction → QC → cold/dispatch | cold service and higher reliability | work 1.6; supply 1.6; pay 1.9 |
| Advanced therapies | S5/6 | Celestara, Novacell | bioproduction + upgraded station → QC | scarce station, longer time/high value | work 2.2; supply 2.1; pay 2.6 |
Multipliers are hypotheses, NOT actual processing prescriptions. Avoid strict dominance: measure payout per constrained workstation week and net cost; each family has a reason to exist after next unlock. First slice has one family, second family only when its distinctive service is implemented. Product templates are fictional categories (no medical claims). Existing therapeutic indications may become flavor tags with demand tendencies rather than hidden clinical failure modifiers. Target 3 initial fictional product templates, 12–18 across campaign, each with a genuine family/service route or meaningful demand difference. Avoid dozens of clones.
Service rates in work units/week: per-room work = min(available workstation work, allocated qualified staff work, supply available, downstream buffer if needed). Staff, QC, research, packing and dispatch work conserved separately. Example no actual industrial instructions: line 2 lots/week, QC 1.4 => backlog +0.6/week in steady state; expanding QC or slowing intake are different valid choices. Forecast must share engine rules and communicate uncertain queue/event effect. Full physical sample transport only after door graph + task allocation. Delivery requires completed service route, payout once.

## E. Research and technology graph
C1.2 implementation baseline: first delivery unlocks independent research/energy purchases; research bench alone supports one scientist, local LC-MS optional, one shared allocation per lab per week. See docs/implementation/C1.2.md. Full tree migration and later program-stage capacity remain M5.
The [expansion plan](PIANO_ESPANSIONE.md) supersedes the earlier branch count. This table is the introductory view of three strategic paths and common services. The seven areas share a campaign target of 75 nodes, including the 29 available in M3.4i. Research = finite staffed station work; task consumes one budget, choose research priority. Intro knowledge starter grants or basic desk/scientist station unlock explicitly so no circular dependency when unassigned research removed. Node shows what you can build/do, required milestone and estimated work. Use cash for construction, research points for knowledge (avoid paying twice where not meaningful); retain existing costs until migration test. Suggested core nodes (~20–26 candidate introductory nodes) by tier:
| Tier | Production | Quality | Discovery | Campus support (shared) |
|---|---|---|---|---|
| Start | pilot basics | basic QC | starter knowledge | HQ/storage |
| First delivery | inline filtration | calibration | basic lab unlock | rest & training |
| Stable pilot | larger reactor, standard contracts | rapid analyzer, advanced tests | research bench, product concept | efficient storage, power |
| Expansion | industrial production, packaging | reliability lab, specialist contracts | product development, partnership/license | workshop, scheduling |
| Specialization | bioproduction, automation | cold quality, advanced control | biological/advanced product, parallel projects | cold logistics, efficient services |
| Mastery | scalable stations, optimization | robust process, premium clients | own brand, portfolio | advanced training/decor |
Exact graph: milestone first delivery → speed OR reliability optional purchase (both later); basic research access is independent; industrial requires stable pilot + capacity node, not prior entire quality branch; specialist needs actual active coverage; biologic requires distinct machine + cold storage + service capability; own products require develop/launch + packaging/dispatch where applicable. No mutually impossible prerequisites, no unlock without immediately available gameplay purpose, no mandatory all-branches completion. Research projects Discover→Develop→Launch; choice license vs own production, existing clinical stages explicitly mapped later. Node budgets calibrated to allow initial meaningful unlock in 3–8 completed lots, later nodes require purposeful staffed time, not arbitrary 30-week wait. Tech effects are tested local/global as appropriate.

## F. Contracts, clients, market and events
M1.2 defines routine/urgent/specialist; keep distinct from family, volume and client. Extend with recurring supply (predictable repeat, capacity pressure) and collaboration (research milestone or prototype, opportunity cost) only when actual service exists. Campaign target ~10–14 templates across 4 families, 10 existing fictional clients expanded to 12–16 only if differentiated in volume/time/reliability/partnership preference. Template = family + required service route + size range + reward modifier + deadline buffer + unlock + difficulty + relevant client/event. No fake family when line cannot perform it. At least one feasible routine offer when capable, no penalties for declining, no guaranteed infinite profitable exploits. Protected intro once. Existing late penalty one-time for new urgent; visible. Loyalty actual on-time/quality outcomes, bounded; unlock repeat not free revenue. Own product sales <= stock and dispatch capacity; production competes for same stations; price low/normal/high with demand response. Events triggered by actual conditions (e.g. overloaded QC, coffee outage, delayed supply, worn machine), clear choices and recovery, seeded cooldown, no spam modal. Start with ~8 distinct contextual events; expand only after effect/tests and unique story.

## G. Calibration methodology (before expanding)
Baseline measured first payout at simulated week 4 before M1.2; real session time unknown. Compare room costs and income using shared seeds, not arbitrary spreadsheet precision. Budget per scenario: starting cash, cost of minimally working site + corridor, remaining reserve, fixed costs, minimum stock, effective throughput. Define setup share 15–30%, payback target early improvement 3–8 completed lots (incremental profit vs no upgrade, include upkeep), steady utilization 65–85%, positive sensible income, fair warnings before insolvency. These are targets not hard pass on a single seed. For each item: marginal service capacity, risk change, net weekly cash at low/medium/high utilization, space/power/staff cost, payback, alternatives. Test that a faster line becomes QC-limited; QC upgrade has little benefit if no demand; extra employee improves service only with station; comfort affects work via recovery not multiplicative magic. No hidden global boost from absent room. Compare strategies volume/reliability/innovation, common 20+ seeds at 52/104/260w, median and p10/p90 cash/output/on-time, failure reason, bottleneck time, unlock timing. Add no-QC/low-power/unreachable/full-stock/room removal/reload fixtures. Human test first 15 minutes, actual mobile visual/performance checks. Retire dominant/redundant content, tune before adding next family.

## H. Content workstream integrated with master roadmap
C0 inventory (this document + CONTENT_INVENTORY, proposed dispositions).
C1 foundation catalog integrity and local effects audit (M1.3/M1.4): typed catalog/validation, exact source snapshot, fix misleading effects/copy, pilot/QC/materials and starter research unlock path, actual balance. No new whole family yet. Publish small tested increments.
C2 people objects (M2): lounge, seating, coffee, training, task anchors, energy/happiness with bounded effects. Existing role/trait pool verified; new technician only with repair work.
C3 build & supply objects (M3): shared decoration, footprints/doors, warehouse and utility service, repair, second line and QC station capacity. Flexible placement before larger catalog. Test asset interactions.
C4 contract and reliability pools (M4): family/contract separation, meaningful templates and client/event variation, audit global bonuses and calibrate costs/payouts.
C5 tech/product pool (M5): research graph, staffed budgets, 3-stage development, actual packaging/dispatch and stock-constrained sales; add second/third families only when distinct gameplay verified.
C6 scenario 1 content lock (M6): six core rooms, 24–32 objects target, 3 contract classes, small research tree, unique decor, 3-star loop. If playtest lacks fun, cut or fix before expansion.
C7 art/asset/UX (M7 throughout): design and animation coverage per catalog item, coherent icons and tooltips, no placeholders for locked final slice. Physical device performance budget and screenshots.
C8 scenario-driven expansion (M8): introduce new pools gradually; every map adds unique content and a new problem, not reskins. Final campaign targets remain ranges; remove unused duplicates.
Every content package must update inventory/disposition and GDD, implement effect + visual/UI + test + calibration + migration, run CI and publish verified Pages. New content is complete only if discoverable, usable, visible, meaningful, affordable, balanced enough for current slice, and tested.

## C1.3 production flow implementation
Existing room/item definitions unchanged. Shared deterministic queue planner assigns each flexible order to one line in the forecast; actual dispatch selects fastest free compatible line with same pin-first/deadline order. Material readiness separates storage, manual replenishment and cash; shared status and compact workload UI distinguish waiting from actual outage. Forecast remains conservative, no full scheduling guarantee. See docs/implementation/C1.3.md.

M1.4b candidate calibration: unfiltered .85, filtered 1.15 plus existing line bonus; new pilot base 135k; specialist entry coverage gap 8 below target, with actual QC and a delivered lot. New urgent bonus forfeited on lateness (legacy quotes unaffected). See docs/implementation/M1.4b.md; pending paired rerun.

## C2 — Estensione benessere approvata
La Mensa è un servizio distinto dalla Sala relax, non una nuova barra della fame. ID stabili `canteen`, `tavolo-mensa`, `bancone-mensa`; capacità 4 posti/tavolo solo con bancone acceso e connessione; condivide l'allocatore pause di `lounge`, `divano`, `caffe`. Prezzi, recupero, morale e limiti in GDD §7.1. Nessuna attribuzione produttiva senza tempo disponibile. Valori da calibrare.
