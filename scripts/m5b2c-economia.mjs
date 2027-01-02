// node scripts/m5b2c-economia.mjs 0 1 > docs/implementation/m5b2c/carriere.jsonl
// node scripts/m5b2c-economia.mjs 0 1 20 extra > docs/implementation/m5b2c/alternative.jsonl
import { load } from "./aurelia-test-loader.mjs";
import { expansion, installed, book, room, ok } from "./m5b2c-fixture.mjs";
import assert from "node:assert/strict";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const [offset = 0, stride = 1, limit = 20] = process.argv.slice(2).map(Number);
const profiles = [
  ["sintesi", "standard"],
  ["biologici", "sfida"],
  ["biologici", "standard"],
  ["sintesi", "sfida"],
];
const extra = process.argv[5] === "extra";
// A patient player without P4 reviews the two dates at the start of each
// shift. Only a single line is being managed. Other lines stay on auto.
function freeChoice(g, id) {
  const a = g.jobs.find((j) => j.roomId === id && j.status === "active");
  if (!a || a.handoff || a.batches - a.done < 2) return null;
  for (const b of m.orderedQueue(g)) {
    if (b.due >= a.due || m.dispatchQueue(g).starts.has(b.id)) continue;
    const ordinary = m.productionQueuePlan(g);
    if (g.week + ordinary.finish[b.id] <= b.due) continue;
    const plan = m.planLineSwitch(g, a.id, b.id);
    if (typeof plan === "string") continue;
    const changed = m.productionQueuePlan(plan);
    if (
      changed.finish[b.id] < ordinary.finish[b.id] &&
      g.week + changed.activeFinish[a.id] <= a.due
    )
      return plan;
  }
  return null;
}
function play(state, route) {
  let g = state;
  const id = room(g).id;
  let actions = 0,
    switches = 0,
    stops = 0,
    closed = 0,
    late = 0,
    steps = 0,
    core = 0,
    empty = 0,
    first = 0,
    peak = 0,
    powerLoss = 0;
  let min = g.cash,
    install = 0,
    paid = 0;
  const checks = [];
  const line = () => room(g);
  function record() {
    checks.push({
      week: g.week,
      available: g.cash - g.finance.loan,
      min,
      core,
      lots: g.stats.batches,
      closed,
      late,
      actions,
      switches,
      stops: +stops.toFixed(3),
      steps,
      empty,
      peak,
      powerLoss,
    });
  }
  const signatures = [];
  const orders = ["modulare", "formazione", "turni", "flessibili"];
  while (g.week < 260 && !g.distress.bankrupt) {
    if (route !== "natural" && route !== "free") {
      for (const tech of orders) {
        if (m.hasTech(g, tech)) continue;
        if (!m.techGate(g, tech) && g.cash >= m.techDef(tech).cash + 250000) {
          g = ok(m.buyTech(g, tech));
          paid += m.techDef(tech).cash;
        }
        if (!m.hasTech(g, tech)) break;
      }
      if (
        m.hasTech(g, "flessibili") &&
        !install &&
        g.cash >= 250000 + m.gearDef("selettore-linea").cost
      ) {
        g = installed(g);
        paid += m.gearDef("selettore-linea").cost;
        install = g.week;
        if (route === "auto" || route === "mastered") {
          g = ok(m.setLinePolicy(g, id, "deadlines"));
          actions++;
        }
      }
    }
    if (
      route === "mastered" &&
      g.autoSwitched &&
      !m.hasMastery(g, "flessibili") &&
      !m.masteryGate(g, "flessibili")
    ) {
      const before = g.cash;
      g = ok(m.masterTech(g, "flessibili"));
      paid += before - g.cash;
    }
    const old = g.jobs.length;
    g = book(g);
    for (const j of g.jobs.slice(old))
      signatures.push([g.week, j.clientId, j.tier, j.batches, j.due, j.pay]);
    if (route === "manual" && install && g.jobs.some((j) => j.status === "queued")) {
      const proposed = ok(m.setLinePolicy(g, id, "deadlines"));
      const pick = m.selectorStatus(proposed, id).choice;
      if (pick) {
        g = ok(m.planLineSwitch(g, pick.current.id, pick.target.id));
        actions++;
      }
    }
    if (route === "free" && g.jobs.some((j) => j.status === "queued")) {
      const choice = freeChoice(g, id);
      if (choice) {
        g = choice;
        actions++;
      }
    }
    const power = m.powerReport(g);
    peak = Math.max(peak, power.demand);
    if (power.off.length) powerLoss++;
    min = Math.min(min, g.cash);
    const prior = g;
    g = m.tick(g);
    assert.equal(g.week, prior.week + 1);
    const s = g.lastWeekSummary,
      p = g.productionReport;
    assert.equal(s.cashFlow.reconciliation, 0);
    assert.equal(g.finance.loan, 0);
    core += operationalRevenue(s) - s.expenses.total;
    min = Math.min(min, g.cash);
    if (!p.work.some((w) => w.sourceRoomId === id)) empty++;
    for (const d of p.deliveries) {
      if (d.lotNumber !== prior.jobs.find((j) => j.id === d.jobId).batches) continue;
      closed++;
      if (!d.onTime) late++;
    }
    if (p.lineChanges?.length) {
      switches++;
      first ||= g.week;
    }
    stops += p.switchTime?.[id] ?? 0;
    for (const path of Object.values(g.staffMotion))
      steps += Math.max(0, path.traversed.length - 1);
    if ([52, 104, 260].includes(g.week) || g.distress.bankrupt) record();
    if (g.pendingDecision) {
      const choices = m
        .currentDecisionChoices(g)
        .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash));
      const c =
        choices.find((c) => c.id === "counter_offer") ??
        choices.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      g = ok(m.resolveDecision(g, c.id));
    }
  }
  assert.equal(line().id, id);
  return { install, paid, first, bankrupt: g.distress.bankrupt, checks, signatures };
}
// Use the original and the reduced fee in independent command processes.
const original = m.gearDef("selettore-linea").upkeep;
try {
  m.gearDef("selettore-linea").upkeep = extra ? 350 : 1100;
  withoutFloating(() => {
    for (let i = offset; i < limit; i += stride) {
      const seed = 42 + 37 * i,
        [focus, difficulty] = profiles[i % 4];
      const start = expansion(seed, focus, difficulty);
      const rows = {};
      for (const route of extra ? ["free", "mastered", "auto"] : ["natural", "manual", "auto"]) {
        const result = play(start, route);
        console.error(
          seed,
          route,
          result.install,
          result.checks.at(-1).switches,
          result.checks.at(-1).late,
          Date.now(),
        );
        rows[route] = result;
      }
      const common = (a, b) => {
        const i = a.findIndex((r, k) => JSON.stringify(b[k]) !== JSON.stringify(r));
        return i < 0 ? a.length : i;
      };
      const signed = Object.fromEntries(
        Object.entries(rows).map(([k, v]) => [k, v.signatures.length]),
      );
      const same = extra
        ? {
            sameFree: common(rows.auto.signatures, rows.free.signatures),
            sameMastered: common(rows.auto.signatures, rows.mastered.signatures),
          }
        : {
            sameManual: common(rows.auto.signatures, rows.manual.signatures),
            sameNatural: common(rows.auto.signatures, rows.natural.signatures),
          };
      for (const r of Object.values(rows)) delete r.signatures;
      console.log(
        JSON.stringify({
          seed,
          focus,
          difficulty,
          start: start.week,
          price: m.techDef("flessibili").cash,
          upkeep: m.gearDef("selettore-linea").upkeep,
          signed,
          ...same,
          rows,
        }),
      );
    }
  });
} finally {
  m.gearDef("selettore-linea").upkeep = original;
}
