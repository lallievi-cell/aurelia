# Art & Experience — status
2026-12-16. Parallel track; normative gameplay remains GDD.md. See docs/VISUAL_ROADMAP.md.
## V0.1 — automated visual baseline
Implemented capture infrastructure, NOT yet measured/accepted:
- scripts/aurelia-visual-baseline.mjs: fresh isolated browser contexts at 1440x900 desktop, 390x844 portrait and 844x390 landscape. Exercises actual legal UI actions to furnish and staff pilot/QC; captures starter, furnished with inspector and paused campus; JSON includes room layouts, dimensions, viewport/canvas share, overflow and rAF interval p50/p95/p99. rAF is only a responsiveness proxy; software Chromium does not measure phone GPU performance. No user save affected.
- .github/workflows/aurelia-visual.yml: independent static Pages build, screenshots/report artifacts, failure propagation; does not replace existing engine or Pages gates.
- Pending: inspect CI screenshots/reports, actual target-device metrics, reproducible late campus, draw calls/triangle/texture/geometry/update timing and long-session test; no performance or visual quality verdict yet.
## V1.1 — initial art tokens
src/tycoon/art/direction.ts defines palette, material recipes, room family palette/motif exhaustively checked against RoomType, presentation scale and UI spacing/motion targets. Provisional, not wired to live renderer. Original stylized Italian campus: warm ivory + botanical greens + teal steel + terracotta exterior accents; QC blue-lavender, pilot teal, logistics ochre, research sage. Silhouette and labels carry meaning beyond color. Use softened edges, distinct machines, restrained emissive accents, readable signage, no photorealism or generic blocks. Metal surfaces moderately rough, controls dark with readable contrast. Do not equate palette with finished asset quality.
## Synchronization and evidence
- Main inspected: 38d9c42a38bf75b5d6ee48e6394c6920aea9e503; Pages 49684085789 completed successfully (M1.4b).
- Gameplay PR #9 open/draft; changed files include model, activity/guidance/navigation, draw, AureliaGame and threeCampus. None edited here. The catalog type has 19 room IDs as of main. Check latest branch changes before integration.
- Visual PR #10 branch aurelia-art/visual-roadmap. Capture script 1716cbfd8e843b2b384e906791a731ec174e9d73; visual workflow 1927be399e4b6d989c686d25d980a992facb1024; art tokens 077eb8f282c8eb2e059be212c4923649a8a32124. CI results must be checked for final head; no build or browser success claimed at authoring.
## Next
First verify CI and evidence, repair any failure. Finish asset manifest and original starter hero models in independent module; integrate after shared navigation/door contract lands. Keep visual baseline work separate from M2.1 gameplay. No visual PR merged or visual game update published at this point.
