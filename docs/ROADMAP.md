# AURELIA 2.0 — Roadmap reset (fun first)
2026-12-15. This replaces the previous 0–14 finance/industrial-simulation roadmap. Implement ONE bounded work package at a time; follow AGENTS.project.md. Each package includes UX/art feedback, tests, and save compatibility; do not defer all visual work to the end. Targets below are hypotheses to validate, not guaranteed final balance.

## R0 — Stabilize and simplify the current base
Status: in progress. Previous technical foundation (deterministic outcomes, time gates, ledger, smoke simulations) is useful. Finance simplification already committed: new contracts pay immediately; legacy terms respected; optional advanced finance. Keep bankruptcy recoverable and understandable. Stop finance-first expansion.
- R0.1 Validate last simplification CI, fix genuine regression if any. Record exact head, CI, existing limitations.
- R0.2 Default UI audit: only essential cash, objectives, contracts and room signals; remove needless financial language from normal flow. Optional features never mandatory for first star. Confirm legacy contracts still pay correctly.
- R0.3 Establish browser smoke route from new game through first paid lot, save/reload and mobile view. Capture before screenshots if tools permit. Repair lockfile if reproducible. No main merge until tests and release checks.
Exit: no blocking technical regression; default first loop intelligible; document evidence and unavailable tests.

## R1 — First playable vertical slice: a living pilot campus
Highest priority. Use existing map, rooms, hiring and contract engine. Do not add layers of financial or biotech realism.
- R1.1 Production readability: three player-facing states (Produzione, Controllo, Consegna), readable batch progress and explicit block reason with action. Show work queue and highlight the responsible room. Track individual lot ID internally only as required for visual/state correctness. Reserve materials exactly once, conserve time, no release without QC. Shared QC throughput capped; test two lines competing and QC loss/recovery. Maintain baseline throughput for a single pilot, calibrate if not.
- R1.2 Visual feedback: actual machine working/idle animation, operator activity, visible transfer or handoff, payout/finish flourish and short original sound. State-driven, not fake decorative progress. Camera/selection stays responsive. If existing 3D architecture cannot render transfer yet, clearly distinguish interim UI signal from true animation.
- R1.3 Guided start: action-driven objectives (build pilot, equip, hire/assign, build QC, accept order, deliver). Highlight next room/action, allow skipping tutorial. First payout target 3–5 minutes in interactive test. First upgrade meaningful and affordable.
Exit: browser test end-to-end including no QC and recovery, mobile layout, no negative inventory, payout exactly once, no data loss.

## R2 — People and personality
- R2.1 Autonomous state machine: walk/work/break/idle with understandable role. Two core needs (energy and happiness); skill remains. No forced per-person micro.
- R2.2 Rest room, decoration, simple training and 4–6 original traits with visible behavior. Traits have clear, bounded benefit/tradeoff. Hiring cards understandable.
- R2.3 Staff room indicators, expressive animation, idle/wait detection, simple assignment recommendations; protect against starvation and pathing deadlocks.
Exit: a player can distinguish understaffed, tired and blocked; break improves performance without disrupting all work; actual visual/behavior tests.

## R3 — Campus planning and room charm
- R3.1 Real corridor/door connectivity and reliable routing. Distinct from power network; no path through locked rooms. Preserve save layout or migrate without trapping staff.
- R3.2 Room ratings: functional equipment, comfort/decor, reachability. Build/move/rotate/preview with mobile controls and undo where safe. Add limited original furniture.
- R3.3 Maintenance/jams and visible queues; repair via a simple action or automated staff if role justified. Spatial tradeoffs, not mandatory complex utilities. Lighting/scene/camera polish throughout.
Exit: layout matters and fixes are visible; no pathing/performance regressions; clear screenshots where available.

## R4 — Goals, stars and scenario 1
- R4.1 Objective engine, track specific actions and one-time rewards. Three stars with progressively richer objectives (first delivery; stable throughput & staff; balanced expansion and happy campus). No IPO requirements.
- R4.2 Campaign map and original characters/short announcements, satisfying star celebration. Unlock next scenario; preserve sandbox option.
- R4.3 Playtest scenario 1 end-to-end; tune opening costs, pace, warnings, failure grace and goals. Repeatable reward checks.
Exit: first campus is a complete satisfying slice; playtested before producing more maps.

## R5 — New rooms and research
- R5.1 Streamlined unlock tree: larger reactor, quality equipment, packaging and biologics suite. Three distinct early upgrade choices: speed, reliability, comfort/capacity.
- R5.2 Product families with distinct visible machinery and a simple tradeoff, e.g. tablets (fast volume), proteins (quality-sensitive), advanced therapies (slow/high reward). Abstract, not real manufacturing protocol.
- R5.3 Simplify legacy R&D pipeline to research projects, milestones, visible rewards; optional legacy details only until safe migration. Staff/research interplay, avoid idle timers without decisions.
Exit: each new room/family changes play; no redundant prerequisites or infinite grind.

## R6 — Contracts, events and replayability
- R6.1 Clear contract categories: routine, rush, specialist; meaningful time/reward/quality difference, visible risks and reputation. Queue overload choices; no financial instruments.
- R6.2 Short events with personality and visual consequence; cooldown and recoverability, no repeated interruptions.
- R6.3 Add distinct player strategies: high throughput, premium quality, research-driven; simulate and playtest them. No single dominant strategy or pointless bottleneck.
Exit: varied decisions and fair outcomes; simulations across multiple seeds and user testing.

## R7 — Expand campaign one campus at a time
Planned original campuses (names provisional): 1 L'officina, 2 Il campus in crescita, 3 La fabbrica in fermento, 4 Una nuova frontiera, 5 La sfida dei biologici, 6 Il campus dei sogni. Each introduces one main mechanic, unique layout and theme, 1–3 stars and optional challenges. Expand beyond six only after evidence of quality and variety. No bulk reskins.
Exit per campus: complete art/UX/goals and tested progression, no placeholder scenario.

## R8 — Final polish and release readiness
Cohesive art, HUD/menu, animations/audio, responsive mobile and desktop, performance profiling (target smooth 60fps on capable device, measured), save migration/reload, accessibility and onboarding. Regression matrix for all scenarios; run extended automated balance simulations and actual playtests. Repair CI, ensure reproducible dependencies, verify deployment target before merge. No automatic claims about AAA or review scores.

## Balance and verification
First slice provisional targets: first payout 3–5 min, first star 15–25 min; typical utilization 65–85%, positive stable income with sensible layout/staff, warning before failure; no guaranteed success if idle. Keep fixed and variable costs internally but expose simple actionable results. Use seed-driven comparison of idle/prudent/aggressive; add behavior-driven agents as systems mature. Automated agents are evidence of invariants and pacing, never proof of fun. Assess with actual new-player playtest and report sample size and limitations.

## Deferred / explicitly rejected
No new accounting, mandatory invoice ageing, advanced finance gates, regulatory paperwork, ERP-style logistics, mandatory employee micro, extra dashboards, or clinical realism for its own sake. Existing useful math stays internal. Legacy advanced financial tools can be removed later only with a deliberate compatibility and UI review.
