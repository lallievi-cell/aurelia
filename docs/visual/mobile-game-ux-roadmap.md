# Mobile Game UX — revised direction
Player feedback: management areas still feel like web pages with long lists. The previous UX2.10 graph was inside a collapsed disclosure and dependent on a scrolling catalogue.
## MG1 — technology atlas (implemented, validation pending)
- Default: a bounded full-workspace interactive graph, not a document. Native touch panning, mouse drag, zoom and branch navigation. 25 real nodes and 26 real edges, no simulated dependencies. One selected technology dossier opens as an internal drawer; catalogue is a secondary mode.
- Dark drafting-table treatment, branch medallions, state-specific depth and outline, current knowledge balance. No newly generated illustrations; medallions reuse existing glyphs. No economy/save changes.
- Acceptance: initial graph visible, no outer page scrolling, usable portrait and landscape, selected dossier only, all gates/commands unchanged, catalogue search retained. Validate on real device after CI.
## MG2 — interaction and art
Add two-finger pinch, map overview/fit, individual tech illustrations, visual branch lanes, touch-safe layout, graph state restoration. Then MG3 research pipeline: graphical stage map with one selected project and action panel; MG4 contracts/production: visual job board and activity; MG5 personnel and finance: bounded screen modules instead of long stacks; MG6 remaining global HUD, notification and onboarding redesign; MG7 visual QA on portrait, landscape and desktop. Each phase must include screenshots and build/engine/HUD gates. This replaces the previous assumption that adding panels was sufficient. The financial PR remains separate.

## Release checkpoint
Finance #113 passed Engine and HUD and merged at c55b476b91abeece16127ec66d327ae79d85bc92. MG1 now targets main independently; rerun CI for the final atlas head. No mobile-device visual acceptance asserted.

## MG2a — atlas navigation and composition
Implemented four branch lanes with topological columns, minimap showing viewport, overview zoom, custom pointer panning and two-pointer anchored pinch. Actual dependencies unchanged. Geometry and browser control tests added. Original individual technology art, richer node treatment, gesture QA on real hardware and visual acceptance remain MG2b. No device performance claim.

## MG2b — individual technology art
25 distinct curated 3D portrait compositions, using existing original Aurelia campus props with per-technology lighting and model levels, plus four multi-prop compositions. Runtime 192px square rendering via shared serialized preview queue/cache; only visible nodes request artwork and tiny overview retains glyphs. No external/generated illustration files claimed. Rendering and actual screenshot review on device are still needed; graceful glyph fallback if WebGL unavailable. Tests check catalog references, distinct compositions and portrait slots. MG2c next: unlock feedback and animation.

## MG2c — progression feedback
Successful atlas commands return to the graph and highlight acquired nodes, newly available technologies and actual newly enabled outgoing edges. Nonblocking, dismissible 5.6-second milestone card displays actual benefits and unlocks; mastery has distinct feedback. Audio runs only after a successful state change, reuses existing audio functions; reduced-motion mode disables decorative motion. Engine test covers transitions. The catalogue laboratory shortcut keeps its existing behavior. Real visual/gesture QA and final CI still required.

## MG2d — viewport and input hardening
Corrected fit-to-screen minimum zoom (previous fixed 35% could crop a large atlas), branch navigation restores readable zoom, pointer cleanup on capture loss/cancellation and mouse exit, deduplicated viewport updates, compact landscape controls, Escape close with restored node focus. Browser acceptance asserts exact fit geometry and focus on desktop/portrait/landscape/small landscape. Device visual and performance review remain open; do not mark released until exact-head CI and Pages succeed.

## MG3a — research route
Default bounded horizontal scientific route, 11 actual lifecycle stations, actual program tokens and progress from lab pace, chapter navigation, single-purpose drawers for dossier, project creation, labs and archive. Planning mode preserves previous full management tools. No invented stages or progression. Original molecule illustrations, lab visual assignments, outcomes and device QA follow in MG3b–f. Separate stacked branch prevents interruption of atlas CI; validate after its merge.

