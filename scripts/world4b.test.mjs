import "./world4b-study.test.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { ok } from "./m5b2c-fixture.mjs";
import { demo } from "./world4b-fixture.mjs";
import { legacyApproval } from "./world3a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const w = load("src/tycoon/engine/winter.ts");
const io = load("src/tycoon/save.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const h = load("src/tycoon/engine/pharmacy.ts");
let campaign;
const state = (name = "choice") => structuredClone((campaign ??= demo())[name]);
const tick = (g) => withoutFloating(() => m.tick(g));

function save(g) {
  const reset = installStorage();
  try {
    const text = JSON.stringify(g);
    const p = ok(io.previewSlotJson("slot-2", text));
    ok(io.importSlotJson("slot-2", text, p.token));
    return ok(io.loadSlot("slot-2"));
  } finally {
    reset();
  }
}
test("WORLD.4b · prima del lancio e nelle carriere storiche non compare un giro", () => {
  const g = state("low");
  assert.equal(g.cash, 88111);
  assert.equal(h.pharmacyWindow(g), false);
  assert.equal(h.pharmacyWindow(save(legacyApproval())), false);
  for (const difficulty of ["sandbox", "standard"]) {
    const g = m.newGame("Isole", "sintesi", 2, difficulty, 190);
    g.week = 38;
    g.products = state().products;
    if (difficulty === "sandbox") g.stats.batches = 2;
    w.announceWinter(g);
    assert.equal(h.pharmacyWindow(g), false);
  }
  const other = state();
  for (const p of other.products) p.indication = "Oncologia";
  assert.equal(h.pharmacyWindow(other), false);
});
test("WORLD.4b · consultare non spende né tira dadi, il distretto cambia ogni inverno", () => {
  const g = state(),
    before = structuredClone(g);
  const a = h.pharmacyTerms(g, "departure");
  const b = h.pharmacyTerms(g, "rounds");
  assert.deepEqual(a, h.pharmacyTerms(save(g), "departure"));
  assert.deepEqual(
    [a.units, a.price, a.dates, b.units, b.price, b.dates],
    [64, 1216000, [255], 28, 280000, [255, 262]],
  );
  assert.deepEqual(g, before);
  const districts = new Set([a.district.name]);
  for (let i = 0; i < 2; i++) {
    g.week += 52;
    w.announceWinter(g);
    assert.equal(h.pharmacyStatus(g), null);
    districts.add(h.pharmacyTerms(g, "rounds").district.name);
  }
  assert.equal(districts.size, 3);
  assert.equal(g.rngState, before.rngState);
});
test("WORLD.4b · prenotazione unica, vincoli sulla firma e ultima settimana inclusa", () => {
  const g = state(),
    id = g.products[1].id;
  for (const [game, product = id, plan = "departure"] of [
    [{ ...g, week: 245 }],
    [{ ...g, week: 251 }],
    [{ ...g, cash: 339999 }],
    [{ ...g, playerShare: 0 }],
    [m.setProductProductionMode(g, id, "outsource")],
    [g, "inesistente"],
    [g, id, "free"],
    [{ ...g, distress: { bankrupt: true } }],
  ])
    assert.equal(typeof h.signPharmacy(game, product, plan), "string");
  const signed = ok(h.signPharmacy({ ...g, week: 250 }, id, "departure"));
  assert.equal(signed.cash, g.cash - 340000);
  assert.equal(signed.rngState, g.rngState);
  assert.deepEqual(signed.jobs, g.jobs);
  assert.equal(g.winter.pharmacy, undefined);
  const loaded = save(signed);
  assert.deepEqual(loaded.winter.pharmacy, signed.winter.pharmacy);
  assert.equal(typeof h.signPharmacy(loaded, g.products[0].id, "rounds"), "string");
  const next = tick(loaded);
  assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(next.lastWeekSummary.transactions.filter((t) => t.amount === -340000).length, 1);
});
test("WORLD.4b · solo il prodotto scelto richiede scorte temporanee. Il terzista non crea confezioni", () => {
  const g = state("paidBooked"),
    [other, p] = g.products;
  assert.equal(h.pharmacyTarget(g, p, 2), 68);
  assert.equal(h.pharmacyTarget(g, other, 2), other.targetStock);
  assert.equal(h.pharmacyTarget(g, { ...p, targetStock: 80 }, 2), 80);
  const external = m.setProductProductionMode(g, p.id, "outsource");
  assert.equal(h.pharmacyTarget(external, external.products[1], 2), p.targetStock);
  const empty = state("paidBefore");
  empty.products[1].stock = 0;
  empty.jobs = empty.jobs.filter((j) => j.ownProductId !== p.id);
  const next = tick(m.setProductProductionMode(empty, p.id, "outsource"));
  assert.ok(next.products[1].lastSale.external > 0);
  assert.equal(h.pharmacyStatus(next).paid, 0);
  const paid = state("paid");
  assert.equal(h.pharmacyTarget(paid, paid.products[1], 4), p.targetStock);
  assert.equal(paid.products[1].targetStock, p.targetStock);
});
test("WORLD.4b · vendite normali prima del ritiro, incasso unico e nessuna domanda fittizia", () => {
  const delivered = tick(save(state("paidBefore")));
  const missed = tick(save(state("missBefore")));
  assert.equal(delivered.cash - missed.cash, 1216000);
  assert.equal(delivered.stats.revenue - missed.stats.revenue, 1216000);
  for (const [i, g] of [missed, delivered].entries()) {
    const before = state(i ? "paidBefore" : "missBefore");
    assert.equal(h.pharmacyNews(before).tone, "info");
    assert.equal(h.pharmacyNews(g).tone, i ? "success" : "warning");
    assert.equal(g.products[i].stock, i ? 2 : 57);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.equal(
      g.winter.sold - before.winter.sold,
      g.products.reduce((n, p) => n + p.lastSold, 0),
    );
    assert.equal(
      g.lastWeekSummary.revenue.commerce - g.products.reduce((n, p) => n + p.lastSale.revenue, 0),
      i * 1216000,
    );
    const loaded = save(g),
      snapshot = structuredClone(loaded);
    h.collectPharmacy(loaded);
    assert.deepEqual(loaded, snapshot);
    assert.equal(h.pharmacyStatus(tick(loaded)).paid, i * 1216000);
  }
});
test("WORLD.4b · un primo ritiro saltato lascia aperto il secondo anche dopo ricarica", () => {
  const partial = h.pharmacyStatus(save(state("partial")));
  assert.deepEqual([partial.available, partial.next, partial.paid], [[25], 262, 0]);
  const result = h.pharmacyStatus(save(state("recovery")));
  assert.deepEqual(
    [result.available, result.next, result.paid - result.terms.fee],
    [[25, 40], undefined, 40000],
  );
  assert.equal(result.product.stock, 12);
  assert.equal(h.pharmacyStatus(save(state("paidReport"))).paid, 1216000);
});
test("WORLD.4b · la ricarica scarta il solo giro incoerente senza generare accrediti", () => {
  const before = state("paid"),
    e = structuredClone(before.winter);
  delete e.pharmacy;
  for (const patch of [
    null,
    { version: 2 },
    { plan: "bonus" },
    { productId: "assente" },
    { signed: 245 },
    { signed: 251 },
    { available: [] },
    { available: [57, 57] },
    { available: [241] },
    { available: [-1] },
    { available: [1.5] },
    { available: "57" },
    { available: [{ toString: null }] },
  ]) {
    const g = structuredClone(before);
    g.winter.pharmacy = patch === null ? null : { ...g.winter.pharmacy, ...patch };
    const restored = m.normalize(g);
    assert.deepEqual(restored.winter, e);
    assert.equal(restored.cash, before.cash);
    assert.equal(restored.products[1].stock, 2);
  }
});
