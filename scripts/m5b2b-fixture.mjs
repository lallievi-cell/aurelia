// Start with an earned first delivery. All costs and eligibility are checked by
// the public game commands, including connecting the buildings to the campus.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./m5b2a-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

const sites = {
  power: [1, 5, "trasformatore"],
  discovery: [8, 3, "banco"],
  automation: [8, 0, "console-automatica", "ripetitore-linea", "banco-supervisione"],
  gown: [1, 10, "armadietti"],
  plant: [4, 10, "reattore-gmp"],
};
function ok(state) {
  assert.ok(state && typeof state !== "string", String(state));
  return state;
}

export function equip(game, type, bank = true) {
  const [c, r, ...gear] = sites[type];
  let g = ok(m.placeRoom(game, type, c, r));
  const room = g.rooms.at(-1);
  assert.equal(room.type, type);
  const plan = m.connectionPlan(g, room);
  assert.ok(plan, type);
  for (const step of plan) g = ok(m.placeCorridor(g, step.c, step.r));
  for (const [index, id] of gear.entries()) {
    if (!bank && id === "banco-supervisione") continue;
    g = ok(m.installGear(g, room.id, index, id));
    assert.ok(m.gearOn(g, room.id, index), id);
  }
  assert.ok(
    m.roomOnline(
      g,
      g.rooms.find((r) => r.id === room.id),
    ),
    type,
  );
  return g;
}

export function candidate(g) {
  return g.candidates.find((c) => c.role === "operator" && (!c.leave || c.leave >= g.week));
}

export function staffRoom(g, type) {
  const person = candidate(g);
  assert.ok(person);
  const hired = ok(m.hire(g, person.id));
  assert.equal(hired.staff.length, g.staff.length + 1);
  return ok(m.assign(hired, person.id, g.rooms.find((r) => r.type === type).id));
}

// A loaded example starts before selecting the line. Only the preview is used
// to decide when the difference in delivery dates is visible at whole weeks.
export function example(seed = 79) {
  return withoutFloating(() => {
    let g = opening(seed);
    const room = (type) => g.rooms.find((r) => r.type === type);
    function until(condition) {
      while (!condition()) {
        assert.ok(g.week < 130, "S" + g.week + " " + condition);
        g = operate(g);
      }
    }
    function tech(id) {
      until(() => !m.techGate(g, id));
      g = ok(m.buyTech(g, id));
      until(() => m.hasTech(g, id));
    }
    tech("utilities");
    g = equip(g, "power");
    tech("scoperta");
    g = equip(g, "discovery");
    g = ok(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room("discovery").id));
    tech("gmp");
    tech("reattore50");
    g = ok(m.upgradeGear(g, room("qc").id, 0));
    tech("modulare");
    tech("monitoraggio");
    tech("automazione");
    until(() => candidate(g) && g.cash >= 550000);
    g = staffRoom(equip(g, "automation"), "automation");
    const pilot = room("pilot").id,
      center = room("automation").id;
    until(() => {
      const job = g.jobs.find((j) => j.status === "active" && j.roomId === pilot);
      if (!job || job.step === "rilascio") return false;
      const plan = m.setAutomationLine(g, center, pilot);
      if (typeof plan === "string" || !m.automationStatus(plan).active) return false;
      const finish = (s) => m.productionQueuePlan(s).activeFinish[job.id];
      return finish(plan) < finish(g);
    });
    assert.ok(!room("automation").automationTarget);
    return g;
  });
}
