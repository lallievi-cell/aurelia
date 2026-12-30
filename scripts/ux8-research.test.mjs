import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { patentCase } from "./ux8-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const reload = (game) => m.normalize(JSON.parse(JSON.stringify(game)));

function ok(result) {
  assert.notEqual(typeof result, "string", String(result));
  return result;
}

// Keep two orders on the books and choose the first free option in each
// dilemma. Only the player's normal sources of cash and knowledge are used.
function earnTech(game, tech) {
  const until = game.week + 32;
  const study = structuredClone(game.pipeline[0]);
  while (m.techGate(game, tech) && game.week < until) {
    if (game.pendingDecision) {
      assert.equal(canAdvance(game), false);
      const choice = m.currentDecisionChoices(game).find((c) => !c.cost);
      game = m.resolveDecision(game, choice.id);
    }
    if (game.jobs.length < 2) {
      const offers = game.offers
        .map((o) => ({ id: o.id, forecast: m.contractForecast(game, o) }))
        .filter((o) => o.forecast.feasible)
        .sort((a, b) => b.forecast.margin - a.forecast.margin);
      for (const offer of offers) {
        if (game.jobs.length >= 2) break;
        game = ok(m.acceptOffer(game, offer.id));
      }
    }
    assert.ok(canAdvance(game), `Unexpected pause at week ${game.week}`);
    game = m.tick(game);
    if (study.deferred) assert.deepEqual(game.pipeline[0], study);
  }
  assert.equal(m.techGate(game, tech), null);
  return ok(m.buyTech(game, tech));
}

test("UX8 R1 · a legacy S118 patent pause can be saved, deferred, funded, filed and licensed once", () => {
  let g = reload(patentCase());
  const study = m.waitingProgram(g);
  assert.equal(g.week, 118);
  assert.equal(study.stage, "patent");
  assert.equal(study.patented, false);
  assert.ok(g.science < m.techDef("clinica1").sci);
  assert.equal(canAdvance(g), false);

  const original = structuredClone(g);
  const deferred = m.deferProgram(g, study.id);
  assert.deepEqual(g, original);
  assert.deepEqual(deferred, { ...g, pipeline: [{ ...study, deferred: true }] });
  assert.equal(m.deferProgram(deferred, study.id), deferred);
  g = reload(deferred);
  assert.equal(canAdvance(g), true);
  assert.equal(m.waitingProgram(g), null);
  assert.equal(typeof m.advanceProgram(g, study.id), "string");
  assert.equal(typeof m.licenseOut(g, study.id), "string");
  assert.equal(g.pipeline[0].deferred, true);

  g = earnTech(g, "clinica1");
  assert.ok(g.stats.batches > original.stats.batches);
  g = ok(m.buyParcel(g, "clinica"));
  g = ok(m.placeRoom(g, "phase1", 15, 0));
  const room = g.rooms.at(-1);
  g = ok(m.placeCorridors(g, m.connectionPlan(g, room)));
  g = ok(m.installGear(g, room.id, 0, "pharmacy"));
  assert.equal(m.researchGate(g, g.pipeline[0]), null);
  g = ok(m.advanceProgram(g, study.id));
  assert.ok(g.pipeline[0].patented && !g.pipeline[0].waiting && !g.pipeline[0].deferred);
  assert.equal(m.advanceProgram(g, study.id), g);

  g = earnTech(g, "licenze");
  const payment = m.licenseValue(g.pipeline[0], g);
  const licensed = reload(ok(m.licenseOut(g, study.id)));
  assert.equal(licensed.pipeline[0].stage, "licensed");
  assert.equal(licensed.stats.licenses, original.stats.licenses + 1);
  assert.equal(licensed.cash, g.cash + payment);
  assert.equal(typeof m.licenseOut(licensed, study.id), "string");
});

function project(id, stage) {
  return {
    id,
    code: id,
    indication: m.INDICATIONS[0],
    stage,
    waiting: true,
    progress: 0,
    reviewLeft: 0,
    authority: null,
    patented: false,
    modality: "chimica",
  };
}

test("UX8 R1 · each decision pauses once, including the patent immediately after preclinical", () => {
  const g = m.newGame("Riviera", "sintesi");
  g.pipeline = [project("A", "preclinical"), project("B", "lead")];
  assert.equal(m.deferProgram(g, "absent"), g);
  const one = m.deferProgram(g, "A");
  assert.equal(m.waitingProgram(one).id, "B");
  assert.equal(canAdvance(one), false);
  const both = reload(m.deferProgram(one, "B"));
  assert.equal(canAdvance(both), true);
  for (const otherPause of [
    { pendingDecision: { id: "university_spin_off" } },
    { distress: { bankrupt: true, negativeWeeks: 6 } },
  ]) {
    const interrupted = { ...one, ...otherPause };
    assert.equal(m.deferProgram(interrupted, "B"), interrupted);
    assert.equal(canAdvance({ ...both, ...otherPause }), false);
  }
  const next = reload(ok(m.advanceProgram(both, "A")));
  assert.equal(canAdvance(next), false);
  assert.equal(m.waitingProgram(next).stage, "patent");
  assert.equal(next.pipeline[1].deferred, true);
});

test("UX8 R1 · a cash shortage preserves deferral, direct licensing clears it", () => {
  const g = m.newGame("Riviera", "sintesi");
  g.pipeline = [{ ...project("A", "phase3"), patented: true }];
  g.tech.push("licenze");
  g.cash = 0;
  const active = m.deferProgram(g, "A");
  assert.equal(typeof m.advanceProgram(active, "A"), "string");
  assert.equal(canAdvance(active), true);
  const sold = ok(m.licenseOut(active, "A"));
  assert.ok(!sold.pipeline[0].deferred && !sold.pipeline[0].waiting);
  assert.equal(m.deferProgram(sold, "A"), sold);
});

test("UX8 R1 · malformed or stale save flags never skip the next decision", () => {
  const g = m.newGame("Riviera", "sintesi");
  g.pipeline = [
    { ...project("A", "patent"), deferred: "true" },
    { ...project("B", "lead"), waiting: false, deferred: true },
  ];
  const restored = reload(g);
  assert.equal(canAdvance(restored), false);
  assert.equal(m.waitingProgram(restored).id, "A");
  assert.ok(!restored.pipeline[1].deferred);
  assert.equal(m.deferProgram(restored, "B"), restored);
});
