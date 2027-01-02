import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
const { marketCoverage } = load("src/tycoon/engine/marketStudy.ts");
const { pharmacyTerms } = load("src/tycoon/engine/pharmacy.ts");

function booked(plan = "departure") {
  const p = { id: "aur", indication: "Infezioni", stock: 80, productionMode: "inhouse" };
  return {
    marketSeed: 79,
    week: 201,
    products: [p, { ...p, id: "altro" }],
    winter: {
      notice: 194,
      pharmacy: { version: 1, signed: 194, plan, productId: p.id, available: [] },
    },
  };
}
const report = { from: 202, until: 207, observations: [] };
const row = { weeks: Array.from({ length: 6 }, () => ({ low: 6, expected: 6, high: 6 })) };

test("WORLD.4b · R7 separa le 36 richieste dalle 64 confezioni per le farmacie", () => {
  const game = booked();
  const before = structuredClone({ game, report, row });
  const [p, other] = game.products;
  assert.deepEqual(marketCoverage(game, p, report, row), {
    stock: 80,
    low: 36,
    high: 36,
    gap: { low: 20, high: 20 },
    pickup: { week: 203, units: 64 },
  });
  assert.deepEqual(marketCoverage(game, other, report, row).gap, { low: 0, high: 0 });
  assert.deepEqual({ game, report, row }, before);
  p.productionMode = "outsource";
  const external = marketCoverage(game, p, report, row);
  assert.equal(external.gap, null);
  assert.deepEqual(external.pickup, { week: 203, units: 64 });
});

test("WORLD.4b · R7 esclude i ritiri eseguiti o saltati e quelli fuori dal rapporto", () => {
  const game = booked("rounds");
  const [p] = game.products;
  const {
    dates: [first, last],
    units,
  } = pharmacyTerms(game, "rounds");
  const check = (until) =>
    marketCoverage(game, p, { from: until - 5, until, observations: [] }, row);
  game.week = first - 7;
  assert.equal(check(first - 1).pickup, null);
  game.week++;
  assert.deepEqual(check(first).pickup, { week: first, units });
  game.week = first;
  for (const available of [0, units]) {
    game.winter.pharmacy.available = [available];
    assert.equal(check(first).pickup, null);
    game.week = last - 6;
    assert.deepEqual(check(last).pickup, { week: last, units });
    game.week = first;
  }
  game.week = last;
  game.winter.pharmacy.available.push(units);
  assert.equal(check(last + 1).pickup, null);
});
