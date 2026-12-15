# AURELIA — Game Design Direction v2.0 (reset)
2026-12-15. Supersedes finance-first GDD and all pre-reset priorities. See AGENTS.project.md for mandatory rules.

## Product promise
Build the most charming, efficient pharmaceutical campus in a fictional world. Patients are represented by demand and orders, not real medical advice. The tone is playful, smart, slightly absurd; a biotech background is a bonus, never required. Competitor inspiration: the room-driven management, employee personalities, visible queues, campus customization, short goals and stars of Two Point Hospital/Campus; not copying their IP or a guarantee of matching their production budgets.

Three pillars: a living campus you want to look at; simple choices that interact in surprising ways; rewarding growth from little workshop to famous research park.

## What the player does
Moment to moment: inspect the campus, click a room, see staff doing work, address a visible warning, place an object or hire an employee.
Short loop: choose a contract, produce and check lots, deliver, earn cash and satisfaction; buy an improvement.
Medium loop: expand capacity, train staff, create better working spaces, research a new machine, complete a star objective.
Long loop: unlock campuses with different layouts and problems, develop new product families, build a flourishing site.

## Initial vertical slice (design targets, not verified metrics)
First meaningful action in <30 seconds; first payout within 3–5 minutes of an interactive new game including onboarding; first upgrade immediately after or soon after the first contract; first star in roughly 15–25 minutes. Pause and speed controls always available. New players should understand the loop without pharma knowledge, and know the next action even if they ignore optional details. Target typical 15–30 minute sessions, repeatable goals. Tune time scale after browser playtests rather than treating simulated weeks as real minutes.

## Mechanics
- Rooms: start with pilot, QC, warehouse and HQ; introduce more rooms by progression. Visual status: working, waiting, unavailable, needs repair. One clear primary purpose each. Room upgrades should change appearance and throughput, not merely numbers.
- Lots: visible Make/Check/Deliver loop. A shared QC can create a visible queue; improve equipment or staffing. Underlying machine time, yields, individual batch history and materials may exist, but show only actionable feedback. A failed lot is a short setback, not a cascade of opaque penalties. Prefer visual work queues to repeated dialog boxes.
- Staff: existing six roles as starting catalog, introduce roles gradually only when differentiated. Simple energy/happiness/skill, a few distinct personality traits. Staff move autonomously, work, take breaks, learn and react. No individual recurring payroll negotiations. Hire/train/assign and improve environment.
- Layout: purposeful corridors, reachable rooms, attractive decoration and rest spaces. Pathfinding/traffic impacts waiting, but avoid forcing players to draw utilities networks. Explain disconnected rooms visually. Rotate/move rooms with intuitive controls.
- Money: cash at top, recent earnings/expenses, clear prices, optional simple loans; standard lot paid immediately on release. Predictive contract advice in plain Italian: ready / risk / not ready. Optional detailed estimates and legacy financial systems do not gate normal progress. No further accounting features.
- Quality: simple reliability score and readable room/work warnings, upgraded by active QC, staff and equipment. Internal probabilistic model stays deterministic by seed. Avoid simulated regulatory paperwork, real protocols and repeated audit chores.
- Research: spend earned points to unlock visible new capability, e.g. better filter, larger reactor, biologics wing, interesting therapy family. A small choice of research paths, not mandatory realistic clinical timeline. Keep old complex pipeline available until a replacement is validated; then migrate with a clear mapping.
- Events: occasional humorous, solvable campus situations with visible consequence, cooldown and fair recovery. Avoid endless forced modal pauses, random catastrophic events, repetitive micro-decisions.
- Campaign: 1–3 stars per campus, measurable goals based on actions the player can influence. First stars teach, later stars encourage efficient layouts, happy staff and throughput. Optional sandbox for free construction. Stars unlock new content, not just cash multipliers.

## Progressive disclosure
Default HUD: cash, week/play speed, current objective, critical alerts. Campus first. Context panel: room state, staff, upgrade, one suggested fix. Contract card: payout, lots, due date, readiness. Optional stats on demand. No finance-jargon wall, no generic administrative dashboard. Accessibility: labels and icons, contrast, mobile-safe layout, generous targets, text not dependent on color.

## Original artistic direction
Stylized tabletop/architectural campus, rounded machines with distinct silhouettes, approachable science staff, miniature diorama with rich but readable material/light. Consistent teal/cream/amber accents with room color coding and clear status iconography. Playful details (tiny procedural mishaps, celebrations, personal items), polished camera, smooth build and delivery effects, restrained sound design. Do not use competitor art or logos. Art and UX quality must be checked in-game rather than by asset count.

## Out of scope until explicitly reconsidered
Financial accounting depth, compulsory IPO/M&A, supply-chain ERP, detailed assay/release procedures, regulatory compliance simulator, 14+ starting professions, realistic clinical trial timelines, multiplayer/account infrastructure, a full engine rewrite, and bulk generation of untested scenarios. No promise of AAA/Metacritic score; evaluate observed quality, usability, stability and replayability.

## Product acceptance
A new player completes a first order without external help; can identify a blocked room and correct it; understands why a purchase helped; sees employees and machines performing that work; receives a visible payout/goal reward; wants to expand. Technical CI is necessary, not sufficient. Record results of actual playtesting, not aspirational claims.
