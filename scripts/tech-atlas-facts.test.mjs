import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { technologyAtlasFacts: facts } = load("src/tycoon/engine/technologyAtlasFacts.ts");
const { technologyDossier } = load("src/tycoon/engine/technologyDossier.ts");
const game = () => m.newGame("Aurora", "sintesi", 2);

test("TECH.3 · node cost excludes prerequisite research and later purchases", () => {
  const g = game();
  assert.deepEqual(facts(g, "scaleup"), {
    price: "160 mila € · 14 conoscenza",
    requirement: "Prima Reattore 50 L.",
    reward: "Reattore 200 L +1",
  });
  assert.equal(facts(g, "scoperta").price, "100 mila €");
  g.tech.push("reattore50");
  assert.equal(facts(g, "scaleup").requirement, "Prima Analitica.");
  g.tech.push("analitica");
  assert.equal(facts(g, "scaleup").requirement, m.techGate(g, "scaleup"));
  g.stats.batches = 12;
  g.science = 13.99;
  assert.match(facts(g, "scaleup").requirement, /meno di 0,1/);
  g.science = 14;
  g.cash = 159999;
  assert.equal(facts(g, "scaleup").requirement, "Cassa insufficiente.");
  g.cash++;
  assert.equal(facts(g, "scaleup").requirement, "Disponibile");
});

test("TECH.3 · acquired nodes keep their reward without a new payment", () => {
  const g = game();
  const before = facts(g, "gmp");
  g.tech.push("gmp");
  g.cash = g.science = 0;
  assert.deepEqual(facts(g, "gmp"), { ...before, price: "", requirement: "Sbloccata" });
  g.mastered = ["gmp"];
  assert.deepEqual(facts(g, "gmp"), { ...before, price: "", requirement: "Approfondita" });
});

test("TECH.3 · short benefits without shop items and map-specific unlocks are read only", () => {
  for (const version of [1, 2]) {
    const g = m.newGame("Aurora", "sintesi", version);
    const before = structuredClone(g);
    for (const tech of m.TECH) {
      const { reward, requirement } = facts(g, tech.id);
      const { unlocks } = technologyDossier(g, tech.id);
      assert.ok(reward.length > 0 && reward.length <= 40, tech.id + " " + reward);
      assert.ok(requirement, tech.id);
      if (unlocks.length) {
        const first = unlocks.find(u => u.kind === "room") ?? unlocks[0];
        assert.equal(reward, first.name + (unlocks.length > 1 ? " +" + (unlocks.length - 1) : ""));
      }
    }
    assert.match(facts(g, "classeC").reward, /^Impianto GMP/);
    assert.match(facts(g, "licenze").reward, /licenza/);
    assert.match(facts(g, "continuo").reward, /GMP/);
    assert.match(facts(g, "piattaforma").reward, /parallelo/);
    assert.deepEqual(g, before);
  }
});
