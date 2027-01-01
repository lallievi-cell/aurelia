import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { supplyEvidence } from "./ux88-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { decisionPreview } = load("src/tycoon/engine/decisionPreview.ts");
const reload = (game) => m.normalize(JSON.parse(JSON.stringify(game)));

function historical(id) {
  return {
    id,
    title: "Titolo della vecchia partita",
    description: "Vecchio testo",
    category: "staff",
    choices: [],
  };
}

function offer(second = false) {
  const pilot = setupPilot(m.newGame("Aurora", "sintesi", 2));
  assert.deepEqual(pilot.errors, []);
  let g = pilot.game;
  g.stats.batches = 2;
  g.tech.push("formazione", "didattica");
  g = m.placeRoom(g, "classroom", 0, 5);
  const classroom = g.rooms.at(-1).id;
  for (const [i, key] of ["docente", "lavagna-aula", "banco-coppie"].entries())
    g = m.installGear(g, classroom, i, key);
  const sci = g.staff.find((s) => s.role === "scientist");
  const qa = g.staff.find((s) => s.role === "qa");
  sci.skill = 4;
  const ids = second ? [qa.id, sci.id] : [sci.id, qa.id];
  g = m.startJointCourse(g, classroom, ...ids, "pair");
  assert.equal(typeof g, "object");
  g.pendingDecision = historical("poach_attempt");
  g.week = 23;
  g.rngState = 1;
  return { g, sci, qa };
}

test("PE10 · se lo scienziato parte durante il corso, il collega rientra anche dopo la ricarica", () => {
  for (const second of [false, true]) {
    const { g, sci, qa } = offer(second);
    const before = structuredClone(g);
    const decline = m.currentDecisionChoices(g).find((c) => c.id === "let_go");
    const plan = decisionPreview(g, decline);
    assert.equal(plan.risk.odds, 55);
    assert.ok(plan.risk.downside.includes(sci.name));
    assert.deepEqual(g, before);
    const after = m.resolveDecision(g, decline.id);
    assert.equal(after.staff.length, g.staff.length - 1);
    assert.equal(
      after.staff.some((s) => s.id === sci.id),
      false,
    );
    assert.equal(after.staffMotion[sci.id], undefined);
    assert.equal(after.staff.find((s) => s.id === qa.id).course.returning, true);
    assert.equal(after.cash, g.cash);
    assert.deepEqual(after.pendingCash, g.pendingCash);
    assert.equal(m.resolveDecision(after, decline.id), after);
    const saved = reload(after);
    assert.ok(saved.log[0].text.includes(sci.name));
    const returned = m.tick(saved).staff.find((s) => s.id === qa.id);
    assert.equal(returned.course, undefined);
    assert.equal(returned.roomId, qa.roomId);
    assert.equal(returned.skill, qa.skill);
  }
});

test("PE10 · il corso continua se la persona resta con o senza aumento", () => {
  for (const raise of [false, true]) {
    const { g, sci, qa } = offer();
    g.rngState = 7;
    const after = m.resolveDecision(g, raise ? "counter_offer" : "let_go");
    const kept = after.staff.find((s) => s.id === sci.id);
    assert.equal(m.lessonPartner(after, kept).id, qa.id);
    assert.equal(kept.salary, raise ? Math.round(sci.salary * 1.15) : sci.salary);
    assert.equal(after.science, g.science + (raise ? 2 : 0));
    assert.equal(after.cash, g.cash - (raise ? 40_000 : 0));
    assert.equal(after.rngState === g.rngState, raise);
    assert.ok(after.log[0].text.includes(sci.name));
    for (const s of [sci, qa])
      assert.deepEqual(
        after.staff.find((p) => p.id === s.id).course,
        g.staff.find((p) => p.id === s.id).course,
      );
  }
});

test("PE10 · rinvio sotto la soglia, titolo corrente o salvato se manca l’evento", () => {
  for (const id of ["cleanroom_contamination", "legacy_unknown"]) {
    const g = m.newGame("Aurora", "sintesi", 2);
    g.week = 23;
    g.pendingDecision = historical(id);
    if (id === "cleanroom_contamination") supplyEvidence(g, id);
    g.eventHistory = ["poach_attempt", id];
    g.cash = 15_000;
    if (id === "cleanroom_contamination") assert.equal(m.deferUnavailableDecision(g), g);
    g.cash -= 1;
    const title =
      id === "cleanroom_contamination" ? "Polvere nella sala sterile" : g.pendingDecision.title;
    const after = m.deferUnavailableDecision(g);
    assert.equal(after.pendingDecision, null);
    assert.equal(after.cash, g.cash);
    assert.equal(after.rngState, g.rngState);
    assert.deepEqual(after.eventHistory, ["poach_attempt"]);
    const saved = reload(after);
    assert.equal(saved.log[0].text, "Decisione rinviata · " + title);
    assert.equal(m.deferUnavailableDecision(saved), saved);
  }
});

test("PE09 · i dodici abbinamenti fra ruolo e tratto spiegano il beneficio concreto", () => {
  for (const [role, trait, benefit] of [
    ["operator", "preciso", /rischio di scarto/],
    ["operator", "svelto", /5%/],
    ["scientist", "curioso", /conoscenza/],
    ["scientist", "preciso", /4%/],
    ["qa", "calmo", /copertura qualità di 1 punto/],
    ["qa", "preciso", /rischio di scarto/],
    ["clinical", "calmo", /rischio.*studi clinici/],
    ["clinical", "chiaro", /fase I e II/],
    ["regulatory", "chiaro", /10%/],
    ["regulatory", "preciso", /domanda torni indietro/],
    ["commercial", "negoziatore", /offerte/],
    ["commercial", "chiaro", /fiducia.*scarto/],
  ])
    assert.match(m.traitNote({ role, trait }), benefit, role + " · " + trait);
});
