import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./m5b2a-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { equip } from "./m5b2b-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const ok = (next) => {
  assert.ok(next && typeof next !== "string", String(next));
  return next;
};
const room = (g, type) => g.rooms.find((r) => r.type === type);
const advance = (g, week) => {
  while (g.week < week) g = operate(g);
  return g;
};

// All resources, staffing and research come from a seeded, standard opening.
// Compare the same operating campus at S40, before making the HR investment.
export function base(market = 42, focus = "sintesi", difficulty = "standard") {
  let g = opening(market, focus, difficulty);
  const tech = (id) => {
    while (m.techGate(g, id)) {
      assert.ok(g.week < 40, id);
      g = operate(g);
    }
    g = ok(m.buyTech(g, id));
    assert.ok(m.hasTech(g, id));
  };
  tech("utilities");
  g = equip(g, "power");
  tech("scoperta");
  g = equip(g, "discovery");
  g = ok(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room(g, "discovery").id));
  tech("gmp");
  tech("reattore50");
  for (const type of ["pilot", "qc"]) g = ok(m.upgradeGear(g, room(g, type).id, 0));
  return advance(g, 40);
}

export function office(start) {
  const recruiter = start.candidates.find((c) => c.role === "commercial" && c.leave >= start.week);
  assert.ok(recruiter);
  let g = ok(m.hire(start, recruiter.id));
  const recruiterCost = start.cash - g.cash;
  for (const id of ["formazione", "selezione"]) g = ok(m.buyTech(g, id));
  const tech = start.cash - g.cash - recruiterCost;
  const before = g.cash;
  g = ok(m.placeRoom(g, "hr", 8, 0));
  const id = room(g, "hr").id;
  for (const step of m.connectionPlan(g, room(g, "hr"))) g = ok(m.placeCorridor(g, step.c, step.r));
  for (const [i, item] of ["colloqui", "candidature"].entries())
    g = ok(m.installGear(g, id, i, item));
  g = ok(m.assign(g, recruiter.id, id));
  assert.equal(m.staffIn(g, id, "commercial")[0].id, recruiter.id);
  const weekly = m.weeklyFixedCost(g).total - m.weeklyFixedCost(start).total;
  const costs = {
    recruiter: recruiterCost,
    tech,
    office: before - g.cash,
    initial: start.cash - g.cash,
    weekly,
  };
  const ready = advance(g, 46);
  assert.equal(m.serviceBlock(ready, room(ready, "hr")), null);
  return { id, costs, ready, recruiter: recruiter.id };
}

function hire(g, candidate) {
  const hired = ok(m.hire(g, candidate.id));
  assert.equal(hired.staff.length, g.staff.length + 1);
  const cost = g.cash - hired.cash;
  assert.equal(cost, m.hireCost(candidate.skill));
  return { week: g.week, skill: candidate.skill, cost, salary: candidate.salary };
}

function free(start) {
  let g = advance(start, 46);
  const expected = m.nextApplicant(g, "operator");
  assert.ok(expected > g.week);
  let first;
  while (g.week <= expected) {
    const candidate = g.candidates.find((c) => c.role === "operator" && c.leave >= g.week);
    if (candidate && !first) first = hire(g, candidate);
    if (g.week === expected) break;
    g = operate(g);
  }
  // An event can introduce another person before the next calendar arrival.
  assert.ok(
    g.candidates.some((c) => c.role === "operator" && !c.shortlist && c.leave === expected + 5),
  );
  assert.ok(first);
  return { expected, first };
}

function targeted(start) {
  const { id, costs, ready } = office(start);
  const selected = ok(m.requestCandidates(ready, id, "operator"));
  assert.equal(ready.cash - selected.cash, m.searchFee(ready));
  const result = operate(selected);
  const list = result.candidates.filter((c) => c.shortlist);
  assert.equal(list.length, 2);
  assert.ok(list.every((c) => c.role === "operator" && c.leave === result.week + 2));
  assert.equal(m.nextApplicant(result, "operator"), m.nextApplicant(ready, "operator"));
  const first = hire(result, list[1]);
  const mastered = ok(m.masterTech(result, "selezione"));
  const second = advance(mastered, 50);
  const again = ok(m.requestCandidates(second, id, "scientist"));
  assert.equal(second.cash - again.cash, m.searchFee(mastered));
  const checked = operate(again);
  assert.equal(checked.candidates.filter((c) => c.shortlist && c.role === "scientist").length, 2);
  return {
    ...costs,
    requested: ready.week,
    fee: ready.cash - selected.cash,
    first,
    mastery: result.cash - mastered.cash,
    repeatFee: second.cash - again.cash,
    secondWeek: checked.week,
  };
}

export function career({ market, focus, difficulty }) {
  return withoutFloating(() => {
    const start = base(market, focus, difficulty);
    assert.ok(start.candidateRotation);
    const previous = structuredClone(start);
    delete previous.candidateRotation;
    return {
      market,
      focus,
      difficulty,
      old: free(previous),
      rotating: free(start),
      targeted: targeted(start),
    };
  });
}
