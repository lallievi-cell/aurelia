import { load } from "./aurelia-test-loader.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { calculateProductSale } = load("src/tycoon/engine/productSupply.ts");
const { paymentBreakdown } = load("src/tycoon/engine/contractJourney.ts");
const { openContract, deliverMilestone, collectReceivables } = load(
  "src/tycoon/engine/workingCapital.ts",
);
let checks = 0;
for (const mode of ["inhouse", "outsource"])
  for (let stock = 0; stock <= 96; stock++)
    for (let weeklyDemand = 0; weeklyDemand <= 96; weeklyDemand++) {
      const r = calculateProductSale({
        mode,
        stock,
        weeklyDemand,
        grossRevenue: 100000,
        outsourceMarginMul: 0.62,
      });
      assert.equal(r.soldFromStock + r.nextStock, stock);
      assert.equal(r.soldTotal, r.soldFromStock + r.soldOutsourced);
      assert.equal(r.soldTotal, mode === "inhouse" ? Math.min(stock, weeklyDemand) : weeklyDemand);
      assert.equal(r.stockout, mode === "inhouse" && stock === 0 && weeklyDemand > 0);
      assert.equal(
        r.revenue,
        weeklyDemand
          ? Math.round((100000 * (r.soldFromStock + r.soldOutsourced * 0.62)) / weeklyDemand)
          : 0,
      );
      checks++;
    }
console.log("sales", checks);
// Start from the earned single-product save. The variants below isolate one turn.
const game = m.normalize(
  JSON.parse(readFileSync(process.argv[2] || "test-results/ux87/saves/stock.json", "utf8")),
);
checks = 0;
for (let count = 1; count <= 12; count++)
  for (const amount of [40000, 133383, 210000])
    for (const adv of [
      0,
      1,
      15000,
      Math.floor(count * amount * 0.8),
      count * amount - 1,
      count * amount,
    ]) {
      const g = structuredClone(game);
      g.receivables = [];
      const start = g.cash;
      const payment = openContract(g, adv, 3),
        lots = [];
      for (let i = 0; i < count; i++) {
        const inv = deliverMilestone(g, payment, "id" + i, "Client", amount, count - i);
        lots.push({ paidNow: false, amount, amountDue: inv.amount });
      }
      assert.deepEqual(paymentBreakdown(lots), {
        advance: adv,
        due: count * amount - adv,
        unknown: 0,
      });
      assert.equal(g.cash, start + adv);
      assert.equal(payment.advanceRemaining, 0);
      g.week += 2;
      assert.equal(collectReceivables(g), 0);
      g.week++;
      assert.equal(collectReceivables(g), count * amount - adv);
      assert.equal(g.cash, start + amount * count);
      assert.equal(collectReceivables(g), 0);
      checks++;
    }
console.log("payments", checks);
checks = 0;
withoutFloating(() => {
  for (const share of [0, 0.15, 0.3, 1, 3, 7, 9, 11])
    for (const price of [85, 90, 100, 120, 125, 160])
      for (const mode of ["inhouse", "outsource"])
        for (const stock of [0, 7, 64]) {
          const g = structuredClone(game);
          // Three copies share a profile but have distinct identities, prices and patent clocks.
          const prod = g.products[0];
          g.playerShare = share;
          g.products = [0, 1, 2].map((i) => ({
            ...prod,
            id: prod.id + "-" + i,
            code: "P" + i,
            price: i === 0 ? price : i === 1 ? 85 : 125,
            patentLeft: i === 2 ? 6 : 1,
            productionMode: mode,
            stock,
          }));
          const reverse = structuredClone(g);
          reverse.products.reverse();
          const tick = (h) => m.tick(m.normalize(JSON.parse(JSON.stringify(h))));
          const a = tick(g),
            b = tick(reverse);
          assert.equal(a.cash, b.cash);
          assert.equal(a.lastWeekSummary.revenue.commerce, b.lastWeekSummary.revenue.commerce);
          assert.equal(a.lastWeekSummary.cashFlow.reconciliation, 0);
          assert.equal(a.playerShare, b.playerShare);
          if (share === 0)
            assert.ok(a.products.every((p) => p.lastSold === 0 && p.stock === stock));
          assert.deepEqual(a.products, b.products.toReversed());
          assert.deepEqual(a.jobs, b.jobs);
          checks++;
        }
});
console.log("paired", checks);

// A controlled S159 branch. Two products compete for one line before either is sold.
withoutFloating(() => {
  for (const reverse of [false, true]) {
    const g = structuredClone(game);
    g.playerShare = 7;
    g.products = [0, 1].map((i) => ({
      ...game.products[0],
      id: "prod" + i,
      code: i ? "AUR-169" : "AUR-140",
      price: 100,
      productionMode: "inhouse",
      stock: i ? 0 : 30,
      targetStock: 32,
      patentLeft: 25,
    }));
    if (reverse) g.products.reverse();
    const next = m.tick(m.normalize(JSON.parse(JSON.stringify(g))));
    assert.equal(next.week, 160);
    assert.equal(next.playerShare, 7);
    assert.equal(next.lastWeekSummary.revenue.commerce, 415800);
    for (const p of next.products) {
      assert.equal(p.lastSold, 2);
      assert.equal(p.stock, p.id === "prod1" ? 30 : 28);
    }
  }
});
console.log("priority OK");