## MG3b — scientific art
Eleven stage-specific 3D compositions from actual Aurelia equipment, plus newly modeled sample vial and capsule trophies with six deterministic color variants per modality. These are stylized identifiers, not chemical structures. Shared serialized 192px portrait renderer and bounded cache, visibility-based loading, graceful glyph fallback. Project creation opens the actual new dossier if accepted. Visual render quality and mobile performance still require verification. Existing rules unchanged.

## MG3c — discovery operations deck
Visual room selector, illustrative room model (not a live 3D snapshot), actual assigned scientists and responsible scientist, installed equipment and power, workload token linking to dossier, queue and free scientists, direct campus navigation. Priority preview compares the existing engine allocation under the alternative global priority; no new manual reservation or simulation rules. Only discovery/lead has exclusive allocation; later phases use shared capacity. Engine and HUD assertions added. Render quality and exact-head CI pending.

## MG3d — experimental progress feedback
Snapshot-based milestone queue observes actual creation, phase completion and advance. Stage arrival, outgoing connection highlight, active-work indicator and accessible progress transitions; optional focus button, nonblocking notification, reduced motion. No fictional trial results; terminal outcomes and regulatory decisions are reserved for MG3e. Events observed while research workspace mounted, not persisted. Engine assertions added; exact-head CI and device visual review pending.

## MG3e — scientific and commercial outcomes
Session-wide observed outcomes for clinical interruption, regulatory return, authorization, licensing and launch. Actual transition classification, no invented trial causes or replay from saves. Outcome feed (last 20 observed events), contextual alert, archive dossiers with current product facts, success/warning audio only after confirmed changes. Outcome history is session-only; archived program state remains saved. Tests authored, exact-head CI and device visual review pending. No clinical balance, economics or save schema changes.

## MG3f — mobile acceptance and release candidate
Compact landscape navigation, side-by-side station illustration and heading, more space for project tokens, bounded viewport, mouse panning and keyboard Home/End/arrow navigation, drawer close/focus restoration, milestone timer paused while a drawer is open. HUD acceptance checks viewport and keyboard behavior. Merged the validated atlas main into this branch preserving parallel staff benchmark changes. All MG3 implementation slices present; exact-head engine, HUD, Starter Art and Visual Evidence must pass before merge and Pages. Real-device visual/performance review remains open.

## MG4a — live operations board
Default bounded four-station board: real offers, queued orders, active production and actual release step. Selected offer/job opens one internal dossier reusing existing signing, decline, scheduling and room actions. Latest actual delivery report shown without inventing delivered job history. Existing client trust, processes, inventory and detailed operations remain accessible in Management mode. Responsive HUD assertions added for board bounds, drawer and existing lanes. MG4b next: original station and contract art, faster track gestures and richer bottleneck cues; MG4c production line dispatch and materials; MG4d completed deliveries and feedback. No changes to the simulation or save schema. Branch stacked on #115; integrate MG2e atlas touch fix and reconcile current main before final release validation.

## MG4b — illustrated stations and bottleneck cues (first slice)
Four new station-specific 3D compositions reuse existing campus props with distinct light accents; rendered lazily in the shared bounded preview queue. Headers identify actual board stations, blocked-order cues derive from productionStatus, no invented data. Portrait, landscape and desktop size assertions added; physical-device review and rendered-art quality not yet verified. Horizontal gestures and animated dispatch remain next. Stacked on MG4a to avoid interrupting its validation; reconcile both branches with main before release.

## MG4b.2 — operational motion and direct manipulation
Animate the receiving token only when an existing real offer/order changes station while the board is mounted. A nonblocking arrival notification names the actual client and receiving station; no synthetic transitions on mount or replay from saves. Batch progress uses the real lotProgress value. Mouse drag and keyboard Home/End/arrows supplement native touch scrolling. Reduced-motion mode skips token motion. Added browser smoke assertions after signing and HUD navigation tests. No simulation or save schema changes. Full integrated CI and physical device review still required.

