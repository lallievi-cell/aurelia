# UX2.0 — Baseline audit and first correction
## Provenance
HUD CI run 49746537498, artifact 16973928777, baseline branch head 1f793db5e52124d1495d66e1562b5642e8c05411, integrated main a2a382221439fae1b05b6fed67871081b33e154e. Artifact contains 80 actual screenshots (20 per profile), report.json, server log. All 4 profiles completed, no page errors reported. Evidence: https://github.com/lallievi-cell/aurelia/actions/runs/49746537498/artifacts/16973928777. This is early-game scripted browser evidence, not a human usability study or real-phone benchmark.

## Measured baseline
| Profile | viewport | full canvas % of viewport | uncovered with build inspector % | uncovered with room management % | captures |
|---|---:|---:|---:|---:|---:|
| Desktop | 1440x900 | 79.4 | 61.1 | 61.1 | 20 |
| Portrait | 390x844 | 80.0 | 54.5 | 46.4 | 20 |
| Landscape | 844x390 | 66.6 | 41.0 | 41.0 | 20 |
| Compact landscape | 667x375 | 64.6 | 37.9 | 37.9 | 20 |

The uncovered metric subtracts inspector overlap from canvas area, not every HUD/overlay. All captured profiles passed prior overflow and dock targets checks. These are geometry measurements, not perceived quality or FPS.

## Findings from actual screenshots
| ID | Severity | Observation | Owner |
|---|---|---|---|
| UX-A01 | high | Research, tech, staff and finance screenshots open below the heading after previous workspace scroll; shared scroll DOM reused across tabs | UX2.0 fix, UX2.2 ownership |
| UX-A02 | high | Desktop management consoles use narrow centered stacks even on 1440px width; empty gutters dominate | UX2.2b, per workspace |
| UX-A03 | high | Mobile construction and equipment list require nested scrolling; current inspector uses much of available canvas, especially compact landscape | UX2.4-6 |
| UX-A04 | high | Primary actions and secondary explanatory content compete in long lists; no dedicated visual browsing/work queue | UX2.4-11 |
| UX-A05 | medium | Generic rectangular cards, pill-like buttons and repeated console hero style make pages resemble web dashboards | UX2.1, UX2.2a |
| UX-A06 | medium | Current tool groups and guide/feedback compete over map; objective always consumes top band even in management | UX2.3, UX2.12 |
| UX-A07 | medium | Technology branch is list not true dependency visualization; staff lacks rich individual dossier | UX2.8-10 |
| UX-A08 | medium | Finance first-week graph is mostly empty; distinguish empty data from valid trend | UX2.11 |
| UX-A09 | medium | Catalog 3D equipment thumbnail is useful, but room previews, category illustrations and asset hierarchy need redesign | UX2.4, UX2.6, UX2.14 |
| UX-A10 | unmeasured | Mid/late-game dense state, 320px, enlarged UI, real touch, keyboard and long-label stress need evidence | UX2.2, UX2.15 |

## Workflow map / ownership
| Workspace | existing surface | engine action/contract to preserve | UX2 |
|---|---|---|---|
| Entry / scenario | AureliaGame start, save/load | newGame, loadGame/saveGame | 13 |
| Map and construction | Campus3D, BuildSheet, RoomCatalogCard | placement/expansion/corridor rules, room selection | 3-4 |
| Room and gear | RoomPanel, GearChoices, GearCatalogCard | canInstall, installGear, upgradeGear, removeGear, assign, upgradeRoom, expandRoom, removeRoom | 5-6 |
| Contracts | Deals, JobCard, Letter, BatchRail | acceptOffer/declineOffer, job/lot progression and production reports | 7 |
| Research | Research, StudyPage, ResearchCapacity | researchPlan and actual program gates, cost, progress, decisions | 9 |
| Technologies | TechTree | techGate, hasTech, mastery and prerequisites | 10 |
| Personnel | Team, RoomPanel | hire, assign, train, dismiss, staffPresentation | 8 |
| Finance | FinanceView | ledger, loans, advanced finance, safe reset | 11 |
| Guidance / decisions | campusHint, guide, DecisionModal, notifications | authoritative hints/decisions/actions | 12 |
| Global commands | header, time controls, dock, audio settings | tick/session blocking, speed, persistent preferences | 2-3, 13 |

## First correction
Key the management scroll container by tab. A new workspace starts at scrollTop zero; the same workspace remains stable while game state updates. No simulation or save changes. Add workspace layout telemetry (content width, heading rect, scroll geometry) to the existing HUD test report and five entry screenshots per profile. Force each prior workspace to its bottom before switching, verify destination starts at zero; require at least one transition from actual nonzero scroll. Existing tests remain intact.
## Remaining baseline gaps
Need task interaction/timing measurements and deterministic mid/late fixtures before final UX2.15 targets. Current findings are qualitative visual observations plus measured canvas area. Art directions have not been selected. Next UX2.1a: three original comparable visual explorations, then choose and build component showcase.
