// node scripts/world3a-campus.mjs > docs/implementation/world3a/campus.json
// Repeat only the pricing and sourcing policy on the same earned campus.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { campaign } from "./world3a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const snapshot = campaign(42).stock;
const prices = [85, 100, 120, 160];
const weeks = 52;
assert.equal(snapshot.products.length, 1);
assert.equal(snapshot.week, 171);
function run(mode, policy) {
  let g = m.normalize(JSON.parse(JSON.stringify(snapshot)));
  const id = g.products[0].id;
  g = m.setProductProductionMode(g, id, mode);
  let retail = 0,
    contracts = 0,
    cost = 0,
    operating = 0,
    ordered = 0,
    sold = 0,
    changes = 0,
    low = g.cash;
  const summary = [];
  for (let i = 1; i <= weeks; i++) {
    const product = g.products[0];
    const price =
      policy === "immediate"
        ? prices
            .map((price) => ({ price, money: m.productSaleAt(g, product, price).revenue }))
            .sort(
              (a, b) => b.money - a.money || Math.abs(a.price - 100) - Math.abs(b.price - 100),
            )[0].price
        : policy;
    if (product.price !== price) {
      g = m.setPrice(g, id, price);
      changes++;
    }
    const estimate = m.productDemandAt(g, g.products[0], price);
    g = operate(g);
    const actual = g.products[0],
      s = g.lastWeekSummary;
    assert.equal(actual.salesWeek, g.week);
    assert.equal(actual.weeklyDemand, estimate);
    assert.ok(actual.lastSold <= estimate);
    assert.equal(s.cashFlow.reconciliation, 0);
    low = Math.min(low, g.cash);
    ordered += estimate;
    sold += actual.lastSold;
    retail += s.revenue.commerce;
    contracts += s.revenue.batches;
    cost += s.expenses.total;
    operating += operationalRevenue(s) - s.expenses.total;
    if (i % 13 === 0)
      summary.push({
        week: g.week,
        share: g.playerShare,
        cash: g.cash,
        low,
        ordered,
        sold,
        retail,
        contracts,
        cost,
        operating,
        changes,
      });
  }
  return { mode, policy, summary };
}
const rows = withoutFloating(() =>
  ["inhouse", "outsource"].flatMap((mode) =>
    [...prices, "immediate"].map((price) => run(mode, price)),
  ),
);
console.log(
  JSON.stringify(
    {
      seed: snapshot.marketSeed,
      start: snapshot.week,
      cash: snapshot.cash,
      stock: snapshot.products[0].stock,
      share: snapshot.playerShare,
      weeks,
      rows,
    },
    null,
    2,
  ),
);
