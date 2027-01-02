import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { technologyOverview } = load("src/tycoon/engine/technologyOverview.ts");
const { matchesTechnology } = load("src/tycoon/engine/technologyAreas.ts");

test("UX8.4 · from a new game to late research, every room, technology and piece of equipment has a description", () => {
  assert.ok(m.TECH.length >= 55 && m.ROOMS.length >= 33 && m.GEAR.length >= 109);
  for (const item of [...m.TECH, ...m.ROOMS, ...m.DECOR_CATALOG]) {
    assert.ok(item.blurb.trim(), item.name);
    assert.doesNotMatch(
      item.blurb,
      /\b(lead|licensing|trial|pipeline|pharmacy|unit dose|API)\b/i,
      item.name,
    );
  }
  for (const gear of m.GEAR) {
    const text = m.gearNote(gear.id);
    assert.notEqual(text, "Attrezzatura di reparto.", gear.name);
    assert.doesNotMatch(text, /\b(lead|trial|pharmacy|unit dose|API)\b/i, gear.name);
  }
  assert.equal(m.MAT_LABEL.api, "Materiali base");
  assert.equal(m.STAGE_LABEL.lead, "Selezione");
});

test("UX8.4 · familiar and historic names both find the right technology", () => {
  const { rows } = technologyOverview(m.newGame("Nomi", "sintesi", 2));
  for (const [term, key] of [
    ["Farmacia clinica", "clinica1"],
    ["pharmacy", "clinica1"],
    ["Dosatore", "clinica2"],
    ["unit dose", "clinica2"],
    ["Magazzino IMP", "clinica2"],
    ["Licensing", "licenze"],
    ["più offerte", "commerciale"],
    ["assumere", "selezione"],
    ["come fare ricerca", "scoperta"],
    ["linea più veloce", "automazione"],
    ["ripetitore di linea", "automazione"],
    ["mappa segnali", "automazione"],
    ["prossimo ordine", "flessibili"],
    ["cambio automatico", "flessibili"],
    ["priorità manuale", "flessibili"],
    ["proteggi le scadenze", "flessibili"],
    ["solo urgenze", "flessibili"],
    ["selettore di linea", "flessibili"],
    ["portaordini", "flessibili"],
    ["sala verifiche", "specialistiche"],
    ["stazione specialistica", "specialistiche"],
    ["banco esiti", "specialistiche"],
    ["vassoio documenti", "specialistiche"],
    ["due controlli", "specialistiche"],
    ["ordini specialistici", "specialistiche"],
    ["prevedere la domanda", "scenari-mercato"],
    ["proiettore comparativo", "scenari-mercato"],
    ["archivio ipotesi", "scenari-mercato"],
    ["confronto prezzi", "scenari-mercato"],
  ])
    assert.ok(
      rows.some((row) => row.tech.id === key && matchesTechnology(row, term)),
      term,
    );
});

// Isolate the simulated cost of a late-game facility with a controlled save.
// Use the actual connections, availability checks, forecasts and weekly tick.
function scenario(stock) {
  const { game, errors } = setupPilot(m.newGame("Studi", "sintesi", 2));
  assert.deepEqual(errors, []);
  game.tech.push("scoperta", "clinica2", "clinica3", "piattaforma");
  const g = m.placeRoom(game, "discovery", 0, 5);
  const unit = g.rooms.at(-1);
  unit.type = "phase23";
  unit.slots = ["unitdose", "tmf", "imp"].map((defId) => ({ item: { defId, level: 1 } }));
  g.staff.push({
    ...g.staff[0],
    id: "clinical-1",
    role: "clinical",
    roomId: unit.id,
    skill: 3,
    trait: "chiaro",
  });
  g.api = stock;
  g.pipeline = ["phase2", "phase3"].map((stage) => ({
    id: stage,
    code: stage,
    stage,
    waiting: false,
    progress: 0,
    indication: "Oncologia",
    patented: true,
    reviewLeft: 0,
    authority: null,
    modality: "chimica",
  }));
  assert.ok(m.gearOn(g, unit.id, 2));
  return g;
}
for (const stock of [0, 1, 2]) {
  test("UX8.4 · clinical stores, two active projects, units available " + stock, () => {
    const g = scenario(stock),
      before = structuredClone(g);
    const empty = scenario(0);
    const rates = g.pipeline.map((p) => m.labPace(g, p));
    assert.deepEqual(g, before);
    const next = m.tick(g);
    for (const [i, r] of rates.entries()) {
      assert.equal(r.usesSupply, i < stock);
      const base = m.labPace(empty, empty.pipeline[i]).speed;
      assert.ok(base > 0);
      assert.equal(r.speed, base * (i < stock ? 1.12 : 1));
      assert.equal(next.pipeline[i].progress, r.speed);
    }
    assert.equal(next.api, 0);
  });
}
test("UX8.4 · paused studies leave the unit to the next project, an offline room costs nothing", () => {
  const g = scenario(1);
  g.pipeline[0].waiting = true;
  const second = m.labPace(g, g.pipeline[1]);
  assert.ok(second.usesSupply);
  assert.equal(m.tick(g).pipeline[1].progress, second.speed);
  g.rooms.at(-1).halt = 3;
  assert.equal(m.labPace(g, g.pipeline[1]).speed, 0);
  const after = m.tick(g);
  assert.equal(after.pipeline[1].progress, 0);
  assert.equal(after.api, 1);
});
