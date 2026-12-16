# AURELIA — Interface Overhaul 2.0 (UX2)
Status: implementation roadmap. U1 remains the functional baseline, not a claim of Two Point parity.
Reference main: a2a382221439fae1b05b6fed67871081b33e154e. Baseline HUD artifact 16973928777, run 49746537498, 2026-12-16. See UX2-0-audit.md.
Priority: UX2 is a separate art/UI track. P1 renderer optimization may proceed independently; gameplay work must preserve engine and save contracts.

## Principles
AURELIA is a biotech tycoon, not enterprise SaaS or a copy of Two Point. Preserve game mechanics. Workflows take priority over decoration. The campus is the protagonist; primary workspaces may occupy the screen, secondary detail belongs in contextual inspectors. No mandatory whole-page scrolling for primary actions; bounded internal scrolling for growing data sets is intentional. Avoid endless CSS overrides: build reusable tokens, primitives and purpose-built layouts. Never substitute invented metrics for actual simulation values.

## Delivery sequence
| ID | Deliverable | Acceptance gate |
|---|---|---|
| UX2.0 | Baseline inventory, user journeys, actual screen atlas and layout telemetry | Current early-game screenshots and metrics; known gaps documented; deterministic mid/late fixtures still required |
| UX2.1a | Three original art-direction explorations: instrument panel, scientific editorial, warm industrial miniature | Comparative desktop and mobile UI studies using identical sample content; select one direction explicitly |
| UX2.1b | Art bible and component showcase: typography, icon family, material depth, frames, button hierarchy, semantic colors, asset inventory | All normal/hover/focus/selected/disabled/error/loading states; no generic repeated SaaS card style |
| UX2.2a | Shared UI tokens and primitives, remove redundant styles, accessible controls, UI scale | Clear component APIs and visual tests; primary contrast >=4.5:1 (large >=3:1), targets >=44 CSS px |
| UX2.2b | Responsive game shell, workspace routing, focus/back/escape and scroll ownership | No clipped primary action; preserve map context; 320-1920 width coverage; reduced motion; keyboard and touch |
| UX2.3 | HUD command deck, speed controls, resources, objectives, tools and overlays | Map focal, concise permanent information, no overlapping tool groups, situational status |
| UX2.4 | Construction mode: categorized visual room catalog, search/filter, footprint, preview, locked reasons, placement ghost | Explicit cost, valid placement, safe cancel/confirm; test successful and blocked construction |
| UX2.5a | Unified room inspector with overview, operations, equipment, staffing, development and layout | Operational status and next action visible; context preserved; real room IDs; safe demolition |
| UX2.5b | Equipment and employee entity inspectors; pin/focus and selection semantics | Correct entity ID, context links, no ambiguity between room and equipment selection, correct framing |
| UX2.6 | Equipment catalog: visual cards, categories, filter/search, material and level comparisons | Authentic model previews; full costs/prerequisites; buy/upgrade/removal; all families |
| UX2.7a | Contracts/production: offer comparison, work queue, deadlines, job detail, batch timeline | Readiness distinct from progress; real responsible room; accept/start/handoff/delivery/late/blocked |
| UX2.7b | Logistics, inventory and bottleneck workbench | Actual capacity and stocks, links to responsible room and corrective actions; no invented forecasts |
| UX2.8 | Personnel: desktop roster, mobile compact list, dossier, role/availability filters, recruitment and assignment | Hire/assign/reassign/train/dismiss; actual staff presentation, explicit consequences |
| UX2.9 | Research: pipeline board with stage details, project comparison and capacity | Clear gates/cost/progress/next decision; active, waiting, approved and failed states |
| UX2.10 | Technology: true dependency graph plus accessible searchable list | Every displayed edge maps to engine prerequisites; touch navigation, locked reasons and mastery |
| UX2.11 | Finance: ledger, time series, breakdown, capital, investors, debt and advanced decisions | Values reconciled to engine; meaningful empty charts; explicit consequences |
| UX2.12 | Notifications, decisions and onboarding: inbox, severity, actionable links, progressive in-world hints | Warnings remain accessible; no spam; complete first production loop; keyboard/touch |
| UX2.13 | Title, new game, scenario, load/resume, pause/options, failure/achievement screens | Preserve current saves; no invented multi-save; safe reset |
| UX2.14a | Original category icons, illustrations, portraits and frame assets; coherent motion/audio | Every asset has named purpose, provenance and optimized dimensions; reduced-motion support |
| UX2.14b | Comprehensive typography, localization, spacing and visual polish pass | Every screen verified with short/long Italian labels, large numbers, text scaling and small displays |
| UX2.15 | Usability and cross-platform acceptance, mature-save stress, final comparison | Zero known critical/high UI regressions; no lost saves; objective workflow comparison; user approval before parity claim |

## Art direction
Use original authored icons/illustrations and real equipment renders; never misrepresent actual models. Choose licensed fonts and document provenance. Design desktop workbenches with useful width, mobile adaptive sheets or compact full-screen workspaces, landscape spatial split. Semantic state colors supplement words/icons. Design scale, keyboard, touch and reduced motion as first-class requirements.

## Competitor workflow references (not assets to copy)
- Two Point Campus separate build and management tools: https://www.gamepressure.com/two-point-campus/user-interface/z61011c
- Staff selected via map or roster and assignment detail: https://gamefaqs.gamespot.com/pc/323032-two-point-campus/faqs/82357/staff-fundamentals
- Two Point Museum UI scaling and filter improvements: https://community.twopointcounty.com/two-point-studios/two-point-museum/blogs/86-staff-security-sandbox-update-2-0
- More inventory filters and inspector controller improvements: https://community.twopointcounty.com/two-point-studios/two-point-museum/forums/15-two-point-museum/threads/5220-pc-update-8-0-release-notes

## Acceptance and release contract
- For every slice: before/after screenshots on 1440x900, 390x844, 844x390 and 667x375; extend to 320x568, tablet, ultrawide and 125% zoom during foundation/QA.
- Deterministic fixtures: starter, active pilot/QC, mid-game research with 20+ personnel, advanced broad catalog and dense contracts. Never modify real player saves.
- Every panel: loading/empty/ready/blocked/error/long-name; focus, safe area and scroll. Primary workflow actions visible without page-level scrolling.
- Compare interaction count/time for build/install/assign/accept order/start research/diagnose bottleneck/read balance; establish baseline first; aim 20% fewer steps where useful, not arbitrary reduction.
- Every change includes unit/engine, HUD/visual tests as applicable. Never reduce existing checks to pass. Publish validated increments to main and verify both Pages build and deploy; no claim of online before both succeed.
- Check current main and parallel branches before edits. Isolate UI files; do not overwrite gameplay edits. Use merge reconciliation, not force push. Keep this roadmap as durable handoff across chats.
- Real-device testing and qualitative player feedback remain necessary. No unsupported AAA/Two Point parity scores.
