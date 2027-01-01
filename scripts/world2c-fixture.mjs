// WORLD.2c — matched careers for the two Nara outcomes. Same customers,
// order dates and upgrade. No changes to the desk, histories, clock or RNG.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

function opening(seed) {
  const { game, errors } = setupPilot(m.newGame("Nuova Pharma", "sintesi", 2, "standard", seed));
  assert.deepEqual(errors, []);
  let g = game;
  const route = ["quill", "lumen", "siena", "lumen", "siena", "nara"];
  for (const [index, client] of route.entries()) {
    if (g.week === 4) {
      g = buyIntroUpgrade(g, "speed");
      assert.notEqual(typeof g, "string");
    }
    const offer = g.offers.find((o) => o.clientId === client && m.contractKind(o) === "routine");
    assert.ok(offer, "Missing " + client + " in week " + g.week);
    g = m.acceptOffer(g, offer.id);
    assert.equal(g.jobs[0].id, offer.id);
    const due = 4 * (index + 1);
    while (g.week < due) {
      const next = stepCampus(g, {});
      assert.equal(next.week, g.week + 1);
      if (next.week === 24) assert.ok(!next.pendingDecision);
      g = resolve(next);
    }
    assert.equal(g.jobs.length, 0);
  }
  assert.ok(g.offers.length < m.deskCap(g));
  for (const id of ["lumen", "siena", "nara"]) {
    const memory = g.clients.find((c) => c.id === id).memory;
    assert.equal(memory.onTime, id === "nara" ? 1 : 2);
  }
  assert.equal(g.nara.start, 24);
  assert.equal(g.nara.decision, 28);
  return g;
}

export function funded() {
  return withoutFloating(() => opening(81));
}

export function deferred() {
  return withoutFloating(() => opening(19));
}
