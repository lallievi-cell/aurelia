// Earn both factories from the same opening, through player commands only.
// No injected cash, staff, technology, deadlines, offers or random draws.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { buyIntroUpgrade, canAdvance } = load("src/tycoon/engine/session.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
export function operate(g, target = 2, allow = () => true) {
  if (g.jobs.length < target) {
    const orders = g.offers
      .filter((o) => ["pilota", "standard", "premium"].includes(o.tier))
      .map((o) => ({ o, f: m.contractForecast(g, o) }))
      .filter(({ o, f }) => f.feasible && allow(o, f))
      .sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
    for (const { o } of orders) {
      if (g.jobs.length >= target) break;
      g = m.acceptOffer(g, o.id);
      assert.ok(g.jobs.some((j) => j.id === o.id));
    }
  }
  assert.ok(canAdvance(g));
  const next = recordTurn(g, m.tick(g));
  assert.equal(next.week, g.week + 1);
  assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(next.lastWeekSummary.cashFlow.financing, 0);
  assert.ok(!next.distress.bankrupt);
  if (!next.pendingDecision) return next;
  const choices = m.currentDecisionChoices(next);
  const c =
    choices.find((c) => c.id === "counter_offer") ??
    choices.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
  return m.resolveDecision(next, c.id);
}
function build(seed, paired = false) {
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", "sintesi", 2, "standard", seed));
  assert.deepEqual(errors, []);
  // Replay the original ECO.1a and ECO.1c benchmark with its applicant calendar.
  delete game.candidateRotation;
  let g = game;
  const room = (type) => g.rooms.find((r) => r.type === type);
  const worker = (role) => g.staff.find((s) => s.role === role);
  function run(next) {
    if (typeof next === "string") throw new Error("Mercato " + seed + " S" + g.week + " " + next);
    assert.ok(next.cash > 0, "S" + g.week + " cassa " + next.cash);
    g = next;
  }
  const corridor = (c, r) => {
    if (!g.tiles[r][c].corridor) run(m.placeCorridor(g, c, r));
  };
  const install = (type, id, i = 0) => run(m.installGear(g, room(type).id, i, id));
  const equip = (type, c, r, id) => {
    run(m.placeRoom(g, type, c, r));
    install(type, id);
    assert.ok(m.roomOnline(g, room(type)), type);
  };
  const up = (type, i = 0) => run(m.upgradeGear(g, room(type).id, i));
  function until(ready) {
    while (!ready()) {
      if (g.week > 155)
        throw new Error(
          "Stall " + seed + " " + ready + " S" + g.week + " €" + g.cash + " sci " + g.science,
        );
      run(operate(g));
    }
  }
  function tech(id) {
    if (m.hasTech(g, id)) return;
    until(() => !m.techGate(g, id));
    run(m.buyTech(g, id));
  }
  until(() => g.stats.batches);
  run(buyIntroUpgrade(g, "speed"));
  tech("utilities");
  corridor(3, 5);
  corridor(3, 6);
  equip("power", 1, 5, "trasformatore");
  run(m.buyParcel(g, "logistica"));
  for (let c = 4; c <= 12; c++) corridor(c, 2);
  tech("scoperta");
  equip("discovery", 8, 3, "banco");
  run(m.assign(g, worker("scientist").id, room("discovery").id));
  tech("gmp");
  tech("reattore50");
  up("pilot");
  up("qc");
  tech("formazione");
  while (worker("scientist").skill < 6) run(m.train(g, worker("scientist").id));
  tech("analitica");
  tech("scaleup");
  up("pilot");
  tech("classeC");
  tech("freddo");
  tech("acque");
  function factory(week, budget) {
    until(
      () =>
        g.week >= week &&
        g.cash >= budget &&
        g.science >= 65 &&
        g.candidates.some((c) => c.role === "operator"),
    );
    const op = g.candidates.find((c) => c.role === "operator");
    run(m.hire(g, op.id));
    run(m.buyParcel(g, "produzione"));
    for (let r = 7; r <= 12; r++) corridor(3, r);
    equip("cold", 11, 0, "freezer");
    equip("gown", 1, 10, "armadietti");
    up("power");
    up("power");
    install("qc", "hplc", 1);
    equip("plant", 4, 10, "reattore-gmp");
    up("plant");
    run(m.assign(g, op.id, room("plant").id));
    assert.ok(m.deskLines(g, "premium").some((l) => l.ready));
  }
  if (!paired) {
    factory(1, 4_000_000);
    return g;
  }
  // With the smaller war chest, invest early in research and facilities
  // for future projects. Leave at least 650k for the two bids and payroll.
  const base = g;
  factory(1, 2_500_000);
  const spend = (amount) => g.cash >= 650_000 + amount;
  if (spend(m.gearDef("generatore").cost)) install("power", "generatore", 1);
  if (spend(m.PARCELS.find((p) => p.id === "scienza").cost)) run(m.buyParcel(g, "scienza"));
  if (spend(m.gearDef("lcms").cost)) {
    install("discovery", "lcms", 1);
    for (let i = 1; i < 3; i++)
      if (spend(m.upgradeGearCost(room("discovery").slots[1].item))) up("discovery", 1);
  }
  if (spend(m.roomDef("water").shell + m.gearDef("pw").cost)) {
    equip("water", 1, 8, "pw");
    if (spend(m.gearDef("wfi").cost)) install("water", "wfi", 1);
  }
  const invested = g;
  // Replay the common opening with no optional spending before S104.
  g = base;
  factory(104, 4_000_000);
  return { invested, saved: g };
}

export const ready = (seed = 1) => withoutFloating(() => build(seed));
export const paired = (seed) => withoutFloating(() => build(seed, true));
