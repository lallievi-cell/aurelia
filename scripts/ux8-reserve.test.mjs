import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { researchRequirement, researchSpendWarning } = load("src/tycoon/engine/researchReserve.ts");

function study(stage, code = "AUR-140") {
  return {
    id: code,
    code,
    stage,
    waiting: true,
    indication: model.INDICATIONS[0],
    progress: 0,
    reviewLeft: 0,
    authority: null,
    patented: false,
    modality: "chimica",
    heat: 0,
    rivalId: null,
  };
}

function campus(science = 18.8) {
  const game = model.newGame("Quaderno", "sintesi", 2);
  game.tech = ["scoperta", "gmp", "reattore50", "brevetti", "preclinica"];
  game.cash = 999_089;
  game.achievements = ["first_molecule"];
  game.science = science;
  game.pipeline = [study("patent")];
  return game;
}

test("UX8 R1 · modular stations warn before spending the last points for Clinica I but remain purchasable", () => {
  const g = campus();
  const before = structuredClone(g);
  const warning = researchSpendWarning(g, "modulare");
  assert.equal(warning.id, "clinica1");
  assert.equal(warning.name, "Clinica I");
  assert.match(warning.text, /12,8.*Clinica I.*AUR-140.*18/);
  assert.equal(model.techGate(g, warning.id), null);
  assert.deepEqual(g, before);
  const bought = model.buyTech(g, "modulare");
  assert.equal(typeof bought, "object");
  assert.ok(model.hasTech(bought, "modulare"));
  const need = researchRequirement(bought, bought.pipeline[0]);
  assert.equal(need.science, 18);
  assert.equal(model.techGate(bought, warning.id), "Mancano 5,2 punti di conoscenza.");
  assert.ok(Math.abs(need.missing - 5.2) < 1e-8);
  assert.match(need.text, /Clinica I.*18.*5,2/);
  const alternative = model.buyTech(g, warning.id);
  assert.equal(researchRequirement(alternative, alternative.pipeline[0]), null);
});

test("UX8 R1 · no warning for sufficient funds, existing deficit, locked selection or optional preparation", () => {
  for (const balance of [24, 50, 17.99])
    assert.equal(researchSpendWarning(campus(balance), "modulare"), null);
  assert.match(researchSpendWarning(campus(23.99), "modulare").text, /meno di 18 punti/);
  const g = campus();
  for (const id of ["clinica1", "scoperta", "utilities", "turni"]) {
    assert.equal(researchSpendWarning(g, id), null);
  }
  g.pipeline[0].waiting = false;
  assert.equal(researchSpendWarning(g, "modulare"), null);
  g.pipeline = [study("phase3")];
  g.tech.push("clinica1");
  assert.equal(researchRequirement(g, g.pipeline[0]), null);
  assert.equal(researchSpendWarning(g, "modulare"), null);
});

test("UX8 R1 · count missing prerequisites but never warn against buying one", () => {
  const g = campus(32);
  g.tech = g.tech.filter((id) => id !== "brevetti");
  assert.equal(researchRequirement(g, g.pipeline[0]).science, 32);
  assert.match(researchSpendWarning(g, "modulare").text, /32/);
  assert.equal(researchSpendWarning(g, "brevetti"), null);
  g.science = 31.99;
  assert.match(researchRequirement(g, g.pipeline[0]).text, /meno di 0,1/);
});

test("UX8 R1 · include deferred projects, ignore completed ones, count a shared technology once", () => {
  const g = campus(60);
  g.pipeline = [
    study("licensed"),
    study("phase1", "AUR-141"),
    { ...study("dossier", "AUR-142"), deferred: true },
  ];
  // Both paths start with Clinica I. The shared cost is 18 + 20 + 18.
  assert.match(researchSpendWarning(g, "modulare").text, /56/);
  assert.equal(researchSpendWarning(g, "clinica1"), null);
  g.tech.push("clinica1");
  g.science = 40;
  assert.equal(researchSpendWarning(g, "modulare").id, "clinica2");
  assert.match(researchSpendWarning(g, "modulare").text, /38/);
  g.pipeline[1].stage = "dossier";
  assert.equal(researchSpendWarning(g, "modulare"), null);
  g.pipeline.splice(1, 1);
  g.science = 18;
  assert.match(researchSpendWarning(g, "modulare").text, /Affari regolatori.*AUR-142/);
  g.pipeline[1].stage = "phase2";
  g.tech.push("clinica2");
  g.science = 22;
  assert.equal(researchSpendWarning(g, "modulare").id, "clinica3");
});
