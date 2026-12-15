# Development status — handoff
Updated 2026-12-15.
Active branch: aurelia-v2/engine-foundation. PR #1: https://github.com/lallievi-cell/aurelia/pull/1. main remains unchanged.
Last fully verified engine/economic run before design correction: https://github.com/lallievi-cell/aurelia/actions/runs/49632125855 — 22 tests, typecheck, build:dev passed. This is NOT a validation of later commits.
Fun-first correction head before documentation: 81f3cc4b55c6e154ff9d0817e0a612418fc4f9ca; workflow https://github.com/lallievi-cell/aurelia/actions/runs/49633077209 — in progress at initial inspection, verify before next implementation.
Retained technical work: phase-time conservation, QC gate, deterministic outcomes, save v3 compatibility, accounting reconciliation, balance primitives, baseline automated manager simulations.
Simplification committed: standard contracts pay immediately per released lot; previously signed deferred terms remain intact; contract cards simplified and estimates optional; investor tab and cash-flow detail hidden by default. Production Engine 3A earlier draft did not commit; do not assume lot tracking/shared QC exists.
Current milestone R0, next actionable task R0.1: verify CI, fix any failures, then R0.2 default UI and R0.3 browser smoke. R1.1 production readability and R1.2 visual work are next. No browser/device playtest verified yet. Lockfile sync is a CI workaround; committed lockfile still needs a durable fix. No merge or deployment verified.
Read AGENTS.project.md, docs/DESIGN_DIRECTION.md and docs/ROADMAP.md on every new session. Update this file with evidence and next task after each package. Do not resume the old finance-first roadmap.