## MG4c — line dispatch and materials deck
Focused drawers from the operations board expose actual line compatibility, operating status, current job, estimated queue/load and existing pinJob preference actions. Material cards use capOf, matPrice, orderMat and materialReadiness for the selected unreserved next lot; automatic buying and direct room links retain existing rules. No simulation or save changes; estimates are not guaranteed reservations. HUD tests cover drawers and gauges, browser smoke tests line preference and clearing. Stacked on MG4b.2; integrated CI, actual device review and release pending.

## MG4d — delivery certificates and economic feedback
Latest productionReport only: actual released lots, client, source line, direct cash vs value of lots with payment terms (not the outstanding receivable), scrap count, and report week. A nonblocking release glow is triggered only by a new observed report while the board is mounted; reduced motion is supported. Existing delivery simulation, audio and ledger remain authoritative. No fictional history or save changes. HUD empty-state/focus assertions and first-payout report reconciliation added. MG4b.2/MG4c/MG4d integrated on current main (native touch and station art retained) for combined Engine, HUD, Starter Art, Visual Evidence and Pages validation. Device acceptance remains open.

## MG5a — bounded personnel gallery and individual dossiers
Default Staff view becomes a compact responsive character gallery with actual staffPresentation pose, room, role, trait, energy and morale, filters and a focused dossier reusing the authoritative StaffInspector and career/assignment actions. The existing recruitment, vacancy, welfare and bulk management UI remains accessible through Management. Current character emblems use glyphs/initials; individualized 3D portraits and dedicated hiring/welfare presentation are future MG5 slices. HUD, browser smoke and visual paths updated. Stacked on #123; validate combined branch after integration. No simulation or save changes.

## MG5b — individual 3D portraits
The same seeded staffRig used by the campus is rendered into a 192px bust portrait, with physical-room attire and stable face/hair identity. Shared serialized preview queue, bounded cache, unique geometry/material disposal, visibility-based requests and emblem fallback. No external/generated images or altered character mechanics. HUD test requires a decoded portrait. Real render quality and mobile performance still require review; recruitment portrait and welfare/career art follow. #123 smoke locator fix carried forward.

## MG5c — candidate selection
Dedicated recruitment gallery using the same rig portraits and recruitmentOverview, with role/sort controls, a two-person comparison of skill, personality, actual costs, vacancies and expiry. Hiring uses existing hire action and guardrails. Existing management remains accessible. HUD comparison tests added. MG5a–c integrated on validated MG4 main; device and CI review pending.

## MG5d — career and veteran progression
Six-level milestone ladder driven by staffCareer, earned veteran medal, actual training economics and rank on gallery cards. Explicit distinction between experience promotions and training: training does not directly assign veteran perks. Career-first dossier option and notification only for observed skill increases, with reduced-motion treatment. No new perks or progression rules, and no fabricated promotion history. HUD tests check real saved ability, current milestone and training summary. Stacked on MG5a–c; integrated CI and device acceptance pending.

## MG5e — life on campus and welfare
Dedicated bounded welfare view with actual staffWelfare metrics, 3D room catalog art for lounge and canteen, operational capacity/status, links to rooms and existing connected build sites. Staff energy and morale detail prioritizes production/QC, while visit details show only current reported visits. The existing first-lot activation gate and automatic recovery remain unchanged; capacity is not claimed to be live occupancy. HUD and first-lot smoke exercise new navigation and real furnishing. Stacked on MG5d; integrated checks and device review pending.

## MG5f.1 — Character dossier in the actual campus
Reuse the same cached, attire-aware 3D portrait and authoritative staffPresentation status in the roster and scene inspector; separate recorded physical location from assignment, with a direct room command for each distinct room. No fabricated real-time coordinates, new simulation fields, camera changes or duplicated scene picking. Missing recorded location is explicitly unavailable. Preserve existing actions and camera focus. Add decoded portrait/attire and layout HUD checks plus first-lot smoke assertions against saved physical and assigned room IDs. Physical-device review and exact CI pending. MG5d–e merged at 190f7231 (Engine 50117034481 and HUD 50117034799 passed; no new art files; Pages 50120622770 pending at time of writing). Next MG5f.2: inspect actual selected-character marker and camera behavior before making renderer changes.
